import { createFileRoute } from "@tanstack/react-router";
import { jsonError, readBody, updatedAtOf } from "@/lib/sync/http";

export const Route = createFileRoute("/api/sync/resources/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        try {
          const { readBlob } = await import("@/lib/sync/disk.server");
          const data = await readBlob(params.id);
          if (data === undefined) return jsonError(404, "not-found");
          return Response.json(data);
        } catch (error) {
          const message = error instanceof Error ? error.message : "";
          if (message === "unknown-resource") return jsonError(404, "not-found");
          return jsonError(503, "storage-unavailable");
        }
      },
      PUT: async ({ params, request }) => {
        try {
          const header = request.headers.get("x-updated-at");
          const parsed = header == null ? Number.NaN : Number(header);
          const data = await readBody(request, 80_000_000);
          const { writeBlob } = await import("@/lib/sync/disk.server");
          return Response.json(await writeBlob(params.id, data, Number.isFinite(parsed) ? parsed : updatedAtOf(data)));
        } catch (error) {
          const message = error instanceof Error ? error.message : "";
          if (message === "too-large") return jsonError(413, "too-large");
          if (message === "unknown-resource") return jsonError(404, "not-found");
          if (message === "storage-unavailable") return jsonError(503, "storage-unavailable");
          return jsonError(400, "bad-request");
        }
      },
      DELETE: async ({ params, request }) => {
        try {
          const header = request.headers.get("x-updated-at");
          const parsed = header == null ? Number.NaN : Number(header);
          const { removeBlob } = await import("@/lib/sync/disk.server");
          await removeBlob(params.id, Number.isFinite(parsed) ? parsed : Date.now());
          return Response.json({ id: params.id, removed: true });
        } catch (error) {
          const message = error instanceof Error ? error.message : "";
          if (message === "unknown-resource") return jsonError(404, "not-found");
          return jsonError(503, "storage-unavailable");
        }
      },
    },
  },
});
