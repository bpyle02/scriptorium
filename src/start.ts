import { createCsrfMiddleware, createMiddleware, createStart } from "@tanstack/react-start";

function serverEnv(name: string): string | undefined {
  return process.env[name];
}

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, PUT, DELETE, OPTIONS",
  "access-control-allow-headers": "authorization, content-type, x-scriptorium-token, x-updated-at",
  "access-control-max-age": "86400",
};

function withCors(response: Response): Response {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(corsHeaders)) headers.set(key, value);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

const gate = createMiddleware().server(async ({ next, request }) => {
  const path = new URL(request.url).pathname;
  if (serverEnv("SERVE_WEB") === "0" && !path.startsWith("/api/")) {
    return Response.json({
      service: "scriptorium",
      role: "server",
      message:
        "This computer is the Scriptorium server. Windows, Android, and other devices connect here to sync downloads and notes. The browser desk is off until SERVE_WEB=1.",
    });
  }
  if (!path.startsWith("/api/sync")) return next();
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  if (path !== "/api/sync/health") {
    const token = serverEnv("SCRIPTORIUM_TOKEN")?.trim();
    if (token) {
      const header = request.headers.get("authorization") ?? "";
      const alt = request.headers.get("x-scriptorium-token") ?? "";
      if (header !== `Bearer ${token}` && alt !== token) {
        return withCors(Response.json({ error: "unauthorized" }, { status: 401 }));
      }
    }
  }
  const result = await next();
  for (const [key, value] of Object.entries(corsHeaders)) result.response.headers.set(key, value);
  return result;
});

export const startInstance = createStart(() => ({
  requestMiddleware: [createCsrfMiddleware({ filter: (ctx) => ctx.handlerType === "serverFn" }), gate],
}));
