import { useState } from "react";
import { Download, Mail, Trash2 } from "lucide-react";
import { CATALOG, permissionMailto, type CatalogItem } from "@/lib/library/catalog";
import { useDesk } from "@/lib/desk/store";
import { cn } from "@/lib/utils";

export function LibraryScreen({ variant }: { variant: "page" | "dialog" }) {
  const installed = useDesk((state) => state.installed);
  const installResource = useDesk((state) => state.installResource);
  const removeResource = useDesk((state) => state.removeResource);
  const setLibraryOpen = useDesk((state) => state.setLibraryOpen);
  const memoryOk = useDesk((state) => state.memoryOk);
  const [status, setStatus] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const free = CATALOG.filter((item) => !item.permission);
  const locked = CATALOG.filter((item) => item.permission);
  const hasBible = installed.some((id) => CATALOG.find((item) => item.id === id)?.kind === "bible" && !CATALOG.find((item) => item.id === id)?.permission);

  async function install(item: CatalogItem) {
    setBusy(item.id);
    setStatus((current) => ({ ...current, [item.id]: "Downloading\u2026" }));
    try {
      await installResource(item.id);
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
    const queue = free.filter((item) => item.recommended && item.file && !installed.includes(item.id));
    for (const item of queue) {
      await install(item);
    }
  }

  return (
    <div className={cn(variant === "page" && "min-h-dvh overflow-y-auto bg-bg text-fg")}>
      <div className={cn("mx-auto grid max-w-6xl gap-8", variant === "page" ? "px-5 py-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:py-12" : "")}>
        <div>
          <p className="kicker">On this device</p>
          <h1 className="font-serif text-4xl text-balance">{variant === "page" ? "Build your library" : "Library"}</h1>
          <p className="mt-3 max-w-prose text-muted">
            Scriptorium keeps Scripture, study tools, and your notes in this browser\u2019s durable storage, not a temporary session. Download what you want to work with. Nothing here is sent to an account.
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
          <ul className="space-y-3">
            {free.map((item) => {
              const onDevice = installed.includes(item.id);
              return (
                <li key={item.id} className="rounded-lg border border-border bg-surface p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="kicker">{kindLabel(item.kind)} \u00b7 {item.sizeLabel}{item.recommended ? " \u00b7 Recommended" : ""}</p>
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
                        {busy === item.id ? "\u2026" : "Download"}
                      </button>
                    )}
                  </div>
                  {onDevice ? <p className="mt-2 text-sm">On this device</p> : null}
                </li>
              );
            })}
          </ul>
          <h2 className="mt-8 font-serif text-2xl">Needs permission</h2>
          <p className="mt-1 text-sm text-muted">These texts are not included. A draft email opens in your mail app so you can ask the publisher.</p>
          <ul className="mt-3 space-y-3">
            {locked.map((item) => (
              <li key={item.id} className="rounded-lg border border-border bg-surface p-4">
                <p className="kicker">{item.permission?.publisher}</p>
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
        </div>
      </div>
    </div>
  );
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
    case "dictionary":
      return "Dictionary";
    case "sermons":
      return "Sermons";
    default:
      return kind;
  }
}
