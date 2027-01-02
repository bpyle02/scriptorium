import assert from "node:assert/strict";
import test from "node:test";
import { EXPOSITORY_BODY, fillTemplate, mergeTemplates, outlineAnchor, sameOutline } from "./templates.ts";

test("fills passage and date headings, including a line that already has a colon", () => {
  const sermon = fillTemplate(EXPOSITORY_BODY, "John 1:1–3", "January 1, 2027");
  assert.match(sermon, /### Passage: John 1:1–3/);
  assert.match(sermon, /### Date: January 1, 2027/);
  assert.match(sermon, /What it says/);
  assert.equal(fillTemplate("# Passage:\n## Notes\n", "John 1", "January 1, 2027").split("\n")[0], "# Passage: John 1");
});

test("a missing built-in outline is restored without overwriting an edited one", () => {
  const merged = mergeTemplates([
    {
      id: "builtin-sermon-expository",
      kind: "sermon",
      name: "My sermon outline",
      body: "custom",
      builtinKey: "expository",
      updatedAt: 5,
    },
  ]);
  assert.equal(merged.find((item) => item.builtinKey === "expository")?.body, "custom");
  assert.ok(merged.some((item) => item.builtinKey === "small-group"));
});

test("passage scope keeps a verse range and a single verse does not", () => {
  assert.deepEqual(outlineAnchor("chapter", 1, 4), { verse: null, verseEnd: null });
  assert.deepEqual(outlineAnchor("verse", 3, 8), { verse: 3, verseEnd: null });
  assert.deepEqual(outlineAnchor("passage", 1, 3), { verse: 1, verseEnd: 3 });
  assert.equal(
    sameOutline(
      { kind: "study", anchorBookId: "jhn", anchorChapter: 1, anchorVerse: 1, anchorVerseEnd: 3 },
      "study",
      "jhn",
      1,
      1,
      3,
    ),
    true,
  );
});
