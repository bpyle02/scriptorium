import { useEffect, useMemo, useState } from "react";
import { Link2, Unlink } from "lucide-react";
import { bookById } from "@/lib/bible/canon";
import { formatRef, parseScriptureRef, parseStoredRef } from "@/lib/bible/refs";
import { normalizeWord } from "@/lib/bible/words";
import { CATALOG, catalogItem } from "@/lib/library/catalog";
import type {
  CommentaryDoc,
  DictionaryDoc,
  DictionaryEntry,
  InterlinearDoc,
  LexiconDoc,
  LexiconEntry,
  SermonsDoc,
  XrefDoc,
} from "@/lib/library/docs";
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
  const resources = CATALOG.filter((item) => item.kind !== "bible" && !item.permission && installed.includes(item.id));
  const current = resources.find((item) => item.id === activeResource) ?? resources[0];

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
            <p className="text-muted">Download a commentary, interlinear, dictionary, or lexicon. They stay on this device.</p>
            <button type="button" className="btn-primary mt-4" onClick={() => setLibraryOpen(true)}>
              Open library
            </button>
          </div>
        </div>
      )}
      {current?.id === "commentary" ? <CommentaryView /> : null}
      {current?.id === "dictionary" ? <DictionaryView /> : null}
      {current?.id === "lexicon" ? <LexiconView /> : null}
      {current?.id === "interlinear" ? <InterlinearView /> : null}
      {current?.id === "xrefs" ? <XrefView /> : null}
      {current?.id === "sermons" ? <SermonView /> : null}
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

function CommentaryView() {
  const doc = useResource<CommentaryDoc>("commentary");
  const passage = useDesk((state) => state.passage);
  const studySync = useDesk((state) => state.studySync);
  const [bookId, setBookId] = useState(passage.bookId);
  const [chapter, setChapter] = useState(passage.chapter);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!studySync) return;
    setBookId(passage.bookId);
    setChapter(passage.chapter);
  }, [studySync, passage.bookId, passage.chapter]);

  const book = doc?.books.find((item) => item.id === bookId);
  const chapterNote = book?.chapters.find((item) => item.n === chapter);
  const filteredBooks = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!doc) return [];
    if (!needle) return doc.books;
    return doc.books.filter((item) => {
      const name = bookById(item.id)?.name.toLowerCase() ?? item.id;
      return (
        name.includes(needle) ||
        item.intro.toLowerCase().includes(needle) ||
        item.chapters.some((ch) => ch.heading.toLowerCase().includes(needle) || ch.overview.toLowerCase().includes(needle))
      );
    });
  }, [doc, query]);

  if (!doc) return <p className="p-4 text-muted">Opening notes…</p>;
  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[11rem_minmax(0,1fr)]">
      <aside className="max-h-40 overflow-y-auto border-b border-border md:max-h-none md:border-r md:border-b-0">
        <input className="field m-2 w-[calc(100%-1rem)]" placeholder="Search notes" value={query} aria-label="Search study notes" onChange={(event) => setQuery(event.target.value)} />
        {filteredBooks.map((item) => (
          <button
            key={item.id}
            type="button"
            className={cn("block w-full px-3 py-2 text-left text-sm", item.id === bookId && "bg-surface-2")}
            onClick={() => {
              setBookId(item.id);
              setChapter(item.chapters[0]?.n ?? 1);
            }}
          >
            {bookById(item.id)?.name ?? item.id}
          </button>
        ))}
      </aside>
      <article className="min-h-0 overflow-y-auto px-4 py-3">
        {book ? (
          <>
            <p className="kicker">Book</p>
            <h3 className="font-serif text-2xl">{bookById(book.id)?.name}</h3>
            <RichText text={book.intro} />
            {book.chapters.length ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {book.chapters.map((item) => (
                  <button key={item.n} type="button" className={cn("rounded-full border px-3 py-1 text-sm", item.n === chapter ? "border-primary bg-primary text-primary-fg" : "border-border")} onClick={() => setChapter(item.n)}>
                    {item.n}
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted">Introduction only. Write your own chapter notes in the Notes pane.</p>
            )}
            {chapterNote ? (
              <div className="mt-4">
                <h4 className="font-serif text-xl">{chapterNote.heading}</h4>
                <RichText text={chapterNote.overview} />
                {chapterNote.verses.map((item) => (
                  <div key={item.v} className="mt-3 border-t border-border pt-3">
                    <p className="font-serif text-primary">{formatRef({ bookId: book.id, chapter: chapterNote.n, verse: item.v }, "short")}</p>
                    <RichText text={item.note} />
                  </div>
                ))}
              </div>
            ) : null}
          </>
        ) : (
          <p className="text-muted">Choose a book.</p>
        )}
      </article>
    </div>
  );
}

function DictionaryView() {
  const doc = useResource<DictionaryDoc>("dictionary");
  const lookup = useDesk((state) => state.lookup);
  const studySync = useDesk((state) => state.studySync);
  const [entryId, setEntryId] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!doc || !studySync || !lookup) return;
    const hit = matchDictionary(doc.entries, lookup);
    if (hit) setEntryId(hit.id);
  }, [doc, studySync, lookup]);

  const entries = useMemo(() => {
    if (!doc) return [];
    const needle = query.trim().toLowerCase();
    if (!needle) return doc.entries;
    return doc.entries.filter((entry) => entry.title.toLowerCase().includes(needle) || entry.aliases.some((alias) => alias.includes(needle)) || entry.body.toLowerCase().includes(needle));
  }, [doc, query]);
  const entry = doc?.entries.find((item) => item.id === (entryId ?? entries[0]?.id)) ?? entries[0];

  if (!doc) return <p className="p-4 text-muted">Opening the dictionary…</p>;
  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[11rem_minmax(0,1fr)]">
      <aside className="max-h-40 overflow-y-auto border-b border-border md:max-h-none md:border-r md:border-b-0">
        <input className="field m-2 w-[calc(100%-1rem)]" placeholder="Search dictionary" aria-label="Search dictionary" value={query} onChange={(event) => setQuery(event.target.value)} />
        {entries.map((item) => (
          <button key={item.id} type="button" className={cn("block w-full px-3 py-2 text-left text-sm", item.id === entry?.id && "bg-surface-2")} onClick={() => setEntryId(item.id)}>
            {item.title}
          </button>
        ))}
      </aside>
      <article className="min-h-0 overflow-y-auto px-4 py-3">
        {entry ? (
          <>
            <p className="kicker">{studySync && lookup ? `From “${lookup}”` : "Article"}</p>
            <h3 className="font-serif text-2xl">{entry.title}</h3>
            <RichText text={entry.body} />
            {entry.see?.length ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {entry.see.map((id) => {
                  const target = doc.entries.find((item) => item.id === id);
                  if (!target) return null;
                  return (
                    <button key={id} type="button" className="rounded-full border border-border px-3 py-1 text-sm" onClick={() => setEntryId(id)}>
                      {target.title}
                    </button>
                  );
                })}
              </div>
            ) : null}
            {studySync && lookup && !matchDictionary(doc.entries, lookup) ? (
              <p className="mt-3 text-sm text-muted">No article for “{lookup}”. Try the lexicon, or search above.</p>
            ) : null}
          </>
        ) : (
          <p className="text-muted">No articles match.</p>
        )}
      </article>
    </div>
  );
}

function matchDictionary(entries: DictionaryEntry[], raw: string): DictionaryEntry | undefined {
  const word = normalizeWord(raw);
  if (!word) return undefined;
  return (
    entries.find((entry) => entry.aliases.includes(word)) ||
    (word.endsWith("s") ? entries.find((entry) => entry.aliases.includes(word.slice(0, -1))) : undefined) ||
    (word.endsWith("eth") ? entries.find((entry) => entry.aliases.includes(word.slice(0, -3))) : undefined)
  );
}

function LexiconView() {
  const doc = useResource<LexiconDoc>("lexicon");
  const interlinear = useResource<InterlinearDoc>("interlinear");
  const passage = useDesk((state) => state.passage);
  const lookup = useDesk((state) => state.lookup);
  const studySync = useDesk((state) => state.studySync);
  const installed = useDesk((state) => state.installed);
  const [entryId, setEntryId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const verseKey = passage.verse ? `${passage.bookId}.${passage.chapter}.${passage.verse}` : "";
  const verseWords = studySync && installed.includes("interlinear") ? (interlinear?.verses[verseKey] ?? []) : [];

  useEffect(() => {
    if (!doc || !studySync || !lookup) return;
    const hit = doc.entries.find((entry) => entry.id.toLowerCase() === lookup.toLowerCase() || entry.gloss.toLowerCase().includes(lookup.toLowerCase()));
    if (hit) setEntryId(hit.id);
  }, [doc, studySync, lookup]);

  const entries = useMemo(() => {
    if (!doc) return [];
    const needle = query.trim().toLowerCase();
    if (!needle) return doc.entries;
    return doc.entries.filter((entry) => `${entry.id} ${entry.lemma} ${entry.translit} ${entry.gloss} ${entry.def}`.toLowerCase().includes(needle));
  }, [doc, query]);
  const entry = doc?.entries.find((item) => item.id === (entryId ?? entries[0]?.id)) ?? entries[0];
  if (!doc) return <p className="p-4 text-muted">Opening the lexicon…</p>;

  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[12rem_minmax(0,1fr)]">
      <aside className="max-h-44 overflow-y-auto border-b border-border md:max-h-none md:border-r md:border-b-0">
        <input className="field m-2 w-[calc(100%-1rem)]" placeholder="Search Strong’s" aria-label="Search lexicon" value={query} onChange={(event) => setQuery(event.target.value)} />
        {verseWords.length ? (
          <div className="px-2 pb-2">
            <p className="kicker px-1">This verse</p>
            {uniqueStrongs(verseWords.map((word) => word.s)).map((id) => (
              <button key={id} type="button" className="block w-full rounded-md px-2 py-1 text-left text-sm hover:bg-surface-2" onClick={() => setEntryId(id)}>
                {id}
              </button>
            ))}
          </div>
        ) : null}
        {entries.map((item) => (
          <button key={item.id} type="button" className={cn("block w-full px-3 py-2 text-left text-sm", item.id === entry?.id && "bg-surface-2")} onClick={() => setEntryId(item.id)}>
            <span className="text-accent">{item.id}</span> {item.translit}
          </button>
        ))}
      </aside>
      <article className="min-h-0 overflow-y-auto px-4 py-3">
        {entry ? <LexiconArticle entry={entry} /> : <p className="text-muted">No lexicon entry.</p>}
      </article>
    </div>
  );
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

function InterlinearView() {
  const doc = useResource<InterlinearDoc>("interlinear");
  const lexicon = useResource<LexiconDoc>("lexicon");
  const passage = useDesk((state) => state.passage);
  const studySync = useDesk((state) => state.studySync);
  const openScripture = useDesk((state) => state.openScripture);
  const installed = useDesk((state) => state.installed);
  const [picked, setPicked] = useState("jhn.1.1");
  const [strong, setStrong] = useState<string | null>(null);
  const syncedKey = passage.verse ? `${passage.bookId}.${passage.chapter}.${passage.verse}` : "";
  const activeKey = studySync ? syncedKey : picked;
  const words = doc?.verses[activeKey] ?? [];
  const entry = lexicon?.entries.find((item) => item.id === strong);

  if (!doc) return <p className="p-4 text-muted">Opening the interlinear…</p>;
  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[12rem_minmax(0,1fr)]">
      <aside className="max-h-40 overflow-y-auto border-b border-border md:max-h-none md:border-r md:border-b-0">
        <p className="kicker px-3 pt-3">Passages</p>
        {doc.passages.map((item) => (
          <button
            key={item.ref}
            type="button"
            className={cn("block w-full px-3 py-2 text-left text-sm", item.ref === activeKey && "bg-surface-2")}
            onClick={() => {
              setPicked(item.ref);
              if (!studySync) return;
              const ref = parseStoredRef(item.ref);
              if (ref) openScripture(ref);
            }}
          >
            {item.label}
          </button>
        ))}
      </aside>
      <article className="min-h-0 overflow-y-auto px-4 py-3">
        <p className="text-sm text-muted">{doc.note}</p>
        {words.length ? (
          <>
            <h3 className="mt-2 font-serif text-xl">{formatStored(activeKey)}</h3>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {words.map((word, index) => (
                <button
                  key={`${word.s}-${index}`}
                  type="button"
                  className={cn("rounded-md border border-border bg-surface px-2 py-2 text-left", strong === word.s && "border-primary")}
                  onClick={() => setStrong(word.s)}
                >
                  <span className="script-text block font-serif text-lg">{word.w}</span>
                  <span className="block text-sm text-muted">{word.t}</span>
                  <span className="block text-sm">{word.g}</span>
                  <span className="text-xs text-accent">{word.s}</span>
                </button>
              ))}
            </div>
            {entry && installed.includes("lexicon") ? (
              <div className="mt-4 rounded-md bg-surface-2 p-3">
                <LexiconArticle entry={entry} />
              </div>
            ) : strong ? (
              <p className="mt-3 text-sm text-muted">Install the lexicon to read {strong}.</p>
            ) : null}
          </>
        ) : (
          <p className="mt-3 text-muted">
            {studySync
              ? "No interlinear line for this verse. Choose a passage from the contents, and the Bible will follow."
              : "Choose a passage."}
          </p>
        )}
      </article>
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
  const key = studySync && passage.verse
    ? `${passage.bookId}.${passage.chapter}.${passage.verse}`
    : parsed?.verse
      ? `${parsed.bookId}.${parsed.chapter}.${parsed.verse}`
      : "";
  const refs = key && doc ? (doc.map[key] ?? []) : [];
  if (!doc) return <p className="p-4 text-muted">Opening cross-references…</p>;
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
      <input className="field w-full" placeholder="Look up a verse, such as John 3:16" aria-label="Look up cross-references" value={query} onChange={(event) => setQuery(event.target.value)} />
      <p className="mt-3 font-serif text-xl">{key ? formatStored(key) : "Choose a verse"}</p>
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
      <p className="mt-4 text-xs text-muted">{doc.attribution}</p>
    </div>
  );
}

function SermonView() {
  const doc = useResource<SermonsDoc>("sermons");
  const passage = useDesk((state) => state.passage);
  const studySync = useDesk((state) => state.studySync);
  const [id, setId] = useState<string | null>(null);

  useEffect(() => {
    if (!doc || !studySync) return;
    const match = doc.items.find((item) => {
      const ref = parseScriptureRef(item.passage);
      return ref && ref.bookId === passage.bookId && ref.chapter === passage.chapter;
    });
    if (match) setId(match.id);
  }, [doc, studySync, passage.bookId, passage.chapter]);

  const sermon = doc?.items.find((item) => item.id === (id ?? doc.items[0]?.id));
  if (!doc) return <p className="p-4 text-muted">Opening homilies…</p>;
  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[12rem_minmax(0,1fr)]">
      <aside className="max-h-36 overflow-y-auto border-b border-border md:max-h-none md:border-r md:border-b-0">
        {doc.items.map((item) => (
          <button key={item.id} type="button" className={cn("block w-full px-3 py-3 text-left text-sm", item.id === sermon?.id && "bg-surface-2")} onClick={() => setId(item.id)}>
            <span className="block font-medium">{item.title}</span>
            <span className="text-muted">{item.passage}</span>
          </button>
        ))}
      </aside>
      <article className="min-h-0 overflow-y-auto px-4 py-3">
        {sermon ? (
          <>
            <p className="kicker">{sermon.passage}</p>
            <MarkdownView source={`# ${sermon.title}\n\n${sermon.body}`} />
          </>
        ) : null}
      </article>
    </div>
  );
}
