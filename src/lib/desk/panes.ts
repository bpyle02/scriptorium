export type PaneId = "bible" | "study" | "notes";

export const PANE_IDS: PaneId[] = ["bible", "study", "notes"];

export const PANE_LABEL: Record<PaneId, string> = {
  bible: "Scripture",
  study: "Study",
  notes: "Notes",
};

export function defaultPaneOpen(): Record<PaneId, boolean> {
  return { bible: true, study: true, notes: true };
}

export function normalizePaneOpen(value: unknown): Record<PaneId, boolean> {
  const raw = value && typeof value === "object" ? (value as Partial<Record<PaneId, boolean>>) : {};
  const next = {
    bible: raw.bible !== false,
    study: raw.study !== false,
    notes: raw.notes !== false,
  };
  if (!next.bible && !next.study && !next.notes) next.bible = true;
  return next;
}

/** Hiding the last open pane is ignored so the desk is never blank. */
export function nextPaneOpen(current: Record<PaneId, boolean>, id: PaneId, open: boolean): Record<PaneId, boolean> {
  if (open) return { ...current, [id]: true };
  if (!current[id]) return current;
  const next = { ...current, [id]: false };
  if (!next.bible && !next.study && !next.notes) return current;
  return next;
}

export function layoutFor(ids: PaneId[], saved: Partial<Record<PaneId, number>>): Record<string, number> {
  if (!ids.length) return {};
  const raw = ids.map((id) => {
    const size = saved[id];
    return typeof size === "number" && Number.isFinite(size) && size > 0 ? size : 100 / ids.length;
  });
  const sum = raw.reduce((total, size) => total + size, 0) || 1;
  const layout: Record<string, number> = {};
  ids.forEach((id, index) => {
    layout[id] = ((raw[index] ?? 0) / sum) * 100;
  });
  return layout;
}
