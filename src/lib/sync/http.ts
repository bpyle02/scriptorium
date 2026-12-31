export function jsonError(status: number, error: string): Response {
  return Response.json({ error }, { status });
}

export async function readBody(request: Request, limit: number): Promise<unknown> {
  const text = await request.text();
  if (text.length > limit) throw new Error("too-large");
  if (!text.trim()) return {};
  return JSON.parse(text) as unknown;
}

export function updatedAtOf(value: unknown): number {
  if (!value || typeof value !== "object") return Date.now();
  const updatedAt = (value as { updatedAt?: unknown }).updatedAt;
  return typeof updatedAt === "number" && Number.isFinite(updatedAt) ? updatedAt : Date.now();
}
