import type { Annotation, Note } from "@/lib/storage/idb";
import { deleteBlob, getBlob, putBlob } from "@/lib/storage/idb";
import { mergeRecords, type Tomb } from "@/lib/sync/merge";

const LINK_KEY = "scriptorium-server";

export type ServerLink =
  | { mode: "local" }
  | { mode: "server"; url: string; token: string };

export type ResourceMeta = { updatedAt: number; removed?: boolean };

export type Snapshot = {
  notes: Note[];
  noteTombstones: Tomb[];
  annotations: Annotation[];
  annotationTombstones: Tomb[];
  installed: string[];
  resourceMeta: Record<string, ResourceMeta>;
  protectNoteId?: string | null;
};

export type ExchangeResult = {
  notes: Note[];
  noteTombstones: Tomb[];
  annotations: Annotation[];
  annotationTombstones: Tomb[];
  installed: string[];
  resourceMeta: Record<string, ResourceMeta>;
  warning?: string;
};

type Health = { ok?: boolean; storage?: boolean; auth?: boolean; error?: string };

export function readLink(): ServerLink | null {
  if (typeof localStorage === "undefined") return null;
  try {
    const parsed = JSON.parse(localStorage.getItem(LINK_KEY) || "null") as ServerLink | null;
    if (parsed?.mode === "local") return parsed;
    if (parsed?.mode === "server" && typeof parsed.url === "string" && typeof parsed.token === "string") return parsed;
    return null;
  } catch {
    return null;
  }
}

export function writeLink(link: ServerLink): void {
  localStorage.setItem(LINK_KEY, JSON.stringify(link));
}

export function normalizeServerUrl(input: string): string {
  const trimmed = input.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new Error("Enter the full server address, including http:// or https://.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("The server address must start with http:// or https://.");
  }
  return url.origin + url.pathname.replace(/\/+$/, "");
}

function apiUrl(base: string, path: string): string {
  if (!base) {
    if (typeof window === "undefined") return path;
    return new URL(path.replace(/^\//, ""), window.location.href).toString();
  }
  return `${base}${path}`;
}

async function call(base: string, token: string, path: string, init?: RequestInit): Promise<Response> {
  const headers = new Headers(init?.headers);
  if (token) {
    headers.set("authorization", `Bearer ${token}`);
    headers.set("x-scriptorium-token", token);
  }
  if (init?.body && !headers.has("content-type")) headers.set("content-type", "application/json");
  let response: Response;
  try {
    response = await fetch(apiUrl(base, path), { ...init, headers });
  } catch {
    throw new Error("Could not reach the server.");
  }
  if (response.status === 401) throw new Error("The server refused the token.");
  if (response.status === 503) throw new Error("This server is not keeping a shared library.");
  return response;
}

export async function probe(base: string, token = ""): Promise<Health | null> {
  try {
    const response = await call(base, token, "/api/sync/health");
    if (!response.ok) return null;
    return (await response.json()) as Health;
  } catch (error) {
    if (base && error instanceof Error && error.message !== "Could not reach the server.") throw error;
    return null;
  }
}

type NoteShelf = { items?: Note[]; deleted?: Tomb[] };
type AnnotationShelf = { items?: Annotation[]; deleted?: Tomb[] };
type ResourceShelf = { items?: { id: string; updatedAt: number }[]; deleted?: Tomb[] };

async function readShelf<T>(base: string, token: string, path: string): Promise<T> {
  const response = await call(base, token, path);
  if (!response.ok) throw new Error("The server could not send the library.");
  return (await response.json()) as T;
}

async function putShelf(base: string, token: string, path: string, shelf: { items: unknown[]; deleted: Tomb[] }): Promise<void> {
  const response = await call(base, token, path, { method: "PUT", body: JSON.stringify(shelf) });
  if (!response.ok) throw new Error("The server could not save the library.");
}

export async function exchange(base: string, token: string, snapshot: Snapshot): Promise<ExchangeResult> {
  const health = await probe(base, token);
  if (!health?.storage) throw new Error("This server is not keeping a shared library.");

  const remoteNotes = await readShelf<NoteShelf>(base, token, "/api/sync/notes");
  const noteMerge = mergeRecords(
    snapshot.notes,
    remoteNotes.items ?? [],
    snapshot.noteTombstones,
    remoteNotes.deleted ?? [],
  );
  if (snapshot.protectNoteId) {
    const pending = snapshot.notes.find((note) => note.id === snapshot.protectNoteId);
    if (pending) {
      const index = noteMerge.items.findIndex((note) => note.id === pending.id);
      if (index >= 0) noteMerge.items[index] = pending;
      else noteMerge.items.unshift(pending);
    }
  }
  await putShelf(base, token, "/api/sync/notes", noteMerge);

  const remoteMarks = await readShelf<AnnotationShelf>(base, token, "/api/sync/annotations");
  const markMerge = mergeRecords(
    snapshot.annotations,
    remoteMarks.items ?? [],
    snapshot.annotationTombstones,
    remoteMarks.deleted ?? [],
  );
  await putShelf(base, token, "/api/sync/annotations", markMerge);

  const remoteResources = await readShelf<ResourceShelf>(base, token, "/api/sync/resources");
  const meta: Record<string, ResourceMeta> = { ...snapshot.resourceMeta };
  for (const id of snapshot.installed) {
    if (!meta[id]) meta[id] = { updatedAt: 1 };
  }
  const serverItems = new Map((remoteResources.items ?? []).map((item) => [item.id, item.updatedAt]));
  const serverDeleted = new Map((remoteResources.deleted ?? []).map((item) => [item.id, item.updatedAt]));
  let installed = new Set(snapshot.installed);
  let warning: string | undefined;

  for (const [id, removedAt] of serverDeleted) {
    const local = meta[id];
    if (local?.removed) continue;
    if (!local || removedAt >= local.updatedAt) {
      installed.delete(id);
      meta[id] = { updatedAt: removedAt, removed: true };
      await deleteBlob(id);
    }
  }

  for (const id of installed) {
    const local = meta[id];
    if (!local || local.removed) continue;
    const removedAt = serverDeleted.get(id);
    if (removedAt && removedAt >= local.updatedAt) continue;
    if (serverItems.has(id)) continue;
    const data = await getBlob(id);
    if (data === undefined) continue;
    try {
      const response = await call(base, token, `/api/sync/resources/${encodeURIComponent(id)}`, {
        method: "PUT",
        body: JSON.stringify(data),
        headers: { "content-type": "application/json", "x-updated-at": String(local.updatedAt) },
      });
      if (!response.ok) warning = "Some downloads could not be sent to the server.";
    } catch (error) {
      warning = error instanceof Error ? error.message : "Some downloads could not be sent to the server.";
    }
  }

  for (const [id, updatedAt] of serverItems) {
    if (!/^[a-z0-9][a-z0-9._-]{0,80}$/.test(id)) continue;
    const local = meta[id];
    if (local?.removed && local.updatedAt > updatedAt) {
      await call(base, token, `/api/sync/resources/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { "x-updated-at": String(local.updatedAt) },
      });
      continue;
    }
    if (installed.has(id)) continue;
    try {
      const response = await call(base, token, `/api/sync/resources/${encodeURIComponent(id)}`);
      if (!response.ok) {
        warning = "Some downloads could not be copied onto this device.";
        continue;
      }
      await putBlob(id, await response.json());
      installed.add(id);
      meta[id] = { updatedAt };
    } catch (error) {
      warning = error instanceof Error ? error.message : "Some downloads could not be copied onto this device.";
    }
  }

  for (const [id, local] of Object.entries(meta)) {
    if (!local.removed || !serverItems.has(id)) continue;
    if (local.updatedAt >= (serverItems.get(id) ?? 0)) {
      await call(base, token, `/api/sync/resources/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { "x-updated-at": String(local.updatedAt) },
      });
    }
  }

  return {
    notes: noteMerge.items,
    noteTombstones: noteMerge.deleted,
    annotations: markMerge.items,
    annotationTombstones: markMerge.deleted,
    installed: [...installed],
    resourceMeta: meta,
    warning,
  };
}
