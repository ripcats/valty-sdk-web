import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initValtyProtocol, protocolLimits, encodeRequest } from "@valty-sdk/web/core";

test("the published WASM modules load and encode Layer 16", async () => {
  const wasm = name => readFileSync("dist/valty_" + name + "_wasm_bg.wasm");
  await initValtyProtocol(wasm("protocol"), wasm("layer"));
  assert.equal(protocolLimits.layerVersion(), 16);
  assert.equal(encodeRequest("user.getMe").length, 0);
  assert.ok(encodeRequest("user.get", { user_id: 100001 }).length > 0);
});
