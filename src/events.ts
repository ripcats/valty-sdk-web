import type { AuthSession, User, Update, Event } from "./layer-20.js";
import type { ValtyError } from "./errors.js";
export type ValtyEvents = {
  connected: undefined;
  disconnected: ValtyError;
  reconnecting: undefined;
  authorized: undefined;
  error: unknown;
  "auth.loginAccepted": AuthSession;
  "system.pushReady": undefined;
  "sessions.revoked": undefined;
  "sync.update": Update;
  "sync.reset": { user: User; revision: bigint };
} & { [K in Event["kind"]]: Extract<Event, { kind: K }> };
export class Events {
  private handlers = new Map<
    keyof ValtyEvents,
    Set<(data: never) => unknown>
  >();
  on<K extends keyof ValtyEvents>(
    key: K,
    handler: (data: ValtyEvents[K]) => unknown,
  ) {
    let set = this.handlers.get(key);
    if (!set) this.handlers.set(key, (set = new Set()));
    set.add(handler);
    return () => {
      set.delete(handler);
    };
  }
  emit<K extends keyof ValtyEvents>(key: K, data: ValtyEvents[K]) {
    const report = (e: unknown) => {
      if (key !== "error") this.emit("error", e);
    };
    for (const fn of [...(this.handlers.get(key) ?? [])]) {
      try {
        Promise.resolve(fn(data as never)).catch(report);
      } catch (e) {
        report(e);
      }
    }
  }
}
