import { BOOKS, bookById, chapterCount } from "@/lib/bible/canon";

export type ScriptureRef = {
  bookId: string;
  chapter: number;
  verse?: number;
  verseEnd?: number;
};

const ALIAS_TO_ID = new Map<string, string>();
for (const book of BOOKS) {
  for (const alias of book.aliases) ALIAS_TO_ID.set(alias.toLowerCase(), book.id);
}

const aliasSource = BOOKS.flatMap((book) => book.aliases)
  .sort((a, b) => b.length - a.length)
  .map((alias) => alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+"))
  .join("|");

const REF_RE = new RegExp(
  `\\b(${aliasSource})\\.?\\s+(\\d{1,3})(?:\\s*[:.]\\s*(\\d{1,3})(?:\\s*[-\u2013\u2014]\\s*(\\d{1,3}))?)?`,
  "gi",
);

function cleanAlias(raw: string): string {
  return raw.toLowerCase().replace(/\./g, "").replace(/\s+/g, " ").trim();
}

export function parseScriptureRef(raw: string): ScriptureRef | null {
  const match = new RegExp(REF_RE.source, "i").exec(raw.trim());
  if (!match) return null;
  if (match.index !== 0 || match[0].length !== raw.trim().length) return null;
  return refFromMatch(match);
}

function refFromMatch(match: RegExpExecArray): ScriptureRef | null {
  const bookId = ALIAS_TO_ID.get(cleanAlias(match[1] ?? ""));
  if (!bookId) return null;
  const chapter = Number(match[2]);
  if (!chapter || chapter > chapterCount(bookId)) return null;
  let verse = match[3] ? Number(match[3]) : undefined;
  let verseEnd = match[4] ? Number(match[4]) : undefined;
  if (verse !== undefined && (verse < 1 || verse > 200)) return null;
  if (verse !== undefined && verseEnd !== undefined && verseEnd < verse) {
    const start = verseEnd;
    verseEnd = verse;
    verse = start;
  }
  if (verseEnd === verse) verseEnd = undefined;
  return { bookId, chapter, verse, verseEnd };
}

export type TextPart =
  | { type: "text"; text: string }
  | { type: "ref"; text: string; ref: ScriptureRef };

export function splitScriptureLinks(input: string): TextPart[] {
  const parts: TextPart[] = [];
  const re = new RegExp(REF_RE.source, "gi");
  let last = 0;
  for (const match of input.matchAll(re)) {
    const index = match.index ?? 0;
    const ref = refFromMatch(match);
    if (!ref) continue;
    if (index > last) parts.push({ type: "text", text: input.slice(last, index) });
    parts.push({ type: "ref", text: match[0], ref });
    last = index + match[0].length;
  }
  if (last < input.length) parts.push({ type: "text", text: input.slice(last) });
  if (!parts.length) parts.push({ type: "text", text: input });
  return parts;
}

export function formatRef(ref: ScriptureRef, style: "long" | "short" = "long"): string {
  const book = bookById(ref.bookId);
  const name = style === "short" ? (book?.short ?? ref.bookId) : (book?.name ?? ref.bookId);
  if (!ref.verse) return `${name} ${ref.chapter}`;
  if (ref.verseEnd && ref.verseEnd !== ref.verse) {
    return `${name} ${ref.chapter}:${ref.verse}\u2013${ref.verseEnd}`;
  }
  return `${name} ${ref.chapter}:${ref.verse}`;
}

export function parseStoredRef(key: string): ScriptureRef | null {
  const match = /^([1-3]?[a-z]+)\.(\d+)\.(\d+)$/.exec(key);
  if (!match) return null;
  const bookId = match[1] ?? "";
  if (!bookById(bookId)) return null;
  const chapter = Number(match[2]);
  const verse = Number(match[3]);
  if (!chapter || chapter > chapterCount(bookId) || verse < 1) return null;
  return { bookId, chapter, verse };
}

export function storedRef(ref: ScriptureRef): string {
  if (!ref.verse) return `${ref.bookId}.${ref.chapter}`;
  return `${ref.bookId}.${ref.chapter}.${ref.verse}`;
}
