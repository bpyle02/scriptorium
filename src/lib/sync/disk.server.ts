import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { mergeRecords, type Shelf, type Tomb } from "@/lib/sync/merge";

type Stamp = { id: string; updatedAt: number };

function serverEnv(name: string): string | undefined {
  return process.env[name];
}

export function storageEnabled(): boolean {
  if (serverEnv("VERCEL")) return false;
  if (serverEnv("SCRIPTORIUM_STORAGE") === "0") return false;
  return true;
}

function dataDir(): string {
  return serverEnv("SCRIPTORIUM_DATA") || path.join(process.cwd(), ".data", "scriptorium");
}

let chain: Promise<unknown> = Promise.resolve();

function lock<T>(fn: () => Promise<T>): Promise<T> {
  const run = chain.then(fn, fn);
  chain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function ensureDir(): Promise<void> {
  await mkdir(path.join(dataDir(), "blobs"), { recursive: true });
}

function shelfPath(name: string): string {
  return path.join(dataDir(), `${name}.json`);
}

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const text = await readFile(file, "utf8");
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

async function writeJson(file: string, value: unknown): Promise<void> {
  await ensureDir();
  const temp = `${file}.${process.pid}.tmp`;
  await writeFile(temp, JSON.stringify(value));
  await rename(temp, file);
}

function emptyShelf<T>(): Shelf<T> {
  return { items: [], deleted: [] };
}

function cleanTomb(value: unknown): Tomb | null {
  if (!value || typeof value !== "object") return null;
  const id = (value as Tomb).id;
  const updatedAt = (value as Tomb).updatedAt;
  if (typeof id !== "string" || !/^[\w|.:-]{1,160}$/.test(id)) return null;
  if (typeof updatedAt !== "number" || !Number.isFinite(updatedAt)) return null;
  return { id, updatedAt };
}

export async function readShelf<T>(name: "notes" | "annotations" | "resources"): Promise<Shelf<T>> {
  if (!storageEnabled()) throw new Error("storage-unavailable");
  return lock(async () => {
    const shelf = await readJson<Shelf<T>>(shelfPath(name), emptyShelf());
    return {
      items: Array.isArray(shelf.items) ? shelf.items : [],
      deleted: Array.isArray(shelf.deleted) ? shelf.deleted : [],
    };
  });
}

export async function mergeShelf<T extends Stamp>(
  name: "notes" | "annotations" | "resources",
  incoming: { items?: unknown; deleted?: unknown },
): Promise<Shelf<T>> {
  if (!storageEnabled()) throw new Error("storage-unavailable");
  return lock(async () => {
    const current = await readJson<Shelf<T>>(shelfPath(name), emptyShelf());
    const items = (Array.isArray(incoming.items) ? incoming.items : []).filter((item): item is T => {
      const tomb = cleanTomb(item);
      return Boolean(tomb) && typeof item === "object" && item !== null;
    });
    const deleted = (Array.isArray(incoming.deleted) ? incoming.deleted : [])
      .map(cleanTomb)
      .filter((tomb): tomb is Tomb => Boolean(tomb));
    const merged = mergeRecords(
      items,
      Array.isArray(current.items) ? current.items : [],
      deleted,
      Array.isArray(current.deleted) ? current.deleted : [],
    );
    await writeJson(shelfPath(name), merged);
    return merged;
  });
}

const RESOURCE_ID = /^[a-z0-9][a-z0-9._-]{0,80}$/;

export function assertResourceId(id: string): string {
  if (!RESOURCE_ID.test(id)) throw new Error("unknown-resource");
  return id;
}

export async function readBlob(id: string): Promise<unknown | undefined> {
  if (!storageEnabled()) throw new Error("storage-unavailable");
  const safe = assertResourceId(id);
  return lock(async () => {
    try {
      const text = await readFile(path.join(dataDir(), "blobs", `${safe}.json`), "utf8");
      return JSON.parse(text) as unknown;
    } catch {
      return undefined;
    }
  });
}

export async function writeBlob(id: string, data: unknown, updatedAt: number): Promise<Stamp> {
  if (!storageEnabled()) throw new Error("storage-unavailable");
  const safe = assertResourceId(id);
  const stamp = { id: safe, updatedAt: Number.isFinite(updatedAt) ? updatedAt : Date.now() };
  return lock(async () => {
    await ensureDir();
    const file = path.join(dataDir(), "blobs", `${safe}.json`);
    const temp = `${file}.${process.pid}.tmp`;
    await writeFile(temp, JSON.stringify(data));
    await rename(temp, file);
    const shelf = await readJson<Shelf<Stamp>>(shelfPath("resources"), emptyShelf());
    const merged = mergeRecords([stamp], shelf.items ?? [], [], shelf.deleted ?? []);
    await writeJson(shelfPath("resources"), merged);
    return stamp;
  });
}

export async function removeBlob(id: string, updatedAt: number): Promise<void> {
  if (!storageEnabled()) throw new Error("storage-unavailable");
  const safe = assertResourceId(id);
  const when = Number.isFinite(updatedAt) ? updatedAt : Date.now();
  return lock(async () => {
    await rm(path.join(dataDir(), "blobs", `${safe}.json`), { force: true });
    const shelf = await readJson<Shelf<Stamp>>(shelfPath("resources"), emptyShelf());
    const merged = mergeRecords([], shelf.items ?? [], [{ id: safe, updatedAt: when }], shelf.deleted ?? []);
    await writeJson(shelfPath("resources"), merged);
  });
}
