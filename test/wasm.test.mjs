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
