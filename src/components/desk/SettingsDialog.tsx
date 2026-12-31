import { useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { downloadText, notesFromJson, notesToMarkdown } from "@/lib/desk/portable";
import { useDesk, type Scale, type ThemeName } from "@/lib/desk/store";

const SCALES: { id: Scale; label: string }[] = [
  { id: "compact", label: "Compact" },
  { id: "reading", label: "Reading" },
  { id: "pulpit", label: "Pulpit / TV" },
];

export function SettingsDialog() {
  const open = useDesk((state) => state.settingsOpen);
  const setOpen = useDesk((state) => state.setSettingsOpen);
  const theme = useDesk((state) => state.theme);
  const setTheme = useDesk((state) => state.setTheme);
  const scale = useDesk((state) => state.scale);
  const setScale = useDesk((state) => state.setScale);
  const notes = useDesk((state) => state.notes);
  const importNotes = useDesk((state) => state.importNotes);
  const setLibraryOpen = useDesk((state) => state.setLibraryOpen);
  const fileRef = useRef<HTMLInputElement>(null);

  function exportNotes() {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadText(`scriptorium-notes-${stamp}.md`, notesToMarkdown(notes));
    downloadText(`scriptorium-notes-${stamp}.json`, JSON.stringify(notes, null, 2), "application/json");
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-overlay" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 max-h-[85dvh] w-[min(100%-1.5rem,40rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border border-border bg-surface p-5 text-fg shadow-xl">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="font-serif text-2xl">Settings</Dialog.Title>
              <Dialog.Description className="text-sm text-muted">
                Reading comfort, your library, and a copy of your notes you can keep.
              </Dialog.Description>
            </div>
            <Dialog.Close className="icon-btn" aria-label="Close settings">
              <X className="size-4" />
            </Dialog.Close>
          </div>

          <section className="mt-5">
            <h2 className="font-serif text-lg">Theme</h2>
            <div className="mt-2 flex gap-2">
              <ThemeButton id="parchment" current={theme} onPick={setTheme} label="Parchment" />
              <ThemeButton id="ink" current={theme} onPick={setTheme} label="Ink" />
            </div>
          </section>

          <section className="mt-5">
            <h2 className="font-serif text-lg">Type size</h2>
            <p className="text-sm text-muted">Pulpit is for a television or a room. It enlarges the Scripture text.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {SCALES.map((item) => (
                <button key={item.id} type="button" className={scale === item.id ? "btn-primary" : "btn-ghost"} onClick={() => setScale(item.id)}>
                  {item.label}
                </button>
              ))}
            </div>
          </section>

          <section className="mt-5">
            <h2 className="font-serif text-lg">Library</h2>
            <p className="text-sm text-muted">Download more public-domain resources or remove ones you no longer want on this device.</p>
            <button
              type="button"
              className="btn-primary mt-2"
              onClick={() => {
                setOpen(false);
                setLibraryOpen(true);
              }}
            >
              Manage downloads
            </button>
          </section>

          <section className="mt-5">
            <h2 className="font-serif text-lg">Notes</h2>
            <p className="text-sm text-muted">
              Notes autosave in IndexedDB on this device. Export a Markdown copy and a JSON copy you can import later, including on another computer.
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className="btn-primary" onClick={exportNotes} disabled={!notes.length}>
                Export notes
              </button>
              <button type="button" className="btn-ghost" onClick={() => fileRef.current?.click()}>
                Import JSON
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (!file) return;
                  void file.text().then((text) => {
                    const parsed: unknown = JSON.parse(text);
                    return importNotes(notesFromJson(parsed));
                  });
                }}
              />
            </div>
          </section>

          <section className="mt-5 text-sm text-muted">
            <h2 className="font-serif text-lg text-fg">About</h2>
            <p className="mt-2">
              Scriptorium is a local-first study desk: Scripture, a second pane for commentaries and language tools, and a notes pane for sermons, commentaries, and quick notes. It is a responsive web app, so the same desk fits a phone, tablet, laptop, or television. Install it to your home screen from the browser. A Docker setup is included for running the web app on your own machine.
            </p>
            <p className="mt-2">
              King James Version, American Standard Version, and World English Bible are packaged from the thiagobodruk/bible collection. Other public-domain Bibles, including the Berean Standard Bible (public domain since April 30, 2023), commentaries, and the Greek Septuagint are downloaded from the Free Use Bible API when you install them. Greek and Hebrew interlinears and lexicons come from STEP Bible (CC BY 4.0). Creeds and confessions are the public-domain texts in Creeds.json. The SBL Greek New Testament is CC BY 4.0. Copyrighted translations are not included.
            </p>
          </section>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function ThemeButton({
  id,
  current,
  onPick,
  label,
}: {
  id: ThemeName;
  current: ThemeName;
  onPick: (theme: ThemeName) => void;
  label: string;
}) {
  return (
    <button type="button" className={current === id ? "btn-primary" : "btn-ghost"} onClick={() => onPick(id)} aria-pressed={current === id}>
      {label}
    </button>
  );
}
