import { bookById } from "@/lib/bible/canon";
import { formatRef } from "@/lib/bible/refs";
import type { Note, NoteKind } from "@/lib/storage/idb";

const KINDS = new Set<NoteKind>(["quick", "sermon", "commentary"]);

export function notesToMarkdown(notes: Note[]): string {
  return notes
    .map((note) => {
      const anchor =
        note.anchorBookId && note.anchorChapter
          ? formatRef({
              bookId: note.anchorBookId,
              chapter: note.anchorChapter,
              verse: note.anchorVerse ?? undefined,
            })
          : "";
      const lines = [`# ${note.title}`, "", `Kind: ${note.kind}`, anchor ? `Passage: ${anchor}` : "", ""];
      if (note.kind === "commentary") {
        if (!note.sections.length) lines.push("_No sections yet._", "");
        for (const section of note.sections) {
          const book = bookById(section.bookId);
          const label = section.verse
            ? `${book?.name ?? section.bookId} ${section.chapter}:${section.verse}`
            : `${book?.name ?? section.bookId} ${section.chapter}`;
          lines.push(`## ${label}`, "", section.body || "_Empty section._", "");
        }
      } else {
        lines.push(note.body || "_Empty note._", "");
      }
      return lines.join("\n");
    })
    .join("\n---\n\n");
}

export function notesFromJson(raw: unknown): Note[] {
  const list = Array.isArray(raw) ? raw : raw && typeof raw === "object" && "notes" in raw ? (raw as { notes: unknown }).notes : null;
  if (!Array.isArray(list)) return [];
  const notes: Note[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const record = item as Partial<Note>;
    if (typeof record.id !== "string" || !record.kind || !KINDS.has(record.kind)) continue;
    notes.push({
      id: record.id,
      kind: record.kind,
      title: typeof record.title === "string" && record.title.trim() ? record.title : "Imported note",
      body: typeof record.body === "string" ? record.body : "",
      sections: Array.isArray(record.sections) ? record.sections : [],
      anchorBookId: record.anchorBookId,
      anchorChapter: record.anchorChapter,
      anchorVerse: record.anchorVerse,
      createdAt: typeof record.createdAt === "number" ? record.createdAt : Date.now(),
      updatedAt: typeof record.updatedAt === "number" ? record.updatedAt : Date.now(),
    });
  }
  return notes;
}

export function downloadText(filename: string, contents: string, type = "text/markdown") {
  const blob = new Blob([contents], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
