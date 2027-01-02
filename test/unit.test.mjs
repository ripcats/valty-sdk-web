import { layer } from "../scripts/version.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import "fake-indexeddb/auto";
import {
  ValtyClient,
  ValtyProtocolError,
  ValtyValidationError,
  ValtyStorageError,
  IndexedDBStorage,
  MemoryStorage,
  utils,
} from "../dist/index.js";
import { Vault } from "../dist/storage.js";
import { normalize } from "../dist/normalize.js";
import { Synchronizer } from "../dist/sync.js";
import { Events } from "../dist/events.js";
import { methods } from "../dist/methods.js";
import { readFileSync } from "node:fs";
const app = { id: 42, hash: "B".repeat(44), version: "1.0" };
test("RPC surface follows the schema", () => {
  const c = new ValtyClient({ app });
  const schema = readFileSync("schemas/" + layer + ".typ", "utf8");
  assert.deepEqual(
    methods,
    [...schema.matchAll(/^\s*(\w+\.\w+):/gm)].map((m) => m[1]),
  );
  for (const method of methods) {
    const [group, name] = method.split(".");
    assert.equal(typeof c[group][name], "function");
  }
  assert.throws(
    () => new ValtyClient({ app, url: "ws://localhost" }),
    ValtyValidationError,
  );
  assert.throws(
    () => new ValtyClient({ app, url: "wss://example.org" }),
    ValtyValidationError,
  );
});
test("reject malformed inputs before encoding", () => {
  for (const phone of [
    "+1 (202) 555-0142",
    "  +1\u00a0202 555 0142  ",
    "12025550142",
  ])
    assert.equal(utils.normalizePhone(phone), "12025550142");
  for (const bad of [
    "0",
    "01234",
    "+7 abc",
    "7+77",
    "++234",
    "+7(23",
    "1e6",
    "１２３",
    "1/2",
    "1234567890123456",
    null,
    123,
  ])
    assert.equal(utils.isValidPhone(bad), false);
  assert.equal(utils.normalizeCode(" 01 234 "), "01234");
  assert.throws(() => utils.normalizeCode("12A34"), ValtyValidationError);
  assert.deepEqual(normalize("user.get", "42"), { user_id: 42 });
  assert.deepEqual(normalize("user.get", 1), { user_id: 1 });
  assert.throws(() => normalize("user.get", 0), ValtyValidationError);
  assert.deepEqual(
    normalize("user.updateMe", { first_name: "  Alex ", last_name: " " }),
    { first_name: "Alex", last_name: undefined },
  );
  for (const [method, input] of [
    ["user.get", "1e5"],
    ["user.get", 2 ** 32],
    ["user.updateMe", { first_name: "Я".repeat(65) }],
    ["account.setSessionTTL", -1],
    ["account.setPrivacy", { changes: [] }],
    [
      "account.setPrivacy",
      { changes: Array(2).fill({ kind: "Phone", value: 0 }) },
    ],
    ["sync.getDifference", { revision: -1n }],
    ["sessions.revokeAll", {}],
    ["sessions.revoke", { session_id: new Uint8Array(15) }],
    ["session.resume", {}],
  ])
    assert.throws(() => normalize(method, input), ValtyValidationError);
});
const user = { kind: 1, status: 0, user_id: 7, first_name: "A" };
const session = {
  user_id: 7,
  session_id: new Uint8Array(16),
  sealed_session: new Uint8Array(49),
};
const snapshot = { user, revision: 9007199254740993n };
test("atomic storage, ordered clears and corrupt data", async () => {
  for (const storage of [new MemoryStorage(), new IndexedDBStorage()]) {
    const a = new Vault(storage, "one");
    const b = new Vault(storage, "two");
    await a.save({ session, snapshot });
    assert.deepEqual(await a.load(), { session, snapshot });
    assert.equal(await b.load(), undefined);
    const cached = JSON.parse(await storage.get("one"));
    cached.user.kind = 2;
    await storage.set("one", JSON.stringify(cached));
    assert.deepEqual(await a.load(), { session });
    delete cached.profileFormat;
    cached.user.kind = 0;
    await storage.set("one", JSON.stringify(cached));
    assert.deepEqual(await a.load(), { session });
    await Promise.all([a.save({ session }), a.clear()]);
    assert.equal(await a.load(), undefined);
    await storage.set("one", "not JSON");
    assert.equal(await a.load(), undefined);
    assert.equal(await storage.get("one"), null);
  }
  const broken = new Vault(
    {
      get: () => {
        throw Error("denied");
      },
    },
    "no",
  );
  await assert.rejects(broken.load(), ValtyStorageError);
});
test("subscription cleanup and handler isolation", async () => {
  const events = new Events();
  let n = 0,
    errors = 0;
  events.on("error", () => errors++);
  events.on("authorized", () => {
    throw Error("user handler");
  });
  events.on("authorized", async () => {
    throw Error("async handler");
  });
  const off = events.on("authorized", () => n++);
  events.emit("authorized", undefined);
  off();
  events.emit("authorized", undefined);
  await Promise.resolve();
  assert.equal(n, 1);
  assert.equal(errors, 4);
});
const event = (revision) => ({
  revision,
  timestamp: 1n,
  event: {
    kind: "ProfileUpdated",
    user: { ...user, first_name: String(revision) },
  },
});
function io(overrides) {
  return {
    state: async () => 2n,
    me: async () => user,
    difference: async () => ({ kind: "Current" }),
    persist: async () => {},
    reset: () => {},
    deliver: () => {},
    failed: assert.fail,
    ...overrides,
  };
}
test("reset, pagination, buffered duplicates and atomic cursor", async () => {
  let reset = 0;
  const applied = [],
    saved = [];
  const s = new Synchronizer(
    io({
      difference: async (revision) =>
        revision === 10n
          ? { kind: "Reset" }
          : {
              kind: "Changes",
              updates: [event(revision + 1n)],
              has_more: revision === 2n,
            },
      reset: () => reset++,
      persist: async (s) => saved.push(s.revision),
      deliver: (u) => applied.push(u.revision),
    }),
  );
  s.push(event(5n));
  s.push(event(4n));
  s.push(event(3n));
  await s.start({ revision: 10n, user });
  assert.deepEqual(saved, [2n, 3n, 4n, 5n]);
  assert.deepEqual(applied, [3n, 4n, 5n]);
  assert.equal(reset, 1);
  assert.equal(s.user.first_name, "5");
});
test("a gap initiates one catch-up, impossible history stops", async () => {
  let reads = 0;
  const s = new Synchronizer(
    io({
      difference: async () =>
        ++reads === 1
          ? { kind: "Current" }
          : { kind: "Changes", updates: [event(3n)], has_more: false },
    }),
  );
  s.push(event(4n));
  await s.start();
  assert.equal(reads, 2);
  assert.equal(s.revision, 4n);
  const broken = new Synchronizer(io({}));
  broken.push(event(7n));
  await assert.rejects(broken.start(), ValtyProtocolError);
});
test("closed client discards delayed sync results", async () => {
  const s = new Synchronizer(
    io({ deliver: assert.fail, persist: assert.fail }),
  );
  const ready = s.start(snapshot);
  s.stop();
  await ready;
});

test("Layer 13 cache keeps credentials but reboots profile and cursor", async () => {
  const store = new MemoryStorage();
  const vault = new Vault(store, "old");
  await vault.save({
    session,
    snapshot: { revision: 88n, user: { user_id: 7, first_name: "old" } },
  });
  assert.deepEqual(await vault.load(), { session });
  await vault.save({
    session,
    snapshot: { revision: 89n, user: { ...user, warning: 0 } },
  });
  assert.equal((await vault.load()).snapshot.user.warning, 0);
});

test("Rust User payloads preserve Scam=0, Fake and the service badge", async () => {
  const {
    initValtyProtocol,
    decodePayload,
    AccountKind,
    AccountStatus,
    AccountWarning,
  } = await import("@valty-sdk/web/core");
  const wasm = (name) => readFileSync("dist/valty_" + name + "_wasm_bg.wasm");
  await initValtyProtocol(wasm("protocol"), wasm("layer"));
  assert.equal(AccountKind.Service, 0);
  assert.equal(AccountKind.User, 1);
  assert.equal(AccountKind[2], undefined);
  // Synthetic Layer 3 profiles for decoding tests.
  const fixtures = [
    [
      "e184b9ddef8f836f07000000010000000000000000000000000000000001000000000000000005416c696365000000",
      AccountWarning.Scam,
    ],
    [
      "e184b9ddef8f836f07000000010000000000000000000000000000000001010000000000000005416c696365000000",
      AccountWarning.Fake,
    ],
    [
      "e184b9ddef8f836f070000000000000000000000000000000000000001010005416c696365000000",
      undefined,
    ],
  ];
  for (const [hex, warning] of fixtures) {
    for (const method of [
      "user.get",
      "user.getMe",
      "user.updateMe",
      "user.resolvePhone",
    ]) {
      const user = decodePayload(method, Buffer.from(hex, "hex"));
      assert.equal(user.kind, warning === undefined ? AccountKind.Service : AccountKind.User);
      assert.equal(user.status, AccountStatus.Available);
      assert.equal(user.warning, warning);
      assert.equal(user.verified, warning === undefined ? true : undefined);
    }
  }
});

test("DC1 is fixed at both SDK levels", async () => {
  const {
    ValtyWebSocketClient,
    ValtyProtocolClient,
    ValtyHandshake,
    initValtyProtocol,
  } = await import("@valty-sdk/web/core");
  const wasm = (name) => readFileSync("dist/valty_" + name + "_wasm_bg.wasm");
  await initValtyProtocol(wasm("protocol"), wasm("layer"));
  for (const options of [
    { dc: 2 },
    { dc: 0 },
    { dc: null },
    { url: "wss://example.org/" },
    { pinnedServerKey: new Uint8Array(32) },
  ]) {
    assert.throws(
      () => new ValtyClient({ app, ...options }),
      ValtyValidationError,
    );
    assert.throws(() => new ValtyWebSocketClient({ app, ...options }));
  }
  for (const dc of [0, 2, 1.5, 65537, NaN]) {
    assert.throws(() => new ValtyProtocolClient(0, undefined, dc), /UnknownDC/);
    assert.throws(
      () => ValtyHandshake.start(42, app.hash, "1.0", "Web", "Linux", "en", dc),
      /UnknownDC/,
    );
  }
  assert.equal(ValtyHandshake.prototype.finish.length, 1);
});

test("v1 DC1 storage moves once and logout cannot restore stale credentials", async () => {
  const { legacyDC1StorageKey } = await import("../dist/storage.js");
  for (const store of [new MemoryStorage(), new IndexedDBStorage()]) {
    const old = legacyDC1StorageKey(42, "test");
    const key = JSON.stringify(["valty", 1, 42, "test"]);
    const v = new Vault(store, key, old);
    await new Vault(store, old).save({ session, snapshot });
    assert.deepEqual(await v.load(), { session, snapshot });
    assert.equal(await store.get(old), null);
    await v.clear();
    assert.equal(await v.load(), undefined);
  }
});

test("QR URLs require canonical unpadded Base64URL and exactly 32 bytes", async () => {
  const { loginURL, parseLoginURL } = await import("../dist/qr.js");
  const login_handle = new Uint8Array(32).fill(255);
  const url = loginURL(login_handle);
  assert.equal(url.length, 64);
  assert.deepEqual(parseLoginURL(url).login_handle, login_handle);
  for (const wrong of [
    url + "=",
    url + "#x",
    url.replace("?handle=", "?token="),
    url.slice(0, -1),
    url.slice(0, -1) + "9",
    url.replace("valty:", "https:"),
    url.replace("login", "login@evil"),
  ])
    assert.throws(() => parseLoginURL(wrong), ValtyValidationError);
});

test("The active Layer exposes distinct SMS verification errors", async () => {
  const { ErrorCode } = await import("../dist/index.js");
  assert.equal(ErrorCode[13], "CodeInvalid");
  assert.equal(ErrorCode[14], "CodeHandleInvalid");
  assert.equal(ErrorCode[7], "CodeExpired");
});

test("upload resumes missing parts and download assembles partial reads", async () => {
  const { transfers } = await import("../dist/files.js");
  const source = new Blob(["abcdefg"]);
  const seen = [];
  const handle = new Uint8Array(32);
  const api = transfers({ storage: {
    getConfig: async () => ({ max_file_size: 10n, max_parallel_parts: 2, max_download_size: 3 }),
    getUpload: async () => ({ upload_handle: handle, uploaded_parts: [1], part_size: 2 }),
    uploadPart: async ({part}) => seen.push(part),
    completeUpload: async () => ({ size: 7n }),
    getFile: async ({offset, limit}) => ({
      data: new Uint8Array(await source.slice(Number(offset), Number(offset)+limit).arrayBuffer()),
    }),
  }});
  const file = await api.upload(source, { resume: handle });
  assert.deepEqual(seen.sort(), [0,2,3]);
  assert.equal(await (await api.download(file)).text(), "abcdefg");
});

test("avatar bytes and size survive a session checkpoint", async () => {
  const vault = new Vault(new MemoryStorage(), "avatar");
  const avatar = { file_id: new Uint8Array(16).fill(3), access_handle: new Uint8Array(32).fill(4), size: 100n };
  await vault.save({ session, snapshot: { revision: 15n, user: { ...user, avatar } } });
  assert.deepEqual((await vault.load()).snapshot.user.avatar, avatar);
});
