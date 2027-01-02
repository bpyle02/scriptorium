import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useDesk } from "@/lib/desk/store";
import type { NoteTemplate, TemplateKind } from "@/lib/desk/templates";

export function TemplatesDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const templates = useDesk((state) => state.templates);
  const saveTemplate = useDesk((state) => state.saveTemplate);
  const createTemplate = useDesk((state) => state.createTemplate);
  const duplicateTemplate = useDesk((state) => state.duplicateTemplate);
  const resetTemplate = useDesk((state) => state.resetTemplate);
  const removeTemplate = useDesk((state) => state.removeTemplate);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<NoteTemplate | null>(null);

  useEffect(() => {
    if (!open) return;
    const list = useDesk.getState().templates;
    setSelectedId((current) => (current && list.some((item) => item.id === current) ? current : (list[0]?.id ?? null)));
  }, [open, templates]);

  useEffect(() => {
    const selected = useDesk.getState().templates.find((item) => item.id === selectedId) ?? null;
    setDraft(selected ? { ...selected } : null);
  }, [selectedId]);

  useEffect(() => {
    if (!draft) return;
    const handle = window.setTimeout(() => {
      const saved = useDesk.getState().templates.find((item) => item.id === draft.id);
      if (!saved || (saved.name === draft.name && saved.body === draft.body)) return;
      void saveTemplate(draft);
    }, 400);
    return () => window.clearTimeout(handle);
  }, [draft, saveTemplate]);

  async function add(kind: TemplateKind) {
    const id = await createTemplate(kind);
    setSelectedId(id);
  }

  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-overlay" />
        <Dialog.Content
          className="fixed left-1/2 z-50 w-[min(100%-1.5rem,52rem)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-lg border border-border bg-surface p-5 text-fg shadow-xl"
          style={{
            top: "calc(50% + (var(--safe-top, 0px) - var(--safe-bottom, 0px)) / 2)",
            maxHeight: "calc(100dvh - var(--safe-top, 0px) - var(--safe-bottom, 0px) - 1.5rem)",
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <Dialog.Title className="font-serif text-2xl">Outlines</Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-muted">
                Sermons and study guides start from one of these. Edit an outline, or add your own. A new note copies the outline, so later edits here do not change notes you already started.
              </Dialog.Description>
            </div>
            <Dialog.Close className="icon-btn" aria-label="Close">
              <X className="size-4" />
            </Dialog.Close>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-[14rem_minmax(0,1fr)]">
            <div className="flex min-h-0 flex-col gap-2">
              <div className="flex flex-wrap gap-2">
                <button type="button" className="btn-ghost" onClick={() => void add("sermon")}>New sermon</button>
                <button type="button" className="btn-ghost" onClick={() => void add("study")}>New study</button>
              </div>
              <div className="max-h-80 overflow-y-auto">
                {templates.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`block w-full rounded-md px-2 py-2 text-left ${item.id === selectedId ? "bg-surface-2" : ""}`}
                    onClick={() => setSelectedId(item.id)}
                  >
                    <span className="block truncate font-medium">{item.name}</span>
                    <span className="text-xs text-muted">{item.kind === "sermon" ? "Sermon" : "Study guide"}{item.builtinKey ? " · built in" : ""}</span>
                  </button>
                ))}
              </div>
            </div>

            {draft ? (
              <div className="flex min-w-0 flex-col gap-2">
                <label className="text-sm">
                  Name
                  <input
                    className="field mt-1 w-full"
                    value={draft.name}
                    onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                  />
                </label>
                <label className="text-sm">
                  Markdown
                  <textarea
                    className="mt-1 min-h-64 w-full resize-y rounded-md border border-border bg-bg px-3 py-2 font-serif text-base leading-relaxed"
                    value={draft.body}
                    onChange={(event) => setDraft({ ...draft, body: event.target.value })}
                    aria-label="Outline markdown"
                  />
                </label>
                <p className="text-xs text-muted">Lines that begin with a heading named Passage or Date are filled in when a note is created.</p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn-ghost"
                    onClick={() => void duplicateTemplate(draft.id).then((id) => { if (id) setSelectedId(id); })}
                  >
                    Duplicate
                  </button>
                  {draft.builtinKey ? (
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => {
                        void resetTemplate(draft.id).then(() => {
                          const fresh = useDesk.getState().templates.find((item) => item.id === draft.id);
                          if (fresh) setDraft({ ...fresh });
                        });
                      }}
                    >
                      Reset
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn-ghost"
                      onClick={() => {
                        void removeTemplate(draft.id);
                        setSelectedId(null);
                      }}
                    >
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted">No outline selected.</p>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
