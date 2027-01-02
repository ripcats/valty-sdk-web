import type { AuthSession, User } from "./layer-3.js";
import { ValtyStorageError } from "./errors.js";

/** A key contains a single, complete session checkpoint. */
export interface ValtyStorage {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}
export type StorageOption =
  ValtyStorage | "memory" | "localStorage" | "indexedDB";
export class MemoryStorage implements ValtyStorage {
  private data = new Map<string, string>();
  async get(key: string) {
    return this.data.get(key) ?? null;
  }
  async set(key: string, value: string) {
    this.data.set(key, value);
  }
  async remove(key: string) {
    this.data.delete(key);
  }
}
export class LocalStorage implements ValtyStorage {
  constructor(private options: { namespace?: string } = {}) {}
  private key(k: string) {
    return JSON.stringify([this.options.namespace ?? "valty", k]);
  }
  async get(k: string) {
    return localStorage.getItem(this.key(k));
  }
  async set(k: string, v: string) {
    localStorage.setItem(this.key(k), v);
  }
  async remove(k: string) {
    localStorage.removeItem(this.key(k));
  }
}
export class IndexedDBStorage implements ValtyStorage {
  constructor(private options: { namespace?: string } = {}) {}
  private run<T>(
    mode: IDBTransactionMode,
    fn: (s: IDBObjectStore) => IDBRequest<T>,
  ): Promise<T> {
    return new Promise((resolve, reject) => {
      const open = indexedDB.open("valty-web", 1);
      open.onupgradeneeded = () => open.result.createObjectStore("sessions");
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result;
        try {
          const tx = db.transaction("sessions", mode);
          const request = fn(tx.objectStore("sessions"));
          tx.oncomplete = () => resolve(request.result);
          tx.onabort = () => reject(tx.error ?? new Error("IndexedDB aborted"));
        } catch (e) {
          reject(e);
        } finally {
          db.close();
        }
      };
    });
  }
  private key(k: string) {
    return [this.options.namespace ?? "valty", k];
  }
  async get(k: string): Promise<string | null> {
    return (await this.run("readonly", (s) => s.get(this.key(k)))) ?? null;
  }
  async set(k: string, v: string) {
    await this.run("readwrite", (s) => s.put(v, this.key(k)));
  }
  async remove(k: string) {
    await this.run("readwrite", (s) => s.delete(this.key(k)));
  }
}
export interface Snapshot {
  revision: bigint;
  user: User;
}
export interface Checkpoint {
  session: AuthSession;
  snapshot?: Snapshot;
}
function decode(raw: string): Checkpoint {
  const { id, userId, sealed, revision, user, profileFormat } = JSON.parse(raw);
  const bytes = (value: unknown, size: number) => {
    if (
      !Array.isArray(value) ||
      value.length !== size ||
      value.some((n) => !Number.isInteger(n) || n < 0 || n > 255)
    )
      throw Error("Invalid stored session");
    return Uint8Array.from(value);
  };
  if (!Number.isInteger(userId) || userId < 1 || userId > 0xffffffff)
    throw Error("Invalid stored account");
  const session = {
    user_id: userId,
    session_id: bytes(id, 16),
    sealed_session: bytes(sealed, 49),
  };
  if (
    typeof revision !== "string" ||
    !/^\d{1,20}$/.test(revision) ||
    BigInt(revision) > 0xffffffffffffffffn ||
    // Refresh old profiles without dropping the session.
    profileFormat !== 3 ||
    user?.user_id !== userId ||
    ![0, 1].includes(user.kind) ||
    ![0, 1, 2].includes(user.status) ||
    (user.warning !== undefined && ![0, 1].includes(user.warning)) ||
    (user.verified !== undefined && user.verified !== true) ||
    typeof user.first_name !== "string"
  )
    return { session };
  if (user.avatar !== undefined) {
    try {
      const { file_id, access_handle, size } = user.avatar;
      if (typeof size !== "string" || !/^[1-9]\d{0,19}$/.test(size) || BigInt(size) > 0xffffffffffffffffn)
        return { session };
      user.avatar = { file_id: bytes(file_id, 16), access_handle: bytes(access_handle, 32), size: BigInt(size) };
    } catch {
      return { session };
    }
  }
  return { session, snapshot: { revision: BigInt(revision), user } };
}
// Exact v1 storage prefix. This string is never used for handshake verification.
export function legacyDC1StorageKey(app: number, namespace: string) {
  return (
    '["valty","wss://api.ripcats.pw:20543/",[142,11,0,187,237,236,120,253,159,73,15,231,220,185,193,167,116,105,172,180,126,159,2,162,237,134,222,67,35,109,86,63],' +
    app +
    "," +
    JSON.stringify(namespace) +
    "]"
  );
}

export class Vault {
  private tail = Promise.resolve();
  private store: ValtyStorage;
  constructor(
    option: StorageOption,
    private key: string,
    private legacyKey?: string,
  ) {
    this.store =
      option === "localStorage"
        ? new LocalStorage()
        : option === "indexedDB"
          ? new IndexedDBStorage()
          : option === "memory"
            ? new MemoryStorage()
            : option;
  }
  private enqueue<T>(fn: () => Promise<T>): Promise<T> {
    const task = this.tail.then(fn).catch((cause) => {
      throw new ValtyStorageError("Session storage failed", { cause });
    });
    this.tail = task.then(
      () => {},
      () => {},
    );
    return task;
  }
  load() {
    return this.enqueue(async () => {
      let raw = await this.store.get(this.key);
      if (this.legacyKey && raw === null) {
        raw = await this.store.get(this.legacyKey);
        if (raw !== null) {
          await this.store.set(this.key, raw);
          await this.store.remove(this.legacyKey);
        }
      }
      if (raw === null) return;
      try {
        return decode(raw);
      } catch {
        await this.store.remove(this.key);
        return;
      }
    });
  }
  save({ session, snapshot }: Checkpoint) {
    const avatar = snapshot?.user.avatar;
    const value = JSON.stringify({
      id: [...session.session_id],
      userId: session.user_id,
      sealed: [...session.sealed_session],
      revision: snapshot?.revision.toString(),
      user: avatar ? {
        ...snapshot?.user,
        avatar: { file_id: [...avatar.file_id], access_handle: [...avatar.access_handle], size: avatar.size.toString() },
      } : snapshot?.user,
      profileFormat: 3,
    });
    return this.enqueue(() => this.store.set(this.key, value));
  }
  clear() {
    return this.enqueue(async () => {
      if (this.legacyKey) await this.store.remove(this.legacyKey);
      await this.store.remove(this.key);
    });
  }
}
