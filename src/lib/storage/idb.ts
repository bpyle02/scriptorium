const DB_NAME = "scriptorium";
const DB_VERSION = 1;

export type NoteKind = "quick" | "sermon" | "commentary" | "study";

export type CommentarySection = {
  id: string;
  bookId: string;
  chapter: number;
  verse: number | null;
  body: string;
};

export type Note = {
  id: string;
  kind: NoteKind;
  title: string;
  body: string;
  sections: CommentarySection[];
  anchorBookId?: string;
  anchorChapter?: number;
  anchorVerse?: number | null;
  /** Set when the note covers a verse range in the anchor chapter. */
  anchorVerseEnd?: number | null;
  templateId?: string | null;
  createdAt: number;
  updatedAt: number;
};

export type HighlightColor = "honey" | "sage" | "blush" | "sky";

export type Annotation = {
  id: string;
  version: string;
  bookId: string;
  chapter: number;
  verse: number;
  highlight: HighlightColor | null;
  underline: boolean;
  bookmark: boolean;
  quickNote: string;
  updatedAt: number;
};

let dbPromise: Promise<IDBDatabase> | null = null;
let memoryMode = false;

const memory = {
  kv: new Map<string, unknown>(),
  notes: new Map<string, Note>(),
  annotations: new Map<string, Annotation>(),
  blobs: new Map<string, unknown>(),
};

function openDb(): Promise<IDBDatabase> {
  if (memoryMode) return Promise.reject(new Error("memory"));
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
        if (!db.objectStoreNames.contains("notes")) db.createObjectStore("notes", { keyPath: "id" });
        if (!db.objectStoreNames.contains("annotations")) {
          db.createObjectStore("annotations", { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains("blobs")) db.createObjectStore("blobs");
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error ?? new Error("Could not open storage"));
    });
  }
  return dbPromise;
}

export function annotationId(version: string, bookId: string, chapter: number, verse: number): string {
  return `${version}|${bookId}|${chapter}|${verse}`;
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("storage write failed"));
    tx.onabort = () => reject(tx.error ?? new Error("storage write aborted"));
  });
}

export async function storageAvailable(): Promise<boolean> {
  try {
    await openDb();
    return true;
  } catch {
    memoryMode = true;
    dbPromise = null;
    return false;
  }
}

export async function requestDurableStorage(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}

export async function kvGet<T>(key: string): Promise<T | undefined> {
  if (memoryMode) return memory.kv.get(key) as T | undefined;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction("kv", "readonly").objectStore("kv").get(key);
    request.onsuccess = () => resolve(request.result as T | undefined);
    request.onerror = () => reject(request.error);
  });
}

export async function kvSet(key: string, value: unknown): Promise<void> {
  if (memoryMode) {
    memory.kv.set(key, value);
    return;
  }
  const db = await openDb();
  const tx = db.transaction("kv", "readwrite");
  tx.objectStore("kv").put(value, key);
  await txDone(tx);
}

export async function getAllNotes(): Promise<Note[]> {
  if (memoryMode) return [...memory.notes.values()];
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction("notes", "readonly").objectStore("notes").getAll();
    request.onsuccess = () => resolve((request.result as Note[]) ?? []);
    request.onerror = () => reject(request.error);
  });
}

export async function putNote(note: Note): Promise<void> {
  if (memoryMode) {
    memory.notes.set(note.id, note);
    return;
  }
  const db = await openDb();
  const tx = db.transaction("notes", "readwrite");
  tx.objectStore("notes").put(note);
  await txDone(tx);
}

export async function deleteNote(id: string): Promise<void> {
  if (memoryMode) {
    memory.notes.delete(id);
    return;
  }
  const db = await openDb();
  const tx = db.transaction("notes", "readwrite");
  tx.objectStore("notes").delete(id);
  await txDone(tx);
}

export async function getAllAnnotations(): Promise<Annotation[]> {
  if (memoryMode) return [...memory.annotations.values()];
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction("annotations", "readonly").objectStore("annotations").getAll();
    request.onsuccess = () => resolve((request.result as Annotation[]) ?? []);
    request.onerror = () => reject(request.error);
  });
}

export async function putAnnotation(annotation: Annotation): Promise<void> {
  const empty =
    !annotation.highlight && !annotation.underline && !annotation.bookmark && !annotation.quickNote.trim();
  if (empty) {
    await deleteAnnotation(annotation.id);
    return;
  }
  if (memoryMode) {
    memory.annotations.set(annotation.id, annotation);
    return;
  }
  const db = await openDb();
  const tx = db.transaction("annotations", "readwrite");
  tx.objectStore("annotations").put(annotation);
  await txDone(tx);
}

export async function deleteAnnotation(id: string): Promise<void> {
  if (memoryMode) {
    memory.annotations.delete(id);
    return;
  }
  const db = await openDb();
  const tx = db.transaction("annotations", "readwrite");
  tx.objectStore("annotations").delete(id);
  await txDone(tx);
}

export async function putBlob(id: string, data: unknown): Promise<void> {
  if (memoryMode) {
    memory.blobs.set(id, data);
    return;
  }
  const db = await openDb();
  const tx = db.transaction("blobs", "readwrite");
  tx.objectStore("blobs").put(data, id);
  await txDone(tx);
}

export async function getBlob<T>(id: string): Promise<T | undefined> {
  if (memoryMode) return memory.blobs.get(id) as T | undefined;
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const request = db.transaction("blobs", "readonly").objectStore("blobs").get(id);
    request.onsuccess = () => resolve(request.result as T | undefined);
    request.onerror = () => reject(request.error);
  });
}

export async function deleteBlob(id: string): Promise<void> {
  if (memoryMode) {
    memory.blobs.delete(id);
    return;
  }
  const db = await openDb();
  const tx = db.transaction("blobs", "readwrite");
  tx.objectStore("blobs").delete(id);
  await txDone(tx);
}
