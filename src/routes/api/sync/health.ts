import { createFileRoute } from "@tanstack/react-router";

function serverEnv(name: string): string | undefined {
  return process.env[name];
}

export const Route = createFileRoute("/api/sync/health")({
  server: {
    handlers: {
      GET: async () => {
        const { storageEnabled } = await import("@/lib/sync/disk.server");
        return Response.json({
          ok: true,
          service: "scriptorium",
          storage: storageEnabled(),
          auth: Boolean(serverEnv("SCRIPTORIUM_TOKEN")?.trim()),
          web: serverEnv("SERVE_WEB") !== "0",
        });
      },
    },
  },
});
