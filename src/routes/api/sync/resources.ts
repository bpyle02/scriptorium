import { createFileRoute } from "@tanstack/react-router";
import { jsonError } from "@/lib/sync/http";

export const Route = createFileRoute("/api/sync/resources")({
  server: {
    handlers: {
      GET: async () => {
        try {
          const { readShelf } = await import("@/lib/sync/disk.server");
          return Response.json(await readShelf("resources"));
        } catch {
          return jsonError(503, "storage-unavailable");
        }
      },
    },
  },
});
