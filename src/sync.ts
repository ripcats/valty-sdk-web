import type { SyncDifference, Update, User } from "./layer-18.js";
import type { Snapshot } from "./storage.js";
import { ValtyProtocolError } from "./errors.js";

export interface SyncIO {
  state(): Promise<bigint>;
  me(): Promise<User>;
  difference(revision: bigint): Promise<SyncDifference>;
  persist(s: Snapshot): Promise<void>;
  reset(s: Snapshot): void;
  deliver(u: Update): void;
  failed(e: unknown): void;
}

/** One ordered consumer per connection. Live and replayed events share a cursor. */
export class Synchronizer {
  private pending = new Map<bigint, Update>();
  private running?: Promise<void>;
  private active = true;
  private started = false;
  private snapshot?: Snapshot;
  private recover = false;
  constructor(private io: SyncIO) {}
  get user() {
    return this.snapshot?.user;
  }
  get revision() {
    return this.snapshot?.revision;
  }
  stop() {
    this.active = false;
    this.pending.clear();
  }
  async start(saved?: Snapshot) {
    this.snapshot = saved;
    this.recover = true;
    this.started = true;
    await this.schedule();
  }
  push(update: Update) {
    if (!this.active || update.revision <= (this.revision ?? -1n)) return;
    if (this.pending.size >= 256) {
      this.pending.clear();
      this.recover = true;
    }
    this.pending.set(update.revision, update);
    if (this.started && !this.running)
      void this.schedule().catch((e) => this.io.failed(e));
  }
  private schedule(): Promise<void> {
    if (!this.running) {
      this.running = Promise.resolve()
        .then(() => this.drain())
        .finally(() => {
          this.running = undefined;
          if (this.active && this.pending.size)
            void this.schedule().catch((e) => this.io.failed(e));
        });
    }
    return this.running;
  }
  private async initial(reset: boolean) {
    const revision = await this.io.state();
    if (!this.active) return;
    const user = await this.io.me();
    if (!this.active) return;
    this.snapshot = { revision, user };
    await this.io.persist(this.snapshot);
    if (reset && this.active) this.io.reset(structuredClone(this.snapshot));
  }
  private async apply(updates: Update[]) {
    if (!this.active) return;
    let { revision, user } = this.snapshot!;
    for (const u of updates) {
      if (u.revision !== revision + 1n)
        throw new ValtyProtocolError("Non-contiguous sync history");
      if (u.event.kind === "ProfileUpdated")
        user = structuredClone(u.event.user);
      revision = u.revision;
    }
    const next = { revision, user };
    await this.io.persist(next);
    if (!this.active) return;
    this.snapshot = next;
    for (const u of updates) if (this.active) this.io.deliver(u);
  }
  private async drain() {
    try {
      if (!this.snapshot) await this.initial(false);
      let resets = 0;
      let gap: bigint | undefined;
      while (this.active) {
        if (this.recover) {
          this.recover = false;
          const page = await this.io.difference(this.revision!);
          if (!this.active) return;
          if (page.kind === "Reset") {
            if (++resets > 2)
              throw new ValtyProtocolError("Repeated sync reset");
            await this.initial(true);
            gap = undefined;
            this.recover = true;
            continue;
          }
          if (page.kind === "Changes") {
            if (!page.updates.length)
              throw new ValtyProtocolError("Empty sync page");
            await this.apply(page.updates);
            if (page.has_more) this.recover = true;
            continue;
          }
        }
        for (const rev of this.pending.keys())
          if (rev <= this.revision!) this.pending.delete(rev);
        if (!this.pending.size) return;
        const batch: Update[] = [];
        for (let n = this.revision! + 1n; this.pending.has(n); n++) {
          batch.push(this.pending.get(n)!);
          this.pending.delete(n);
        }
        if (!batch.length) {
          if (this.recover) continue;
          if (gap === this.revision)
            throw new ValtyProtocolError("Sync history did not fill the gap");
          gap = this.revision;
          this.recover = true;
          // A push ahead of the cursor requires one history read, never polling.
          continue;
        }
        await this.apply(batch);
      }
    } catch (error) {
      this.stop();
      throw error;
    }
  }
}
