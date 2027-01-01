import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Link2, Search, Unlink } from "lucide-react";
import { bookById } from "@/lib/bible/canon";
import { formatRef, parseScriptureRef, parseStoredRef } from "@/lib/bible/refs";
import { wordKey } from "@/lib/bible/words";
import { CATALOG, catalogItem } from "@/lib/library/catalog";
import type {
  CommentaryDoc,
  InterlinearDoc,
  LexiconDoc,
  LexiconEntry,
  SermonsDoc,
  XrefDoc,
} from "@/lib/library/docs";
import { normStrong } from "@/lib/library/acquire";
import { loadInstalled, useDesk } from "@/lib/desk/store";
import {
  commentaryBooks,
  documentBooks,
  interlinearBooks,
  resolvePickerId,
  searchCommentary,
  searchDocuments,
  searchInterlinear,
  type PickerBook,
  type SearchHit,
} from "@/components/desk/study-nav";
import { MarkdownView, RichText } from "@/components/desk/MarkdownView";
import { PaneFrame } from "@/components/desk/BiblePane";
import { cn } from "@/lib/utils";

export function StudyPane() {
  const installed = useDesk((state) => state.installed);
  const activeResource = useDesk((state) => state.activeResource);
  const setActiveResource = useDesk((state) => state.setActiveResource);
  const studySync = useDesk((state) => state.studySync);
  const setStudySync = useDesk((state) => state.setStudySync);
  const setLibraryOpen = useDesk((state) => state.setLibraryOpen);
  const lookupAt = useDesk((state) => state.lookupAt);
  const resources = CATALOG.filter((item) => item.kind !== "bible" && !item.permission && installed.includes(item.id));
  const current = resources.find((item) => item.id === activeResource) ?? resources[0];
  const hasInterlinear = resources.some((item) => item.kind === "interlinear");

  useEffect(() => {
    if (current && current.id !== activeResource) setActiveResource(current.id);
  }, [activeResource, current, setActiveResource]);

  return (
    <PaneFrame
      pane="study"
      kicker="Study"
      title={current?.title ?? "Resources"}
      tools={
        current?.syncable ? (
          <button
            type="button"
            className={cn("btn-ghost", studySync && "btn-on")}
            aria-pressed={studySync}
            onClick={() => setStudySync(!studySync)}
          >
            {studySync ? <Link2 className="size-4" /> : <Unlink className="size-4" />}
            {studySync ? "Synced" : "Sync"}
          </button>
        ) : null
      }
    >
      {resources.length ? (
        <div className="border-b border-border px-3 py-2">
          <label className="sr-only" htmlFor="resource-picker">
            Study resource
          </label>
          <select
            id="resource-picker"
            className="field w-full"
            value={current?.id ?? ""}
            onChange={(event) => setActiveResource(event.target.value)}
          >
            {resources.map((item) => (
              <option key={item.id} value={item.id}>
                {item.title}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div className="grid flex-1 place-items-center px-6 text-center">
          <div className="max-w-sm">
            <p className="text-muted">Download a commentary, interlinear, lexicon, or confession. They stay on this device.</p>
            <button type="button" className="btn-primary mt-4" onClick={() => setLibraryOpen(true)}>
              Open library
            </button>
          </div>
        </div>
      )}
      {lookupAt && current && !hasInterlinear ? (
        <p className="border-b border-border px-3 py-2 text-sm text-muted">
          No interlinear is on this device yet. Download the Greek or Hebrew interlinear to look up “{lookupAt.word}”.
        </p>
      ) : null}
      {current?.kind === "commentary" ? <CommentaryView id={current.id} /> : null}
      {current?.kind === "lexicon" ? <LexiconView id={current.id} /> : null}
      {current?.kind === "interlinear" ? <InterlinearView id={current.id} /> : null}
      {current?.kind === "xrefs" ? <XrefView /> : null}
      {current?.kind === "standard" ? <DocumentView id={current.id} /> : null}
      {current ? <p className="border-t border-border px-3 py-2 text-xs text-muted">{catalogItem(current.id)?.license}</p> : null}
    </PaneFrame>
  );
}

function useResource<T>(id: string) {
  const [doc, setDoc] = useState<T | null>(null);
  useEffect(() => {
    let cancel = false;
    void loadInstalled<T>(id).then((next) => {
      if (!cancel) setDoc(next ?? null);
    });
    return () => {
      cancel = true;
    };
  }, [id]);
  return doc;
}

function CommentaryView({ id }: { id: string }) {
  const doc = useResource<CommentaryDoc>(id);
  const passage = useDesk((state) => state.passage);
  const studySync = useDesk((state) => state.studySync);
  const goTo = useDesk((state) => state.goTo);
  const [bookId, setBookId] = useState(passage.bookId);
  const [chapter, setChapter] = useState(passage.chapter);
  const [verse, setVerse] = useState(passage.verse ?? 0);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const books = useMemo(() => (doc ? commentaryBooks(doc) : []), [doc]);
  const results = useMemo(() => (doc ? searchCommentary(doc, deferredQuery) : []), [doc, deferredQuery]);

  useEffect(() => {
    const hit = scriptureHit(results, deferredQuery);
    if (hit) choose(hit);
    // choose closes over the latest passage; re-running on every passage change would fight the picker.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deferredQuery, results]);

  useEffect(() => {
    if (!studySync) return;
    setBookId(passage.bookId);
    setChapter(passage.chapter);
    setVerse(passage.verse ?? 0);
  }, [studySync, passage.bookId, passage.chapter, passage.verse]);

  useEffect(() => {
    if (verse <= 0) return;
    document.getElementById(`note-${bookId}-${chapter}-${verse}`)?.scrollIntoView({ block: "start" });
  }, [bookId, chapter, verse, doc]);

  function choose(next: string) {
    const [nextBook, nextChapter, nextVerse] = next.split(":");
    const chapterN = Number(nextChapter) || 0;
    const verseN = Number(nextVerse) || 0;
    const book = nextBook || bookId;
    setBookId(book);
    setChapter(chapterN);
    setVerse(verseN);
    if (studySync && chapterN > 0) {
      goTo(
        { version: passage.version, bookId: book, chapter: chapterN, verse: verseN > 0 ? verseN : undefined },
        { record: true },
      );
    }
  }

  if (!doc) return <p className="p-4 text-muted">Opening notes…</p>;
  const book = doc.books.find((item) => item.id === bookId);
  const chapterNote = book?.chapters.find((item) => item.n === chapter);
  const name = bookById(bookId)?.name ?? bookId;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PlacePicker
        label="Commentary"
        books={books}
        value={`${bookId}:${chapter}:${verse}`}
        onChange={choose}
        query={query}
        onQuery={setQuery}
        results={results}
        placeholder="Search this commentary, or a passage such as John 1:11"
      />
      <article className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {chapter === 0 && book ? (
          <>
            <p className="kicker">Introduction</p>
            <h3 className="font-serif text-2xl">{bookById(book.id)?.name}</h3>
            <RichText text={book.intro} />
          </>
        ) : chapterNote && book ? (
          <>
            <h3 className="font-serif text-2xl">{chapterNote.heading || `${name} ${chapter}`}</h3>
            {chapterNote.overview ? <RichText text={chapterNote.overview} /> : null}
            {chapterNote.verses.map((item) => (
              <div
                key={item.v}
                id={`note-${book.id}-${chapter}-${item.v}`}
                className={cn("mt-3 border-t border-border pt-3", item.v === verse && "rounded-md bg-surface-2 px-2")}
              >
                <p className="font-serif text-primary">{formatRef({ bookId: book.id, chapter, verse: item.v }, "short")}</p>
                <RichText text={item.note} />
              </div>
            ))}
          </>
        ) : (
          <p className="text-muted">Choose a passage from the contents.</p>
        )}
      </article>
    </div>
  );
}

function LexiconView({ id }: { id: string }) {
  const doc = useResource<LexiconDoc>(id);
  const passage = useDesk((state) => state.passage);
  const lookup = useDesk((state) => state.lookup);
  const studySync = useDesk((state) => state.studySync);
  const installed = useDesk((state) => state.installed);
  const greek = useResource<InterlinearDoc>(installed.includes("tagnt") ? "tagnt" : "none");
  const hebrew = useResource<InterlinearDoc>(installed.includes("tahot") ? "tahot" : "none");
  const [entryId, setEntryId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const verseKey = passage.verse ? `${passage.bookId}.${passage.chapter}.${passage.verse}` : "";
  const verseWords = useMemo(
    () => (studySync ? [...(greek?.verses[verseKey] ?? []), ...(hebrew?.verses[verseKey] ?? [])] : []),
    [studySync, greek, hebrew, verseKey],
  );

  useEffect(() => {
    if (!doc || !lookup) return;
    const hit = findLexeme(doc, lookup);
    if (hit) setEntryId(hit.id);
  }, [doc, lookup]);

  const entry = doc?.entries.find((item) => item.id === entryId) ?? null;
  const matches = useMemo(() => {
    if (!doc) return [];
    const needle = query.trim().toLowerCase();
    const verseOptions = uniqueStrongs(verseWords.map((word) => word.s)).map((strong) => ({
      id: normStrong(strong) || strong,
      label: strong,
    }));
    if (!needle) return verseOptions;
    const found = doc.entries
      .filter((item) => `${item.id} ${item.lemma} ${item.translit} ${item.gloss} ${item.def}`.toLowerCase().includes(needle))
      .slice(0, 40)
      .map((item) => ({ id: item.id, label: `${item.id} · ${item.translit || item.lemma || item.gloss}` }));
    return found.length ? found : verseOptions;
  }, [doc, query, verseWords]);

  useEffect(() => {
    const needle = query.trim();
    if (!needle || !matches.length) return;
    setEntryId(matches[0]?.id ?? null);
  }, [query, matches]);

  if (!doc) return <p className="p-4 text-muted">Opening the lexicon…</p>;
  const showing = entry ?? doc.entries.find((item) => item.id === matches[0]?.id);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-border px-3 py-2">
        <input
          className="field w-full"
          placeholder="Search Strong’s, a lemma, or a gloss"
          aria-label="Search the lexicon"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {query.trim() ? (
          <ul className="mt-2 max-h-40 overflow-y-auto">
            {matches.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className={cn("w-full rounded-md px-2 py-1.5 text-left hover:bg-surface-2", showing?.id === item.id && "bg-surface-2")}
                  onClick={() => setEntryId(item.id)}
                >
                  {item.label}
                </button>
              </li>
            ))}
            {!matches.length ? <li className="px-2 py-2 text-sm text-muted">No entries match.</li> : null}
          </ul>
        ) : (
          <p className="mt-2 text-xs text-muted">Search to reach {doc.entries.length.toLocaleString()} entries.</p>
        )}
      </div>
      <article className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {showing ? <LexiconArticle entry={showing} /> : <p className="text-muted">Search to open an entry.</p>}
      </article>
    </div>
  );
}

function findLexeme(doc: LexiconDoc, raw: string): LexiconEntry | undefined {
  const strong = normStrong(raw);
  if (strong) return doc.entries.find((entry) => entry.id === strong || entry.id.startsWith(strong));
  const word = raw.toLowerCase();
  return doc.entries.find((entry) => entry.gloss.toLowerCase() === word || entry.translit.toLowerCase() === word || entry.lemma.toLowerCase() === word);
}

function LexiconArticle({ entry }: { entry: LexiconEntry }) {
  return (
    <>
      <p className="kicker">{entry.lang} · {entry.pos}</p>
      <h3 className="script-text font-serif text-3xl">{entry.lemma}</h3>
      <p className="text-muted">{entry.translit} · {entry.id}</p>
      <p className="mt-2 font-medium">{entry.gloss}</p>
      <RichText text={entry.def} />
    </>
  );
}

function uniqueStrongs(ids: string[]): string[] {
  return [...new Set(ids)];
}

function InterlinearView({ id }: { id: string }) {
  const doc = useResource<InterlinearDoc>(id);
  const lexicon = useResource<LexiconDoc>(id === "tahot" ? "tbesh" : "tbesg");
  const passage = useDesk((state) => state.passage);
  const studySync = useDesk((state) => state.studySync);
  const lookupAt = useDesk((state) => state.lookupAt);
  const goTo = useDesk((state) => state.goTo);
  const installed = useDesk((state) => state.installed);
  const [picked, setPicked] = useState(`${passage.bookId}.${passage.chapter}.${passage.verse ?? 1}`);
  const [strong, setStrong] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const activeKey = studySync && passage.verse ? `${passage.bookId}.${passage.chapter}.${passage.verse}` : picked;
  const books = useMemo(() => (doc ? interlinearBooks(doc) : []), [doc]);
  const results = useMemo(() => (doc ? searchInterlinear(doc, deferredQuery) : []), [doc, deferredQuery]);
  const words = doc?.verses[activeKey] ?? [];
  const hit = useMemo(() => {
    if (!lookupAt) return -1;
    const [book, chapter, verse] = activeKey.split(".");
    if (lookupAt.bookId !== book || String(lookupAt.chapter) !== chapter || String(lookupAt.verse) !== verse) return -1;
    return matchWord(words, lookupAt.word, lookupAt.occurrence);
  }, [lookupAt, activeKey, words]);
  const entry = lexicon?.entries.find((item) => strong && (item.id === strong || item.id.startsWith(strong)));

  useEffect(() => {
    if (hit < 0) return;
    document.getElementById(`il-word-${id}-${hit}`)?.scrollIntoView({ block: "center" });
  }, [hit, activeKey, id]);

  useEffect(() => {
    if (!parseScriptureRef(deferredQuery.trim()) || !results[0]) return;
    choose(results[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deferredQuery, results]);

  function choose(key: string) {
    const resolved = doc?.verses[key] ? key : resolvePickerId(books, key);
    setPicked(resolved);
    const ref = parseStoredRef(resolved);
    if (studySync && ref?.verse) {
      goTo({ version: passage.version, bookId: ref.bookId, chapter: ref.chapter, verse: ref.verse }, { record: true });
    }
  }

  if (!doc) return <p className="p-4 text-muted">Opening the interlinear…</p>;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PlacePicker
        label="Interlinear"
        books={books}
        value={activeKey}
        onChange={choose}
        query={query}
        onQuery={setQuery}
        results={results}
        placeholder="Search a gloss, or a passage such as John 1:1"
      />
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <p className="text-sm text-muted">{doc.note}</p>
        {words.length ? (
          <>
            <h3 className="mt-3 font-serif text-xl">{formatStored(activeKey)}</h3>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {words.map((word, index) => (
                <button
                  key={`${word.s}-${index}`}
                  id={`il-word-${id}-${index}`}
                  type="button"
                  className={cn("rounded-md border border-border bg-surface px-2 py-2 text-left", strong === word.s && "border-primary", index === hit && "word-hit")}
                  onClick={() => setStrong(normStrong(word.s) || word.s)}
                >
                  <span className="script-text block font-serif text-lg">{word.w}</span>
                  <span className="block text-sm text-muted">{word.t}</span>
                  <span className="block text-sm">{word.g}</span>
                  <span className="text-xs text-accent">{word.s}</span>
                </button>
              ))}
            </div>
            {entry ? (
              <div className="mt-4 rounded-md bg-surface-2 p-3">
                <LexiconArticle entry={entry} />
              </div>
            ) : strong ? (
              <p className="mt-3 text-sm text-muted">
                {installed.includes(id === "tahot" ? "tbesh" : "tbesg") ? `No article for ${strong}.` : `Install the ${id === "tahot" ? "Hebrew" : "Greek"} lexicon to read ${strong}.`}
              </p>
            ) : null}
          </>
        ) : (
          <p className="mt-3 text-muted">No interlinear line for this verse. Choose one from the contents, or click a word in the Bible.</p>
        )}
      </div>
    </div>
  );
}

function formatStored(key: string): string {
  const ref = parseStoredRef(key);
  return ref ? formatRef(ref) : key;
}

function XrefView() {
  const doc = useResource<XrefDoc>("xrefs");
  const passage = useDesk((state) => state.passage);
  const studySync = useDesk((state) => state.studySync);
  const openScripture = useDesk((state) => state.openScripture);
  const [query, setQuery] = useState("");
  const parsed = parseScriptureRef(query);
  const key = query.trim()
    ? parsed?.verse
      ? `${parsed.bookId}.${parsed.chapter}.${parsed.verse}`
      : ""
    : studySync && passage.verse
      ? `${passage.bookId}.${passage.chapter}.${passage.verse}`
      : "";
  const refs = key && doc ? (doc.map[key] ?? []) : [];
  if (!doc) return <p className="p-4 text-muted">Opening cross-references…</p>;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-border px-3 py-2">
        <input
          className="field w-full"
          placeholder="Look up a verse, such as John 3:16"
          aria-label="Look up cross-references"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {query.trim() && !parsed ? <p className="mt-2 text-sm text-muted">Enter a passage such as John 3:16.</p> : null}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <p className="font-serif text-xl">{key ? formatStored(key) : "Choose a verse"}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {refs.map((item) => {
            const ref = parseStoredRef(item);
            if (!ref) return null;
            return (
              <button key={item} type="button" className="rounded-full border border-border px-3 py-2" onClick={() => openScripture(ref)}>
                {formatRef(ref, "short")}
              </button>
            );
          })}
        </div>
        {key && !refs.length ? <p className="mt-3 text-sm text-muted">No cross-reference stored for this verse.</p> : null}
        {!key ? <p className="mt-3 text-sm text-muted">Open a verse in the Bible, or search for one.</p> : null}
        <p className="mt-4 text-xs text-muted">{doc.attribution}</p>
      </div>
    </div>
  );
}

function DocumentView({ id }: { id: string }) {
  const doc = useResource<SermonsDoc>(id);
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const built = useMemo(() => (doc ? documentBooks(doc) : { books: [], bodies: new Map<string, string>() }), [doc]);
  const results = useMemo(() => searchDocuments(built.bodies, built.books, deferredQuery), [built, deferredQuery]);
  const currentId = selected && built.bodies.has(selected) ? selected : (built.books[0]?.chapters[0]?.verses[0]?.id ?? built.books[0]?.chapters[0]?.id ?? "");
  const currentBody = built.bodies.get(currentId) ?? "";
  if (!doc) return <p className="p-4 text-muted">Opening the text…</p>;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <PlacePicker
        label="Document"
        books={built.books}
        value={currentId}
        onChange={setSelected}
        query={query}
        onQuery={setQuery}
        results={results}
        placeholder="Search this text"
      />
      <article className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {currentBody ? (
          <MarkdownView source={currentBody.startsWith("#") ? currentBody : currentBody} />
        ) : (
          <p className="text-muted">Nothing matches.</p>
        )}
      </article>
    </div>
  );
}


type PickerPlace = { bookId: string; chapterId: string; verseId: string };

function scriptureHit(results: SearchHit[], query: string): string | null {
  const ref = parseScriptureRef(query.trim());
  if (!ref?.chapter) return null;
  const verseId = `${ref.bookId}:${ref.chapter}:${ref.verse ?? 0}`;
  if (results.some((hit) => hit.id === verseId)) return verseId;
  const chapterId = `${ref.bookId}:${ref.chapter}:0`;
  return results.some((hit) => hit.id === chapterId) ? chapterId : null;
}

function PlacePicker({
  label,
  books,
  value,
  onChange,
  query,
  onQuery,
  results,
  placeholder,
}: {
  label: string;
  books: PickerBook[];
  value: string;
  onChange: (id: string) => void;
  query: string;
  onQuery: (query: string) => void;
  results: SearchHit[];
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const located = useMemo(() => locatePlace(books, value), [books, value]);
  const book = books.find((item) => item.id === located.bookId) ?? null;
  const chapter = book?.chapters.find((item) => item.id === located.chapterId) ?? null;

  if (!books.length) return <p className="border-b border-border px-3 py-2 text-sm text-muted">Nothing in this resource yet.</p>;

  return (
    <div className="border-b border-border px-3 py-2">
      <div className="flex items-center gap-2">
        <select
          className="field w-0 min-w-0 flex-1"
          aria-label={`${label} book or document`}
          value={book?.id ?? ""}
          onChange={(event) => {
            const next = books.find((item) => item.id === event.target.value);
            const first = next?.chapters[0];
            if (first) onChange(first.id);
          }}
        >
          {!book ? <option value="">Choose</option> : null}
          {books.map((item) => (
            <option key={item.id} value={item.id}>{item.label}</option>
          ))}
        </select>
        <select
          className="field w-0 min-w-0 flex-1"
          aria-label={`${label} chapter or section`}
          value={chapter?.id ?? ""}
          disabled={!book}
          onChange={(event) => onChange(event.target.value)}
        >
          {!chapter ? <option value="">Choose</option> : null}
          {book?.chapters.map((item) => (
            <option key={item.id} value={item.id}>{item.label}</option>
          ))}
        </select>
        {chapter && chapter.verses.length ? (
          <select
            className="field w-20 shrink-0"
            aria-label={`${label} verse`}
            value={located.verseId || chapter.id}
            onChange={(event) => onChange(event.target.value)}
          >
            <option value={chapter.id}>All</option>
            {chapter.verses.map((item) => (
              <option key={item.id} value={item.id}>{item.label}</option>
            ))}
          </select>
        ) : null}
        <button
          type="button"
          className={cn("icon-btn shrink-0", open && "icon-btn-on")}
          aria-label={open ? "Hide search" : "Search"}
          aria-pressed={open}
          onClick={() => {
            setOpen((current) => !current);
            if (open) onQuery("");
          }}
        >
          <Search className="size-4" />
        </button>
      </div>
      {open ? (
        <div className="mt-2">
          <input
            className="field w-full"
            placeholder={placeholder}
            aria-label={placeholder}
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            autoFocus
          />
          {query.trim().length >= 2 ? (
            <ul className="mt-2 max-h-48 overflow-y-auto">
              {results.map((hit) => (
                <li key={hit.id}>
                  <button type="button" className="w-full rounded-md px-2 py-2 text-left hover:bg-surface-2" onClick={() => onChange(hit.id)}>
                    <span className="block font-medium">{hit.label}</span>
                    {hit.detail ? <span className="block truncate text-sm text-muted">{hit.detail}</span> : null}
                  </button>
                </li>
              ))}
              {!results.length ? <li className="px-2 py-2 text-sm text-muted">No matches.</li> : null}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-muted">Type at least two letters, or a passage such as John 1:11.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}

function locatePlace(books: PickerBook[], value: string): PickerPlace {
  for (const book of books) {
    for (const chapter of book.chapters) {
      if (chapter.id === value) return { bookId: book.id, chapterId: chapter.id, verseId: "" };
      const verse = chapter.verses.find((item) => item.id === value);
      if (verse) return { bookId: book.id, chapterId: chapter.id, verseId: verse.id };
    }
  }
  return { bookId: "", chapterId: "", verseId: "" };
}

function matchWord(words: { w: string; t: string; g: string }[], raw: string, occurrence: number): number {
  const key = wordKey(raw);
  if (!key) return -1;
  const hits: number[] = [];
  words.forEach((word, index) => {
    const parts = `${word.g} ${word.w} ${word.t}`.split(/[\s,;/]+/);
    if (parts.some((part) => wordKey(part) === key)) hits.push(index);
  });
  return hits[occurrence] ?? hits[0] ?? -1;
}
