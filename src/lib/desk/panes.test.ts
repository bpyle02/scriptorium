import assert from "node:assert/strict";
import test from "node:test";
import { defaultPaneOpen, layoutFor, nextPaneOpen, normalizePaneOpen } from "./panes.ts";

test("the last open pane cannot be hidden", () => {
  const onlyBible = { bible: true, study: false, notes: false };
  assert.equal(nextPaneOpen(onlyBible, "bible", false), onlyBible);
  const two = nextPaneOpen(defaultPaneOpen(), "notes", false);
  assert.equal(two.notes, false);
  assert.equal(two.bible, true);
  assert.equal(nextPaneOpen(two, "bible", false).bible, false);
});

test("a missing pane preference keeps every pane open", () => {
  assert.deepEqual(normalizePaneOpen(undefined), defaultPaneOpen());
  assert.equal(normalizePaneOpen({ bible: false, study: false, notes: false }).bible, true);
});

test("saved sizes are scaled to the panes that are open", () => {
  const layout = layoutFor(["bible", "notes"], { bible: 20, notes: 20, study: 60 });
  assert.equal(layout.bible, 50);
  assert.equal(layout.notes, 50);
  assert.equal(layout.study, undefined);
});
