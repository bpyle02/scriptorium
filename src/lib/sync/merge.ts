export type Tomb = { id: string; updatedAt: number };

export type Shelf<T> = { items: T[]; deleted: Tomb[] };

const TOMB_CAP = 2000;

export function mergeRecords<T extends { id: string; updatedAt: number }>(
  local: T[],
  remote: T[],
  localDeleted: Tomb[],
  remoteDeleted: Tomb[],
): Shelf<T> {
  const items = new Map<string, T>();
  for (const item of [...remote, ...local]) {
    if (!item || typeof item.id !== "string") continue;
    const prev = items.get(item.id);
    if (!prev || item.updatedAt >= prev.updatedAt) items.set(item.id, item);
  }
  const deleted = new Map<string, Tomb>();
  for (const tomb of [...remoteDeleted, ...localDeleted]) {
    if (!tomb || typeof tomb.id !== "string" || typeof tomb.updatedAt !== "number") continue;
    const prev = deleted.get(tomb.id);
    if (!prev || tomb.updatedAt >= prev.updatedAt) deleted.set(tomb.id, tomb);
  }
  for (const tomb of deleted.values()) {
    const item = items.get(tomb.id);
    if (item && item.updatedAt > tomb.updatedAt) {
      deleted.delete(tomb.id);
      continue;
    }
    items.delete(tomb.id);
  }
  const tombs = [...deleted.values()].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, TOMB_CAP);
  return {
    items: [...items.values()].sort((a, b) => b.updatedAt - a.updatedAt),
    deleted: tombs,
  };
}
