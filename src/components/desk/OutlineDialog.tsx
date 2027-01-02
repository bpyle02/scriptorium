import { useEffect, useMemo, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { BOOKS, bookById } from "@/lib/bible/canon";
import { formatRef } from "@/lib/bible/refs";
import { chapterVerses, type BibleDoc } from "@/lib/library/docs";
import { loadInstalled, useDesk } from "@/lib/desk/store";
import { outlineAnchor, sameOutline, type OutlineScope } from "@/lib/desk/templates";

const SCOPES: { id: OutlineScope; label: string }[] = [
  { id: "verse", label: "Verse" },
  { id: "passage", label: "Passage" },
  { id: "chapter", label: "Chapter" },
];

export function OutlineDialog({
  kind,
  initialScope,
  onClose,
}: {
  kind: "sermon" | "study" | null;
  initialScope?: OutlineScope;
  onClose: () => void;
}) {
  const passage = useDesk((state) => state.passage);
  const notes = useDesk((state) => state.notes);
  const templates = useDesk((state) => state.templates);
  const startOutline = useDesk((state) => state.startOutline);
  const open = kind !== null;

  const [scope, setScope] = useState<OutlineScope>(initialScope ?? "chapter");
  const [bookId, setBookId] = useState(passage.bookId);
  const [chapter, setChapter] = useState(passage.chapter);
  const [verseStart, setVerseStart] = useState(passage.verse ?? 1);
  const [verseEnd, setVerseEnd] = useState(passage.verseEnd ?? passage.verse ?? 1);
  const [step, setStep] = useState<"passage" | "exists" | "template">("passage");
  const [doc, setDoc] = useState<BibleDoc | null>(null);

  useEffect(() => {
    if (!kind) return;
    const nextScope = initialScope ?? (passage.verseEnd && passage.verse ? "passage" : passage.verse ? "verse" : "chapter");
    setScope(nextScope);
    setBookId(passage.bookId);
    setChapter(passage.chapter);
    setVerseStart(passage.verse ?? 1);
    setVerseEnd(passage.verseEnd ?? passage.verse ?? 1);
    setStep("passage");
  }, [kind, initialScope, passage.bookId, passage.chapter, passage.verse, passage.verseEnd]);

  useEffect(() => {
    if (!open) return;
    let cancel = false;
    void loadInstalled<BibleDoc>(passage.version).then((next) => {
      if (!cancel) setDoc(next ?? null);
    });
    return () => {
      cancel = true;
    };
  }, [open, passage.version]);

  const books = useMemo(() => {
    if (!doc?.books.length) return BOOKS.filter((item) => item.testament !== "DC");
    return doc.books.flatMap((item) => {
      const meta = bookById(item.id);
      return meta ? [meta] : [];
    });
  }, [doc]);

  const book = bookById(bookId) ?? books[0];
  const chapterMax = doc?.books.find((item) => item.id === book?.id)?.chapters.length || book?.chapters || 1;
  const safeChapter = Math.min(Math.max(1, chapter), chapterMax);
  const verseMax = doc ? Math.max(1, chapterVerses(doc, book?.id ?? bookId, safeChapter).length) : 176;
  const start = Math.min(Math.max(1, verseStart), verseMax);
  const end = Math.min(Math.max(start, verseEnd), verseMax);
  const anchor = outlineAnchor(scope, start, end);
  const label = formatRef(
    { bookId: book?.id ?? bookId, chapter: safeChapter, verse: anchor.verse ?? undefined, verseEnd: anchor.verseEnd ?? undefined },
    "short",
  );
  const ofKind = templates.filter((item) => item.kind === kind);
  const existing =
    kind &&
    notes.find((note) => sameOutline(note, kind, book?.id ?? bookId, safeChapter, anchor.verse, anchor.verseEnd));

  function create(templateId: string | null, forceNew: boolean) {
    if (!kind) return;
    startOutline({
      kind,
      bookId: book?.id ?? bookId,
      chapter: safeChapter,
      verse: anchor.verse,
      verseEnd: anchor.verseEnd,
      templateId,
      forceNew,
    });
    onClose();
  }

  function continueFromPassage() {
    if (existing) {
      setStep("exists");
      return;
    }
    if (ofKind.length > 1) {
      setStep("template");
      return;
    }
    create(ofKind[0]?.id ?? null, false);
  }

  const title = kind === "study" ? "New study guide" : "New sermon";

  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-overlay" />
        <Dialog.Content
          className="fixed left-1/2 z-50 w-[min(100%-1.5rem,36rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border border-border bg-surface p-5 text-fg shadow-xl"
          style={{
            top: "calc(50% + (var(--safe-top, 0px) - var(--safe-bottom, 0px)) / 2)",
            maxHeight: "calc(100dvh - var(--safe-top, 0px) - var(--safe-bottom, 0px) - 1.5rem)",
          }}
        >
          <Dialog.Title className="font-serif text-2xl">{title}</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-muted">
            {step === "template"
              ? "More than one outline is saved. Choose the one this note should start from."
              : step === "exists"
                ? `A ${kind === "study" ? "study guide" : "sermon"} is already on ${label}.`
                : "Choose a verse, a range of verses, or the whole chapter."}
          </Dialog.Description>

          {step === "passage" ? (
            <div className="mt-4 flex flex-col gap-3">
              <div className="flex flex-wrap gap-2">
                {SCOPES.map((item) => (
                  <button key={item.id} type="button" className={scope === item.id ? "btn-primary" : "btn-ghost"} onClick={() => setScope(item.id)}>
                    {item.label}
                  </button>
                ))}
              </div>
              <label className="text-sm">
                Book
                <select className="field mt-1 w-full" value={book?.id ?? bookId} onChange={(event) => setBookId(event.target.value)}>
                  {(["OT", "NT", "DC"] as const).map((testament) => {
                    const group = books.filter((item) => item.testament === testament);
                    if (!group.length) return null;
                    const name = testament === "OT" ? "Old Testament" : testament === "NT" ? "New Testament" : "Deuterocanon";
                    return (
                      <optgroup key={testament} label={name}>
                        {group.map((item) => (
                          <option key={item.id} value={item.id}>{item.name}</option>
                        ))}
                      </optgroup>
                    );
                  })}
                </select>
              </label>
              <div className="flex flex-wrap gap-3">
                <label className="text-sm">
                  Chapter
                  <select className="field mt-1" value={safeChapter} onChange={(event) => setChapter(Number(event.target.value))}>
                    {Array.from({ length: chapterMax }, (_, index) => index + 1).map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </label>
                {scope !== "chapter" ? (
                  <label className="text-sm">
                    {scope === "passage" ? "From verse" : "Verse"}
                    <select className="field mt-1" value={start} onChange={(event) => setVerseStart(Number(event.target.value))}>
                      {Array.from({ length: verseMax }, (_, index) => index + 1).map((n) => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </label>
                ) : null}
                {scope === "passage" ? (
                  <label className="text-sm">
                    Through verse
                    <select className="field mt-1" value={end} onChange={(event) => setVerseEnd(Number(event.target.value))}>
                      {Array.from({ length: verseMax }, (_, index) => index + 1).map((n) => (
                        <option key={n} value={n} disabled={n < start}>{n}</option>
                      ))}
                    </select>
                  </label>
                ) : null}
              </div>
              <p className="font-serif text-xl">{label}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn-primary" onClick={continueFromPassage}>Continue</button>
                <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
              </div>
            </div>
          ) : null}

          {step === "exists" ? (
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className="btn-primary" onClick={() => create(null, false)}>Open it</button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  if (ofKind.length > 1) setStep("template");
                  else create(ofKind[0]?.id ?? null, true);
                }}
              >
                Start another
              </button>
              <button type="button" className="btn-ghost" onClick={() => setStep("passage")}>Back</button>
            </div>
          ) : null}

          {step === "template" ? (
            <div className="mt-4 flex flex-col gap-2">
              {ofKind.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="rounded-lg border border-border px-3 py-3 text-left hover:bg-surface-2"
                  onClick={() => create(item.id, Boolean(existing))}
                >
                  <span className="block font-medium">{item.name}</span>
                  <span className="mt-1 line-clamp-2 block text-sm text-muted">{item.body.replace(/\s+/g, " ").trim()}</span>
                </button>
              ))}
              <button type="button" className="btn-ghost mt-1 self-start" onClick={() => setStep(existing ? "exists" : "passage")}>Back</button>
            </div>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
