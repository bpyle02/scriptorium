import { Capacitor, registerPlugin } from "@capacitor/core";
import type { ThemeName } from "@/lib/desk/store";
import { compareVersions } from "@/lib/android/release";

type Insets = { top: number; right: number; bottom: number; left: number };
type Release = { version: string; url: string };
type Progress = { percent: number };

type Bridge = {
  getInsets(): Promise<Insets>;
  setBars(options: { light: boolean }): Promise<void>;
  currentVersion(): Promise<{ version: string; build: string }>;
  latestRelease(): Promise<Release>;
  downloadAndInstall(options: { url: string }): Promise<void>;
  addListener(event: "insets", handler: (event: Insets) => void): Promise<{ remove: () => Promise<void> }>;
  addListener(event: "progress", handler: (event: Progress) => void): Promise<{ remove: () => Promise<void> }>;
};

const bridge = registerPlugin<Bridge>("ScriptoriumUpdate");

export function isAndroidApp(): boolean {
  return typeof window !== "undefined" && Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
}

export function applyInsets(insets: Insets) {
  const root = document.documentElement;
  root.style.setProperty("--safe-top", `${insets.top}px`);
  root.style.setProperty("--safe-right", `${insets.right}px`);
  root.style.setProperty("--safe-bottom", `${insets.bottom}px`);
  root.style.setProperty("--safe-left", `${insets.left}px`);
}

export async function watchAndroidInsets(): Promise<() => void> {
  if (!isAndroidApp()) return () => {};
  const handle = await bridge.addListener("insets", applyInsets);
  applyInsets(await bridge.getInsets());
  return () => {
    void handle.remove();
  };
}

export async function syncAndroidBars(theme: ThemeName) {
  if (!isAndroidApp()) return;
  await bridge.setBars({ light: theme !== "ink" });
}

export async function androidVersion(): Promise<string> {
  const info = await bridge.currentVersion();
  return info.version || "unknown";
}

export async function androidUpdate(): Promise<{ current: string; latest: string; url: string; newer: boolean }> {
  const [current, release] = await Promise.all([androidVersion(), bridge.latestRelease()]);
  if (!release.url.startsWith("https://github.com/bpyle02/scriptorium/releases/")) {
    throw new Error("The update address was not recognized.");
  }
  return { current, latest: release.version.replace(/^v/i, ""), url: release.url, newer: compareVersions(release.version, current) > 0 };
}

export async function installAndroidUpdate(url: string, onProgress: (percent: number) => void) {
  const handle = await bridge.addListener("progress", (event) => onProgress(event.percent));
  try {
    await bridge.downloadAndInstall({ url });
  } finally {
    await handle.remove();
  }
}
