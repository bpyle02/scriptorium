import { useEffect, useMemo, useRef, useState } from "react";
import { Link2, Plus, Trash2, Unlink } from "lucide-react";
import { format } from "date-fns";
import { bookById } from "@/lib/bible/canon";
import { formatRef } from "@/lib/bible/refs";
import { useDesk } from "@/lib/desk/store";
import type { CommentarySection, Note, NoteKind } from "@/lib/storage/idb";
import { MarkdownView } from "@/components/desk/MarkdownView";
import { OutlineDialog } from "@/components/desk/OutlineDialog";
import { TemplatesDialog } from "@/components/desk/TemplatesDialog";
import { PaneFrame } from "@/components/desk/BiblePane";
import { sameOutline, type OutlineScope } from "@/lib/desk/templates";
import { cn, uid } from "@/lib/utils";

const KINDS: { id: NoteKind; label: string }[] = [
  { id: "quick", label: "Quick note" },
  { id: "sermon", label: "Sermon" },
  { id: "study", label: "Study guide" },
  { id: "commentary", label: "Commentary" },
];

export function NotesPane() {
  const notes = useDesk((state) => state.notes);
  const activeNoteId = useDesk((state) => state.activeNoteId);
  const setActiveNote = useDesk((state) => state.setActiveNote);
  const ensureNote = useDesk((state) => state.ensureNote);
  const notesSync = useDesk((state) => state.notesSync);
  const setNotesSync = useDesk((state) => state.setNotesSync);
  const saveState = useDesk((state) => state.saveState);
  const passage = useDesk((state) => state.passage);
  const [filter, setFilter] = useState<NoteKind | "all">("all");
  const [query, setQuery] = useState("");
  const [composing, setComposing] = useState(false);
  const [outlineKind, setOutlineKind] = useState<"sermon" | "study" | null>(null);
  const [outlineScope, setOutlineScope] = useState<OutlineScope | undefined>(undefined);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const active = notes.find((note) => note.id === activeNoteId) ?? null;
  const sawNote = useRef(false);

  useEffect(() => {
    if (!sawNote.current) {
      sawNote.current = true;
      return;
    }
    if (activeNoteId) setComposing(true);
  }, [activeNoteId]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return notes.filter((note) => {
      if (filter !== "all" && note.kind !== filter) return false;
      if (!needle) return true;
      const blob = `${note.title} ${note.body} ${note.sections.map((section) => section.body).join(" ")}`.toLowerCase();
      return blob.includes(needle);
    });
  }, [notes, filter, query]);

  const ordered = useMemo(() => {
    if (!notesSync) return visible;
    return [...visible].sort((a, b) => score(b, passage.bookId, passage.chapter) - score(a, passage.bookId, passage.chapter));
  }, [visible, notesSync, passage.bookId, passage.chapter]);

  return (
    <PaneFrame
      pane="notes"
      kicker="Notes"
      title={active?.title ?? "Your writing"}
      tools={
        <>
          <button type="button" className="btn-ghost" onClick={() => setTemplatesOpen(true)}>
            Templates
          </button>
          <span className="text-xs text-muted">{saveState === "saving" ? "Saving…" : "Saved on this device"}</span>
          <button type="button" className={cn("btn-ghost", notesSync && "btn-on")} aria-pressed={notesSync} onClick={() => setNotesSync(!notesSync)}>
            {notesSync ? <Link2 className="size-4" /> : <Unlink className="size-4" />}
            {notesSync ? "Synced" : "Sync"}
          </button>
        </>
      }
    >
      <div className="flex min-h-0 flex-1 flex-col">
        {composing && active ? (
          <NoteEditor
            key={active.id}
            note={active}
            onBack={() => setComposing(false)}
            onOutline={(kind, scope) => {
              setOutlineScope(scope);
              setOutlineKind(kind);
            }}
          />
        ) : (
        <aside className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex flex-wrap gap-1 p-2">
            <button type="button" className={cn("rounded-full px-3 py-1 text-sm", filter === "all" && "bg-surface-2")} onClick={() => setFilter("all")}>
              All
            </button>
            {KINDS.map((kind) => (
              <button key={kind.id} type="button" className={cn("rounded-full px-3 py-1 text-sm", filter === kind.id && "bg-surface-2")} onClick={() => setFilter(kind.id)}>
                {kind.label}
              </button>
            ))}
          </div>
          <input className="field mx-2 mb-2 w-[calc(100%-1rem)]" placeholder="Search notes" aria-label="Search notes" value={query} onChange={(event) => setQuery(event.target.value)} />
          <div className="flex flex-wrap gap-1 px-2 pb-2">
            {KINDS.map((kind) => (
              <button
                key={kind.id}
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setFilter(kind.id);
                  setQuery("");
                  setComposing(true);
                  if (kind.id === "sermon" || kind.id === "study") {
                    setOutlineScope(passage.verseEnd && passage.verse ? "passage" : passage.verse ? "verse" : "chapter");
                    setOutlineKind(kind.id);
                    return;
                  }
                  ensureNote(kind.id, passage.verse ? "verse" : "chapter");
                }}
              >
                <Plus className="size-4" />
                {kind.label}
              </button>
            ))}
          </div>
          {ordered.map((note) => (
            <button
              key={note.id}
              type="button"
              className={cn("block w-full border-t border-border px-3 py-3 text-left", note.id === active?.id && "bg-surface-2")}
              onClick={() => {
                setComposing(true);
                setActiveNote(note.id);
              }}
            >
              <span className="block truncate font-medium">{note.title}</span>
              <span className="text-xs text-muted">
                {placeLabel(note)}
                {placeLabel(note) ? " · " : ""}
                {labelKind(note.kind)} · {format(note.updatedAt, "MMM d")}
              </span>
            </button>
          ))}
          {!ordered.length ? <p className="px-3 py-4 text-sm text-muted">No notes yet. Start a sermon, a study guide, a commentary, or a quick note.</p> : null}
        </aside>
        )}
      </div>
      <OutlineDialog kind={outlineKind} initialScope={outlineScope} onClose={() => setOutlineKind(null)} />
      <TemplatesDialog open={templatesOpen} onClose={() => setTemplatesOpen(false)} />
    </PaneFrame>
  );
}

function score(note: Note, bookId: string, chapter: number): number {
  if (note.kind === "commentary") {
    if (note.sections.some((section) => section.bookId === bookId && section.chapter === chapter)) return 3;
    if (note.sections.some((section) => section.bookId === bookId)) return 2;
  }
  if (note.anchorBookId === bookId && note.anchorChapter === chapter) return 2;
  if (note.anchorBookId === bookId) return 1;
  return 0;
}

function placeLabel(note: Note): string {
  if (!note.anchorBookId) return "";
  const book = bookById(note.anchorBookId);
  if (!note.anchorChapter) return `${book?.name ?? note.anchorBookId} introduction`;
  return formatRef(
    {
      bookId: note.anchorBookId,
      chapter: note.anchorChapter,
      verse: note.anchorVerse ?? undefined,
      verseEnd: note.anchorVerseEnd ?? undefined,
    },
    "short",
  );
}

function labelKind(kind: NoteKind): string {
  return KINDS.find((item) => item.id === kind)?.label ?? kind;
}

function NoteEditor({
  note,
  onBack,
  onOutline,
}: {
  note: Note;
  onBack: () => void;
  onOutline: (kind: "sermon" | "study", scope: OutlineScope) => void;
}) {
  const queueNote = useDesk((state) => state.queueNote);
  const removeNote = useDesk((state) => state.removeNote);
  const editorMode = useDesk((state) => state.editorMode);
  const setEditorMode = useDesk((state) => state.setEditorMode);
  const passage = useDesk((state) => state.passage);
  const notesSync = useDesk((state) => state.notesSync);
  const [confirming, setConfirming] = useState(false);

  function update(patch: Partial<Note>) {
    queueNote({ ...note, ...patch });
  }

  return (
    <div className="flex min-h-0 flex-col">
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
        <button type="button" className="btn-ghost" onClick={onBack}>
          All notes
        </button>
        <input
          className="field min-w-0 flex-1"
          aria-label="Note title"
          value={note.title}
          onChange={(event) => update({ title: event.target.value })}
        />
        <button type="button" className={cn("btn-ghost", editorMode === "edit" && "btn-on")} onClick={() => setEditorMode("edit")}>
          Edit
        </button>
        <button type="button" className={cn("btn-ghost", editorMode === "read" && "btn-on")} onClick={() => setEditorMode("read")}>
          Preview
        </button>
        {confirming ? (
          <button type="button" className="btn-ghost" onClick={() => void removeNote(note.id)}>
            Confirm delete
          </button>
        ) : (
          <button type="button" className="icon-btn" aria-label="Delete note" onClick={() => setConfirming(true)}>
            <Trash2 className="size-4" />
          </button>
        )}
      </div>
      {notesSync ? (
        <p className="border-b border-border px-3 py-2 text-sm text-muted">
          Following {formatRef({ bookId: passage.bookId, chapter: passage.chapter, verse: passage.verse }, "short")}
        </p>
      ) : null}
      <ScopeBar note={note} onOutline={onOutline} />
      <div className="min-h-0 flex-1 overflow-y-auto">
        {note.kind === "commentary" && note.sections.length ? (
          <CommentaryEditor note={note} onChange={update} reading={editorMode === "read"} />
        ) : editorMode === "read" ? (
          <MarkdownView className="px-4 py-3" source={note.body || "_Nothing written yet._"} />
        ) : (
          <MarkdownEditor value={note.body} onChange={(body) => update({ body })} />
        )}
      </div>
    </div>
  );
}

function ScopeBar({
  note,
  onOutline,
}: {
  note: Note;
  onOutline: (kind: "sermon" | "study", scope: OutlineScope) => void;
}) {
  const passage = useDesk((state) => state.passage);
  const notes = useDesk((state) => state.notes);
  const ensureNote = useDesk((state) => state.ensureNote);
  const setActiveNote = useDesk((state) => state.setActiveNote);
  const book = bookById(passage.bookId);
  const name = book?.short ?? passage.bookId;
  const hereBook = note.anchorBookId === passage.bookId && !note.anchorChapter && note.anchorVerse == null;
  const hereChapter = note.anchorBookId === passage.bookId && note.anchorChapter === passage.chapter && note.anchorVerse == null;
  const hereVerse =
    note.anchorBookId === passage.bookId &&
    note.anchorChapter === passage.chapter &&
    note.anchorVerse === passage.verse &&
    !note.anchorVerseEnd;
  const outlined = note.kind === "sermon" || note.kind === "study";

  function openScope(scope: "chapter" | "verse") {
    if (!outlined) {
      ensureNote(note.kind, scope);
      return;
    }
    const verse = scope === "verse" ? (passage.verse ?? null) : null;
    const existing = notes.find((item) => sameOutline(item, note.kind, passage.bookId, passage.chapter, verse, null));
    if (existing) {
      setActiveNote(existing.id);
      return;
    }
    if (note.kind === "sermon" || note.kind === "study") onOutline(note.kind, scope);
  }

  return (
    <div className="flex flex-wrap gap-1 border-b border-border px-3 py-2">
      {note.kind === "commentary" ? (
        <button type="button" className={cn("btn-ghost", hereBook && "btn-on")} onClick={() => ensureNote("commentary", "book")}>
          {name} introduction
        </button>
      ) : null}
      <button type="button" className={cn("btn-ghost", hereChapter && "btn-on")} onClick={() => openScope("chapter")}>
        {name} {passage.chapter}
      </button>
      {passage.verse ? (
        <button type="button" className={cn("btn-ghost", hereVerse && "btn-on")} onClick={() => openScope("verse")}>
          {formatRef({ bookId: passage.bookId, chapter: passage.chapter, verse: passage.verse }, "short")}
        </button>
      ) : null}
    </div>
  );
}

function CommentaryEditor({
  note,
  onChange,
  reading,
}: {
  note: Note;
  onChange: (patch: Partial<Note>) => void;
  reading: boolean;
}) {
  const passage = useDesk((state) => state.passage);
  const notesSync = useDesk((state) => state.notesSync);
  const [sectionId, setSectionId] = useState<string | null>(note.sections[0]?.id ?? null);

  useEffect(() => {
    if (!notesSync) return;
    const exact = note.sections.find((section) => section.bookId === passage.bookId && section.chapter === passage.chapter && section.verse === (passage.verse ?? null));
    const chapterLevel = note.sections.find((section) => section.bookId === passage.bookId && section.chapter === passage.chapter && section.verse === null);
    const next = exact ?? chapterLevel;
    if (next) setSectionId(next.id);
    // Follow the passage only. Section edits must not pull the editor back to the synced verse.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notesSync, passage.bookId, passage.chapter, passage.verse]);

  const section = note.sections.find((item) => item.id === sectionId) ?? null;
  const focusVerse = notesSync ? (passage.verse ?? null) : null;

  function openSection(chapter: number, verse: number | null) {
    const existing = note.sections.find(
      (item) => item.bookId === passage.bookId && item.chapter === chapter && (item.verse ?? null) === verse,
    );
    if (existing) {
      setSectionId(existing.id);
      return;
    }
    const created: CommentarySection = {
      id: uid(),
      bookId: passage.bookId,
      chapter,
      verse,
      body: "",
    };
    onChange({ sections: [...note.sections, created] });
    setSectionId(created.id);
  }

  function updateSection(body: string) {
    if (!section) return;
    onChange({ sections: note.sections.map((item) => (item.id === section.id ? { ...item, body } : item)) });
  }

  const groups = new Map<string, CommentarySection[]>();
  for (const item of note.sections) {
    const key = item.chapter === 0 ? `${item.bookId}.intro` : `${item.bookId}.${item.chapter}`;
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }

  return (
    <div className="flex min-h-full flex-col">
      <div className="flex flex-col gap-2 border-b border-border p-2">
        <label className="sr-only" htmlFor="commentary-section">Commentary section</label>
        <select
          id="commentary-section"
          className="field w-full"
          value={section?.id ?? ""}
          onChange={(event) => setSectionId(event.target.value)}
        >
          {!section ? <option value="">Choose a section</option> : null}
          {[...groups.entries()].map(([key, items]) => {
            const intro = key.endsWith(".intro");
            const [book, chapter] = key.split(".");
            const name = bookById(book ?? "")?.short ?? book;
            const group = intro ? `${name} · introduction` : `${name} ${chapter}`;
            return (
              <optgroup key={key} label={group}>
                {items
                  .slice()
                  .sort((a, b) => (a.verse ?? 0) - (b.verse ?? 0))
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {sectionLabel(item)}
                    </option>
                  ))}
              </optgroup>
            );
          })}
        </select>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-ghost" onClick={() => openSection(0, null)}>
            <Plus className="size-4" />
            Book introduction
          </button>
          <button type="button" className="btn-ghost" onClick={() => openSection(passage.chapter, null)}>
            <Plus className="size-4" />
            {bookById(passage.bookId)?.short} {passage.chapter}
          </button>
          {focusVerse ? (
            <button type="button" className="btn-ghost" onClick={() => openSection(passage.chapter, focusVerse)}>
              <Plus className="size-4" />
              {formatRef({ bookId: passage.bookId, chapter: passage.chapter, verse: focusVerse }, "short")}
            </button>
          ) : null}
        </div>
      </div>
      <div className="min-h-0 flex-1">
        {!section ? (
          <div className="p-4 text-muted">
            <p>No section for this passage yet.</p>
            <p className="mt-2 text-sm">Each book introduction, chapter, and verse keeps a single commentary section. Opening one that already exists returns to it.</p>
          </div>
        ) : reading ? (
          <div className="px-4 py-3">
            <p className="font-serif text-xl">{sectionHeading(section)}</p>
            <MarkdownView source={section.body || "_Nothing written yet._"} />
          </div>
        ) : (
          <>
            <p className="px-3 pt-3 text-sm text-muted">{sectionHeading(section)}</p>
            <MarkdownEditor value={section.body} onChange={updateSection} />
          </>
        )}
      </div>
    </div>
  );
}

function sectionLabel(section: CommentarySection): string {
  const name = bookById(section.bookId)?.short ?? section.bookId;
  if (section.chapter === 0) return `${name} · introduction`;
  if (section.verse) return `${name} ${section.chapter}:${section.verse}`;
  return `${name} ${section.chapter} · chapter`;
}

function sectionHeading(section: CommentarySection): string {
  const name = bookById(section.bookId)?.name ?? section.bookId;
  if (section.chapter === 0) return `${name} · introduction`;
  if (section.verse) return `${name} ${section.chapter}:${section.verse}`;
  return `${name} ${section.chapter} · chapter`;
}

function MarkdownEditor({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const passage = useDesk((state) => state.passage);

  function wrap(before: string, after = before) {
    const node = ref.current;
    if (!node) return;
    const start = node.selectionStart;
    const end = node.selectionEnd;
    const next = value.slice(0, start) + before + value.slice(start, end) + after + value.slice(end);
    onChange(next);
  }

  function insertPassage() {
    const text = formatRef({ bookId: passage.bookId, chapter: passage.chapter, verse: passage.verse });
    wrap(text, "");
  }

  return (
    <div className="flex h-full min-h-64 flex-col">
      <div className="flex flex-wrap gap-1 px-2 py-2">
        <button type="button" className="btn-ghost" onClick={() => wrap("## ", "")}>Heading</button>
        <button type="button" className="btn-ghost" onClick={() => wrap("**")}>Bold</button>
        <button type="button" className="btn-ghost" onClick={() => wrap("*")}>Italic</button>
        <button type="button" className="btn-ghost" onClick={() => wrap("<u>", "</u>")}>Underline</button>
        <button type="button" className="btn-ghost" onClick={() => wrap("~~")}>Strike</button>
        <button type="button" className="btn-ghost" onClick={() => wrap("\n- ", "")}>List</button>
        <button type="button" className="btn-ghost" onClick={() => wrap("\n- [ ] ", "")}>To-do</button>
        <button type="button" className="btn-ghost" onClick={() => wrap("\n> ", "")}>Quote</button>
        <button type="button" className="btn-ghost" onClick={() => wrap("\n<callout icon=\"💡\">\n", "\n</callout>\n")}>Callout</button>
        <button type="button" className="btn-ghost" onClick={() => wrap("\n<toggle heading=\"h3\">\n", "\n</toggle>\n")}>Toggle</button>
        <button type="button" className="btn-ghost" onClick={insertPassage}>Insert passage</button>
      </div>
      <textarea
        ref={ref}
        className="min-h-64 w-full flex-1 resize-none bg-transparent px-4 py-2 font-serif text-lg leading-relaxed outline-none"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label="Markdown editor"
        placeholder="Write in Notion-flavored Markdown. Verse references such as John 3:16 become links."
      />
    </div>
  );
}
