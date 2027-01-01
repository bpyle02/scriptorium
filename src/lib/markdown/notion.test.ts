import assert from "node:assert/strict";
import test from "node:test";
import { parseInline, parseNotion } from "./notion.ts";

test("common markdown and notion tags survive together", () => {
  const blocks = parseNotion("# Grace\n\n**Bold** and <u>line</u> and ~~gone~~\n\n- [x] Read John 3:16\n- [ ] Pray");
  assert.equal(blocks[0]?.kind, "heading");
  assert.equal(blocks[1]?.kind, "paragraph");
  if (blocks[1]?.kind === "paragraph") {
    assert.equal(blocks[1].inlines[0]?.kind, "strong");
    assert.ok(blocks[1].inlines.some((inline) => inline.kind === "underline"));
    assert.ok(blocks[1].inlines.some((inline) => inline.kind === "strike"));
  }
  assert.equal(blocks[2]?.kind, "list");
  if (blocks[2]?.kind === "list") {
    assert.equal(blocks[2].items[0]?.checked, true);
    assert.equal(blocks[2].items[1]?.checked, false);
  }
});

test("tables, callouts, toggles, and color spans", () => {
  const blocks = parseNotion([
    "| Book | Note |",
    "| --- | --- |",
    "| John | light |",
    "",
    "<callout icon=\"💡\" color=\"yellow_bg\">",
    "Look here",
    "",
    "- child",
    "</callout>",
    "",
    "<toggle heading=\"h3\">",
    "Hidden title",
    "",
    "Inside",
    "</toggle>",
    "",
    "<span color=\"orange\">word</span>",
  ].join("\n"));
  assert.equal(blocks[0]?.kind, "table");
  if (blocks[0]?.kind === "table") assert.equal(blocks[0].rows.length, 1);
  assert.equal(blocks[1]?.kind, "callout");
  if (blocks[1]?.kind === "callout") {
    assert.equal(blocks[1].color, "yellow_bg");
    assert.equal(blocks[1].blocks.at(-1)?.kind, "list");
  }
  assert.equal(blocks[2]?.kind, "toggle");
  if (blocks[2]?.kind === "toggle") assert.equal(blocks[2].blocks[0]?.kind, "paragraph");
  const colored = parseInline('<span color="orange"><u>word</u></span>');
  assert.equal(colored[0]?.kind, "color");
});

test("fenced code and display math stay literal", () => {
  const blocks = parseNotion("````\n**not bold**\n````\n\n$$\nx + y\n$$");
  assert.equal(blocks[0]?.kind, "code");
  if (blocks[0]?.kind === "code") assert.match(blocks[0].text, /\*\*not bold\*\*/);
  assert.equal(blocks[1]?.kind, "equation");
});

test("styled tables, columns, citations, and literal html", () => {
  const blocks = parseNotion([
    '<table header-row="true" header-column="true">',
    '<colgroup><col width="180" /></colgroup>',
    "<tr><th>Book</th><th>Note</th></tr>",
    '<tr><td color="blue_bg">John</td><td>a<br />b</td></tr>',
    "</table>",
    "",
    "<columns>",
    '<column ratio="30">Left</column>',
    '<column ratio="70">Right</column>',
    "</columns>",
    "",
    "<div>not a tag</div>",
    "",
    "See [^https://example.com/src] and :pray: and <b>.",
  ].join("\n"));
  assert.equal(blocks[0]?.kind, "table");
  if (blocks[0]?.kind === "table") {
    assert.equal(blocks[0].header.length, 2);
    assert.equal(blocks[0].rows[0]?.[0]?.color, "blue_bg");
    assert.equal(blocks[0].widths?.[0], "180");
    assert.ok(blocks[0].rows[0]?.[1]?.inlines.some((inline) => inline.kind === "break"));
  }
  assert.equal(blocks[1]?.kind, "columns");
  if (blocks[1]?.kind === "columns") assert.equal(blocks[1].columns[1]?.ratio, "70");
  assert.equal(blocks[2]?.kind, "paragraph");
  if (blocks[2]?.kind === "paragraph") {
    assert.equal(blocks[2].inlines[0]?.kind, "text");
    if (blocks[2].inlines[0]?.kind === "text") assert.match(blocks[2].inlines[0].text, /<div>not a tag<\/div>/);
  }
  assert.equal(blocks[3]?.kind, "paragraph");
  if (blocks[3]?.kind === "paragraph") {
    assert.equal(blocks[3].inlines[0]?.kind, "text");
    assert.equal(blocks[3].inlines[1]?.kind, "link");
    const emoji = blocks[3].inlines.find((inline) => inline.kind === "text" && inline.text.includes("🙏"));
    assert.ok(emoji);
    const literal = blocks[3].inlines.find((inline) => inline.kind === "text" && inline.text.includes("<b>"));
    assert.ok(literal);
    assert.equal(blocks[3].inlines.some((inline) => inline.kind === "strong"), false);
  }
});

test("escaped table pipes and toggles keep their title", () => {
  const blocks = parseNotion("| A | B |\n| --- | --- |\n| a \\| b | c |\n\n<toggle>\nHidden\n\nInside\n</toggle>");
  assert.equal(blocks[0]?.kind, "table");
  if (blocks[0]?.kind === "table") {
    const text = blocks[0].rows[0]?.[0]?.inlines[0];
    assert.equal(text?.kind, "text");
    if (text?.kind === "text") assert.equal(text.text, "a | b");
  }
  assert.equal(blocks[1]?.kind, "toggle");
  if (blocks[1]?.kind === "toggle") {
    assert.equal(blocks[1].title[0]?.kind, "text");
    assert.equal(blocks[1].blocks[0]?.kind, "paragraph");
  }
});
