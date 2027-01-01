import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Highlighter,
  Search,
  Underline,
  X,
} from "lucide-react";
import { BOOKS, bookById } from "@/lib/bible/canon";
import { adjacentChapter } from "@/lib/bible/navigate";
import { formatRef, parseStoredRef } from "@/lib/bible/refs";
import { verseTokens, wordKey } from "@/lib/bible/words";
import { chapterVerses, verseText, type BibleDoc, type XrefDoc } from "@/lib/library/docs";
import { CATALOG } from "@/lib/library/catalog";
import { footnoteFor, pericopesFor, type Footnote } from "@/data/apparatus";
import { annotationId, type HighlightColor } from "@/lib/storage/idb";
import { loadInstalled, useDesk } from "@/lib/desk/store";
import { PANE_LABEL, type PaneId } from "@/lib/desk/panes";
import { useWideDesk } from "@/components/desk/use-wide-desk";
import { cn } from "@/lib/utils";

const HIGHLIGHTS: { id: HighlightColor; label: string }[] = [
  { id: "honey", label: "Honey highlight" },
  { id: "sage", label: "Sage highlight" },
  { id: "blush", label: "Blush highlight" },
  { id: "sky", label: "Sky highlight" },
];

export function BiblePane() {
  const passage = useDesk((state) => state.passage);
  const history = useDesk((state) => state.history);
  const installed = useDesk((state) => state.installed);
  const annotations = useDesk((state) => state.annotations);
  const goTo = useDesk((state) => state.goTo);
  const back = useDesk((state) => state.back);
  const inspectWord = useDesk((state) => state.inspectWord);
  const patchAnnotation = useDesk((state) => state.patchAnnotation);
  const upsertQuickNote = useDesk((state) => state.upsertQuickNote);
  const focusQuickNote = useDesk((state) => state.focusQuickNote);
  const setLibraryOpen = useDesk((state) => state.setLibraryOpen);

  const [doc, setDoc] = useState<BibleDoc | null>(null);
  const [xrefs, setXrefs] = useState<XrefDoc | null>(null);
  const [loading, setLoading] = useState(true);
  const [openVerse, setOpenVerse] = useState<number | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [bookmarksOpen, setBookmarksOpen] = useState(false);
  const [query, setQuery] = useState("");

  const bibles = CATALOG.filter((item) => item.kind === "bible" && !item.permission && installed.includes(item.id));
  const book = bookById(passage.bookId);
  const listed = useMemo(() => {
    const source = doc
      ? doc.books.flatMap((item) => {
          const meta = bookById(item.id);
          return meta ? [meta] : [];
        })
      : BOOKS;
    return {
      OT: source.filter((item) => item.testament === "OT"),
      DC: source.filter((item) => item.testament === "DC"),
      NT: source.filter((item) => item.testament === "NT"),
    };
  }, [doc]);
  const chapterTotal = doc?.books.find((item) => item.id === passage.bookId)?.chapters.length || book?.chapters || 1;

  useEffect(() => {
    if (!doc?.books.length) return;
    if (doc.books.some((item) => item.id === passage.bookId)) return;
    const first = doc.books[0];
    if (first) goTo({ ...passage, bookId: first.id, chapter: 1, verse: undefined, verseEnd: undefined });
  }, [doc, passage, goTo]);

  useEffect(() => {
    let cancel = false;
    setLoading(true);
    void loadInstalled<BibleDoc>(passage.version).then((next) => {
      if (cancel) return;
      setDoc(next ?? null);
      setLoading(false);
    });
    return () => {
      cancel = true;
    };
  }, [passage.version]);

  useEffect(() => {
    if (!installed.includes("xrefs")) {
      setXrefs(null);
      return;
    }
    let cancel = false;
    void loadInstalled<XrefDoc>("xrefs").then((next) => {
      if (!cancel) setXrefs(next ?? null);
    });
    return () => {
      cancel = true;
    };
  }, [installed]);

  useEffect(() => {
    setOpenVerse(null);
    if (!passage.verse) return;
    const node = document.querySelector(`[data-verse-key="${passage.bookId}.${passage.chapter}.${passage.verse}"]`);
    node?.scrollIntoView({ block: "center" });
  }, [passage.bookId, passage.chapter, passage.verse, doc]);

  const verses = doc ? chapterVerses(doc, passage.bookId, passage.chapter) : [];
  const headings = pericopesFor(passage.bookId, passage.chapter);
  const previous = history[history.length - 1];

  const results = useMemo(() => {
    if (!doc || query.trim().length < 2) return [];
    const needle = query.trim().toLowerCase();
    const found: { bookId: string; chapter: number; verse: number; text: string }[] = [];
    for (const item of doc.books) {
      item.chapters.forEach((chapter, chapterIndex) => {
        chapter.forEach((text, verseIndex) => {
          if (found.length >= 40) return;
          if (text.toLowerCase().includes(needle)) {
            found.push({ bookId: item.id, chapter: chapterIndex + 1, verse: verseIndex + 1, text });
          }
        });
      });
      if (found.length >= 40) break;
    }
    return found;
  }, [doc, query]);

  const bookmarks = Object.values(annotations).filter((item) => item.bookmark && item.version === passage.version);

  function step(delta: number) {
    const next = adjacentChapter(passage.bookId, passage.chapter, delta);
    if (!next) return;
    goTo({ ...passage, ...next, verse: undefined, verseEnd: undefined });
  }

  if (!bibles.length) {
    return (
      <PaneFrame kicker="Scripture" title="No Bible on this device" pane="bible">
        <div className="grid flex-1 place-items-center px-6 text-center">
          <div className="max-w-sm">
            <p className="text-muted">Download a public-domain translation to start reading. It stays in this browser’s library.</p>
            <button type="button" className="btn-primary mt-4" onClick={() => setLibraryOpen(true)}>
              Open library
            </button>
          </div>
        </div>
      </PaneFrame>
    );
  }

  return (
    <PaneFrame
      pane="bible"
      kicker="Scripture"
      title={book ? `${book.name} ${passage.chapter}` : "Bible"}
      tools={
        <>
          {previous ? (
            <button type="button" className="btn-ghost" onClick={back}>
              <ArrowLeft className="size-4" />
              Back to {formatRef(previous, "short")}
            </button>
          ) : null}
          <button type="button" className={cn("icon-btn", searchOpen && "icon-btn-on")} aria-label="Search this Bible" onClick={() => setSearchOpen((value) => !value)}>
            <Search className="size-4" />
          </button>
          <button type="button" className={cn("icon-btn", bookmarksOpen && "icon-btn-on")} aria-label="Bookmarks" onClick={() => setBookmarksOpen((value) => !value)}>
            <Bookmark className="size-4" />
          </button>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
        <select
          className="field max-w-36"
          aria-label="Bible version"
          value={passage.version}
          onChange={(event) => goTo({ ...passage, version: event.target.value })}
        >
          {bibles.map((item) => (
            <option key={item.id} value={item.id}>
              {item.abbr ?? item.title}
            </option>
          ))}
        </select>
        <select
          className="field min-w-0 flex-1"
          aria-label="Book"
          value={passage.bookId}
          onChange={(event) => goTo({ ...passage, bookId: event.target.value, chapter: 1, verse: undefined, verseEnd: undefined })}
        >
          <optgroup label="Old Testament">
            {listed.OT.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </optgroup>
          {listed.DC.length ? (
            <optgroup label="Deuterocanon">
              {listed.DC.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </optgroup>
          ) : null}
          <optgroup label="New Testament">
            {listed.NT.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </optgroup>
        </select>
        <select
          className="field w-20"
          aria-label="Chapter"
          value={passage.chapter}
          onChange={(event) => goTo({ ...passage, chapter: Number(event.target.value), verse: undefined, verseEnd: undefined })}
        >
          {Array.from({ length: chapterTotal }, (_, index) => (
            <option key={index + 1} value={index + 1}>
              {index + 1}
            </option>
          ))}
        </select>
        <button type="button" className="icon-btn" aria-label="Previous chapter" onClick={() => step(-1)}>
          <ChevronLeft className="size-4" />
        </button>
        <button type="button" className="icon-btn" aria-label="Next chapter" onClick={() => step(1)}>
          <ChevronRight className="size-4" />
        </button>
      </div>

      {searchOpen ? (
        <div className="border-b border-border px-3 py-3">
          <input
            className="field w-full"
            placeholder="Search this translation"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search this translation"
          />
          <ul className="mt-2 max-h-48 overflow-y-auto">
            {results.map((hit) => (
              <li key={`${hit.bookId}.${hit.chapter}.${hit.verse}`}>
                <button
                  type="button"
                  className="w-full rounded-md px-2 py-2 text-left hover:bg-surface-2"
                  onClick={() => {
                    goTo(
                      { version: passage.version, bookId: hit.bookId, chapter: hit.chapter, verse: hit.verse },
                      { record: true },
                    );
                    setSearchOpen(false);
                  }}
                >
                  <span className="font-serif text-primary">
                    {formatRef({ bookId: hit.bookId, chapter: hit.chapter, verse: hit.verse }, "short")}
                  </span>
                  <span className="mt-1 block text-sm text-muted">{snippet(hit.text, query)}</span>
                </button>
              </li>
            ))}
            {query.trim().length >= 2 && !results.length ? <li className="px-2 py-2 text-sm text-muted">No matches.</li> : null}
          </ul>
        </div>
      ) : null}

      {bookmarksOpen ? (
        <div className="max-h-40 overflow-y-auto border-b border-border px-3 py-2">
          {bookmarks.length ? (
            bookmarks.map((mark) => (
              <button
                key={mark.id}
                type="button"
                className="mr-2 mb-2 rounded-full border border-border px-3 py-1 text-sm"
                onClick={() =>
                  goTo(
                    { version: mark.version, bookId: mark.bookId, chapter: mark.chapter, verse: mark.verse },
                    { record: true },
                  )
                }
              >
                {formatRef({ bookId: mark.bookId, chapter: mark.chapter, verse: mark.verse }, "short")}
              </button>
            ))
          ) : (
            <p className="text-sm text-muted">No bookmarks in this translation yet.</p>
          )}
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-6">
        {loading ? <p className="text-muted">Opening the text…</p> : null}
        {!loading && !doc ? <p className="text-muted">This translation is not on this device.</p> : null}
        {doc ? (
          <div className="mx-auto max-w-prose">
            <p className="kicker">{doc.abbr} · {testamentLabel(book?.testament)}</p>
            <h2 className="font-serif text-3xl text-balance">{book?.name} {passage.chapter}</h2>
            <p className="mt-1 text-sm text-muted">{doc.name}. {doc.license}.</p>
            <div className="mt-5">
              {verses.map((text, index) => {
                const verse = index + 1;
                const heading = headings.find((item) => item.verse === verse);
                const mark = annotations[annotationId(passage.version, passage.bookId, passage.chapter, verse)];
                const inRange =
                  passage.verse !== undefined &&
                  verse >= passage.verse &&
                  verse <= (passage.verseEnd ?? passage.verse);
                const note = footnoteFor(passage.bookId, passage.chapter, verse) ?? sourceFootnote(doc, passage.bookId, passage.chapter, verse);
                return (
                  <div key={verse} data-verse-key={`${passage.bookId}.${passage.chapter}.${verse}`} className="mb-3">
                    {heading ? <h3 className="mt-6 mb-2 font-serif text-lg text-accent">{heading.title}</h3> : null}
                    <div className={cn("flex gap-3 rounded-md py-1 pr-1", inRange && "verse-current", mark?.highlight && `hl-${mark.highlight}`)}>
                      <button
                        type="button"
                        className="mt-1 w-8 shrink-0 font-serif text-sm text-accent"
                        aria-label={`Verse ${verse} notes and references`}
                        onClick={() => setOpenVerse(verse)}
                      >
                        {verse}
                        {mark?.bookmark ? <Bookmark className="mx-auto mt-1 size-3 fill-current" /> : null}
                      </button>
                      <p className={cn("scripture flex-1", mark?.underline && "verse-ul")}>
                        {verseTokens(text).map((token, tokenIndex) =>
                          /^\s+$/.test(token) ? (
                            <span key={tokenIndex}>{token}</span>
                          ) : (
                            <button
                              key={tokenIndex}
                              type="button"
                              className="scripture-word"
                              onClick={() => {
                                const key = wordKey(token);
                                if (!key) return;
                                const occurrence = verseTokens(text)
                                  .slice(0, tokenIndex)
                                  .filter((item) => wordKey(item) === key).length;
                                inspectWord(passage.bookId, passage.chapter, verse, key, occurrence);
                              }}
                            >
                              {token}
                            </button>
                          ),
                        )}
                        {note ? (
                          <button type="button" className="ml-1 text-primary" aria-label="Footnote" onClick={() => setOpenVerse(verse)}>
                            †
                          </button>
                        ) : null}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>

      {openVerse && book ? (
        <VerseCard
          verse={openVerse}
          text={doc ? verseText(doc, passage.bookId, passage.chapter, openVerse) : ""}
          xrefs={xrefs?.map[`${passage.bookId}.${passage.chapter}.${openVerse}`] ?? []}
          xrefAttribution={xrefs?.attribution}
          installedXrefs={installed.includes("xrefs")}
          sourceNote={doc?.notes?.[`${passage.bookId}.${passage.chapter}.${openVerse}`]}
          onClose={() => setOpenVerse(null)}
          onOpenRef={(key) => {
            const ref = parseStoredRef(key);
            if (!ref) return;
            goTo({ version: passage.version, ...ref }, { record: true });
          }}
          onPatch={(patch) => {
            void patchAnnotation(passage.version, passage.bookId, passage.chapter, openVerse, patch);
            if (patch.quickNote !== undefined) upsertQuickNote(patch.quickNote, openVerse);
          }}
          onMakeNote={(body) => focusQuickNote(body, openVerse)}
        />
      ) : null}
    </PaneFrame>
  );
}

function snippet(text: string, query: string): string {
  const index = text.toLowerCase().indexOf(query.trim().toLowerCase());
  const start = Math.max(0, index - 36);
  const slice = text.slice(start, index + query.length + 48).trim();
  return `${start > 0 ? "…" : ""}${slice}…`;
}

function VerseCard({
  verse,
  text,
  xrefs,
  xrefAttribution,
  installedXrefs,
  sourceNote,
  onClose,
  onOpenRef,
  onPatch,
  onMakeNote,
}: {
  verse: number;
  text: string;
  xrefs: string[];
  xrefAttribution?: string;
  installedXrefs: boolean;
  sourceNote?: string;
  onClose: () => void;
  onOpenRef: (key: string) => void;
  onPatch: (patch: Partial<{ highlight: HighlightColor | null; underline: boolean; bookmark: boolean; quickNote: string }>) => void;
  onMakeNote: (body: string) => void;
}) {
  const passage = useDesk((state) => state.passage);
  const annotation = useDesk((state) => state.annotations[annotationId(passage.version, passage.bookId, passage.chapter, verse)]);
  const [quick, setQuick] = useState(annotation?.quickNote ?? "");
  const note = sourceNote ? { text: sourceNote } : footnoteFor(passage.bookId, passage.chapter, verse);

  useEffect(() => {
    setQuick(annotation?.quickNote ?? "");
    // Only reset when the verse changes, not on every saved keystroke.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [passage.version, passage.bookId, passage.chapter, verse]);

  useEffect(() => {
    if (quick === (annotation?.quickNote ?? "")) return;
    const timer = setTimeout(() => onPatch({ quickNote: quick }), 400);
    return () => clearTimeout(timer);
  }, [quick, annotation?.quickNote, onPatch]);

  return (
    <section className="max-h-[48%] overflow-y-auto border-t border-border bg-surface px-4 py-3" aria-label="Verse details">
      <div className="mb-2 flex items-start justify-between gap-3">
        <div>
          <p className="font-serif text-lg">{formatRef({ bookId: passage.bookId, chapter: passage.chapter, verse })}</p>
          <p className="text-sm text-muted">{text}</p>
        </div>
        <button type="button" className="icon-btn" aria-label="Close verse" onClick={onClose}>
          <X className="size-4" />
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {HIGHLIGHTS.map((color) => (
          <button
            key={color.id}
            type="button"
            aria-label={color.label}
            aria-pressed={annotation?.highlight === color.id}
            className={cn("size-8 rounded-full border border-border", `swatch-${color.id}`, annotation?.highlight === color.id && "ring-2 ring-primary")}
            onClick={() => onPatch({ highlight: annotation?.highlight === color.id ? null : color.id })}
          />
        ))}
        <button type="button" className={cn("icon-btn", annotation?.underline && "icon-btn-on")} aria-label="Underline" aria-pressed={annotation?.underline ?? false} onClick={() => onPatch({ underline: !annotation?.underline })}>
          <Underline className="size-4" />
        </button>
        <button type="button" className={cn("icon-btn", annotation?.bookmark && "icon-btn-on")} aria-label="Bookmark" aria-pressed={annotation?.bookmark ?? false} onClick={() => onPatch({ bookmark: !annotation?.bookmark })}>
          <Bookmark className="size-4" />
        </button>
        <span className="inline-flex items-center gap-1 text-xs text-muted">
          <Highlighter className="size-3" /> Saved on this device
        </span>
      </div>
      {note ? (
        <div className="mt-3">
          <p className="kicker">Footnote</p>
          <p className="text-sm leading-relaxed">{note.text}</p>
        </div>
      ) : null}
      <div className="mt-3">
        <p className="kicker">Cross-references</p>
        {installedXrefs ? (
          xrefs.length ? (
            <div className="mt-1 flex flex-wrap gap-2">
              {xrefs.map((key) => {
                const ref = parseStoredRef(key);
                if (!ref) return null;
                return (
                  <button key={key} type="button" className="rounded-full border border-border px-3 py-1 text-sm" onClick={() => onOpenRef(key)}>
                    {formatRef(ref, "short")}
                  </button>
                );
              })}
            </div>
          ) : (
            <p className="text-sm text-muted">No cross-reference stored for this verse.</p>
          )
        ) : (
          <p className="text-sm text-muted">Install Cross-references from the library to see links for this verse.</p>
        )}
        {xrefAttribution ? <p className="mt-2 text-xs text-muted">{xrefAttribution}</p> : null}
      </div>
      <label className="mt-3 block text-sm">
        Quick note
        <textarea className="field mt-1 min-h-20 w-full resize-y" value={quick} onChange={(event) => setQuick(event.target.value)} />
      </label>
      <button type="button" className="btn-ghost mt-2" onClick={() => onMakeNote(quick || text)}>
        Open as a note
      </button>
    </section>
  );
}

function sourceFootnote(doc: BibleDoc, bookId: string, chapter: number, verse: number): Footnote | undefined {
  const text = doc.notes?.[`${bookId}.${chapter}.${verse}`];
  return text ? { ref: `${bookId}.${chapter}.${verse}`, text } : undefined;
}

function testamentLabel(testament: "OT" | "NT" | "DC" | undefined): string {
  if (testament === "OT") return "Old Testament";
  if (testament === "DC") return "Deuterocanon";
  if (testament === "NT") return "New Testament";
  return "";
}

export function PaneFrame({
  kicker,
  title,
  tools,
  pane,
  children,
}: {
  kicker: string;
  title: string;
  tools?: ReactNode;
  pane?: PaneId;
  children: ReactNode;
}) {
  const wide = useWideDesk();
  const paneOpen = useDesk((state) => state.paneOpen);
  const setPaneOpen = useDesk((state) => state.setPaneOpen);
  const openCount = pane ? (["bible", "study", "notes"] as const).filter((id) => paneOpen[id]).length : 0;
  const canHide = Boolean(pane && wide && openCount > 1);
  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col bg-bg">
      <header className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
        <div className="min-w-0">
          <p className="kicker">{kicker}</p>
          <h2 className="truncate font-serif text-lg">{title}</h2>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {tools}
          {canHide && pane ? (
            <button type="button" className="btn-ghost" aria-label={`Hide ${PANE_LABEL[pane]}`} onClick={() => setPaneOpen(pane, false)}>
              Hide
            </button>
          ) : null}
        </div>
      </header>
      {children}
    </section>
  );
}

