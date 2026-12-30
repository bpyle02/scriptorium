import assert from "node:assert/strict";
import test from "node:test";
import { creedToItem, helloaoToBible, htmlToPlain, lexicalStrong, normStrong, parseLexicon, parseStepText, sblChapters, standardsBody } from "./acquire.ts";

test("strong numbers drop padding and keep an extended suffix", () => {
  assert.equal(normStrong("G0976"), "G976");
  assert.equal(normStrong("G0001G"), "G1G");
  assert.equal(lexicalStrong("H9003/{H7225G}"), "H7225G");
});

test("STEP lines become verse words", () => {
  const greek = "Mat.1.1#01=NKO\tΒίβλος (Biblos)\t[The] book\tG0976=N-NSF\nMat.1.1#02=K\tonly traditional\tskip\tG1=N\n";
  const parsed = parseStepText(greek);
  assert.equal(parsed["mat.1.1"]?.length, 1);
  assert.equal(parsed["mat.1.1"][0].s, "G976");
  assert.equal(parsed["mat.1.1"][0].g, "[The] book");
  const hebrew = "Gen.1.1#01=L\tבְּ/רֵאשִׁ֖ית\tbe./re.Shit\tin/ beginning\tH9003/{H7225G}\n";
  const hebrewParsed = parseStepText(hebrew);
  assert.equal(hebrewParsed["gen.1.1"][0].s, "H7225G");
  assert.equal(hebrewParsed["gen.1.1"][0].g, "in  beginning");
  assert.equal(hebrewParsed["gen.1.1"][0].w.includes("/"), false);
});

test("lexicon rows become entries", () => {
  const row = "G0001\tG0001G =\tG0001G\tα\tAlpha\tG:N-LI\tAlpha\t<b>alpha</b><BR />the first letter";
  const [entry] = parseLexicon(row, "greek");
  assert.equal(entry.id, "G1G");
  assert.equal(entry.gloss, "Alpha");
  assert.match(entry.def, /alpha/);
  assert.equal(entry.def.includes("<b>"), false);
});

test("helloao simple json becomes a bible", () => {
  const doc = helloaoToBible(
    {
      books: [
        {
          id: "JHN",
          chapters: [{ chapter: { number: 3, content: [{ type: "verse", number: 16, text: "For God so loved the world", footnotes: [{ text: "A note." }] }] } }],
        },
      ],
    },
    { id: "ylt", name: "Young", abbr: "YLT", year: "1862", license: "Public domain", source: "test" },
  );
  assert.equal(doc.books[0].chapters[2][15], "For God so loved the world");
  assert.equal(doc.notes?.["jhn.3.16"], "A note.");
});

test("sbl lines group into chapters", () => {
  const chapters = sblChapters("John 1:1\tἘν ἀρχῇ\nJohn 1:2\tοὗτος\n");
  assert.equal(chapters[0][0], "Ἐν ἀρχῇ");
  assert.equal(chapters[0][1], "οὗτος");
});

test("creeds keep public-domain texts only", () => {
  const kept = creedToItem("apostles_creed.json", { Metadata: { Title: "Apostles' Creed", Year: "710", SourceAttribution: "Public Domain" }, Data: { Content: "I believe" } });
  assert.equal(kept?.body, "I believe");
  const skipped = creedToItem("modern.json", { Metadata: { Title: "Modern", SourceAttribution: "Copyright" }, Data: { Content: "no" } });
  assert.equal(skipped, null);
  const confession = standardsBody([{ Chapter: "1", Title: "Of Scripture", Sections: [{ Content: "Although the light of nature." }] }]);
  assert.match(confession, /Of Scripture/);
  assert.match(htmlToPlain("<BR />line"), /line/);
});
