import { useCallback, useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { androidUpdate, installAndroidUpdate, isAndroidApp } from "@/lib/android/native";
import { downloadText, notesFromJson, notesToMarkdown } from "@/lib/desk/portable";
import { useDesk, type Scale, type ThemeName } from "@/lib/desk/store";
import { probe, readLink } from "@/lib/sync/client";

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
  const serverMode = useDesk((state) => state.serverMode);
  const serverUrl = useDesk((state) => state.serverUrl);
  const syncState = useDesk((state) => state.syncState);
  const syncMessage = useDesk((state) => state.syncMessage);
  const connectServer = useDesk((state) => state.connectServer);
  const disconnectServer = useDesk((state) => state.disconnectServer);
  const syncNow = useDesk((state) => state.syncNow);
  const fileRef = useRef<HTMLInputElement>(null);
  const [address, setAddress] = useState("");
  const [token, setToken] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [hostCanStore, setHostCanStore] = useState(false);

  useEffect(() => {
    if (!open) return;
    const link = readLink();
    setAddress(link?.mode === "server" ? link.url : serverUrl);
    setToken(link?.mode === "server" ? link.token : "");
    setFormError(null);
    void probe("").then((health) => setHostCanStore(Boolean(health?.storage)));
  }, [open, serverUrl]);

  function connect(url: string) {
    setFormError(null);
    void connectServer(url, token).catch((error: unknown) => {
      setFormError(error instanceof Error ? error.message : "Could not connect.");
    });
  }

  function exportNotes() {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadText(`scriptorium-notes-${stamp}.md`, notesToMarkdown(notes));
    downloadText(`scriptorium-notes-${stamp}.json`, JSON.stringify(notes, null, 2), "application/json");
  }

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-overlay" />
        <Dialog.Content
          className="fixed left-1/2 z-50 w-[min(100%-1.5rem,40rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border border-border bg-surface p-5 text-fg shadow-xl"
          style={{
            top: "calc(50% + (var(--safe-top, 0px) - var(--safe-bottom, 0px)) / 2)",
            maxHeight: "calc(100dvh - var(--safe-top, 0px) - var(--safe-bottom, 0px) - 1.5rem)",
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="font-serif text-2xl">Settings</Dialog.Title>
              <Dialog.Description className="text-sm text-muted">
                Reading comfort, your library, and whether this device keeps its own copies or shares them with your server.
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
            <h2 className="font-serif text-lg">Your library</h2>
            <p className="text-sm text-muted">
              On its own, this device keeps every download and note. Connect it to your Scriptorium server and those same downloads, highlights, and notes are shared with your other computers and phones.
            </p>
            <p className="mt-2 text-sm">
              {syncState === "syncing" ? "Syncing…" : syncMessage || (serverMode === "server" ? "Connected." : "This device only.")}
              {serverMode === "server" && serverUrl ? ` ${serverUrl}` : ""}
            </p>
            {formError ? <p className="mt-2 text-sm text-accent">{formError}</p> : null}
            <label className="mt-3 block text-sm">
              Server address
              <input
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="http://192.168.1.20:8080"
                className="mt-1 w-full rounded-md border border-border bg-bg px-3 py-2"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
              />
            </label>
            <label className="mt-3 block text-sm">
              Access token
              <input
                value={token}
                onChange={(event) => setToken(event.target.value)}
                type="password"
                placeholder="Only if the server asks for one"
                className="mt-1 w-full rounded-md border border-border bg-bg px-3 py-2"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
              />
            </label>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn-primary" onClick={() => connect(address)} disabled={syncState === "syncing"}>
                Connect
              </button>
              {hostCanStore ? (
                <button type="button" className="btn-ghost" onClick={() => connect("")} disabled={syncState === "syncing"}>
                  Use this server
                </button>
              ) : null}
              {serverMode === "server" ? (
                <button type="button" className="btn-ghost" onClick={() => void syncNow()} disabled={syncState === "syncing"}>
                  Sync now
                </button>
              ) : null}
              <button type="button" className="btn-ghost" onClick={disconnectServer}>
                This device only
              </button>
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
              Notes save on this device as you type. If a server is connected, they are shared there too. You can also export a Markdown copy and a JSON copy.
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

          <AndroidUpdate />

          <section className="mt-5 text-sm text-muted">
            <h2 className="font-serif text-lg text-fg">About</h2>
            <p className="mt-2">
              Scriptorium is a study desk: Scripture, a second pane for commentaries and language tools, and a notes pane for sermons, study guides, commentaries, and quick notes. Sermon and study-guide outlines can be edited or replaced. A phone, tablet, computer, or television can use the browser desk. The Windows and Android apps can work entirely on the device, or connect to a Scriptorium server you host so downloads and notes stay in step. Linux is next. Mac and iPhone builds come after that.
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

function AndroidUpdate() {
  const [show, setShow] = useState(false);
  const [status, setStatus] = useState<"checking" | "ready" | "downloading" | "installing" | "error">("checking");
  const [current, setCurrent] = useState("");
  const [latest, setLatest] = useState("");
  const [url, setUrl] = useState("");
  const [newer, setNewer] = useState(false);
  const [percent, setPercent] = useState(0);
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    setStatus("checking");
    setMessage("");
    try {
      const result = await androidUpdate();
      setCurrent(result.current);
      setLatest(result.latest);
      setUrl(result.url);
      setNewer(result.newer);
      setStatus("ready");
    } catch (error) {
      setStatus("error");
      setMessage(error instanceof Error ? error.message : "Could not look for an update.");
    }
  }, []);

  useEffect(() => {
    if (!isAndroidApp()) return;
    setShow(true);
    void refresh();
  }, [refresh]);

  if (!show) return null;

  async function update() {
    setStatus("downloading");
    setPercent(0);
    setMessage("");
    try {
      await installAndroidUpdate(url, setPercent);
      setStatus("installing");
      setMessage("Android is asking you to install the new copy. Your library stays on this device.");
    } catch (error) {
      const text = error instanceof Error ? error.message : "";
      if (text === "permission") {
        setStatus("ready");
        setMessage("Android needs permission to install updates. Allow Scriptorium, then tap Update again.");
        return;
      }
      setStatus("error");
      setMessage(text || "The update could not be installed.");
    }
  }

  return (
    <section className="mt-5">
      <h2 className="font-serif text-lg">App update</h2>
      <p className="text-sm text-muted">
        {current ? `This copy is ${current}.` : "Checking this copy."} Updates come from the public Scriptorium releases. Notes and downloads stay on this device.
      </p>
      {status === "checking" ? <p className="mt-2 text-sm">Looking for an update…</p> : null}
      {status === "ready" && newer ? <p className="mt-2 text-sm">A newer copy is available ({latest}).</p> : null}
      {status === "ready" && !newer && current ? <p className="mt-2 text-sm">This is the latest copy.</p> : null}
      {status === "downloading" ? <p className="mt-2 text-sm">{percent > 0 ? `Downloading… ${percent}%` : "Downloading…"}</p> : null}
      {message ? <p className="mt-2 text-sm">{message}</p> : null}
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className="btn-ghost" onClick={() => void refresh()} disabled={status === "checking" || status === "downloading"}>
          Check for updates
        </button>
        {newer ? (
          <button type="button" className="btn-primary" onClick={() => void update()} disabled={status === "downloading" || !url}>
            Update
          </button>
        ) : null}
      </div>
    </section>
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
