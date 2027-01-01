import { test } from "node:test";
import assert from "node:assert/strict";
import { checkVersion, next } from "../scripts/version.mjs";

test("SDK.Layer.Build follows the active schema", () => {
  checkVersion();
  assert.equal(next("1.14.9", 14), "1.14.10");
  assert.equal(next("1.14.9", 15), "1.15.0");
  assert.equal(next("1.14.9", 14, true), "2.14.0");
  assert.equal(next("1.14.9", 15, true), "2.15.0");
  assert.equal(next("2.20.0", 1, true), "3.1.0");
  assert.throws(() => next("1.14.9", 13));
});
