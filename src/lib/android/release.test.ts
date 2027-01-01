import assert from "node:assert/strict";
import test from "node:test";
import { compareVersions } from "./release.ts";

test("a later release is newer", () => {
  assert.equal(compareVersions("v1.0.18", "1.0.12"), 1);
  assert.equal(compareVersions("1.0.12", "v1.0.12"), 0);
  assert.equal(compareVersions("1.0.4", "1.0.12"), -1);
});
