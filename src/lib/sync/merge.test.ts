import assert from "node:assert/strict";
import test from "node:test";
import { mergeRecords } from "./merge.ts";

test("newer copy wins and a later deletion removes it", () => {
  const merged = mergeRecords(
    [{ id: "a", updatedAt: 2, body: "local" }],
    [{ id: "a", updatedAt: 1, body: "remote" }],
    [],
    [],
  );
  assert.equal(merged.items[0]?.body, "local");

  const deleted = mergeRecords(merged.items, [], [{ id: "a", updatedAt: 3 }], []);
  assert.equal(deleted.items.length, 0);
  assert.equal(deleted.deleted[0]?.id, "a");
});

test("an older deletion does not beat a newer note", () => {
  const merged = mergeRecords(
    [{ id: "a", updatedAt: 5, body: "kept" }],
    [],
    [],
    [{ id: "a", updatedAt: 4 }],
  );
  assert.equal(merged.items.length, 1);
  assert.equal(merged.deleted.length, 0);
});
