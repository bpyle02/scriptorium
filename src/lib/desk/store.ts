import { create } from "zustand";
import { format } from "date-fns";
import { bookById } from "@/lib/bible/canon";
import { formatRef, type ScriptureRef } from "@/lib/bible/refs";
import { catalogItem, isBibleItem } from "@/lib/library/catalog";
import { defaultPaneOpen, nextPaneOpen, normalizePaneOpen, type PaneId } from "@/lib/desk/panes";
import {
  BLANK_TEMPLATE_BODY,
  builtinTemplates,
  fillTemplate,
  mergeTemplates,
  sameOutline,
  type NoteTemplate,
  type TemplateKind,
} from "@/lib/desk/templates";
import { acquireResource } from "@/lib/library/acquire";
import { uid } from "@/lib/utils";
import {
  annotationId,
  deleteAnnotation,
  deleteBlob,
  deleteNote,
  getAllAnnotations,
  getAllNotes,
  getBlob,
  kvGet,
  kvSet,
  putAnnotation,
  putBlob,
  putNote,
  requestDurableStorage,
  storageAvailable,
  type Annotation,
  type HighlightColor,
  type Note,
  type NoteKind,
} from "@/lib/storage/idb";
import { exchange, normalizeServerUrl, probe, readLink, writeLink, type ExchangeResult, type ResourceMeta } from "@/lib/sync/client";
import type { Tomb } from "@/lib/sync/merge";

export type Passage = {
  version: string;
  bookId: string;
  chapter: number;
  verse?: number;
  verseEnd?: number;
};

export type WordTarget = {
  bookId: string;
  chapter: number;
  verse: number;
  word: string;
  occurrence: number;
};

export type PhonePane = "bible" | "study" | "notes";
export type Scale = "compact" | "reading" | "pulpit";
export type ThemeName = "parchment" | "ink";

export type NoteScope = "book" | "chapter" | "verse";

type GoOpts = { record?: boolean; focusBible?: boolean };

type Prefs = {
  passage: Passage;
  history: Passage[];
  studySync: boolean;
  notesSync: boolean;
  activeResource: string | null;
  activeNoteId: string | null;
  phonePane: PhonePane;
  tabletSecondary: "study" | "notes";
  paneOpen: Record<PaneId, boolean>;
  paneLayout: Partial<Record<PaneId, number>>;
  started: boolean;
  theme: ThemeName;
  scale: Scale;
  editorMode: "edit" | "read";
  libraryOpen: boolean;
};

const PREFS_KEY = "scriptorium-desk";

const defaultPassage = (): Passage => ({ version: "kjv", bookId: "jhn", chapter: 1, verse: 1 });

function readPrefs(): Partial<Prefs> {
  if (typeof localStorage === "undefined") return {};
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<Prefs>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function hadSavedDesk(): boolean {
  if (typeof localStorage === "undefined") return false;
  return localStorage.getItem(PREFS_KEY) != null;
}

function writePrefs(prefs: Prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    /* the notes themselves still live in IndexedDB */
  }
}

function samePlace(a: Passage, b: Passage): boolean {
  return (
    a.version === b.version &&
    a.bookId === b.bookId &&
    a.chapter === b.chapter &&
    a.verse === b.verse &&
    a.verseEnd === b.verseEnd
  );
}

async function fetchLocal(file: string | undefined): Promise<unknown> {
  if (!file) throw new Error("This resource cannot be downloaded.");
  const response = await fetch(file);
  if (!response.ok) throw new Error("The download did not complete.");
  return response.json();
}

function clampPassage(next: Passage): Passage {
  const book = bookById(next.bookId) ?? bookById("jhn");
  const bookId = book?.id ?? "jhn";
  const chapters = book?.chapters ?? 1;
  const chapter = Math.min(Math.max(1, next.chapter || 1), chapters);
  const verse = next.verse && next.verse > 0 ? next.verse : undefined;
  const verseEnd = next.verseEnd && verse && next.verseEnd > verse ? next.verseEnd : undefined;
  return { version: next.version || "kjv", bookId, chapter, verse, verseEnd };
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let pendingNote: Note | null = null;
let syncing = false;
let syncQueued = false;
let holdSync = false;
let syncTimer: ReturnType<typeof setTimeout> | null = null;

function queueSync() {
  if (holdSync || typeof window === "undefined") return;
  if (syncTimer) clearTimeout(syncTimer);
  syncTimer = setTimeout(() => {
    syncTimer = null;
    void useDesk.getState().syncNow();
  }, 800);
}

export type DeskState = Prefs & {
  booted: boolean;
  memoryOk: boolean;
  installed: string[];
  notes: Note[];
  templates: NoteTemplate[];
  annotations: Record<string, Annotation>;
  saveState: "saved" | "saving";
  serverMode: "local" | "server";
  serverUrl: string;
  syncState: "local" | "syncing" | "synced" | "error";
  syncMessage: string | null;
  lookup: string | null;
  lookupAt: WordTarget | null;
  settingsOpen: boolean;
  boot: () => Promise<void>;
  installResource: (id: string, onStatus?: (message: string) => void) => Promise<void>;
  removeResource: (id: string) => Promise<void>;
  goTo: (next: Passage, opts?: GoOpts) => void;
  openScripture: (ref: ScriptureRef) => void;
  back: () => void;
  setStudySync: (value: boolean) => void;
  setNotesSync: (value: boolean) => void;
  setActiveResource: (id: string) => void;
  setPhonePane: (pane: PhonePane) => void;
  setTabletSecondary: (pane: "study" | "notes") => void;
  setPaneOpen: (id: PaneId, open: boolean) => void;
  setPaneLayout: (layout: Record<string, number>) => void;
  finishStart: (choice: "local" | "server") => void;
  setTheme: (theme: ThemeName) => void;
  setScale: (scale: Scale) => void;
  setEditorMode: (mode: "edit" | "read") => void;
  setLookup: (word: string | null) => void;
  inspectWord: (bookId: string, chapter: number, verse: number, word: string, occurrence: number) => void;
  setLibraryOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setActiveNote: (id: string | null) => void;
  ensureNote: (kind: NoteKind, scope: NoteScope) => void;
  startOutline: (input: {
    kind: "sermon" | "study";
    bookId: string;
    chapter: number;
    verse: number | null;
    verseEnd: number | null;
    templateId: string | null;
    forceNew: boolean;
  }) => "opened" | "created";
  saveTemplate: (template: NoteTemplate) => Promise<void>;
  createTemplate: (kind: TemplateKind, name?: string) => Promise<string>;
  duplicateTemplate: (id: string) => Promise<string | null>;
  resetTemplate: (id: string) => Promise<void>;
  removeTemplate: (id: string) => Promise<void>;
  createNote: (kind: NoteKind, seed?: Partial<Note> & { focus?: boolean }) => Promise<void>;
  upsertQuickNote: (body: string, verse?: number) => void;
  focusQuickNote: (body: string, verse?: number) => void;
  queueNote: (note: Note) => void;
  flushNotes: () => Promise<void>;
  removeNote: (id: string) => Promise<void>;
  importNotes: (notes: Note[]) => Promise<void>;
  patchAnnotation: (
    version: string,
    bookId: string,
    chapter: number,
    verse: number,
    patch: Partial<Pick<Annotation, "highlight" | "underline" | "bookmark" | "quickNote">>,
  ) => Promise<void>;
  connectServer: (url: string, token: string) => Promise<void>;
  disconnectServer: () => void;
  syncNow: () => Promise<void>;
};

function prefsOf(state: DeskState): Prefs {
  return {
    passage: state.passage,
    history: state.history,
    studySync: state.studySync,
    notesSync: state.notesSync,
    activeResource: state.activeResource,
    activeNoteId: state.activeNoteId,
    phonePane: state.phonePane,
    tabletSecondary: state.tabletSecondary,
    paneOpen: state.paneOpen,
    paneLayout: state.paneLayout,
    started: state.started,
    theme: state.theme,
    scale: state.scale,
    editorMode: state.editorMode,
    libraryOpen: state.libraryOpen,
  };
}

function persist(state: DeskState) {
  if (!state.booted) return;
  writePrefs(prefsOf(state));
  if (typeof document !== "undefined") {
    document.documentElement.dataset.theme = state.theme;
    document.documentElement.dataset.scale = state.scale;
  }
}

export const useDesk = create<DeskState>((set, get) => ({
  booted: false,
  memoryOk: true,
  installed: [],
  notes: [],
  templates: [],
  annotations: {},
  saveState: "saved",
  serverMode: "local",
  serverUrl: "",
  syncState: "local",
  syncMessage: null,
  lookup: null,
  lookupAt: null,
  libraryOpen: false,
  settingsOpen: false,
  passage: defaultPassage(),
  history: [],
  studySync: true,
  notesSync: true,
  activeResource: null,
  activeNoteId: null,
  phonePane: "bible",
  tabletSecondary: "study",
  paneOpen: defaultPaneOpen(),
  paneLayout: {},
  started: false,
  theme: "parchment",
  scale: "reading",
  editorMode: "edit",

  boot: async () => {
    if (get().booted) return;
    const memoryOk = await storageAvailable();
    if (memoryOk) await requestDurableStorage();
    const installed = (await kvGet<string[]>("installed")) ?? [];
    const notes = (await getAllNotes()).map((note) => ({
      ...note,
      sections: note.sections ?? [],
      body: note.body ?? "",
    }));
    notes.sort((a, b) => b.updatedAt - a.updatedAt);
    const templates = mergeTemplates(await kvGet<NoteTemplate[]>("noteTemplates"));
    await kvSet("noteTemplates", templates);
    const annotations: Record<string, Annotation> = {};
    for (const annotation of await getAllAnnotations()) annotations[annotation.id] = annotation;
    const saved = readPrefs();
    const link = readLink();
    const started = typeof saved.started === "boolean" ? saved.started : installed.length > 0 || hadSavedDesk() || Boolean(link);
    const bibles = installed.filter((id) => isBibleItem(id));
    let passage = clampPassage(saved.passage ?? defaultPassage());
    if (bibles.length && !bibles.includes(passage.version)) {
      passage = { ...passage, version: bibles[0] ?? "kjv" };
    }
    const studyIds = installed.filter((id) => catalogItem(id) && !isBibleItem(id) && !catalogItem(id)?.permission);
    let activeResource = saved.activeResource ?? null;
    if (activeResource && !studyIds.includes(activeResource)) activeResource = null;
    if (!activeResource) {
      activeResource = studyIds[0] ?? null;
    }
    const next: Partial<DeskState> = {
      booted: true,
      memoryOk,
      installed,
      notes,
      templates,
      annotations,
      passage,
      history: saved.history ?? [],
      studySync: saved.studySync ?? true,
      notesSync: saved.notesSync ?? true,
      activeResource,
      activeNoteId: notes.some((note) => note.id === saved.activeNoteId) ? (saved.activeNoteId ?? null) : null,
      phonePane: saved.phonePane ?? "bible",
      tabletSecondary: saved.tabletSecondary ?? "study",
      paneOpen: normalizePaneOpen(saved.paneOpen),
      paneLayout: saved.paneLayout ?? {},
      started,
      theme: saved.theme ?? "parchment",
      scale: saved.scale ?? "reading",
      editorMode: saved.editorMode ?? "edit",
    libraryOpen: bibles.length ? (saved.libraryOpen ?? false) : true,
    };
    set(next as DeskState);
    persist(get());
    if (link?.mode === "server") {
      set({ serverMode: "server", serverUrl: link.url });
    }
    void get().syncNow();
  },

  installResource: async (id, onStatus) => {
    const item = catalogItem(id);
    if (!item || item.permission) throw new Error("This resource cannot be downloaded.");
    onStatus?.("Downloading…");
    const data = item.remote ? await acquireResource(id, onStatus) : await fetchLocal(item.file);
    await putBlob(id, data);
    const installed = [...new Set([...get().installed, id])];
    await kvSet("installed", installed);
    await touchResource(id, false);
    await requestDurableStorage();
    const patch: Partial<DeskState> = { installed };
    if (item.kind !== "bible" && !get().activeResource) patch.activeResource = id;
    if (item.kind === "bible" && !get().installed.some((installedId) => isBibleItem(installedId))) {
      patch.passage = { ...get().passage, version: id };
    }
    set(patch);
    persist(get());
    queueSync();
  },

  removeResource: async (id) => {
    await deleteBlob(id);
    const installed = get().installed.filter((item) => item !== id);
    await kvSet("installed", installed);
    await touchResource(id, true);
    const patch: Partial<DeskState> = { installed };
    if (get().activeResource === id) {
      const studyIds = installed.filter((item) => !isBibleItem(item));
      patch.activeResource = studyIds[0] ?? null;
    }
    if (get().passage.version === id) {
      const nextBible = installed.find((item) => isBibleItem(item));
      if (nextBible) patch.passage = { ...get().passage, version: nextBible };
    }
    set(patch);
    persist(get());
    queueSync();
  },

  goTo: (next, opts) => {
    const passage = clampPassage(next);
    const current = get().passage;
    if (opts?.record && !samePlace(current, passage)) {
      set({
        history: [...get().history, current].slice(-40),
        passage,
        phonePane: opts.focusBible ? "bible" : get().phonePane,
      });
    } else {
      set({
        passage,
        phonePane: opts?.focusBible ? "bible" : get().phonePane,
      });
    }
    persist(get());
  },

  openScripture: (ref) => {
    const current = get().passage;
    get().goTo(
      {
        version: current.version,
        bookId: ref.bookId,
        chapter: ref.chapter,
        verse: ref.verse,
        verseEnd: ref.verseEnd,
      },
      { record: true, focusBible: true },
    );
  },

  back: () => {
    const history = [...get().history];
    const previous = history.pop();
    if (!previous) return;
    set({ history, passage: previous, phonePane: "bible" });
    persist(get());
  },

  setStudySync: (studySync) => {
    set({ studySync });
    persist(get());
  },
  setNotesSync: (notesSync) => {
    set({ notesSync });
    persist(get());
  },
  setActiveResource: (activeResource) => {
    set({ activeResource });
    persist(get());
  },
  setPhonePane: (phonePane) => {
    set({ phonePane });
    persist(get());
  },
  setTabletSecondary: (tabletSecondary) => {
    set({ tabletSecondary });
    persist(get());
  },
  setPaneOpen: (id, open) => {
    const paneOpen = nextPaneOpen(get().paneOpen, id, open);
    if (paneOpen === get().paneOpen) return;
    set({ paneOpen });
    persist(get());
  },
  setPaneLayout: (layout) => {
    const paneLayout = { ...get().paneLayout };
    for (const [id, size] of Object.entries(layout)) {
      if ((id === "bible" || id === "study" || id === "notes") && typeof size === "number" && Number.isFinite(size) && size > 0) {
        paneLayout[id] = size;
      }
    }
    set({ paneLayout });
    persist(get());
  },
  finishStart: (choice) => {
    const hasBible = get().installed.some((id) => isBibleItem(id));
    set({ started: true, libraryOpen: choice === "local" ? true : !hasBible });
    persist(get());
  },
  setTheme: (theme) => {
    set({ theme });
    persist(get());
  },
  setScale: (scale) => {
    set({ scale });
    persist(get());
  },
  setEditorMode: (editorMode) => {
    set({ editorMode });
    persist(get());
  },
  setLookup: (lookup) => set({ lookup }),
  inspectWord: (bookId, chapter, verse, word, occurrence) => {
    const installed = get().installed;
    const version = get().passage.version;
    const hebrewText = version === "wlc" || version === "salkinson";
    const testament = bookById(bookId)?.testament;
    const prefer = hebrewText || testament !== "NT" ? "tahot" : "tagnt";
    const other = prefer === "tagnt" ? "tahot" : "tagnt";
    const chosen = installed.includes(prefer) ? prefer : installed.includes(other) ? other : null;
    const passage = clampPassage({ ...get().passage, bookId, chapter, verse, verseEnd: undefined });
    set({
      passage,
      lookup: word,
      lookupAt: {
        bookId: passage.bookId,
        chapter: passage.chapter,
        verse: passage.verse ?? verse,
        word,
        occurrence,
      },
      studySync: true,
      phonePane: "study",
      tabletSecondary: "study",
      ...(chosen ? { activeResource: chosen } : {}),
    });
    persist(get());
  },
  setLibraryOpen: (libraryOpen) => {
    set({ libraryOpen });
    persist(get());
  },
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
  setActiveNote: (activeNoteId) => {
    set({
      activeNoteId,
      phonePane: activeNoteId ? "notes" : get().phonePane,
      tabletSecondary: activeNoteId ? "notes" : get().tabletSecondary,
    });
    persist(get());
  },

  ensureNote: (kind, scope) => {
    const passage = get().passage;
    if (scope === "book" && kind !== "commentary") return;
    if (scope === "verse" && !passage.verse) {
      get().ensureNote(kind, "chapter");
      return;
    }
    const bookId = passage.bookId;
    const chapter = scope === "book" ? 0 : passage.chapter;
    const verse = scope === "verse" ? (passage.verse ?? null) : null;
    const existing = get()
      .notes.filter((note) => noteAnchored(note, kind, bookId, chapter, verse))
      .sort((a, b) => b.updatedAt - a.updatedAt)[0];
    if (existing) {
      set({ activeNoteId: existing.id, phonePane: "notes", tabletSecondary: "notes", editorMode: "edit" });
      persist(get());
      return;
    }
    const book = bookById(bookId);
    const place =
      scope === "book"
        ? `${book?.name ?? bookId} introduction`
        : formatRef({ bookId, chapter, verse: verse ?? undefined }, "short");
    const titles: Record<NoteKind, string> = {
      quick: "Quick note",
      sermon: "Sermon",
      study: "Study guide",
      commentary: "Commentary",
    };
    const label = formatRef({ bookId, chapter: chapter || passage.chapter, verse: verse ?? undefined }, "short");
    const ofKind = kind === "sermon" || kind === "study" ? get().templates.filter((item) => item.kind === kind) : [];
    const chosen = ofKind.find((item) => item.builtinKey) ?? ofKind[0];
    const body = chosen ? fillTemplate(chosen.body, label, format(new Date(), "MMMM d, yyyy")) : "";
    void get().createNote(kind, {
      title: `${titles[kind]} · ${place}`,
      body,
      templateId: chosen?.id ?? null,
      anchorBookId: bookId,
      anchorChapter: chapter,
      anchorVerse: verse,
      anchorVerseEnd: null,
      focus: true,
    });
  },

  startOutline: (input) => {
    const passage = clampPassage({
      ...get().passage,
      bookId: input.bookId,
      chapter: input.chapter,
      verse: input.verse ?? undefined,
      verseEnd: input.verse && input.verseEnd && input.verseEnd > input.verse ? input.verseEnd : undefined,
    });
    if (!input.forceNew) {
      const existing = get()
        .notes.filter((note) => sameOutline(note, input.kind, passage.bookId, passage.chapter, input.verse, input.verseEnd))
        .sort((a, b) => b.updatedAt - a.updatedAt)[0];
      if (existing) {
        set({ activeNoteId: existing.id, phonePane: "notes", tabletSecondary: "notes", editorMode: "edit" });
        get().goTo(passage);
        return "opened";
      }
    }
    const templates = get().templates.filter((item) => item.kind === input.kind);
    const chosen = templates.find((item) => item.id === input.templateId) ?? (templates.length === 1 ? templates[0] : undefined);
    const place = formatRef(
      { bookId: passage.bookId, chapter: passage.chapter, verse: input.verse ?? undefined, verseEnd: input.verseEnd ?? undefined },
      "short",
    );
    const longPlace = formatRef({
      bookId: passage.bookId,
      chapter: passage.chapter,
      verse: input.verse ?? undefined,
      verseEnd: input.verseEnd ?? undefined,
    });
    const titles = { sermon: "Sermon", study: "Study guide" } as const;
    void get().createNote(input.kind, {
      title: `${titles[input.kind]} · ${place}`,
      body: chosen ? fillTemplate(chosen.body, longPlace, format(new Date(), "MMMM d, yyyy")) : "",
      templateId: chosen?.id ?? null,
      anchorBookId: passage.bookId,
      anchorChapter: passage.chapter,
      anchorVerse: input.verse,
      anchorVerseEnd: input.verseEnd,
      sections: [],
      focus: true,
    });
    get().goTo(passage);
    return "created";
  },

  saveTemplate: async (template) => {
    const next = mergeTemplates(get().templates.map((item) => (item.id === template.id ? { ...template, updatedAt: Date.now() } : item)));
    if (!next.some((item) => item.id === template.id)) next.unshift({ ...template, updatedAt: Date.now() });
    set({ templates: next });
    await kvSet("noteTemplates", next);
  },

  createTemplate: async (kind, name) => {
    const template: NoteTemplate = {
      id: uid(),
      kind,
      name: name?.trim() || (kind === "sermon" ? "New sermon outline" : "New study guide"),
      body: BLANK_TEMPLATE_BODY,
      builtinKey: null,
      updatedAt: Date.now(),
    };
    const templates = [template, ...get().templates];
    set({ templates });
    await kvSet("noteTemplates", templates);
    return template.id;
  },

  duplicateTemplate: async (id) => {
    const source = get().templates.find((item) => item.id === id);
    if (!source) return null;
    const template: NoteTemplate = {
      ...source,
      id: uid(),
      name: `Copy of ${source.name}`,
      builtinKey: null,
      updatedAt: Date.now(),
    };
    const templates = [template, ...get().templates];
    set({ templates });
    await kvSet("noteTemplates", templates);
    return template.id;
  },

  resetTemplate: async (id) => {
    const current = get().templates.find((item) => item.id === id);
    const builtin = builtinTemplates(Date.now()).find((item) => item.builtinKey && item.builtinKey === current?.builtinKey);
    if (!current || !builtin) return;
    const templates = get().templates.map((item) =>
      item.id === id ? { ...item, name: builtin.name, body: builtin.body, updatedAt: Date.now() } : item,
    );
    set({ templates });
    await kvSet("noteTemplates", templates);
  },

  removeTemplate: async (id) => {
    const current = get().templates.find((item) => item.id === id);
    if (!current || current.builtinKey) return;
    const templates = get().templates.filter((item) => item.id !== id);
    set({ templates });
    await kvSet("noteTemplates", templates);
  },

  createNote: async (kind, seed) => {
    const focus = seed?.focus !== false;
    const passage = get().passage;
    const now = Date.now();
    const titles: Record<NoteKind, string> = {
      quick: "Quick note",
      sermon: "Untitled sermon",
      study: "Untitled study guide",
      commentary: "Untitled commentary",
    };
    const note: Note = {
      id: uid(),
      kind,
      title: seed?.title || titles[kind],
      body: seed?.body ?? "",
      sections: seed?.sections ?? [],
      anchorBookId: seed?.anchorBookId ?? passage.bookId,
      anchorChapter: seed?.anchorChapter ?? passage.chapter,
      anchorVerse: seed?.anchorVerse === undefined ? (passage.verse ?? null) : seed.anchorVerse,
      anchorVerseEnd: seed?.anchorVerseEnd === undefined ? null : seed.anchorVerseEnd,
      templateId: seed?.templateId ?? null,
      createdAt: now,
      updatedAt: now,
    };
    get().queueNote(note);
    set({
      activeNoteId: focus ? note.id : get().activeNoteId,
      phonePane: focus ? "notes" : get().phonePane,
      tabletSecondary: focus ? "notes" : get().tabletSecondary,
      editorMode: "edit",
    });
    persist(get());
  },

  upsertQuickNote: (body, verse) => {
    const passage = get().passage;
    const target = verse ?? passage.verse;
    if (!target) return;
    const existing = get().notes.find(
      (note) =>
        note.kind === "quick" &&
        note.anchorBookId === passage.bookId &&
        note.anchorChapter === passage.chapter &&
        note.anchorVerse === target,
    );
    if (existing) {
      if (existing.body === body) return;
      get().queueNote({ ...existing, body });
      return;
    }
    if (!body.trim()) return;
    const now = Date.now();
    get().queueNote({
      id: uid(),
      kind: "quick",
      title: formatRef({ bookId: passage.bookId, chapter: passage.chapter, verse: target }, "short"),
      body,
      sections: [],
      anchorBookId: passage.bookId,
      anchorChapter: passage.chapter,
      anchorVerse: target,
      createdAt: now,
      updatedAt: now,
    });
  },

  focusQuickNote: (body, verse) => {
    const passage = get().passage;
    const target = verse ?? passage.verse;
    get().upsertQuickNote(body, target);
    const note = get().notes.find(
      (item) =>
        item.kind === "quick" &&
        item.anchorBookId === passage.bookId &&
        item.anchorChapter === passage.chapter &&
        item.anchorVerse === target,
    );
    if (!note) return;
    set({ activeNoteId: note.id, phonePane: "notes", tabletSecondary: "notes", editorMode: "edit" });
    persist(get());
  },

  queueNote: (note) => {
    const next = { ...note, updatedAt: Date.now() };
    if (pendingNote && pendingNote.id !== next.id) {
      const previous = pendingNote;
      void putNote(previous).then(() => clearNoteTombstone(previous.id));
    }
    pendingNote = next;
    set({
      saveState: "saving",
      notes: [next, ...get().notes.filter((item) => item.id !== next.id)],
    });
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      void get().flushNotes();
    }, 400);
  },

  flushNotes: async () => {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    const note = pendingNote;
    pendingNote = null;
    if (!note) {
      set({ saveState: "saved" });
      return;
    }
    await putNote(note);
    await clearNoteTombstone(note.id);
    await requestDurableStorage();
    set({ saveState: "saved" });
    queueSync();
  },

  removeNote: async (id) => {
    if (pendingNote?.id === id) pendingNote = null;
    await forgetNote(id);
    await deleteNote(id);
    const notes = get().notes.filter((note) => note.id !== id);
    set({
      notes,
      activeNoteId: get().activeNoteId === id ? (notes[0]?.id ?? null) : get().activeNoteId,
    });
    persist(get());
    queueSync();
  },

  importNotes: async (incoming) => {
    const existing = new Set(get().notes.map((note) => note.id));
    const notes = [...get().notes];
    for (const raw of incoming) {
      if (!raw || typeof raw.id !== "string" || !raw.kind) continue;
      const note: Note = {
        ...raw,
        body: raw.body ?? "",
        sections: raw.sections ?? [],
        title: raw.title || "Imported note",
        createdAt: raw.createdAt || Date.now(),
        updatedAt: raw.updatedAt || Date.now(),
      };
      await putNote(note);
      await clearNoteTombstone(note.id);
      if (existing.has(note.id)) {
        const index = notes.findIndex((item) => item.id === note.id);
        if (index >= 0) notes[index] = note;
      } else {
        notes.unshift(note);
        existing.add(note.id);
      }
    }
    notes.sort((a, b) => b.updatedAt - a.updatedAt);
    set({ notes });
    queueSync();
  },

  patchAnnotation: async (version, bookId, chapter, verse, patch) => {
    const id = annotationId(version, bookId, chapter, verse);
    const prev = get().annotations[id];
    const next: Annotation = {
      id,
      version,
      bookId,
      chapter,
      verse,
      highlight: prev?.highlight ?? null,
      underline: prev?.underline ?? false,
      bookmark: prev?.bookmark ?? false,
      quickNote: prev?.quickNote ?? "",
      updatedAt: Date.now(),
      ...patch,
    };
    const annotations = { ...get().annotations };
    const empty = !next.highlight && !next.underline && !next.bookmark && !next.quickNote.trim();
    if (empty) delete annotations[id];
    else annotations[id] = next;
    set({ annotations });
    try {
      if (empty) {
        await forgetAnnotation(id);
        await deleteAnnotation(id);
      } else {
        await clearAnnotationTombstone(id);
        await putAnnotation(next);
        await requestDurableStorage();
      }
      queueSync();
    } catch {
      // The mark stays in memory for this session even if durable storage rejects the write.
    }
  },

  connectServer: async (url, token) => {
    const normalized = url.trim() ? normalizeServerUrl(url) : "";
    writeLink({ mode: "server", url: normalized, token: token.trim() });
    set({ serverMode: "server", serverUrl: normalized, syncState: "syncing", syncMessage: "Connecting…" });
    await get().syncNow();
  },

  disconnectServer: () => {
    writeLink({ mode: "local" });
    set({
      serverMode: "local",
      serverUrl: "",
      syncState: "local",
      syncMessage: "Downloads and notes stay on this device.",
    });
  },

  syncNow: async () => {
    if (syncing) {
      syncQueued = true;
      return;
    }
    syncing = true;
    holdSync = true;
    try {
      do {
        syncQueued = false;
        await get().flushNotes();
        const link = readLink();
        let base = "";
        let token = "";
        if (link?.mode === "local") {
          set({ serverMode: "local", serverUrl: "", syncState: "local" });
          continue;
        }
        if (link?.mode === "server") {
          base = link.url;
          token = link.token;
        } else {
          const health = await probe("");
          if (!health?.storage) {
            set({ serverMode: "local", syncState: "local", syncMessage: null });
            continue;
          }
          writeLink({ mode: "server", url: "", token: "" });
          base = "";
        }
        set({ serverMode: "server", serverUrl: base, syncState: "syncing", syncMessage: "Syncing…" });
        const meta = (await kvGet<Record<string, ResourceMeta>>("resourceMeta")) ?? {};
        const result = await exchange(base, token, {
          notes: get().notes,
          noteTombstones: (await kvGet<Tomb[]>("noteTombstones")) ?? [],
          annotations: Object.values(get().annotations),
          annotationTombstones: (await kvGet<Tomb[]>("annotationTombstones")) ?? [],
          installed: get().installed,
          resourceMeta: meta,
          protectNoteId: pendingNote?.id,
        });
        await applyExchange(result);
        const message = result.warning ?? "Downloads and notes are shared with your server.";
        set({
          serverMode: "server",
          serverUrl: base,
          syncState: result.warning ? "error" : "synced",
          syncMessage: message,
        });
      } while (syncQueued);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not sync.";
      set({ syncState: "error", syncMessage: message });
    } finally {
      holdSync = false;
      syncing = false;
    }
  },
}));

async function readTombs(key: string): Promise<Tomb[]> {
  return (await kvGet<Tomb[]>(key)) ?? [];
}

async function clearNoteTombstone(id: string) {
  const next = (await readTombs("noteTombstones")).filter((tomb) => tomb.id !== id);
  await kvSet("noteTombstones", next);
}

async function forgetNote(id: string) {
  const next = (await readTombs("noteTombstones")).filter((tomb) => tomb.id !== id);
  next.push({ id, updatedAt: Date.now() });
  await kvSet("noteTombstones", next.slice(-2000));
}

async function clearAnnotationTombstone(id: string) {
  const next = (await readTombs("annotationTombstones")).filter((tomb) => tomb.id !== id);
  await kvSet("annotationTombstones", next);
}

async function forgetAnnotation(id: string) {
  const next = (await readTombs("annotationTombstones")).filter((tomb) => tomb.id !== id);
  next.push({ id, updatedAt: Date.now() });
  await kvSet("annotationTombstones", next.slice(-2000));
}

async function touchResource(id: string, removed: boolean) {
  const meta = (await kvGet<Record<string, ResourceMeta>>("resourceMeta")) ?? {};
  meta[id] = { updatedAt: Date.now(), ...(removed ? { removed: true } : {}) };
  await kvSet("resourceMeta", meta);
}

async function applyExchange(result: ExchangeResult) {
  const state = useDesk.getState();
  const pending = pendingNote;
  let notes = result.notes;
  if (pending) notes = [pending, ...notes.filter((note) => note.id !== pending.id)];
  const noteIds = new Set(notes.map((note) => note.id));
  for (const note of state.notes) {
    if (!noteIds.has(note.id)) await deleteNote(note.id);
  }
  for (const note of notes) {
    if (pending?.id === note.id) continue;
    const prev = state.notes.find((item) => item.id === note.id);
    if (!prev || prev.updatedAt !== note.updatedAt || prev.body !== note.body || prev.title !== note.title) {
      await putNote(note);
    }
  }
  const annotations: Record<string, Annotation> = {};
  for (const annotation of result.annotations) annotations[annotation.id] = annotation;
  const markIds = new Set(Object.keys(annotations));
  for (const id of Object.keys(state.annotations)) {
    if (!markIds.has(id)) await deleteAnnotation(id);
  }
  for (const annotation of result.annotations) {
    const prev = state.annotations[annotation.id];
    if (!prev || prev.updatedAt !== annotation.updatedAt) await putAnnotation(annotation);
  }
  await kvSet("installed", result.installed);
  await kvSet("resourceMeta", result.resourceMeta);
  await kvSet("noteTombstones", result.noteTombstones);
  await kvSet("annotationTombstones", result.annotationTombstones);
  const activeNoteId = notes.some((note) => note.id === state.activeNoteId) ? state.activeNoteId : (notes[0]?.id ?? null);
  notes.sort((a, b) => b.updatedAt - a.updatedAt);
  useDesk.setState({ notes, annotations, installed: result.installed, activeNoteId });
}

function noteAnchored(note: Note, kind: NoteKind, bookId: string, chapter: number, verse: number | null): boolean {
  if (note.kind !== kind || note.anchorBookId !== bookId) return false;
  const noteChapter = note.anchorChapter ?? 0;
  const noteVerse = note.anchorVerse ?? null;
  if (chapter === 0) return noteChapter === 0 && noteVerse == null;
  return noteChapter === chapter && noteVerse === verse;
}

export async function loadInstalled<T>(id: string): Promise<T | undefined> {
  return getBlob<T>(id);
}

export function useAnnotation(
  version: string,
  bookId: string,
  chapter: number,
  verse: number,
): Annotation | undefined {
  const id = annotationId(version, bookId, chapter, verse);
  return useDesk((state) => state.annotations[id]);
}

export type { Annotation, HighlightColor, Note, NoteKind };
