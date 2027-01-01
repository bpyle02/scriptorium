import { useEffect, useState } from "react";
import { BookOpen, Download, Library, NotebookPen, Server, Settings } from "lucide-react";
import { Group, Panel, Separator } from "react-resizable-panels";
import { syncAndroidBars, watchAndroidInsets } from "@/lib/android/native";
import { bookById } from "@/lib/bible/canon";
import { formatRef } from "@/lib/bible/refs";
import { isBibleItem } from "@/lib/library/catalog";
import { layoutFor, PANE_IDS, PANE_LABEL, type PaneId } from "@/lib/desk/panes";
import { useDesk, type PhonePane } from "@/lib/desk/store";
import { BiblePane } from "@/components/desk/BiblePane";
import { StudyPane } from "@/components/desk/StudyPane";
import { NotesPane } from "@/components/desk/NotesPane";
import { LibraryScreen } from "@/components/desk/LibraryScreen";
import { SettingsDialog } from "@/components/desk/SettingsDialog";
import { useWideDesk } from "@/components/desk/use-wide-desk";
import { cn } from "@/lib/utils";

export function DeskApp() {
  const booted = useDesk((state) => state.booted);
  const boot = useDesk((state) => state.boot);
  const theme = useDesk((state) => state.theme);
  useEffect(() => {
    void boot();
  }, [boot]);
  useEffect(() => {
    let disposed = false;
    let remove = () => {};
    void watchAndroidInsets().then((dispose) => {
      if (disposed) dispose();
      else remove = dispose;
    });
    return () => {
      disposed = true;
      remove();
    };
  }, []);
  useEffect(() => {
    void syncAndroidBars(theme);
  }, [theme]);
  if (!booted) return <Splash />;
  return <Desk />;
}

function Splash() {
  return (
    <main className="safe-pad grid min-h-dvh place-items-center bg-bg px-6 text-fg">
      <div className="text-center">
        <img src="/logo.png" alt="" width="72" height="72" className="mx-auto mb-4 size-16 rounded-2xl" />
        <p className="kicker">Scripture · Study · Notes</p>
        <h1 className="font-serif text-4xl">Scriptorium</h1>
        <p className="mt-2 text-muted">Opening your library…</p>
      </div>
    </main>
  );
}

function Desk() {
  const started = useDesk((state) => state.started);
  const installed = useDesk((state) => state.installed);
  const libraryOpen = useDesk((state) => state.libraryOpen);
  const wide = useWideDesk();
  const hasBible = installed.some((id) => isBibleItem(id));

  if (!started) return <Welcome />;

  if (!hasBible || libraryOpen) {
    return (
      <main>
        <LibraryScreen variant="page" />
      </main>
    );
  }

  return (
    <div className="safe-pad flex h-dvh flex-col overflow-hidden bg-bg text-fg">
      <TopBar />
      <div className="min-h-0 flex-1">{wide ? <MultiDesk /> : <StackedDesk />}</div>
      <PhoneNav />
      <SettingsDialog />
    </div>
  );
}

function MultiDesk() {
  const paneOpen = useDesk((state) => state.paneOpen);
  const paneLayout = useDesk((state) => state.paneLayout);
  const setPaneLayout = useDesk((state) => state.setPaneLayout);
  const visible = PANE_IDS.filter((id) => paneOpen[id]);
  const shown = visible.length ? visible : (["bible"] as PaneId[]);
  const layout = layoutFor(shown, paneLayout);
  return (
    <Group
      key={shown.join("-")}
      id="desk-panes"
      orientation="horizontal"
      className="h-full"
      defaultLayout={layout}
      onLayoutChanged={(next, meta) => {
        if (!meta.isUserInteraction) return;
        setPaneLayout(meta.requestedLayout ?? next);
      }}
    >
      {shown.flatMap((id, index) => {
        const panel = (
          <Panel key={id} id={id} minSize={shown.length > 1 ? "16" : "0"} defaultSize={String(layout[id] ?? 100)} className="min-h-0 min-w-0">
            <div className="h-full min-h-0 min-w-0">{paneBody(id)}</div>
          </Panel>
        );
        return index === 0 ? [panel] : [<Separator key={`${id}-sep`} className="pane-sep" />, panel];
      })}
    </Group>
  );
}

function paneBody(id: PaneId) {
  if (id === "study") return <StudyPane />;
  if (id === "notes") return <NotesPane />;
  return <BiblePane />;
}

function Welcome() {
  const connectServer = useDesk((state) => state.connectServer);
  const disconnectServer = useDesk((state) => state.disconnectServer);
  const finishStart = useDesk((state) => state.finishStart);
  const [server, setServer] = useState(false);
  const [address, setAddress] = useState("");
  const [token, setToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function connect() {
    if (!address.trim()) {
      setError("Enter the server address, including http:// or https://.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await connectServer(address, token);
      const state = useDesk.getState();
      if (state.syncState === "error") {
        setError(state.syncMessage || "Could not connect.");
        disconnectServer();
        return;
      }
      finishStart("server");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not connect.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="safe-pad flex h-dvh flex-col overflow-hidden bg-bg text-fg">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center gap-8 px-5 py-10">
          <div>
            <img src="/logo.png" alt="" width="56" height="56" className="mb-4 size-14 rounded-xl" />
            <p className="kicker">Scripture · Study · Notes</p>
            <h1 className="font-serif text-4xl text-balance">How should this device begin?</h1>
            <p className="mt-3 max-w-prose text-muted">
              Connect to a Scriptorium server you host, or download public-domain Bibles and study resources onto this device. You can change this later in Settings.
            </p>
          </div>
          {server ? (
            <form
              className="max-w-lg rounded-lg border border-border bg-surface p-4"
              onSubmit={(event) => {
                event.preventDefault();
                void connect();
              }}
            >
              <h2 className="font-serif text-2xl">Server address</h2>
              <label className="mt-3 block text-sm">
                Address
                <input
                  value={address}
                  onChange={(event) => setAddress(event.target.value)}
                  placeholder="http://192.168.1.20:8080"
                  className="field mt-1 w-full"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  autoFocus
                />
              </label>
              <label className="mt-3 block text-sm">
                Access token
                <input
                  value={token}
                  onChange={(event) => setToken(event.target.value)}
                  type="password"
                  placeholder="Only if the server asks for one"
                  className="field mt-1 w-full"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                />
              </label>
              {error ? <p className="mt-3 text-sm text-primary">{error}</p> : null}
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="submit" className="btn-primary" disabled={busy}>
                  <Server className="size-4" />
                  {busy ? "Connecting…" : "Connect"}
                </button>
                <button type="button" className="btn-ghost" disabled={busy} onClick={() => setServer(false)}>
                  Back
                </button>
              </div>
            </form>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              <button type="button" className="rounded-lg border border-border bg-surface p-4 text-left" onClick={() => setServer(true)}>
                <Server className="size-5 text-primary" />
                <h2 className="mt-3 font-serif text-2xl">Use a server</h2>
                <p className="mt-2 text-sm text-muted">Enter the address. Downloads, highlights, and notes are shared with your other devices.</p>
              </button>
              <button type="button" className="rounded-lg border border-border bg-surface p-4 text-left" onClick={() => finishStart("local")}>
                <Download className="size-5 text-primary" />
                <h2 className="mt-3 font-serif text-2xl">Download on this device</h2>
                <p className="mt-2 text-sm text-muted">Save the public-domain library here. Reading works without a connection.</p>
              </button>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}

function StackedDesk() {
  const phonePane = useDesk((state) => state.phonePane);
  const tabletSecondary = useDesk((state) => state.tabletSecondary);
  return (
    <div className="workspace-grid h-full" data-phone={phonePane} data-secondary={tabletSecondary}>
      <div className="pane pane-bible min-h-0">
        <BiblePane />
      </div>
      <div className="pane pane-study min-h-0">
        <StudyPane />
      </div>
      <div className="pane pane-notes min-h-0">
        <NotesPane />
      </div>
    </div>
  );
}

function TopBar() {
  const passage = useDesk((state) => state.passage);
  const setLibraryOpen = useDesk((state) => state.setLibraryOpen);
  const setSettingsOpen = useDesk((state) => state.setSettingsOpen);
  const paneOpen = useDesk((state) => state.paneOpen);
  const setPaneOpen = useDesk((state) => state.setPaneOpen);
  const wide = useWideDesk();
  const book = bookById(passage.bookId);
  const openCount = PANE_IDS.filter((id) => paneOpen[id]).length;
  return (
    <header className="flex flex-wrap items-center gap-3 border-b border-border px-3 py-2">
      <div className="flex items-center gap-2">
        <img src="/logo.png" alt="" width="32" height="32" className="size-8 rounded-md" />
        <div>
          <p className="font-serif text-lg leading-none">Scriptorium</p>
          <p className="text-xs text-muted">{book ? formatRef({ bookId: passage.bookId, chapter: passage.chapter, verse: passage.verse }, "short") : "Desk"}</p>
        </div>
      </div>
      <div className="ml-auto flex items-center gap-2">
        {wide ? (
          <div className="pane-switch" role="toolbar" aria-label="Show or hide panes">
            {PANE_IDS.map((id) => {
              const on = paneOpen[id];
              return (
                <button
                  key={id}
                  type="button"
                  className={cn("btn-ghost", on && "btn-on")}
                  aria-pressed={on}
                  disabled={on && openCount === 1}
                  onClick={() => setPaneOpen(id, !on)}
                >
                  {PANE_LABEL[id]}
                </button>
              );
            })}
          </div>
        ) : null}
        <button type="button" className="btn-ghost" onClick={() => setLibraryOpen(true)}>
          <Library className="size-4" />
          <span className="hidden sm:inline">Library</span>
        </button>
        <button type="button" className="icon-btn" aria-label="Settings" onClick={() => setSettingsOpen(true)}>
          <Settings className="size-4" />
        </button>
      </div>
    </header>
  );
}

function PhoneNav() {
  const phonePane = useDesk((state) => state.phonePane);
  const setPhonePane = useDesk((state) => state.setPhonePane);
  const items: { id: PhonePane; label: string; icon: typeof BookOpen }[] = [
    { id: "bible", label: "Scripture", icon: BookOpen },
    { id: "study", label: "Study", icon: Library },
    { id: "notes", label: "Notes", icon: NotebookPen },
  ];
  return (
    <nav className="phone-nav border-t border-border bg-surface" aria-label="Panes">
      {items.map((item) => {
        const Icon = item.icon;
        const on = phonePane === item.id;
        return (
          <button key={item.id} type="button" className={cn("flex flex-1 flex-col items-center gap-1 py-2 text-xs", on ? "text-primary" : "text-muted")} onClick={() => setPhonePane(item.id)}>
            <Icon className="size-5" />
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}
