export type BibleDoc = {
  id: string;
  name: string;
  abbr: string;
  year: string;
  license: string;
  source: string;
  /** Translator notes keyed as book.chapter.verse, when the edition includes them. */
  notes?: Record<string, string>;
  books: { id: string; chapters: string[][] }[];
};

export type XrefDoc = {
  title: string;
  license: string;
  attribution: string;
  url: string;
  map: Record<string, string[]>;
};

export type DictionaryEntry = {
  id: string;
  title: string;
  aliases: string[];
  see?: string[];
  body: string;
};

export type DictionaryDoc = {
  title: string;
  license: string;
  entries: DictionaryEntry[];
};

export type LexiconEntry = {
  id: string;
  lang: "greek" | "hebrew" | string;
  lemma: string;
  translit: string;
  pos: string;
  gloss: string;
  def: string;
};

export type LexiconDoc = {
  title: string;
  license: string;
  entries: LexiconEntry[];
};

export type InterlinearWord = { w: string; t: string; g: string; s: string };

export type InterlinearDoc = {
  title: string;
  license: string;
  note: string;
  passages: { ref: string; label: string }[];
  verses: Record<string, InterlinearWord[]>;
};

export type CommentaryDoc = {
  title: string;
  license: string;
  books: {
    id: string;
    intro: string;
    chapters: {
      n: number;
      heading: string;
      overview: string;
      verses: { v: number; note: string }[];
    }[];
  }[];
};

export type SermonsDoc = {
  title: string;
  license: string;
  items: { id: string; title: string; passage: string; body: string }[];
};

export function chapterVerses(doc: BibleDoc, bookId: string, chapter: number): string[] {
  const book = doc.books.find((item) => item.id === bookId);
  return book?.chapters[chapter - 1] ?? [];
}

export function verseText(doc: BibleDoc, bookId: string, chapter: number, verse: number): string {
  return chapterVerses(doc, bookId, chapter)[verse - 1] ?? "";
}
