import { BOOKS } from "@/lib/bible/canon";

export function adjacentChapter(
  bookId: string,
  chapter: number,
  delta: number,
): { bookId: string; chapter: number } | null {
  const index = BOOKS.findIndex((book) => book.id === bookId);
  if (index < 0) return null;
  const book = BOOKS[index];
  if (!book) return null;
  const nextChapter = chapter + delta;
  if (nextChapter >= 1 && nextChapter <= book.chapters) {
    return { bookId, chapter: nextChapter };
  }
  const neighbor = BOOKS[index + (delta > 0 ? 1 : -1)];
  if (!neighbor) return null;
  return { bookId: neighbor.id, chapter: delta > 0 ? 1 : neighbor.chapters };
}
