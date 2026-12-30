import { useEffect, useMemo, useState } from "react";
import { Link2, Unlink } from "lucide-react";
import { bookById } from "@/lib/bible/canon";
import { formatRef, parseScriptureRef, parseStoredRef } from "@/lib/bible/refs";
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
            <p className="text-muted">Download a commentary, interlinear, lexicon, or confession. They stay on this device.</p>
            <button type="button" className="btn-primary mt-4" onClick={() => setLibraryOpen(true)}>
              Open library
            </button>
          </div>
        </div>
      )}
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
    if (!doc || !studySync || !lookup) return;
    const hit = findLexeme(doc, lookup);
    if (hit) setEntryId(hit.id);
  }, [doc, studySync, lookup]);

  const entries = useMemo(() => {
    if (!doc) return [];
    const needle = query.trim().toLowerCase();
    const pool = needle
      ? doc.entries.filter((entry) => `${entry.id} ${entry.lemma} ${entry.translit} ${entry.gloss} ${entry.def}`.toLowerCase().includes(needle))
      : doc.entries;
    return pool.slice(0, 40);
  }, [doc, query]);
  const entry = doc?.entries.find((item) => item.id === entryId) ?? entries[0];
  if (!doc) return <p className="p-4 text-muted">Opening the lexicon…</p>;

  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[12rem_minmax(0,1fr)]">
      <aside className="max-h-44 overflow-y-auto border-b border-border md:max-h-none md:border-r md:border-b-0">
        <input className="field m-2 w-[calc(100%-1rem)]" placeholder="Search Strong’s, a lemma, or a gloss" aria-label="Search lexicon" value={query} onChange={(event) => setQuery(event.target.value)} />
        {verseWords.length ? (
          <div className="px-2 pb-2">
            <p className="kicker px-1">This verse</p>
            {uniqueStrongs(verseWords.map((word) => word.s)).map((strong) => (
              <button key={strong} type="button" className="block w-full rounded-md px-2 py-1 text-left text-sm hover:bg-surface-2" onClick={() => setEntryId(normStrong(strong) || strong)}>
                {strong}
              </button>
            ))}
          </div>
        ) : null}
        {entries.map((item) => (
          <button key={item.id} type="button" className={cn("block w-full px-3 py-2 text-left text-sm", item.id === entry?.id && "bg-surface-2")} onClick={() => setEntryId(item.id)}>
            <span className="text-accent">{item.id}</span> {item.translit || item.gloss}
          </button>
        ))}
        {doc.entries.length > entries.length ? <p className="px-3 py-2 text-xs text-muted">Search to narrow {doc.entries.length.toLocaleString()} entries.</p> : null}
      </aside>
      <article className="min-h-0 overflow-y-auto px-4 py-3">
        {entry ? <LexiconArticle entry={entry} /> : <p className="text-muted">No lexicon entry.</p>}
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
  const openScripture = useDesk((state) => state.openScripture);
  const installed = useDesk((state) => state.installed);
  const [picked, setPicked] = useState(1);
  const [strong, setStrong] = useState<string | null>(null);
  const verseNumbers = useMemo(() => {
    if (!doc) return [];
    const prefix = `${passage.bookId}.${passage.chapter}.`;
    const numbers = new Set<number>();
    for (const key of Object.keys(doc.verses)) {
      if (!key.startsWith(prefix)) continue;
      const verse = Number(key.slice(prefix.length));
      if (verse) numbers.add(verse);
    }
    return [...numbers].sort((a, b) => a - b);
  }, [doc, passage.bookId, passage.chapter]);
  const activeVerse = studySync ? (passage.verse ?? verseNumbers[0] ?? 1) : picked;
  const activeKey = `${passage.bookId}.${passage.chapter}.${activeVerse}`;
  const words = doc?.verses[activeKey] ?? [];
  const entry = lexicon?.entries.find((item) => strong && (item.id === strong || item.id.startsWith(strong)));

  if (!doc) return <p className="p-4 text-muted">Opening the interlinear…</p>;
  return (
    <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
      <p className="text-sm text-muted">{doc.note}</p>
      <div className="mt-3 flex flex-wrap gap-1">
        {verseNumbers.map((verse) => (
          <button
            key={verse}
            type="button"
            className={cn("rounded-full border px-2.5 py-1 text-sm", verse === activeVerse ? "border-primary bg-primary text-primary-fg" : "border-border")}
            onClick={() => {
              setPicked(verse);
              if (studySync) openScripture({ bookId: passage.bookId, chapter: passage.chapter, verse });
            }}
          >
            {verse}
          </button>
        ))}
      </div>
      {words.length ? (
        <>
          <h3 className="mt-3 font-serif text-xl">{formatStored(activeKey)}</h3>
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
        <p className="mt-3 text-muted">No interlinear line for this verse. Open a verse in the Bible while this pane is synced.</p>
      )}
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

function DocumentView({ id }: { id: string }) {
  const doc = useResource<SermonsDoc>(id);
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const items = useMemo(() => {
    if (!doc) return [];
    const needle = query.trim().toLowerCase();
    if (!needle) return doc.items;
    return doc.items.filter((item) => `${item.title} ${item.body}`.toLowerCase().includes(needle));
  }, [doc, query]);
  const current = items.find((item) => item.id === selected) ?? items[0];
  if (!doc) return <p className="p-4 text-muted">Opening the text…</p>;
  return (
    <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[12rem_minmax(0,1fr)]">
      <aside className="max-h-36 overflow-y-auto border-b border-border md:max-h-none md:border-r md:border-b-0">
        <input className="field m-2 w-[calc(100%-1rem)]" placeholder="Search" aria-label="Search this collection" value={query} onChange={(event) => setQuery(event.target.value)} />
        {items.map((item) => (
          <button key={item.id} type="button" className={cn("block w-full px-3 py-3 text-left text-sm", item.id === current?.id && "bg-surface-2")} onClick={() => setSelected(item.id)}>
            <span className="block font-medium">{item.title}</span>
            {item.passage ? <span className="text-muted">{item.passage}</span> : null}
          </button>
        ))}
      </aside>
      <article className="min-h-0 overflow-y-auto px-4 py-3">
        {current ? <MarkdownView source={`# ${current.title}\n\n${current.body}`} /> : <p className="text-muted">Nothing matches.</p>}
      </article>
    </div>
  );
}
