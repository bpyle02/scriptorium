import { useMemo, useState } from "react";
import { Download, Mail, Search, Trash2 } from "lucide-react";
import { CATALOG, permissionMailto, type CatalogItem, type ResourceKind } from "@/lib/library/catalog";
import { useDesk } from "@/lib/desk/store";
import { cn } from "@/lib/utils";

const FILTERS: { id: "all" | "installed" | ResourceKind | "permission"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "installed", label: "On this device" },
  { id: "bible", label: "Bibles" },
  { id: "commentary", label: "Commentaries" },
  { id: "interlinear", label: "Interlinear" },
  { id: "lexicon", label: "Lexicons" },
  { id: "standard", label: "Creeds" },
  { id: "xrefs", label: "Cross-references" },
  { id: "permission", label: "Needs permission" },
];

export function LibraryScreen({ variant }: { variant: "page" | "dialog" }) {
  const installed = useDesk((state) => state.installed);
  const installResource = useDesk((state) => state.installResource);
  const removeResource = useDesk((state) => state.removeResource);
  const setLibraryOpen = useDesk((state) => state.setLibraryOpen);
  const memoryOk = useDesk((state) => state.memoryOk);
  const [status, setStatus] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const [language, setLanguage] = useState("all");
  const free = CATALOG.filter((item) => !item.permission);
  const locked = CATALOG.filter((item) => item.permission);
  const languages = useMemo(() => [...new Set(CATALOG.map((item) => item.language))].sort((a, b) => a.localeCompare(b)), []);
  const hasBible = installed.some((id) => CATALOG.find((item) => item.id === id)?.kind === "bible" && !CATALOG.find((item) => item.id === id)?.permission);
  const needle = query.trim().toLowerCase();

  const visibleFree = useMemo(() => {
    return free.filter((item) => {
      if (filter === "permission") return false;
      if (filter === "installed" && !installed.includes(item.id)) return false;
      if (filter !== "all" && filter !== "installed" && item.kind !== filter) return false;
      if (language !== "all" && item.language !== language) return false;
      return matches(item, needle);
    });
  }, [free, filter, installed, needle, language]);

  const visibleLocked = useMemo(() => {
    if (filter === "installed") return [];
    return locked.filter((item) => {
      if (filter !== "all" && filter !== "permission" && item.kind !== filter) return false;
      if (language !== "all" && item.language !== language) return false;
      return matches(item, needle);
    });
  }, [locked, filter, needle, language]);

  async function install(item: CatalogItem) {
    setBusy(item.id);
    setStatus((current) => ({ ...current, [item.id]: "Downloading…" }));
    try {
      await installResource(item.id, (message) => setStatus((current) => ({ ...current, [item.id]: message })));
      setStatus((current) => ({ ...current, [item.id]: "" }));
    } catch (error) {
      setStatus((current) => ({
        ...current,
        [item.id]: error instanceof Error ? error.message : "Could not download.",
      }));
    } finally {
      setBusy(null);
    }
  }

  async function installRecommended() {
    const queue = free.filter((item) => item.recommended && !installed.includes(item.id));
    for (const item of queue) await install(item);
  }

  return (
    <div className={cn(variant === "page" && "safe-pad flex h-dvh flex-col overflow-hidden bg-bg text-fg")}>
      <div className={cn(variant === "page" && "min-h-0 flex-1 overflow-y-auto")}>
      <div className={cn("mx-auto grid max-w-6xl gap-8", variant === "page" ? "px-5 py-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:py-12" : "")}>
        <div>
          <p className="kicker">On this device</p>
          <h1 className="font-serif text-4xl text-balance">{variant === "page" ? "Build your library" : "Library"}</h1>
          <p className="mt-3 max-w-prose text-muted">
            Download a translation, commentary, lexicon, or confession. It is saved on this device and can be read without a connection. If you connect a server in Settings, the same downloads are shared with your other devices.
          </p>
          {variant === "page" ? (
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" className="btn-primary" disabled={busy !== null} onClick={() => void installRecommended()}>
                <Download className="size-4" />
                Download recommended
              </button>
              <button type="button" className="btn-ghost" disabled={!hasBible} onClick={() => setLibraryOpen(false)}>
                {hasBible ? "Enter the desk" : "Add a Bible first"}
              </button>
            </div>
          ) : null}
          {!memoryOk ? (
            <p className="mt-3 text-sm text-primary">This browser is blocking durable storage. Notes may not survive a refresh. Export them from settings.</p>
          ) : null}
        </div>
        <div>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <input
              className="field w-full py-2 pr-3 pl-9"
              value={query}
              placeholder="Search titles, languages, or sources"
              aria-label="Search the library"
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="library-language">Language</label>
            <select id="library-language" className="field" value={language} onChange={(event) => setLanguage(event.target.value)}>
              <option value="all">All languages</option>
              {languages.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </div>
          <div className="mt-3 flex gap-2 overflow-x-auto pb-1" role="toolbar" aria-label="Filter the library">
            {FILTERS.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={filter === item.id}
                className={cn("shrink-0 rounded-full border px-3 py-1 text-sm", filter === item.id ? "border-primary bg-primary text-primary-fg" : "border-border")}
                onClick={() => setFilter(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted">{visibleFree.length + visibleLocked.length} shown</p>
          <ul className="mt-3 space-y-3">
            {visibleFree.map((item) => {
              const onDevice = installed.includes(item.id);
              return (
                <li key={item.id} className="rounded-lg border border-border bg-surface p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="kicker">{kindLabel(item.kind)} · {item.language} · {item.sizeLabel}{item.recommended ? " · Recommended" : ""}</p>
                      <h2 className="font-serif text-xl">{item.title}</h2>
                      <p className="mt-1 text-sm text-muted">{item.blurb}</p>
                      <p className="mt-2 text-xs text-muted">{item.license}. {item.source}.</p>
                      {status[item.id] ? <p className="mt-2 text-sm text-primary">{status[item.id]}</p> : null}
                    </div>
                    {onDevice ? (
                      <button type="button" className="btn-ghost shrink-0" onClick={() => void removeResource(item.id)}>
                        <Trash2 className="size-4" />
                        Remove
                      </button>
                    ) : (
                      <button type="button" className="btn-primary shrink-0" disabled={busy !== null} onClick={() => void install(item)}>
                        <Download className="size-4" />
                        {busy === item.id ? "…" : "Download"}
                      </button>
                    )}
                  </div>
                  {onDevice ? <p className="mt-2 text-sm">On this device</p> : null}
                </li>
              );
            })}
          </ul>
          {!visibleFree.length && !visibleLocked.length ? <p className="mt-4 text-sm text-muted">Nothing matches that search.</p> : null}
          {visibleLocked.length ? (
            <>
              <h2 className="mt-8 font-serif text-2xl">Needs permission</h2>
              <p className="mt-1 text-sm text-muted">These texts are not included. A draft email opens in your mail app so you can ask the publisher.</p>
              <ul className="mt-3 space-y-3">
                {visibleLocked.map((item) => (
                  <li key={item.id} className="rounded-lg border border-border bg-surface p-4">
                    <p className="kicker">{item.language} · {kindLabel(item.kind)} · {item.permission?.publisher}</p>
                    <h3 className="font-serif text-xl">{item.title}</h3>
                    <p className="mt-1 text-sm text-muted">{item.blurb}</p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <a className="btn-primary" href={permissionMailto(item)}>
                        <Mail className="size-4" />
                        Draft request
                      </a>
                      {item.permission ? (
                        <a className="btn-ghost" href={item.permission.url} target="_blank" rel="noreferrer">
                          Publisher page
                        </a>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </div>
      </div>
      </div>
    </div>
  );
}

function matches(item: CatalogItem, needle: string): boolean {
  if (!needle) return true;
  return `${item.title} ${item.abbr ?? ""} ${item.language} ${item.blurb} ${item.license} ${item.source} ${kindLabel(item.kind)}`.toLowerCase().includes(needle);
}

function kindLabel(kind: CatalogItem["kind"]): string {
  switch (kind) {
    case "bible":
      return "Bible";
    case "xrefs":
      return "Cross-references";
    case "commentary":
      return "Commentary";
    case "interlinear":
      return "Interlinear";
    case "lexicon":
      return "Lexicon";
    case "standard":
      return "Creed or confession";
    default:
      return kind;
  }
}
