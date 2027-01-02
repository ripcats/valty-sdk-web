import { transfers } from "./files.js";
import { loginURL, parseLoginURL, type LoginWithQROptions } from "./qr.js";
import {
  ValtyWebSocketClient,
  HandshakeFailure,
  type ClientAppInput,
  type DeviceInput,
} from "./core.js";
import { initValtyProtocol, encodeRequest, decodePayload } from "./protocol.js";
import { methods, type Requests, type Responses } from "./methods.js";
import {
  type Update,
  type AuthSession,
  type AuthVerifyCodeResult,
  type SessionsRevokeRequest,
  type SessionsRevokeAllRequest,
  SessionResumeResult,
  type SessionResumeRequest,
} from "./layer-3.js";
import { Events, type ValtyEvents } from "./events.js";
import { type Method, type Input, normalize } from "./normalize.js";
import {
  legacyDC1StorageKey,
  Vault,
  type Checkpoint,
  type StorageOption,
} from "./storage.js";
import { Synchronizer } from "./sync.js";
import {
  ValtyError,
  ValtyProtocolError,
  ValtyRpcError,
  ValtyTimeoutError,
  ValtyTransportError,
  ValtyHandshakeError,
  ValtyValidationError,
} from "./errors.js";

export interface ValtyOptions {
  app: ClientAppInput;
  device?: Partial<DeviceInput>;
  dc?: number;
  storage?: StorageOption;
  namespace?: string;
  reconnect?: boolean;
  autoSync?: boolean;
  wasm?: { core: URL | string; layer: URL | string };
}

function device(): DeviceInput {
  const nav = globalThis.navigator;
  const ua = nav?.userAgent ?? "";
  const browser =
    /\b(Edg|Firefox|CriOS|FxiOS)\/([\d.]+)/.exec(ua) ??
    /\b(Chrome)\/([\d.]+)/.exec(ua);
  const system =
    /(?:Windows NT |Android |Mac OS X |CPU (?:iPhone )?OS )([\d_.]+)/.exec(ua);
  return {
    model: browser
      ? browser[1] + " " + browser[2]
      : ua.includes("Safari/")
        ? "Safari"
        : "Web",
    system: (system?.[0] || nav?.platform || "Web")
      .replaceAll("_", ".")
      .slice(0, 64),
    language: (nav?.language || "en").slice(0, 16),
  };
}

type Args<T> = T extends undefined ? [] : [request: T];
type Group<M> = M extends `${infer G}.${string}` ? G : never;
type MethodName<M> = M extends `${string}.${infer N}` ? N : never;
type API = {
  readonly [G in Group<Method>]: {
    readonly [M in Extract<Method, `${G}.${string}`> as MethodName<M>]: (
      ...args: Args<Input<M>>
    ) => Promise<Responses[M]>;
  };
};
export interface ValtyClient extends API {
  readonly storage: API["storage"] & ReturnType<typeof transfers>;
  readonly auth: API["auth"] & {
    loginWithQR(options: LoginWithQROptions): Promise<AuthSession>;
    previewQR(url: string): Promise<Responses["auth.previewLoginHandle"]>;
    acceptQR(url: string): Promise<void>;
  };
}
let initialization: Promise<void> | undefined;
function load(wasm?: ValtyOptions["wasm"]) {
  return (initialization ??= initValtyProtocol(wasm?.core, wasm?.layer).catch(
    (cause) => {
      initialization = undefined;
      throw new ValtyProtocolError("Could not load WebAssembly", { cause });
    },
  ));
}
function transportError(error: unknown): ValtyError {
  if (error instanceof ValtyError) return error;
  if (error instanceof HandshakeFailure)
    return new ValtyHandshakeError(error.message, { cause: error });
  const message = error instanceof Error ? error.message : String(error);
  if (message === "Valty timeout") return new ValtyTimeoutError(message);
  if (/WSS|connected|socket|closed/i.test(message))
    return new ValtyTransportError(message, { cause: error });
  return new ValtyProtocolError(message, { cause: error });
}
export class ValtyClient {
  private readonly vault: Vault;
  private readonly events = new Events();
  private readonly options: ValtyOptions;
  private socket?: ValtyWebSocketClient;
  private pending?: {
    promise: Promise<void>;
    resolve: () => void;
    reject: (e: unknown) => void;
  };
  private timer?: ReturnType<typeof setTimeout>;
  private failures = 0;
  private generation = 0;
  private online = false;
  private signedIn = false;
  private checkpoint?: Checkpoint;
  private consumer?: Synchronizer;
  private edits = Promise.resolve();
  private authentication = false;
  private qr?: {
    resolve: (session: AuthSession) => void;
    reject: (error: unknown) => void;
    stop: () => void;
  };
  private manual = false;

  constructor(options: ValtyOptions) {
    if ("url" in options || "pinnedServerKey" in options)
      throw new ValtyValidationError("dc", "FixedDC");
    const dc = options.dc === undefined ? 1 : options.dc;
    if (dc !== 1) throw new ValtyValidationError("dc", "UnknownDC");
    const app = { ...options.app };
    if (
      typeof app.hash !== "string" ||
      !Number.isInteger(app.id) ||
      app.id < 1 ||
      app.id > 0xffffffff ||
      !/^[a-zA-Z0-9_-]{44}$/.test(app.hash)
    )
      throw new ValtyValidationError("app", "InvalidApp");
    const meta = { ...device(), ...options.device };
    for (const [field, value] of Object.entries({
      version: app.version,
      ...meta,
    })) {
      if (
        typeof value !== "string" ||
        [...value].length < 2 ||
        [...value].length > (field === "language" ? 16 : 64)
      )
        throw new ValtyValidationError(field, "InvalidMetadata");
    }
    this.options = {
      ...options,
      dc,
      app,
      device: meta,
    };
    const namespace = options.namespace ?? "default";
    const key = JSON.stringify(["valty", dc, app.id, namespace]);
    this.vault = new Vault(
      options.storage ?? "memory",
      key,
      dc === 1 ? legacyDC1StorageKey(app.id, namespace) : undefined,
    );
    for (const method of methods) {
      const [group, name] = method.split(".");
      const groups = this as unknown as Record<string, Record<string, unknown>>;
      (groups[group] ??= {})[name] = (arg?: unknown) => this.call(method, arg);
    }
    Object.assign(this.storage, transfers(this));
    Object.assign(this.auth, {
      loginWithQR: (options: LoginWithQROptions) => this.loginWithQR(options),
      previewQR: async (url: string) =>
        this.auth.previewLoginHandle(parseLoginURL(url)),
      acceptQR: async (url: string) =>
        this.auth.acceptLoginHandle(parseLoginURL(url)),
    });
  }

  private async loginWithQR({
    onQR,
    signal,
  }: LoginWithQROptions): Promise<AuthSession> {
    if (!this.online) throw new ValtyTransportError("Not connected");
    if (this.authentication || this.signedIn || this.qr)
      throw new ValtyProtocolError("Authentication already active");
    signal?.throwIfAborted();
    return new Promise<AuthSession>((resolve, reject) => {
      let timer: ReturnType<typeof setTimeout>;
      const stop = () => {
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
      };
      const abort = () => {
        reject(signal?.reason);
        this.close();
      };
      const attempt = (this.qr = { resolve, reject, stop });
      signal?.addEventListener("abort", abort, { once: true });
      const refresh = async () => {
        if (this.qr !== attempt || this.signedIn || this.authentication) return;
        try {
          const { login_handle, expires_at } = await this.invoke(
            "auth.createLoginHandle",
            undefined,
          );
          if (this.qr !== attempt || this.signedIn || this.authentication) return;
          timer = setTimeout(refresh, 30_000);
          await onQR({ url: loginURL(login_handle), expiresAt: expires_at });
        } catch (e) {
          if (this.qr !== attempt || this.signedIn || this.authentication) return;
          reject(e);
          this.close();
        }
      };
      void refresh();
    });
  }

  get connected() {
    return this.online;
  }
  get authorized() {
    return this.signedIn;
  }
  get sessionId() {
    return this.checkpoint?.session.session_id.slice();
  }
  get revision() {
    return this.consumer?.revision;
  }
  get profile() {
    return structuredClone(this.consumer?.user);
  }
  on<K extends keyof ValtyEvents>(
    key: K,
    handler: (data: ValtyEvents[K]) => unknown,
  ) {
    return this.events.on(key, handler);
  }

  readonly raw = {
    encode: encodeRequest,
    decode: decodePayload,
    request: async (method: string, data = new Uint8Array() as Uint8Array) => {
      if (!this.socket || !this.online)
        throw new ValtyTransportError("Not connected");
      try {
        return await this.socket.request(method, data);
      } catch (e) {
        throw transportError(e);
      }
    },
    invoke: <M extends Method>(
      method: M,
      ...args: Args<Requests[M]>
    ): Promise<Responses[M]> => this.invoke(method, args[0]),
    authorize: () => {
      if (!this.socket || !this.online)
        throw new ValtyTransportError("Not connected");
      this.socket.authorize();
      this.consumer?.stop();
      this.consumer = undefined;
      this.signedIn = true;
    },
  };

  connect(): Promise<void> {
    if (this.pending) return this.pending.promise;
    if (this.online) return Promise.resolve();
    clearTimeout(this.timer);
    this.manual = false;
    const gen = ++this.generation;
    let resolve!: () => void, reject!: (e: unknown) => void;
    const promise = new Promise<void>((ok, fail) => {
      resolve = ok;
      reject = fail;
    });
    this.pending = { promise, resolve, reject };
    void this.open(gen).catch((e) => this.disconnected(gen, transportError(e)));
    return promise;
  }
  private async open(gen: number) {
    await load(this.options.wasm);
    const saved = await this.vault.load();
    if (gen !== this.generation) return;
    const socket = new ValtyWebSocketClient({
      app: this.options.app,
      device: this.options.device as DeviceInput,
      dc: this.options.dc,
      reconnect: false,
      onReady: async () => {
        if (gen !== this.generation) return;
        this.online = true;
        this.prepareSync(gen);
        if (saved) {
          this.checkpoint = saved;
          await this.call("session.resume", {
            sealed_session: saved.session.sealed_session,
          });
        }
        if (gen !== this.generation) return;
        this.failures = 0;
        this.pending?.resolve();
        this.pending = undefined;
        this.events.emit("connected", undefined);
      },
      onPush: (method, data) => {
        if (gen === this.generation) this.push(method, data);
      },
      onDisconnect: (e) => this.disconnected(gen, transportError(e)),
    });
    this.socket = socket;
    socket.connect();
  }
  private disconnected(gen: number, error: ValtyError) {
    if (gen !== this.generation) return;
    ++this.generation;
    this.online = false;
    this.signedIn = false;
    this.authentication = false;
    this.qr?.stop();
    this.qr?.reject(error);
    this.qr = undefined;
    this.consumer?.stop();
    this.consumer = undefined;
    this.socket?.close();
    this.socket = undefined;
    this.checkpoint = undefined;
    this.pending?.reject(error);
    this.pending = undefined;
    const retry =
      !this.manual &&
      this.options.reconnect !== false &&
      error instanceof ValtyTransportError;
    if (retry) {
      const ms =
        Math.min(30000, 500 * 2 ** this.failures++) + Math.random() * 250;
      this.timer = setTimeout(() => {
        void this.connect().catch(() => {});
      }, ms);
    }
    this.events.emit("disconnected", error);
    if (retry && !this.manual) this.events.emit("reconnecting", undefined);
  }
  close() {
    this.manual = true;
    clearTimeout(this.timer);
    if (this.socket || this.pending)
      this.disconnected(
        this.generation,
        new ValtyTransportError("Client closed"),
      );
  }
  /** Revoke the current session on the server before clearing local credentials. */
  async logout() {
    const session_id = this.sessionId;
    if (!session_id || !this.signedIn)
      throw new ValtyProtocolError("No current session");
    await this.sessions.revoke({ session_id });
  }
  /** Forget local credentials. To revoke remotely use sessions.revoke first. */
  async clearSession() {
    const done = this.vault.clear();
    this.close();
    await done;
  }
  private revoked() {
    const done = this.vault.clear();
    this.close();
    this.events.emit("sessions.revoked", undefined);
    return done;
  }

  private async invoke<M extends Method>(
    method: M,
    arg: unknown,
  ): Promise<Responses[M]> {
    const encode = encodeRequest as (name: Method, arg: unknown) => Uint8Array;
    let data: Uint8Array;
    try {
      data = encode(method, arg);
    } catch (cause) {
      throw new ValtyProtocolError("Cannot encode " + method, { cause });
    }
    const response = await this.raw.request(method, data);
    if (!response.ok) throw new ValtyRpcError(method, response);
    try {
      return decodePayload(method, response.data);
    } catch (cause) {
      throw new ValtyProtocolError("Cannot decode " + method, { cause });
    }
  }

  private async call(method: Method, value: unknown) {
    const arg = normalize(method, value);
    const gen = this.generation;
    if (!this.online) throw new ValtyTransportError("Not connected");
    const auth =
      method === "session.resume" ||
      method === "auth.verifyCode" ||
      method === "auth.signUp";
    if (
      (method === "auth.createLoginHandle" || method === "auth.confirmLogin") &&
      (this.qr || this.authentication || this.signedIn)
    )
      throw new ValtyProtocolError("Authentication already active");
    if (auth) {
      if (this.authentication || this.signedIn || this.qr)
        throw new ValtyProtocolError("Authentication already active");
      this.authentication = true;
    }
    try {
      if (method === "user.updateMe") {
        const edit = this.edits.then(() => {
          if (gen !== this.generation)
            throw new ValtyTransportError("Disconnected");
          return this.invoke(method, arg);
        });
        this.edits = edit.then(
          () => {},
          () => {},
        );
        return await edit;
      }
      const result = await this.invoke(method, arg);
      if (gen !== this.generation)
        throw new ValtyTransportError("Disconnected");
      if (method === "session.resume") {
        if (result === SessionResumeResult.Resumed) {
          const sealed = (arg as SessionResumeRequest).sealed_session;
          const previous = this.checkpoint;
          if (
            previous &&
            !previous.session.sealed_session.every((n, i) => n === sealed[i])
          )
            this.checkpoint = undefined;
          await this.authorize(gen, sealed);
        } else {
          const expired = !!this.checkpoint;
          this.checkpoint = undefined;
          await this.vault.clear();
          if (expired && gen === this.generation)
            this.events.emit("sessions.revoked", undefined);
        }
      } else if (method === "auth.signUp" || method === "auth.verifyCode") {
        const verified = result as AuthVerifyCodeResult;
        const session =
          method === "auth.signUp"
            ? (result as AuthSession)
            : verified.kind === "Success"
              ? verified.session
              : undefined;
        if (session) {
          this.checkpoint = { session: structuredClone(session) };
          await this.authorize(gen, session.sealed_session);
        }
      } else if (
        (method === "sessions.revokeAll" &&
          !(arg as SessionsRevokeAllRequest).keep_current) ||
        (method === "sessions.revoke" &&
          this.checkpoint?.session.session_id.every(
            (n, i) => n === (arg as SessionsRevokeRequest).session_id[i],
          ))
      ) {
        await this.revoked();
      }
      return result;
    } catch (e) {
      if (
        gen === this.generation &&
        e instanceof ValtyRpcError &&
        e.code === "SessionRevoked"
      )
        await this.revoked();
      throw e;
    } finally {
      if (auth && gen === this.generation) this.authentication = false;
    }
  }
  private async confirmLogin(gen: number, session: AuthSession) {
    // The reply can be lost after commit. Save enough to resume before sending.
    const checkpoint = { session: structuredClone(session) };
    await this.vault.save(checkpoint);
    if (gen !== this.generation) throw new ValtyTransportError("Disconnected");
    try {
      await this.invoke("auth.confirmLogin", undefined);
    } catch (error) {
      if (gen === this.generation && error instanceof ValtyRpcError)
        await this.vault.clear();
      throw error;
    }
    if (gen !== this.generation) throw new ValtyTransportError("Disconnected");
    this.checkpoint = checkpoint;
    await this.authorize(gen, session.sealed_session, true);
  }
  private async authorize(gen: number, sealed: Uint8Array, saved = false) {
    try {
      this.socket!.authorize();
      this.signedIn = true;
      if (!this.checkpoint) {
        const { sessions } = await this.invoke("sessions.list", undefined);
        const current = sessions.find((s) => s.current);
        if (!current) throw new ValtyProtocolError("Missing current session");
        if (gen !== this.generation)
          throw new ValtyTransportError("Disconnected");
        const me = await this.invoke("user.getMe", undefined);
        if (gen !== this.generation)
          throw new ValtyTransportError("Disconnected");
        this.checkpoint = {
          session: {
            user_id: me.user_id,
            session_id: current.id,
            sealed_session: sealed.slice(),
          },
        };
      }
      if (!saved) await this.vault.save(this.checkpoint);
      if (gen !== this.generation)
        throw new ValtyTransportError("Disconnected");
      await this.consumer?.start(this.checkpoint.snapshot);
      if (gen !== this.generation)
        throw new ValtyTransportError("Disconnected");
      this.events.emit("authorized", undefined);
    } catch (e) {
      if (
        gen === this.generation &&
        e instanceof ValtyRpcError &&
        e.code === "SessionRevoked"
      )
        await this.revoked();
      if (gen === this.generation) this.disconnected(gen, transportError(e));
      throw e;
    }
  }
  private prepareSync(gen: number) {
    if (this.options.autoSync === false) return;
    this.consumer = new Synchronizer({
      state: async () =>
        (await this.invoke("sync.getState", undefined)).revision,
      me: () => this.invoke("user.getMe", undefined),
      difference: (revision) => this.invoke("sync.getDifference", { revision }),
      persist: async (snapshot) => {
        if (gen !== this.generation || !this.checkpoint) return;
        if (snapshot.user.user_id !== this.checkpoint.session.user_id)
          throw new ValtyProtocolError("Account mismatch");
        this.checkpoint.snapshot = snapshot;
        await this.vault.save(this.checkpoint);
      },
      reset: (s) => this.events.emit("sync.reset", s),
      deliver: (u) => this.deliver(u),
      failed: (e) => {
        if (gen !== this.generation) return;
        if (e instanceof ValtyRpcError && e.code === "SessionRevoked") {
          void this.revoked().catch((error) =>
            this.events.emit("error", error),
          );
          return;
        }
        this.events.emit("error", e);
        this.disconnected(gen, transportError(e));
      },
    });
  }
  private deliver(u: Update) {
    this.events.emit("sync.update", structuredClone(u));
    this.events.emit(u.event.kind, u.event);
  }
  private push(method: string, data: Uint8Array) {
    if (method === "auth.loginAccepted") {
      if (this.signedIn || this.authentication) throw new ValtyProtocolError("Unexpected login push");
      const session = decodePayload(method, data);
      const gen = this.generation;
      const attempt = this.qr;
      attempt?.stop();
      this.authentication = true;
      void this.confirmLogin(gen, session)
        .then(() => {
          if (gen !== this.generation) return;
          this.authentication = false;
          this.qr = undefined;
          attempt?.resolve(session);
          this.events.emit(method, structuredClone(session));
        })
        .catch((e) => {
          attempt?.reject(e);
          if (gen === this.generation) this.disconnected(gen, transportError(e));
          this.events.emit("error", e);
        });
    } else if (method === "sessions.revoked") {
      decodePayload(method, data);
      void this.revoked().catch((e) => this.events.emit("error", e));
    } else if (method === "system.pushReady")
      this.events.emit(method, decodePayload(method, data));
    else if (method === "sync.update") {
      const update = decodePayload(method, data);
      if (this.consumer) this.consumer.push(update);
      else this.deliver(update);
    }
  }
}
