/**
 * Native TypeScript facade over the `valty-protocol-wasm` WebAssembly module.
 *
 * Keeps all cryptography, Typikon wire encoding, sequencing, key rotation, and
 * connection state deterministic inside `valty-protocol` while remaining
 * completely independent of any specific RPC Layer schema.
 */

import init, {
  ValtyCipher,
  ValtyClient,
  ValtyHandshake,
  ValtyHandshakeSession,
  ValtyInboundEvent,
  ValtyOutboundRequest,
  ValtyRotation,
  valty_layer_version,
  valty_dc_endpoint,
  valty_max_packet_len,
  valty_max_payload_len,
  valty_validate_method_name,
} from "./valty_protocol_wasm.js";

export {
  ValtyCipher,
  ValtyClient,
  ValtyHandshake,
  ValtyHandshakeSession,
  ValtyRotation,
};
export type { ValtyInboundEvent, ValtyOutboundRequest };

export interface ClientAppInput { id: number; hash: string; version: string }
export interface DeviceInput { model: string; system: string; language: string }

export type InboundAction =
  | { kind: "rotate_accept"; packet: Uint8Array }
  | {
      kind: "response";
      requestId: bigint;
      method: string;
      ok: true;
      data: Uint8Array;
    }
  | {
      kind: "response";
      requestId: bigint;
      method: string;
      ok: false;
      errorCode: string;
      errorCodeId: number;
      retryAfterMs: number;
      details: Uint8Array;
    }
  | { kind: "push"; method: string; data: Uint8Array };

let errorNames: Readonly<Record<number, string>> = {};
export function registerErrorNames(names: Readonly<Record<number, string>>): void {
  errorNames = names;
}

let wasmInitialized = false;

/** Initializes the underlying WASM module (safe to call multiple times). */
export async function initValtyProtocol(wasmUrl?: RequestInfo | URL): Promise<void> {
  if (!wasmInitialized) {
    await init({ module_or_path: wasmUrl });
    wasmInitialized = true;
  }
}

export const protocolLimits = {
  layerVersion: (): number => valty_layer_version(),
  maxPayloadLen: (): number => valty_max_payload_len(),
  maxPacketLen: (): number => valty_max_packet_len(),
};

export const validators = {
  methodName: (name: string): void => valty_validate_method_name(name),
};

/** High-level sans-IO TypeScript wrapper around `ValtyClient`. */
export class ValtyProtocolClient {
  private readonly inner: ValtyClient;

  constructor(nowMs: number = performance.now(), deterministicSeed?: bigint, dc = 1) {
    this.inner =
      deterministicSeed !== undefined
        ? ValtyClient.with_seed(nowMs, deterministicSeed, dc)
        : new ValtyClient(nowMs, dc);
  }

  get state(): string {
    return this.inner.state();
  }

  get connectionId(): Uint8Array | undefined {
    return this.inner.connection_id();
  }

  get epoch(): number | undefined {
    return this.inner.epoch();
  }

  startHandshake(
    app: ClientAppInput, device: DeviceInput,
    nowMs: number = performance.now(),
  ): Uint8Array {
    return this.inner.start_handshake(
      app.id, app.hash, app.version, device.model, device.system, device.language,
      nowMs,
    );
  }

  finishHandshake(
    serverHelloBytes: Uint8Array,
    nowMs: number = performance.now(),
  ): void {
    this.inner.finish_handshake(serverHelloBytes, nowMs);
  }

  rejectHandshake(
    handshakeErrorBytes: Uint8Array,
    nowMs: number = performance.now(),
  ): string {
    return this.inner.reject_handshake(handshakeErrorBytes, nowMs);
  }

  authorize(): void {
    this.inner.authorize();
  }

  onFrameStarted(nowMs: number = performance.now()): void {
    this.inner.on_frame_started(nowMs);
  }

  nextDeadlineMs(): number | undefined {
    return this.inner.next_deadline_ms();
  }

  pollTimeout(nowMs: number = performance.now()): string | undefined {
    return this.inner.poll_timeout(nowMs);
  }

  close(): void {
    this.inner.close();
  }

  dispose(): void {
    this.inner.free();
  }

  buildRequest(
    method: string,
    data: Uint8Array,
    nowMs: number = performance.now(),
  ): { requestId: bigint; packet: Uint8Array } {
    const out = this.inner.build_request(method, data, nowMs);
    const result = { requestId: out.request_id, packet: out.packet };
    out.free();
    return result;
  }

  openPacket(packet: Uint8Array, nowMs: number = performance.now()): InboundAction {
    const ev = this.inner.open_packet(packet, nowMs);
    try {
      const kind = ev.kind;
      if (kind === "rotate_accept") {
        return { kind: "rotate_accept", packet: ev.data };
      }
      if (kind === "push") {
        return {
          kind: "push",
          method: ev.method ?? "",
          data: ev.data,
        };
      }
      if (ev.is_ok) {
        return {
          kind: "response",
          requestId: ev.request_id ?? 0n,
          method: ev.method ?? "",
          ok: true,
          data: ev.data,
        };
      }
      return {
        kind: "response",
        requestId: ev.request_id ?? 0n,
        method: ev.method ?? "",
        ok: false,
        errorCodeId: ev.error_code ?? 0,
        errorCode: errorNames[ev.error_code ?? 0] ?? "Unknown",
        retryAfterMs: ev.retry_after_ms,
        details: ev.data,
      };
    } finally {
      ev.free();
    }
  }
}

export type ValtyResponse = Extract<InboundAction, { kind: "response" }>;
export class HandshakeFailure extends Error {}
export interface ValtyWebSocketOptions {
  dc?: number;
  app: ClientAppInput;
  device: DeviceInput;
  /** Called after each handshake. Resume a saved Layer session here. */
  onReady: (client: ValtyWebSocketClient) => void | Promise<void>;
  onPush?: (method: string, data: Uint8Array) => void;
  onDisconnect?: (reason: Error, willRetry: boolean) => void;
  reconnect?: boolean;
}

/** Call initValtyProtocol before connect. Interrupted requests are never replayed. */
export class ValtyWebSocketClient {
  private socket?: WebSocket;
  private protocol?: ValtyProtocolClient;
  private opening?: ValtyProtocolClient;
  private retry?: ReturnType<typeof setTimeout>;
  private timer?: ReturnType<typeof setInterval>;
  private failures = 0;
  private readonly options: ValtyWebSocketOptions;
  private readonly pending = new Map<bigint, {
    resolve: (value: ValtyResponse) => void;
    reject: (error: Error) => void;
    deadline: number;
  }>();

  constructor(options: ValtyWebSocketOptions) {
    if ("url" in options || "pinnedServerKey" in options) throw new Error("FixedDC");
    if (options.dc !== undefined && options.dc !== 1) throw new Error("UnknownDC");
    this.options = { ...options };
  }

  connect(): void {
    if (this.socket) return;
    clearTimeout(this.retry);
    const o = this.options;
    const dc = o.dc ?? 1;
    const url = new URL(valty_dc_endpoint(dc, "wss"));
    if (url.protocol !== "wss:") throw new Error("WSS required");
    const ws = new WebSocket(url);
    this.socket = ws;
    ws.binaryType = "arraybuffer";
    let core: ValtyProtocolClient | undefined;
    const helloDeadline = performance.now() + 10000;
    const fail = (error: unknown, retry = true) => {
      if (this.socket === ws) this.stop(error instanceof Error ? error : new Error(String(error)), retry);
    };
    this.timer = setInterval(() => {
      if (this.socket !== ws) return;
      try {
        const now = performance.now();
        if ((!this.protocol && now >= helloDeadline) || core?.pollTimeout(now) ||
            Array.from(this.pending.values()).some(p => now >= p.deadline)) {
          fail(new Error("Valty timeout"));
        }
      } catch (e) { fail(e); }
    }, 250);
    ws.onopen = () => {
      if (this.socket !== ws) return;
      try {
        this.opening = core = new ValtyProtocolClient(performance.now(), undefined, dc);
        ws.send(core.startHandshake(o.app, o.device).slice().buffer);
      } catch (e) { fail(e, false); }
    };
    ws.onmessage = ({ data }) => {
      if (this.socket !== ws || !core) return;
      try {
        if (!(data instanceof ArrayBuffer) || data.byteLength > protocolLimits.maxPacketLen())
          throw new Error("Invalid Valty packet");
        const packet = new Uint8Array(data);
        if (!this.protocol) {
          try {
            core.finishHandshake(packet);
          } catch (cause) {
            const reason = core.rejectHandshake(packet);
            throw new HandshakeFailure(reason, { cause });
          }
          this.opening = undefined;
          this.protocol = core;
          this.failures = 0;
          Promise.resolve(o.onReady(this)).catch(e => fail(e, false));
          return;
        }
        const event = core.openPacket(packet);
        if (event.kind === "rotate_accept") ws.send(event.packet.slice().buffer);
        else if (event.kind === "push") o.onPush?.(event.method, event.data);
        else {
          const pending = this.pending.get(event.requestId);
          this.pending.delete(event.requestId);
          pending?.resolve(event);
        }
      } catch (e) { fail(e, false); }
    };
    ws.onclose = () => fail(new Error("WSS disconnected"));
  }

  /** Call after successful sign-in or resume. */
  authorize(): void {
    if (!this.protocol) throw new Error("Not connected");
    this.protocol.authorize();
  }

  async request(method: string, data: Uint8Array = new Uint8Array()): Promise<ValtyResponse> {
    const ws = this.socket;
    if (!this.protocol || ws?.readyState !== WebSocket.OPEN) throw new Error("Not connected");
    if (ws.bufferedAmount > protocolLimits.maxPacketLen() || this.pending.size >= 256)
      throw new Error("WSS busy");
    const { requestId, packet } = this.protocol.buildRequest(method, data);
    try { ws.send(packet.slice().buffer); }
    catch (e) { this.stop(new Error("WSS send failed"), true); throw e; }
    return new Promise((resolve, reject) => {
      this.pending.set(requestId, { resolve, reject, deadline: performance.now() + 60000 });
    });
  }

  close(): void {
    clearTimeout(this.retry);
    if (this.socket) this.stop(new Error("Client closed"), false);
  }

  private stop(reason: Error, retry: boolean): void {
    clearInterval(this.timer);
    const ws = this.socket;
    this.socket = undefined;
    this.opening?.dispose();
    this.opening = undefined;
    this.protocol?.close();
    this.protocol?.dispose();
    this.protocol = undefined;
    ws?.close();
    for (const p of this.pending.values()) p.reject(reason);
    this.pending.clear();
    retry = retry && this.options.reconnect !== false;
    if (retry) {
      const delay = Math.min(30000, 500 * 2 ** this.failures++);
      this.retry = setTimeout(() => this.connect(), delay + Math.random() * 250);
    }
    this.options.onDisconnect?.(reason, retry);
  }
}
