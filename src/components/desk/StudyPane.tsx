import { useEffect, useMemo, useState } from "react";
import { Link2, Search, Unlink } from "lucide-react";
import { BOOKS, bookById } from "@/lib/bible/canon";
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

  useEffect(() => {
    if (!studySync) return;
    setBookId(passage.bookId);
    setChapter(passage.chapter);
    setVerse(passage.verse ?? 0);
  }, [studySync, passage.bookId, passage.chapter, passage.verse]);

  const options = useMemo(() => (doc ? commentaryOptions(doc) : []), [doc]);
  const exact = `${bookId}:${chapter}:${verse}`;
  const chapterId = `${bookId}:${chapter}:0`;
  const selected = options.some((item) => item.id === exact)
    ? exact
    : options.some((item) => item.id === chapterId)
      ? chapterId
      : options.find((item) => item.id.startsWith(`${bookId}:`))?.id ?? options[0]?.id ?? "";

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
      <ContentsBar label="Commentary contents" value={selected} options={options} query={query} onQuery={setQuery} onChange={choose} />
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
  const verseWords = studySync ? [...(greek?.verses[verseKey] ?? []), ...(hebrew?.verses[verseKey] ?? [])] : [];

  useEffect(() => {
    if (!doc || !lookup) return;
    const hit = findLexeme(doc, lookup);
    if (hit) setEntryId(hit.id);
  }, [doc, lookup]);

  const entry = doc?.entries.find((item) => item.id === entryId) ?? null;
  const options = useMemo(() => {
    if (!doc) return [];
    const needle = query.trim().toLowerCase();
    const verseOptions = uniqueStrongs(verseWords.map((word) => word.s)).map((strong) => ({
      id: normStrong(strong) || strong,
      label: strong,
      group: "This verse",
    }));
    const pool = needle
      ? doc.entries.filter((item) => `${item.id} ${item.lemma} ${item.translit} ${item.gloss} ${item.def}`.toLowerCase().includes(needle))
      : doc.entries;
    const listed = pool.slice(0, needle ? 200 : 60).map((item) => ({
      id: item.id,
      label: `${item.id} · ${item.translit || item.lemma || item.gloss}`,
      group: needle ? "Matches" : "Lexicon",
    }));
    const merged = [...verseOptions, ...listed];
    if (entry && !merged.some((item) => item.id === entry.id)) {
      merged.unshift({ id: entry.id, label: `${entry.id} · ${entry.translit || entry.lemma || entry.gloss}`, group: "Open" });
    }
    return merged;
  }, [doc, query, verseWords, entry]);

  if (!doc) return <p className="p-4 text-muted">Opening the lexicon…</p>;
  const showing = entry ?? doc.entries.find((item) => item.id === options[0]?.id);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ContentsBar
        label="Lexicon contents"
        value={showing?.id ?? ""}
        options={options}
        query={query}
        onQuery={setQuery}
        placeholder="Search Strong’s, a lemma, or a gloss"
        onChange={setEntryId}
      />
      <article className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {showing ? <LexiconArticle entry={showing} /> : <p className="text-muted">Search to open an entry.</p>}
        {!query && doc.entries.length > 60 ? (
          <p className="mt-4 text-xs text-muted">Search to reach the rest of {doc.entries.length.toLocaleString()} entries.</p>
        ) : null}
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
  const activeKey = studySync && passage.verse ? `${passage.bookId}.${passage.chapter}.${passage.verse}` : picked;
  const options = useMemo(() => interlinearOptions(doc, activeKey), [doc, activeKey]);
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

  function choose(key: string) {
    setPicked(key);
    const ref = parseStoredRef(key);
    if (studySync && ref?.verse) {
      goTo({ version: passage.version, bookId: ref.bookId, chapter: ref.chapter, verse: ref.verse }, { record: true });
    }
  }

  if (!doc) return <p className="p-4 text-muted">Opening the interlinear…</p>;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ContentsBar label="Interlinear contents" value={activeKey} options={options} query={query} onQuery={setQuery} onChange={choose} />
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
  const options = refs.flatMap((item) => {
    const ref = parseStoredRef(item);
    if (!ref) return [];
    return [{ id: item, label: formatRef(ref, "short"), group: key ? formatStored(key) : "Cross-references" }];
  });
  if (!doc) return <p className="p-4 text-muted">Opening cross-references…</p>;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ContentsBar
        label="Cross-references"
        value=""
        options={options}
        query={query}
        onQuery={setQuery}
        filter={false}
        placeholder="Look up a verse, such as John 3:16"
        onChange={(next) => {
          const ref = parseStoredRef(next);
          if (ref) openScripture(ref);
        }}
      />
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        <p className="font-serif text-xl">{key ? formatStored(key) : "Choose a verse"}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {options.map((item) => (
            <button key={item.id} type="button" className="rounded-full border border-border px-3 py-2" onClick={() => {
              const ref = parseStoredRef(item.id);
              if (ref) openScripture(ref);
            }}>
              {item.label}
            </button>
          ))}
        </div>
        {key && !options.length ? <p className="mt-3 text-sm text-muted">No cross-reference stored for this verse.</p> : null}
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
  const options = useMemo(() => (doc ? documentOptions(doc) : []), [doc]);
  const current = options.find((item) => item.id === selected) ?? options[0];
  if (!doc) return <p className="p-4 text-muted">Opening the text…</p>;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ContentsBar
        label="Document contents"
        value={current?.id ?? ""}
        options={options}
        query={query}
        onQuery={setQuery}
        onChange={setSelected}
      />
      <article className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {current ? (
          <MarkdownView source={current.body.startsWith("#") ? current.body : `# ${current.group ?? current.label}\n\n${current.body}`} />
        ) : (
          <p className="text-muted">Nothing matches.</p>
        )}
      </article>
    </div>
  );
}

type TocOption = { id: string; label: string; group?: string };

function ContentsBar({
  label,
  value,
  options,
  onChange,
  query,
  onQuery,
  filter = true,
  placeholder = "Search",
}: {
  label: string;
  value: string;
  options: TocOption[];
  onChange: (id: string) => void;
  query: string;
  onQuery: (query: string) => void;
  filter?: boolean;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const shown = useMemo(() => {
    const needle = filter ? query.trim().toLowerCase() : "";
    const pool = needle
      ? options.filter((item) => `${item.group ?? ""} ${item.label}`.toLowerCase().includes(needle))
      : options;
    if (value && !pool.some((item) => item.id === value)) {
      const current = options.find((item) => item.id === value);
      if (current) return [current, ...pool];
    }
    return pool;
  }, [options, query, value, filter]);
  const groups = useMemo(() => {
    const out: { name: string; items: TocOption[] }[] = [];
    for (const item of shown) {
      const name = item.group ?? "";
      const last = out[out.length - 1];
      if (last && last.name === name) last.items.push(item);
      else out.push({ name, items: [item] });
    }
    return out;
  }, [shown]);

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border px-3 py-2">
      <label className="sr-only" htmlFor={`toc-${label}`}>{label}</label>
      <select
        id={`toc-${label}`}
        className="field min-w-0 flex-1"
        value={shown.some((item) => item.id === value) ? value : ""}
        onChange={(event) => onChange(event.target.value)}
      >
        {!shown.length || !shown.some((item) => item.id === value) ? (
          <option value="">{shown.length ? "Jump to…" : "Nothing in this list"}</option>
        ) : null}
        {groups.map((group, groupIndex) =>
          group.name ? (
            <optgroup key={`${group.name}-${groupIndex}`} label={group.name}>
              {group.items.map((item, index) => (
                <option key={`${item.id}-${index}`} value={item.id}>{item.label}</option>
              ))}
            </optgroup>
          ) : (
            group.items.map((item, index) => (
              <option key={`${item.id}-${index}`} value={item.id}>{item.label}</option>
            ))
          ),
        )}
      </select>
      <button
        type="button"
        className={cn("icon-btn", open && "icon-btn-on")}
        aria-label={open ? "Hide search" : "Search"}
        aria-pressed={open}
        onClick={() => {
          setOpen((current) => !current);
          if (open) onQuery("");
        }}
      >
        <Search className="size-4" />
      </button>
      {open ? (
        <input
          className="field min-w-0 flex-1"
          placeholder={placeholder}
          aria-label={placeholder}
          value={query}
          onChange={(event) => onQuery(event.target.value)}
        />
      ) : null}
    </div>
  );
}

const BOOK_ORDER = new Map(BOOKS.map((book, index) => [book.id, index]));

function commentaryOptions(doc: CommentaryDoc): TocOption[] {
  const options: TocOption[] = [];
  for (const book of doc.books) {
    const name = bookById(book.id)?.name ?? book.id;
    if (book.intro.trim()) options.push({ id: `${book.id}:0:0`, label: `${name} · introduction`, group: name });
    for (const chapter of book.chapters) {
      options.push({ id: `${book.id}:${chapter.n}:0`, label: `${name} ${chapter.n}`, group: name });
      for (const verse of chapter.verses) {
        options.push({
          id: `${book.id}:${chapter.n}:${verse.v}`,
          label: formatRef({ bookId: book.id, chapter: chapter.n, verse: verse.v }, "short"),
          group: name,
        });
      }
    }
  }
  return options;
}

function interlinearOptions(doc: InterlinearDoc | null, activeKey: string): TocOption[] {
  if (!doc) return [];
  const keys = Object.keys(doc.verses);
  keys.sort((a, b) => compareVerseKey(a, b));
  const options = keys.map((key) => ({
    id: key,
    label: formatStored(key),
    group: bookById(key.split(".")[0] ?? "")?.name ?? "Passage",
  }));
  if (activeKey && !options.some((item) => item.id === activeKey)) {
    options.unshift({ id: activeKey, label: formatStored(activeKey), group: "Passage" });
  }
  return options;
}

function compareVerseKey(a: string, b: string): number {
  const [ab, ac, av] = a.split(".");
  const [bb, bc, bv] = b.split(".");
  return (BOOK_ORDER.get(ab ?? "") ?? 999) - (BOOK_ORDER.get(bb ?? "") ?? 999)
    || Number(ac) - Number(bc)
    || Number(av) - Number(bv);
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

function documentOptions(doc: SermonsDoc): (TocOption & { body: string })[] {
  const options: (TocOption & { body: string })[] = [];
  for (const item of doc.items) {
    const slices = splitDocument(item.body, item.title);
    slices.forEach((slice, index) => {
      options.push({
        id: `${item.id}::${index}`,
        label: slice.label,
        group: item.title,
        body: slice.body,
      });
    });
  }
  return options;
}

function splitDocument(body: string, title: string): { label: string; body: string }[] {
  const lines = body.split("\n");
  const chunks: { label: string; lines: string[] }[] = [];
  let current: { label: string; lines: string[] } | null = null;
  for (const line of lines) {
    const heading = /^(#{2,3})\s+(.*)$/.exec(line);
    if (heading) {
      current = { label: heading[2].replace(/\s+/g, " ").trim(), lines: [line] };
      chunks.push(current);
    } else if (!current) {
      current = { label: title, lines: [line] };
      chunks.push(current);
    } else {
      current.lines.push(line);
    }
  }
  const slices = chunks
    .map((chunk) => ({ label: chunk.label, body: chunk.lines.join("\n").trim() }))
    .filter((chunk) => chunk.body);
  return slices.length ? slices : [{ label: title, body }];
}
