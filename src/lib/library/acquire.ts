import type { BibleDoc, CommentaryDoc, InterlinearDoc, InterlinearWord, LexiconDoc, SermonsDoc } from "@/lib/library/docs";

export type Progress = (message: string) => void;

const HELLO = "https://bible.helloao.org/api";
const STEP = "https://raw.githubusercontent.com/STEPBible/STEPBible-Data/master";
const CREED = "https://raw.githubusercontent.com/NonlinearFruit/Creeds.json/master/creeds";
const SBL = "https://raw.githubusercontent.com/LogosBible/SBLGNT/master/data/sblgnt/text";

const OSIS: Record<string, string> = {
  GEN: "gen", EXO: "exo", LEV: "lev", NUM: "num", DEU: "deu", JOS: "jos", JDG: "jdg", RUT: "rut",
  "1SA": "1sa", "2SA": "2sa", "1KI": "1ki", "2KI": "2ki", "1CH": "1ch", "2CH": "2ch",
  EZR: "ezr", NEH: "neh", EST: "est", JOB: "job", PSA: "psa", PRO: "pro", ECC: "ecc", SNG: "sng",
  ISA: "isa", JER: "jer", LAM: "lam", EZK: "ezk", DAN: "dan", HOS: "hos", JOL: "jol", AMO: "amo",
  OBA: "oba", JON: "jon", MIC: "mic", NAM: "nam", HAB: "hab", ZEP: "zep", HAG: "hag", ZEC: "zec", MAL: "mal",
  TOB: "tob", JDT: "jdt", WIS: "wis", SIR: "sir", BAR: "bar", LJE: "lje", "1ES": "1es",
  "1MA": "1ma", "2MA": "2ma", "3MA": "3ma", "4MA": "4ma", MAN: "man", ESG: "esg", PS2: "ps2",
  MAT: "mat", MRK: "mrk", LUK: "luk", JHN: "jhn", ACT: "act", ROM: "rom",
  "1CO": "1co", "2CO": "2co", GAL: "gal", EPH: "eph", PHP: "php", COL: "col",
  "1TH": "1th", "2TH": "2th", "1TI": "1ti", "2TI": "2ti", TIT: "tit", PHM: "phm",
  HEB: "heb", JAS: "jas", "1PE": "1pe", "2PE": "2pe", "1JN": "1jn", "2JN": "2jn", "3JN": "3jn",
  JUD: "jud", REV: "rev",
};

const STEP_BOOK: Record<string, string> = {
  Gen: "gen", Exo: "exo", Exod: "exo", Lev: "lev", Num: "num", Deu: "deu", Deut: "deu",
  Jos: "jos", Jdg: "jdg", Judg: "jdg", Rut: "rut",
  "1Sa": "1sa", "2Sa": "2sa", "1Ki": "1ki", "2Ki": "2ki", "1Ch": "1ch", "2Ch": "2ch",
  Ezr: "ezr", Neh: "neh", Est: "est", Job: "job", Psa: "psa", Pro: "pro", Ecc: "ecc", Sng: "sng",
  Isa: "isa", Jer: "jer", Lam: "lam", Ezk: "ezk", Ezek: "ezk", Dan: "dan",
  Hos: "hos", Jol: "jol", Joel: "jol", Amo: "amo", Amos: "amo", Oba: "oba", Obad: "oba",
  Jon: "jon", Jnh: "jon", Mic: "mic", Nam: "nam", Hab: "hab", Zep: "zep", Hag: "hag", Zec: "zec", Zech: "zec", Mal: "mal",
  Mat: "mat", Mrk: "mrk", Mar: "mrk", Luk: "luk", Jhn: "jhn", Joh: "jhn", Act: "act", Rom: "rom",
  "1Co": "1co", "2Co": "2co", Gal: "gal", Eph: "eph", Php: "php", Phi: "php", Col: "col",
  "1Th": "1th", "2Th": "2th", "1Ti": "1ti", "2Ti": "2ti", Tit: "tit", Phm: "phm",
  Heb: "heb", Jas: "jas", "1Pe": "1pe", "2Pe": "2pe", "1Jn": "1jn", "2Jn": "2jn", "3Jn": "3jn",
  Jud: "jud", Rev: "rev",
};

type HelloBible = { hello: string; name: string; abbr: string; year: string; license: string; source: string };
type HelloNote = { hello: string; title: string; license: string };

const BIBLES: Record<string, HelloBible> = {
  bsb: { hello: "BSB", name: "Berean Standard Bible", abbr: "BSB", year: "2023", license: "Public domain (dedicated April 30, 2023)", source: "https://berean.bible/" },
  ylt: { hello: "eng_ylt", name: "Young's Literal Translation", abbr: "YLT", year: "1862", license: "Public domain", source: "https://bible.helloao.org/" },
  darby: { hello: "eng_dby", name: "Darby Translation", abbr: "Darby", year: "1890", license: "Public domain", source: "https://bible.helloao.org/" },
  geneva: { hello: "eng_gnv", name: "Geneva Bible", abbr: "GNV", year: "1599", license: "Public domain", source: "https://bible.helloao.org/" },
  dra: { hello: "eng_dra", name: "Douay-Rheims", abbr: "DRA", year: "1899", license: "Public domain", source: "https://bible.helloao.org/" },
  webster: { hello: "eng_wbs", name: "Webster Bible", abbr: "WBT", year: "1833", license: "Public domain", source: "https://bible.helloao.org/" },
  jps: { hello: "eng_jps", name: "JPS Tanakh", abbr: "JPS", year: "1917", license: "Public domain", source: "https://bible.helloao.org/" },
  leeser: { hello: "eng_lee", name: "Leeser Tanakh", abbr: "Leeser", year: "1853", license: "Public domain", source: "https://bible.helloao.org/" },
  brenton: { hello: "eng_bre", name: "Brenton's Septuagint", abbr: "LXX", year: "1851", license: "Public domain", source: "https://bible.helloao.org/" },
  rv: { hello: "eng_rv5", name: "Revised Version", abbr: "RV", year: "1885", license: "Public domain", source: "https://bible.helloao.org/" },
  tyndale: { hello: "eng_tnt", name: "Tyndale New Testament", abbr: "TNT", year: "1534", license: "Public domain", source: "https://bible.helloao.org/" },
  luther: { hello: "deu_l12", name: "Lutherbibel", abbr: "LUTH", year: "1912", license: "Public domain", source: "https://bible.helloao.org/" },
  segond: { hello: "fra_lsg", name: "Louis Segond", abbr: "LSG", year: "1910", license: "Public domain", source: "https://bible.helloao.org/" },
  ostervald: { hello: "fra_ost", name: "Ostervald", abbr: "OST", year: "1744", license: "Public domain", source: "https://bible.helloao.org/" },
  darbyfr: { hello: "fra_jnd", name: "Bible Darby", abbr: "JND", year: "1859", license: "Public domain", source: "https://bible.helloao.org/" },
  rv1909: { hello: "spa_r09", name: "Reina-Valera", abbr: "RVR", year: "1909", license: "Public domain", source: "https://bible.helloao.org/" },
  synodal: { hello: "rus_syn", name: "Russian Synodal", abbr: "SYN", year: "1876", license: "Public domain", source: "https://bible.helloao.org/" },
  dutch: { hello: "nld_", name: "Dutch Bible", abbr: "SV", year: "1917", license: "Public domain", source: "https://bible.helloao.org/" },
  vulgate: { hello: "lat_clv", name: "Clementine Vulgate", abbr: "VUL", year: "1598", license: "Public domain", source: "https://bible.helloao.org/" },
  tr: { hello: "grc_gtr", name: "Textus Receptus", abbr: "TR", year: "Greek New Testament", license: "Public domain", source: "https://bible.helloao.org/" },
  byz: { hello: "grc_byz", name: "Byzantine Greek New Testament", abbr: "BYZ", year: "Greek New Testament", license: "Public domain", source: "https://bible.helloao.org/" },
  tisch: { hello: "grc_tis", name: "Tischendorf Greek New Testament", abbr: "TIS", year: "Greek New Testament", license: "Public domain", source: "https://bible.helloao.org/" },
  lxxgr: { hello: "grc_bre", name: "Greek Septuagint (Brenton)", abbr: "LXX", year: "Greek Old Testament", license: "Public domain", source: "https://bible.helloao.org/" },
  wlc: { hello: "hbo_wlc", name: "Westminster Leningrad Codex", abbr: "WLC", year: "Hebrew Old Testament", license: "Public domain", source: "https://bible.helloao.org/" },
  salkinson: { hello: "heb_scg", name: "Salkinson Hebrew New Testament", abbr: "SAL", year: "1886", license: "Public domain", source: "https://bible.helloao.org/" },
};

const NOTES: Record<string, HelloNote> = {
  jfb: { hello: "jamieson-fausset-brown", title: "Jamieson–Fausset–Brown", license: "Public domain" },
  henry: { hello: "matthew-henry", title: "Matthew Henry", license: "Public domain" },
  gill: { hello: "john-gill", title: "John Gill", license: "Public domain" },
  clarke: { hello: "adam-clarke", title: "Adam Clarke", license: "Public domain" },
  keil: { hello: "keil-delitzsch", title: "Keil and Delitzsch", license: "Public domain" },
  barnes: { hello: "barnes", title: "Barnes' Notes", license: "Public domain" },
  calvin: { hello: "john-calvin", title: "John Calvin", license: "Public domain" },
  lightfoot: { hello: "lightfoot", title: "John Lightfoot", license: "Public domain" },
  luthernotes: { hello: "luther", title: "Luther on selected passages", license: "Public domain" },
  peoples: { hello: "pnt", title: "The People's New Testament", license: "Public domain" },
  genevanotes: { hello: "geneva", title: "Geneva Bible notes", license: "Public domain" },
  darbynotes: { hello: "dtn", title: "Darby translation notes", license: "Public domain" },
  scofield: { hello: "scofield", title: "Scofield notes, 1917", license: "Public domain" },
  family: { hello: "family", title: "Family Bible Notes", license: "Public domain" },
  burkitt: { hello: "burkitt", title: "Burkitt's Expository Notes", license: "Public domain" },
  abbott: { hello: "abbott", title: "Abbott's Illustrated New Testament", license: "Public domain" },
  catena: { hello: "catena", title: "Catena Aurea", license: "Public domain" },
  fourfold: { hello: "tfg", title: "The Fourfold Gospel", license: "Public domain" },
  tyndalenotes: { hello: "tyndale", title: "Tyndale Open Study Notes", license: "CC BY-SA 4.0" },
};

const CREED_PACKS: Record<string, { title: string; files: string[] }> = {
  "creeds-ancient": {
    title: "Ancient creeds",
    files: ["apostles_creed.json", "nicene_creed.json", "athanasian_creed.json", "chalcedonian_definition.json", "council_of_orange.json", "ignatius_creed.json", "irenaeus_rule_of_faith.json", "tertullians_rule_of_faith.json", "gregorys_declaration_of_faith.json"],
  },
  westminster: {
    title: "Westminster Standards",
    files: ["westminster_confession_of_faith.json", "westminster_larger_catechism.json", "westminster_shorter_catechism.json"],
  },
  "three-forms": {
    title: "Three Forms of Unity",
    files: ["belgic_confession_of_faith.json", "heidelberg_catechism.json", "canons_of_dort.json"],
  },
  "baptist-standards": {
    title: "Baptist standards",
    files: ["london_baptist_1689.json", "1695_baptist_catechism.json", "keachs_catechism.json", "abstract_of_principles.json"],
  },
  "reformation-confessions": {
    title: "Reformation confessions",
    files: ["scots_confession.json", "second_helvetic_confession.json", "first_helvetic_confession.json", "first_confession_of_basel.json", "french_confession_of_faith.json", "tetrapolitan_confession.json", "ten_theses_of_berne.json", "consensus_tigurinus.json", "zwinglis_67_articles.json", "zwinglis_fidei_ratio.json", "waldensian_confession.json"],
  },
};

const STEP_LEXICON: Record<string, { title: string; lang: string; files: string[] }> = {
  tbesg: {
    title: "STEP brief Greek lexicon",
    lang: "greek",
    files: [`${STEP}/Lexicons/TBESG%20-%20Translators%20Brief%20lexicon%20of%20Extended%20Strongs%20for%20Greek%20-%20STEPBible.org%20CC%20BY.txt`],
  },
  tbesh: {
    title: "STEP brief Hebrew lexicon",
    lang: "hebrew",
    files: [`${STEP}/Lexicons/TBESH%20-%20Translators%20Brief%20lexicon%20of%20Extended%20Strongs%20for%20Hebrew%20-%20STEPBible.org%20CC%20BY.txt`],
  },
  lsj: {
    title: "STEP formatted LSJ",
    lang: "greek",
    files: [
      `${STEP}/Lexicons/TFLSJ%20%200-5624%20-%20Translators%20Formatted%20full%20LSJ%20Bible%20lexicon%20-%20STEPBible.org%20CC%20BY.txt`,
      `${STEP}/Lexicons/TFLSJ%20extra%20-%20Translators%20Formatted%20full%20LSJ%20Bible%20lexicon%20-%20STEPBible.org%20CC%20BY.txt`,
    ],
  },
};

const STEP_LINE: Record<string, { title: string; files: string[] }> = {
  tagnt: {
    title: "Greek New Testament interlinear",
    files: [
      `${STEP}/Translators%20Amalgamated%20OT%2BNT/TAGNT%20Mat-Jhn%20-%20Translators%20Amalgamated%20Greek%20NT%20-%20STEPBible.org%20CC-BY.txt`,
      `${STEP}/Translators%20Amalgamated%20OT%2BNT/TAGNT%20Act-Rev%20-%20Translators%20Amalgamated%20Greek%20NT%20-%20STEPBible.org%20CC-BY.txt`,
    ],
  },
  tahot: {
    title: "Hebrew Old Testament interlinear",
    files: [
      `${STEP}/Translators%20Amalgamated%20OT%2BNT/TAHOT%20Gen-Deu%20-%20Translators%20Amalgamated%20Hebrew%20OT%20-%20STEPBible.org%20CC%20BY.txt`,
      `${STEP}/Translators%20Amalgamated%20OT%2BNT/TAHOT%20Jos-Est%20-%20Translators%20Amalgamated%20Hebrew%20OT%20-%20STEPBible.org%20CC%20BY.txt`,
      `${STEP}/Translators%20Amalgamated%20OT%2BNT/TAHOT%20Job-Sng%20-%20Translators%20Amalgamated%20Hebrew%20OT%20-%20STEPBible.org%20CC%20BY.txt`,
      `${STEP}/Translators%20Amalgamated%20OT%2BNT/TAHOT%20Isa-Mal%20-%20Translators%20Amalgamated%20Hebrew%20OT%20-%20STEPBible.org%20CC%20BY.txt`,
    ],
  },
};

const STEP_LICENSE = "CC BY 4.0. Tyndale House, Cambridge, and STEP Bible (https://www.stepbible.org/). Downloaded from STEPBible-Data for local study.";

const SBL_BOOKS: [string, string][] = [
  ["Matt.txt", "mat"], ["Mark.txt", "mrk"], ["Luke.txt", "luk"], ["John.txt", "jhn"], ["Acts.txt", "act"],
  ["Rom.txt", "rom"], ["1Cor.txt", "1co"], ["2Cor.txt", "2co"], ["Gal.txt", "gal"], ["Eph.txt", "eph"],
  ["Phil.txt", "php"], ["Col.txt", "col"], ["1Thess.txt", "1th"], ["2Thess.txt", "2th"], ["1Tim.txt", "1ti"],
  ["2Tim.txt", "2ti"], ["Titus.txt", "tit"], ["Phlm.txt", "phm"], ["Heb.txt", "heb"], ["Jas.txt", "jas"],
  ["1Pet.txt", "1pe"], ["2Pet.txt", "2pe"], ["1John.txt", "1jn"], ["2John.txt", "2jn"], ["3John.txt", "3jn"],
  ["Jude.txt", "jud"], ["Rev.txt", "rev"],
];

export async function acquireResource(id: string, progress?: Progress): Promise<unknown> {
  if (BIBLES[id]) return fetchHelloBible(id, progress);
  if (NOTES[id]) return fetchHelloCommentary(id, progress);
  if (id === "sblgnt") return fetchSbl(progress);
  if (CREED_PACKS[id]) return fetchCreeds(id, progress);
  if (STEP_LEXICON[id]) return fetchLexicon(id, progress);
  if (STEP_LINE[id]) return fetchInterlinear(id, progress);
  throw new Error("This resource cannot be downloaded.");
}

async function fetchHelloBible(id: string, progress?: Progress): Promise<BibleDoc> {
  const meta = BIBLES[id];
  progress?.(`Downloading ${meta.name}…`);
  const data = await getJson(`${HELLO}/${meta.hello}/complete.simple.json`);
  progress?.("Saving the text on this device…");
  const doc = helloaoToBible(data, { id, ...meta });
  if (!doc.books.length) throw new Error("This edition did not include a readable text.");
  return doc;
}

async function fetchHelloCommentary(id: string, progress?: Progress): Promise<CommentaryDoc> {
  const meta = NOTES[id];
  progress?.(`Downloading ${meta.title}…`);
  const data = await getJson(`${HELLO}/c/${meta.hello}/complete.simple.json`);
  progress?.("Saving the commentary on this device…");
  return helloaoToCommentary(data, meta.title, `${meta.license}. Source: https://bible.helloao.org/`);
}

async function fetchSbl(progress?: Progress): Promise<BibleDoc> {
  const books: BibleDoc["books"] = [];
  for (const [file, bookId] of SBL_BOOKS) {
    progress?.(`Downloading SBL Greek New Testament (${file.replace(".txt", "")})…`);
    const text = await getText(`${SBL}/${file}`);
    books.push({ id: bookId, chapters: sblChapters(text) });
  }
  return {
    id: "sblgnt",
    name: "SBL Greek New Testament",
    abbr: "SBLGNT",
    year: "2010",
    license: "CC BY 4.0. Society of Biblical Literature. https://sblgnt.com/",
    source: SBL,
    books,
  };
}

async function fetchCreeds(id: string, progress?: Progress): Promise<SermonsDoc> {
  const pack = CREED_PACKS[id];
  const items: SermonsDoc["items"] = [];
  for (const file of pack.files) {
    progress?.(`Downloading ${file.replace(/\.json$/, "").replaceAll("_", " ")}…`);
    const data = await getJson(`${CREED}/${file}`);
    const item = creedToItem(file, data);
    if (item) items.push(item);
  }
  if (!items.length) throw new Error("None of these documents were marked public domain.");
  return {
    title: pack.title,
    license: "Public-domain texts from https://github.com/NonlinearFruit/Creeds.json. Copyrighted modern translations in that collection are not downloaded.",
    items,
  };
}

async function fetchLexicon(id: string, progress?: Progress): Promise<LexiconDoc> {
  const meta = STEP_LEXICON[id];
  const entries = [];
  for (const url of meta.files) {
    progress?.(`Downloading ${meta.title}…`);
    entries.push(...parseLexicon(await getText(url), meta.lang));
  }
  return { title: meta.title, license: STEP_LICENSE, entries };
}

async function fetchInterlinear(id: string, progress?: Progress): Promise<InterlinearDoc> {
  const meta = STEP_LINE[id];
  const verses: InterlinearDoc["verses"] = {};
  for (const url of meta.files) {
    progress?.(`Downloading ${meta.title}…`);
    Object.assign(verses, parseStepText(await getText(url)));
  }
  return {
    title: meta.title,
    license: STEP_LICENSE,
    note: "Word order follows the Greek or Hebrew. Glosses are from STEP Bible (CC BY 4.0). The line follows the open Bible passage.",
    passages: [],
    verses,
  };
}

async function getJson(url: string): Promise<unknown> {
  const response = await fetch(url);
  if (!response.ok) throw new Error("The download did not complete. Check the connection and try again.");
  return response.json();
}

async function getText(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error("The download did not complete. Check the connection and try again.");
  return response.text();
}

type VerseNode = { type?: string; number?: number; text?: string; content?: unknown; footnotes?: unknown };

export function helloaoToBible(data: unknown, meta: { id: string; name: string; abbr: string; year: string; license: string; source: string }): BibleDoc {
  const books = asBooks(data);
  const notes: Record<string, string> = {};
  const out: BibleDoc["books"] = [];
  for (const book of books) {
    const id = OSIS[String(book.id ?? "").toUpperCase()];
    if (!id || !Array.isArray(book.chapters)) continue;
    const chapters: string[][] = [];
    for (const wrap of book.chapters) {
      const chapter = (isRecord(wrap) && isRecord(wrap.chapter) ? wrap.chapter : wrap) as Record<string, unknown>;
      const number = Number(chapter.number ?? chapters.length + 1);
      const verses: string[] = [];
      for (const node of asList(chapter.content)) {
        if (!isRecord(node) || node.type !== "verse") continue;
        const verseNo = Number(node.number ?? verses.length + 1);
        while (verses.length < verseNo - 1) verses.push("");
        verses[verseNo - 1] = versePlain(node);
        const foot = footnotePlain(node.footnotes);
        if (foot) notes[`${id}.${number}.${verseNo}`] = foot;
      }
      chapters[number - 1] = verses;
    }
    out.push({ id, chapters: chapters.map((chapter) => chapter ?? []) });
  }
  return { ...meta, notes: Object.keys(notes).length ? notes : undefined, books: out };
}

export function helloaoToCommentary(data: unknown, title: string, license: string): CommentaryDoc {
  const books = asBooks(data);
  return {
    title,
    license,
    books: books.flatMap((book) => {
      const id = OSIS[String(book.id ?? "").toUpperCase()];
      if (!id) return [];
      const chapters = asList(book.chapters).flatMap((wrap) => {
        const chapter = (isRecord(wrap) && isRecord(wrap.chapter) ? wrap.chapter : wrap) as Record<string, unknown>;
        const n = Number(chapter.number);
        if (!n) return [];
        const verses = asList(chapter.content).flatMap((node) => {
          if (!isRecord(node) || node.type !== "verse") return [];
          const note = versePlain(node).trim();
          const v = Number(node.number);
          return note && v ? [{ v, note }] : [];
        });
        return [{ n, heading: "", overview: String(chapter.introduction ?? "").trim(), verses }];
      });
      return [{ id, intro: String(book.introduction ?? "").trim(), chapters }];
    }),
  };
}

export function sblChapters(text: string): string[][] {
  const chapters: string[][] = [];
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^[1-3A-Za-z]+\s+(\d+):(\d+)\t(.+)$/);
    if (!match) continue;
    const chapter = Number(match[1]);
    const verse = Number(match[2]);
    const bucket = (chapters[chapter - 1] ??= []);
    while (bucket.length < verse - 1) bucket.push("");
    bucket[verse - 1] = match[3].trim();
  }
  return chapters;
}

export function parseStepText(text: string): Record<string, InterlinearWord[]> {
  const verses: Record<string, InterlinearWord[]> = {};
  for (const line of text.split(/\r?\n/)) {
    if (!line.includes("\t")) continue;
    const cols = line.split("\t");
    const ref = cols[0] ?? "";
    const match = ref.match(/^([1-3A-Za-z]+)\.(\d+)\.(\d+)#/);
    if (!match) continue;
    const code = ref.split("=")[1] ?? "";
    if (code && !/[NL]/i.test(code)) continue;
    const bookId = STEP_BOOK[match[1]];
    if (!bookId) continue;
    const key = `${bookId}.${Number(match[2])}.${Number(match[3])}`;
    const surface = cols[1] ?? "";
    const word = surface.replace(/\s*\([^)]*\)\s*$/, "").replace(/[¶]/g, "").replace(/\//g, "").trim();
    const translit = (surface.match(/\(([^)]+)\)/)?.[1] ?? cols[2] ?? "").replace(/\//g, "").trim();
    const gloss = (cols[3] && /[A-Za-z]/.test(cols[3]) && !/^[HG]\d/i.test(cols[3]) ? cols[3] : cols[2] ?? "").replace(/\//g, " ").replace(/[¶]/g, "").trim();
    const strongField = cols.find((col) => /[HG]\d{3,}/i.test(col)) ?? "";
    const strong = lexicalStrong(strongField);
    if (!word) continue;
    (verses[key] ??= []).push({ w: word, t: translit, g: gloss, s: strong });
  }
  return verses;
}

export function parseLexicon(text: string, lang: string): LexiconDoc["entries"] {
  const entries: LexiconDoc["entries"] = [];
  const seen = new Set<string>();
  for (const line of text.split(/\r?\n/)) {
    if (!/^[HG]\d/.test(line)) continue;
    const cols = line.split("\t");
    if (cols.length < 8) continue;
    const id = normStrong(cols[2] || cols[0]);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    entries.push({
      id,
      lang,
      lemma: stripTags(cols[3] ?? ""),
      translit: stripTags(cols[4] ?? ""),
      pos: stripTags(cols[5] ?? ""),
      gloss: stripTags(cols[6] ?? ""),
      def: htmlToPlain(cols.slice(7).join("\t")),
    });
  }
  return entries;
}

export function creedToItem(file: string, data: unknown): SermonsDoc["items"][number] | null {
  if (!isRecord(data) || !isRecord(data.Metadata)) return null;
  const attribution = String(data.Metadata.SourceAttribution ?? "");
  if (!/public domain/i.test(attribution)) return null;
  const title = String(data.Metadata.Title ?? file);
  const year = String(data.Metadata.Year ?? "");
  return { id: file.replace(/\.json$/, ""), title, passage: year, body: standardsBody(data.Data) };
}

export function standardsBody(data: unknown): string {
  if (isRecord(data) && typeof data.Content === "string") return data.Content.trim();
  if (!Array.isArray(data)) return "";
  return data.map((item) => {
    if (!isRecord(item)) return "";
    if (typeof item.Question === "string") {
      const proofs = proofLine(item.Proofs);
      return `### ${item.Number}. ${item.Question}\n\n${item.Answer ?? ""}${proofs}`;
    }
    const heading = `## ${item.Chapter ?? ""}${item.Title ? `. ${item.Title}` : ""}`.trim();
    const sections = asList(item.Sections).map((section) => {
      if (!isRecord(section)) return "";
      const content = String(section.Content ?? "").trim();
      return content;
    }).filter(Boolean);
    return [heading, ...sections].join("\n\n");
  }).filter(Boolean).join("\n\n");
}

export function normStrong(raw: string): string {
  const match = raw.toUpperCase().match(/([GH])0*(\d+)([A-Z]*)/);
  if (!match) return "";
  return `${match[1]}${match[2]}${match[3]}`;
}

export function lexicalStrong(field: string): string {
  const parts = field.toUpperCase().match(/[GH]0*\d+[A-Z]*/g) ?? [];
  const lexical = [...parts].reverse().find((part) => !/^[GH]9/.test(normStrong(part))) ?? parts.at(-1) ?? "";
  return normStrong(lexical);
}

export function htmlToPlain(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&/g, "&")
    .replace(/</g, "<")
    .replace(/>/g, ">")
    .replace(/__(\d+)\./g, "$1.")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function stripTags(value: string): string {
  return htmlToPlain(value).replace(/\s+/g, " ").trim();
}

function proofLine(proofs: unknown): string {
  if (!Array.isArray(proofs) || !proofs.length) return "";
  const text = proofs.map((item) => (typeof item === "string" ? item : isRecord(item) ? String(item.Reference ?? item.Content ?? "") : "")).filter(Boolean).join("; ");
  return text ? `\n\n${text}` : "";
}

function versePlain(node: VerseNode | Record<string, unknown>): string {
  if (typeof node.text === "string") return node.text;
  return asList(node.content).map((part) => (typeof part === "string" ? part : isRecord(part) ? String(part.text ?? "") : "")).join(" ").replace(/\s+/g, " ").trim();
}

function footnotePlain(value: unknown): string {
  if (!Array.isArray(value)) return "";
  return value.map((item) => {
    if (typeof item === "string") return item;
    if (!isRecord(item)) return "";
    return String(item.text ?? item.note ?? item.content ?? "");
  }).filter(Boolean).join(" ").trim();
}

function asBooks(data: unknown): Record<string, unknown>[] {
  if (!isRecord(data) || !Array.isArray(data.books)) return [];
  return data.books.filter(isRecord);
}

function asList(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
