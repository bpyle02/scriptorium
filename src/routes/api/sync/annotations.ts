import { createFileRoute } from "@tanstack/react-router";
import { jsonError, readBody } from "@/lib/sync/http";

export const Route = createFileRoute("/api/sync/annotations")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const { readShelf } = await import("@/lib/sync/disk.server");
          return Response.json(await readShelf("annotations"));
        } catch {
          return jsonError(503, "storage-unavailable");
        }
      },
      PUT: async ({ request }) => {
        try {
          const body = (await readBody(request, 20_000_000)) as { items?: unknown; deleted?: unknown };
          const { mergeShelf } = await import("@/lib/sync/disk.server");
          return Response.json(await mergeShelf("annotations", body));
        } catch (error) {
          const message = error instanceof Error ? error.message : "";
          if (message === "too-large") return jsonError(413, "too-large");
          if (message === "storage-unavailable") return jsonError(503, "storage-unavailable");
          return jsonError(400, "bad-request");
        }
      },
    },
  },
});
