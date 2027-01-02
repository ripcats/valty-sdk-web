import { number } from "../scripts/version.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initValtyProtocol, protocolLimits, encodeRequest } from "@valty-sdk/web/core";

test("the published WASM modules load and encode the active Layer", async () => {
  const wasm = name => readFileSync("dist/valty_" + name + "_wasm_bg.wasm");
  await initValtyProtocol(wasm("protocol"), wasm("layer"));
  assert.equal(protocolLimits.layerVersion(), number);
  assert.equal(encodeRequest("user.getMe").length, 0);
  assert.ok(encodeRequest("user.get", { user_id: 42 }).length > 0);
});

test("generated RPC types match the bundled schema", async () => {
  const { createHash } = await import("node:crypto");
  const layer = "layer-" + number;
  const digest = createHash("sha256").update(readFileSync("schemas/" + layer + ".typ")).digest("hex");
  for (const file of [layer, "methods"]) {
    assert.ok(readFileSync("src/" + file + ".ts", "utf8").includes("// SHA256 " + digest));
  }
});

test("storage.download preserves binary bytes across decoded file parts", async () => {
  const { decodePayload } = await import("@valty-sdk/web/core");
  const { transfers } = await import("../dist/files.js");
  const wasm = name => readFileSync("dist/valty_" + name + "_wasm_bg.wasm");
  await initValtyProtocol(wasm("protocol"), wasm("layer"));
  const schema = readFileSync("schemas/layer-" + number + ".typ", "utf8");
  const [, cid] = schema.match(/#\[cid\(([0-9a-f]+)\)\]\s*struct StorageGetFileResponse/);
  const bytes = Uint8Array.of(0, 44, 128, 255, 1, 0, 10);
  const storage = {
    getConfig: async () => ({ max_download_size: 4 }),
    async getFile({ offset, limit }) {
      const part = bytes.slice(Number(offset), Number(offset) + limit);
      const wire = Buffer.concat([Buffer.from(cid, "hex"), Uint8Array.of(part.length), part]);
      const result = decodePayload("storage.getFile", wire);
      assert.ok(result.data instanceof Uint8Array);
      return result;
    },
  };
  const blob = await transfers({ storage }).download({ size: BigInt(bytes.length) });
  assert.deepEqual(new Uint8Array(await blob.arrayBuffer()), bytes);
});
