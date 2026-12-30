/**
 * Build compact public-domain Bible texts and a trimmed cross-reference index.
 * Sources:
 *   KJV, ASV, WEB — https://github.com/thiagobodruk/bible (public-domain editions)
 *   Cross-references — https://www.openbible.info/labs/cross-references/ (CC BY)
 *
 * Run from /workspace: node scripts/prepare-library.mjs
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { execSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = process.env.BIBLE_SRC || "/tmp/bible-src";
const OUT = join(ROOT, "public/library");

/** thiagobodruk abbrev → Scriptorium book id, in Protestant canon order. */
const ABBREV = {
  gn: "gen",
  ex: "exo",
  lv: "lev",
  nm: "num",
  dt: "deu",
  js: "jos",
  jz: "jdg",
  rt: "rut",
  "1sm": "1sa",
  "2sm": "2sa",
  "1rs": "1ki",
  "2rs": "2ki",
  "1cr": "1ch",
  "2cr": "2ch",
  ed: "ezr",
  ne: "neh",
  et: "est",
  jó: "job",
  jo: "job",
  sl: "psa",
  pv: "pro",
  ec: "ecc",
  ct: "sng",
  is: "isa",
  jr: "jer",
  lm: "lam",
  ez: "ezk",
  dn: "dan",
  os: "hos",
  jl: "jol",
  am: "amo",
  ob: "oba",
  jn: "jon",
  mq: "mic",
  na: "nam",
  hc: "hab",
  sf: "zep",
  ag: "hag",
  zc: "zec",
  ml: "mal",
  mt: "mat",
  mc: "mrk",
  lc: "luk",
  jo2: "jhn",
  atos: "act",
  rm: "rom",
  "1co": "1co",
  "2co": "2co",
  gl: "gal",
  ef: "eph",
  fp: "php",
  cl: "col",
  "1ts": "1th",
  "2ts": "2th",
  "1tm": "1ti",
  "2tm": "2ti",
  tt: "tit",
  fm: "phm",
  hb: "heb",
  tg: "jas",
  "1pe": "1pe",
  "2pe": "2pe",
  "1jo": "1jn",
  "2jo": "2jn",
  "3jo": "3jn",
  jd: "jud",
  ap: "rev",
};

const VERSIONS = [
  {
    file: "en_kjv.json",
    id: "kjv",
    name: "King James Version",
    abbr: "KJV",
    year: "1769",
    license: "Public domain",
  },
  {
    file: "en_asv.json",
    id: "asv",
    name: "American Standard Version",
    abbr: "ASV",
    year: "1901",
    license: "Public domain",
  },
  {
    file: "en_web.json",
    id: "web",
    name: "World English Bible",
    abbr: "WEB",
    year: "2020s edition of a public-domain text",
    license: "Public domain",
  },
];

const OSIS = {
  Gen: "gen",
  Exod: "exo",
  Exo: "exo",
  Lev: "lev",
  Num: "num",
  Deut: "deu",
  Josh: "jos",
  Judg: "jdg",
  Ruth: "rut",
  "1Sam": "1sa",
  "2Sam": "2sa",
  "1Kgs": "1ki",
  "2Kgs": "2ki",
  "1Chr": "1ch",
  "2Chr": "2ch",
  Ezra: "ezr",
  Neh: "neh",
  Esth: "est",
  Job: "job",
  Ps: "psa",
  Prov: "pro",
  Eccl: "ecc",
  Song: "sng",
  Isa: "isa",
  Jer: "jer",
  Lam: "lam",
  Ezek: "ezk",
  Dan: "dan",
  Hos: "hos",
  Joel: "jol",
  Amos: "amo",
  Obad: "oba",
  Jonah: "jon",
  Mic: "mic",
  Nah: "nam",
  Hab: "hab",
  Zeph: "zep",
  Hag: "hag",
  Zech: "zec",
  Mal: "mal",
  Matt: "mat",
  Mark: "mrk",
  Luke: "luk",
  John: "jhn",
  Acts: "act",
  Rom: "rom",
  "1Cor": "1co",
  "2Cor": "2co",
  Gal: "gal",
  Eph: "eph",
  Phil: "php",
  Col: "col",
  "1Thess": "1th",
  "2Thess": "2th",
  "1Tim": "1ti",
  "2Tim": "2ti",
  Titus: "tit",
  Phlm: "phm",
  Heb: "heb",
  Jas: "jas",
  "1Pet": "1pe",
  "2Pet": "2pe",
  "1John": "1jn",
  "2John": "2jn",
  "3John": "3jn",
  Jude: "jud",
  Rev: "rev",
};

function ensureSources() {
  mkdirSync(SRC, { recursive: true });
  const need = [
    ["en_kjv.json", "https://raw.githubusercontent.com/thiagobodruk/bible/master/json/en_kjv.json"],
    ["en_asv.json", "https://raw.githubusercontent.com/thiagobodruk/bible/master/json/en_asv.json"],
    ["en_web.json", "https://raw.githubusercontent.com/thiagobodruk/bible/master/json/en_web.json"],
  ];
  for (const [file, url] of need) {
    const path = join(SRC, file);
    if (!existsSync(path)) {
      console.log("fetch", file);
      execSync(`curl -fsSL -o ${path} ${url}`, { stdio: "inherit" });
    }
  }
  const zip = "/tmp/openbible-xrefs.zip";
  if (!existsSync(zip)) {
    execSync(`curl -fsSL -o ${zip} https://a.openbible.info/data/cross-references.zip`, {
      stdio: "inherit",
    });
  }
  if (!existsSync("/tmp/cross_references.txt")) {
    execSync(`unzip -o ${zip} -d /tmp`, { stdio: "inherit" });
  }
}

function convertBible(meta) {
  const raw = JSON.parse(readFileSync(join(SRC, meta.file), "utf8"));
  const books = raw.map((book) => {
    const abbr = book.abbrev === "jo" && book.name === "John" ? "jo2" : book.abbrev;
    const id = ABBREV[abbr];
    if (!id) throw new Error(`Unmapped abbrev ${book.abbrev} (${book.name})`);
    return {
      id,
      chapters: book.chapters.map((ch) => ch.map((v) => String(v).replace(/\s+/g, " ").trim())),
    };
  });
  return {
    id: meta.id,
    name: meta.name,
    abbr: meta.abbr,
    year: meta.year,
    license: meta.license,
    source: "https://github.com/thiagobodruk/bible",
    books,
  };
}

function parseOsisVerse(token) {
  const m = /^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)/.exec(token.trim());
  if (!m) return null;
  const id = OSIS[m[1]];
  if (!id) return null;
  return `${id}.${Number(m[2])}.${Number(m[3])}`;
}

function buildXrefs() {
  const text = readFileSync("/tmp/cross_references.txt", "utf8");
  const lines = text.split(/\n/);
  /** @type {Map<string, {to: string, votes: number}[]>} */
  const buckets = new Map();
  const unknown = new Set();
  let kept = 0;
  for (const line of lines) {
    if (!line || line.startsWith("From")) continue;
    const parts = line.split("\t");
    if (parts.length < 3) continue;
    const from = parseOsisVerse(parts[0]);
    const to = parseOsisVerse(parts[1]);
    const votes = Number(parts[2]);
    if (!from) {
      const book = parts[0].split(".")[0];
      if (book) unknown.add(book);
      continue;
    }
    if (!to || to === from || !Number.isFinite(votes)) continue;
    let list = buckets.get(from);
    if (!list) {
      list = [];
      buckets.set(from, list);
    }
    list.push({ to, votes });
    kept++;
  }
  const map = {};
  for (const [from, list] of buckets) {
    list.sort((a, b) => b.votes - a.votes);
    const seen = new Set();
    const top = [];
    for (const item of list) {
      if (seen.has(item.to)) continue;
      seen.add(item.to);
      top.push(item.to);
      if (top.length === 4) break;
    }
    if (top.length) map[from] = top;
  }
  if (unknown.size) console.log("unknown osis books", [...unknown].slice(0, 30));
  console.log("xref pairs considered", kept, "verses with refs", Object.keys(map).length);
  return {
    title: "Cross-references",
    license: "CC BY",
    attribution:
      "Cross-references from OpenBible.info (CC BY), drawn largely from the public-domain Treasury of Scripture Knowledge.",
    url: "https://www.openbible.info/labs/cross-references/",
    map,
  };
}

function libraryReady() {
  return (
    existsSync(join(OUT, "xrefs.json")) &&
    VERSIONS.every((meta) => existsSync(join(OUT, "bibles", `${meta.id}.json`)))
  );
}

if (libraryReady()) {
  console.log("library already present");
  process.exit(0);
}

ensureSources();
mkdirSync(join(OUT, "bibles"), { recursive: true });

const counts = {};
for (const meta of VERSIONS) {
  const bible = convertBible(meta);
  const signature = bible.books.map((b) => `${b.id}:${b.chapters.length}`).join(",");
  counts[meta.id] = signature;
  const path = join(OUT, "bibles", `${meta.id}.json`);
  writeFileSync(path, JSON.stringify(bible));
  console.log(meta.id, "books", bible.books.length, "bytes", readFileSync(path).length);
}
if (counts.kjv !== counts.asv || counts.kjv !== counts.web) {
  console.warn("Chapter signatures differ between versions");
  const a = counts.kjv.split(",");
  const b = counts.asv.split(",");
  a.forEach((item, i) => {
    if (item !== b[i] || item !== counts.web.split(",")[i]) {
      console.warn(" mismatch", item, b[i], counts.web.split(",")[i]);
    }
  });
}

const xrefs = buildXrefs();
const xrefPath = join(OUT, "xrefs.json");
mkdirSync(dirname(xrefPath), { recursive: true });
writeFileSync(xrefPath, JSON.stringify(xrefs));
console.log("xrefs bytes", readFileSync(xrefPath).length);
