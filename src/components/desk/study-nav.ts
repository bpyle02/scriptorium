import { BOOKS, bookById } from "@/lib/bible/canon";
import { formatRef, parseScriptureRef } from "@/lib/bible/refs";
import type { CommentaryDoc, InterlinearDoc, SermonsDoc } from "@/lib/library/docs";

export type PickerVerse = { id: string; label: string };
export type PickerChapter = { id: string; label: string; verses: PickerVerse[] };
export type PickerBook = { id: string; label: string; chapters: PickerChapter[] };
export type SearchHit = { id: string; label: string; detail?: string };

const BOOK_ORDER = new Map(BOOKS.map((book, index) => [book.id, index]));

export function commentaryBooks(doc: CommentaryDoc): PickerBook[] {
  return doc.books.map((book) => {
    const name = bookById(book.id)?.name ?? book.id;
    const chapters: PickerChapter[] = [];
    if (book.intro.trim()) chapters.push({ id: `${book.id}:0:0`, label: "Introduction", verses: [] });
    for (const chapter of book.chapters) {
      const verses = chapter.verses.map((verse) => ({
        id: `${book.id}:${chapter.n}:${verse.v}`,
        label: String(verse.v),
      }));
      chapters.push({ id: `${book.id}:${chapter.n}:0`, label: String(chapter.n), verses });
    }
    return { id: book.id, label: name, chapters };
  });
}

export function searchCommentary(doc: CommentaryDoc, query: string): SearchHit[] {
  const needle = query.trim().toLowerCase();
  if (needle.length < 2) return [];
  const ref = parseScriptureRef(query.trim());
  const hits: SearchHit[] = [];
  const push = (id: string, label: string, text: string) => {
    if (hits.length >= 30 || hits.some((hit) => hit.id === id)) return;
    const at = text.toLowerCase().indexOf(needle);
    hits.push({ id, label, detail: at >= 0 ? snippet(text, at) : undefined });
  };
  for (const book of doc.books) {
    const name = bookById(book.id)?.name ?? book.id;
    const introId = `${book.id}:0:0`;
    if ((ref?.bookId === book.id && !ref.chapter) || book.intro.toLowerCase().includes(needle)) {
      push(introId, `${name} · introduction`, book.intro);
    }
    for (const chapter of book.chapters) {
      const chapterId = `${book.id}:${chapter.n}:0`;
      const chapterText = `${chapter.heading} ${chapter.overview}`;
      const refHere = ref?.bookId === book.id && ref.chapter === chapter.n;
      if (refHere || chapterText.toLowerCase().includes(needle)) push(chapterId, `${name} ${chapter.n}`, chapterText);
      for (const verse of chapter.verses) {
        const refVerse = ref?.bookId === book.id && ref.chapter === chapter.n && ref.verse === verse.v;
        if (refVerse || verse.note.toLowerCase().includes(needle)) {
          push(`${book.id}:${chapter.n}:${verse.v}`, formatRef({ bookId: book.id, chapter: chapter.n, verse: verse.v }, "short"), verse.note);
        }
        if (hits.length >= 30) return hits;
      }
    }
  }
  return hits;
}

export function interlinearBooks(doc: InterlinearDoc): PickerBook[] {
  const byBook = new Map<string, Map<number, number[]>>();
  for (const key of Object.keys(doc.verses)) {
    const [bookId, chapterRaw, verseRaw] = key.split(".");
    const chapter = Number(chapterRaw);
    const verse = Number(verseRaw);
    if (!bookId || !chapter || !verse) continue;
    const chapters = byBook.get(bookId) ?? new Map<number, number[]>();
    const verses = chapters.get(chapter) ?? [];
    verses.push(verse);
    chapters.set(chapter, verses);
    byBook.set(bookId, chapters);
  }
  return [...byBook.entries()]
    .sort((a, b) => (BOOK_ORDER.get(a[0]) ?? 999) - (BOOK_ORDER.get(b[0]) ?? 999))
    .map(([bookId, chapters]) => ({
      id: bookId,
      label: bookById(bookId)?.name ?? bookId,
      chapters: [...chapters.entries()]
        .sort((a, b) => a[0] - b[0])
        .map(([chapter, verses]) => ({
          id: `${bookId}.${chapter}`,
          label: String(chapter),
          verses: verses.sort((a, b) => a - b).map((verse) => ({ id: `${bookId}.${chapter}.${verse}`, label: String(verse) })),
        })),
    }));
}

export function searchInterlinear(doc: InterlinearDoc, query: string): SearchHit[] {
  const trimmed = query.trim();
  const needle = trimmed.toLowerCase();
  if (needle.length < 2) return [];
  const ref = parseScriptureRef(trimmed);
  if (ref?.chapter) {
    const prefix = `${ref.bookId}.${ref.chapter}.`;
    if (ref.verse && doc.verses[`${prefix}${ref.verse}`]) return [{ id: `${prefix}${ref.verse}`, label: formatRef(ref) }];
    if (!ref.verse) {
      const first = Object.keys(doc.verses).find((key) => key.startsWith(prefix));
      if (first) return [{ id: first, label: formatRef({ bookId: ref.bookId, chapter: ref.chapter, verse: Number(first.split(".")[2]) }) }];
    }
  }
  const hits: SearchHit[] = [];
  for (const [id, words] of Object.entries(doc.verses)) {
    for (const word of words) {
      const blob = `${word.w} ${word.t} ${word.g} ${word.s}`.toLowerCase();
      if (!blob.includes(needle)) continue;
      hits.push({ id, label: formatStored(id), detail: words.map((item) => item.g).filter(Boolean).slice(0, 8).join(" ") });
      break;
    }
    if (hits.length >= 25) break;
  }
  return hits;
}

export function resolvePickerId(books: PickerBook[], id: string): string {
  for (const book of books) {
    if (book.id === id) return book.chapters[0]?.verses[0]?.id ?? book.chapters[0]?.id ?? id;
    for (const chapter of book.chapters) {
      if (chapter.id === id) return chapter.verses[0]?.id ?? chapter.id;
    }
  }
  return id;
}

export function documentBooks(doc: SermonsDoc): { books: PickerBook[]; bodies: Map<string, string> } {
  const bodies = new Map<string, string>();
  const books = doc.items.map((item) => {
    const sections = splitHierarchy(item.body, item.title);
    const chapters = sections.map((section, index) => {
      const chapterId = `${item.id}::${index}`;
      bodies.set(chapterId, withHeading("##", section.label, section.body));
      const verses = section.children.map((child, childIndex) => {
        const id = `${chapterId}::${childIndex}`;
        bodies.set(id, withHeading("###", child.label, child.body));
        return { id, label: child.label };
      });
      return { id: chapterId, label: section.label, verses };
    });
    if (!chapters.length) {
      const id = `${item.id}::0`;
      bodies.set(id, withHeading("#", item.title, item.body));
      chapters.push({ id, label: item.title, verses: [] });
    }
    return { id: item.id, label: item.title, chapters };
  });
  return { books, bodies };
}

export function searchDocuments(bodies: Map<string, string>, books: PickerBook[], query: string): SearchHit[] {
  const needle = query.trim().toLowerCase();
  if (needle.length < 2) return [];
  const labels = new Map<string, string>();
  for (const book of books) {
    for (const chapter of book.chapters) {
      labels.set(chapter.id, `${book.label} · ${chapter.label}`);
      for (const verse of chapter.verses) labels.set(verse.id, `${book.label} · ${chapter.label} · ${verse.label}`);
    }
  }
  const hits: SearchHit[] = [];
  for (const [id, body] of bodies) {
    const label = labels.get(id) ?? id;
    if (!`${label} ${body}`.toLowerCase().includes(needle)) continue;
    const at = body.toLowerCase().indexOf(needle);
    hits.push({ id, label, detail: at >= 0 ? snippet(body, at) : undefined });
    if (hits.length >= 30) break;
  }
  return hits;
}

function withHeading(mark: string, label: string, body: string): string {
  if (body.startsWith("#")) return body;
  return `${mark} ${label}\n\n${body}`.trim();
}

function snippet(text: string, at: number): string {
  const start = Math.max(0, at - 28);
  const raw = text.slice(start, at + 90).replace(/\s+/g, " ").trim();
  return `${start > 0 ? "…" : ""}${raw}`;
}

function formatStored(key: string): string {
  const parts = key.split(".");
  const bookId = parts[0] ?? "";
  const chapter = Number(parts[1]);
  const verse = Number(parts[2]);
  if (!bookById(bookId) || !chapter || !verse) return key;
  return formatRef({ bookId, chapter, verse });
}

type Slice = { label: string; body: string; children: { label: string; body: string }[] };

function splitHierarchy(body: string, title: string): Slice[] {
  const sections: { label: string; lines: string[]; children: { label: string; lines: string[] }[] }[] = [];
  let index = -1;
  let childIndex = -1;
  const start = (label: string, line: string) => {
    sections.push({ label, lines: line ? [line] : [], children: [] });
    index = sections.length - 1;
    childIndex = -1;
  };
  for (const line of body.split("\n")) {
    const h3 = /^###\s+(.*)$/.exec(line);
    const h2 = /^##(?!#)\s+(.*)$/.exec(line);
    const h1 = /^#(?!#)\s+(.*)$/.exec(line);
    if (h3) {
      if (index < 0) start(title, "");
      const section = sections[index];
      if (!section) continue;
      section.children.push({ label: clean(h3[1] ?? ""), lines: [line] });
      childIndex = section.children.length - 1;
    } else if (h2 || h1) {
      start(clean((h2 ?? h1)?.[1] ?? title), line);
    } else if (index >= 0 && childIndex >= 0) {
      sections[index]?.children[childIndex]?.lines.push(line);
    } else if (index >= 0) {
      sections[index]?.lines.push(line);
    } else if (line.trim()) {
      start(title, line);
    }
  }
  return sections
    .map((section) => ({
      label: section.label,
      body: section.lines.join("\n").trim(),
      children: section.children
        .map((item) => ({ label: item.label, body: item.lines.join("\n").trim() }))
        .filter((item) => item.body),
    }))
    .filter((section) => section.body || section.children.length);
}

function clean(label: string): string {
  return label.replace(/\s+/g, " ").trim();
}
