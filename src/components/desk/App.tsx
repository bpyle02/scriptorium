import { useEffect, useState } from "react";
import { BookOpen, Library, NotebookPen, Settings } from "lucide-react";
import { Group, Panel, Separator } from "react-resizable-panels";
import { syncAndroidBars, watchAndroidInsets } from "@/lib/android/native";
import { bookById } from "@/lib/bible/canon";
import { formatRef } from "@/lib/bible/refs";
import { isBibleItem } from "@/lib/library/catalog";
import { useDesk, type PhonePane } from "@/lib/desk/store";
import { BiblePane } from "@/components/desk/BiblePane";
import { StudyPane } from "@/components/desk/StudyPane";
import { NotesPane } from "@/components/desk/NotesPane";
import { LibraryScreen } from "@/components/desk/LibraryScreen";
import { SettingsDialog } from "@/components/desk/SettingsDialog";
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
        <p className="kicker">Scripture · Study · Notes</p>
        <h1 className="font-serif text-4xl">Scriptorium</h1>
        <p className="mt-2 text-muted">Opening your library…</p>
      </div>
    </main>
  );
}

function Desk() {
  const installed = useDesk((state) => state.installed);
  const libraryOpen = useDesk((state) => state.libraryOpen);
  const setLibraryOpen = useDesk((state) => state.setLibraryOpen);
  const hasBible = installed.some((id) => isBibleItem(id));
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1180px)");
    const apply = () => setWide(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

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
      <div className="min-h-0 flex-1">
        {wide ? (
          <Group orientation="horizontal" className="h-full">
            <Panel id="bible" defaultSize="38" minSize="22" className="min-w-0">
              <BiblePane />
            </Panel>
            <Separator className="w-1.5 bg-border" />
            <Panel id="study" defaultSize="31" minSize="18" className="min-w-0">
              <StudyPane />
            </Panel>
            <Separator className="w-1.5 bg-border" />
            <Panel id="notes" defaultSize="31" minSize="18" className="min-w-0">
              <NotesPane />
            </Panel>
          </Group>
        ) : (
          <StackedDesk />
        )}
      </div>
      <PhoneNav />
      <SettingsDialog />
    </div>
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
  const tabletSecondary = useDesk((state) => state.tabletSecondary);
  const setTabletSecondary = useDesk((state) => state.setTabletSecondary);
  const book = bookById(passage.bookId);
  return (
    <header className="flex items-center gap-3 border-b border-border px-3 py-2">
      <div className="flex items-center gap-2">
        <BookOpen className="size-5 text-primary" aria-hidden />
        <div>
          <p className="font-serif text-lg leading-none">Scriptorium</p>
          <p className="text-xs text-muted">{book ? formatRef({ bookId: passage.bookId, chapter: passage.chapter, verse: passage.verse }, "short") : "Desk"}</p>
        </div>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <div className="tablet-switch">
          <button type="button" className={cn("btn-ghost", tabletSecondary === "study" && "btn-on")} onClick={() => setTabletSecondary("study")}>
            Study
          </button>
          <button type="button" className={cn("btn-ghost", tabletSecondary === "notes" && "btn-on")} onClick={() => setTabletSecondary("notes")}>
            Notes
          </button>
        </div>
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
