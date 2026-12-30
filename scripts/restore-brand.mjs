/**
 * Recreate brand images from text parts when a fresh clone does not have them.
 * Existing files are left untouched.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const manifestPath = join(root, "scripts/brand-parts/manifest.json");

if (!existsSync(manifestPath)) {
  console.log("no brand parts to restore");
  process.exit(0);
}

const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));

for (const [rel, parts] of Object.entries(manifest)) {
  const dest = join(root, rel);
  if (existsSync(dest)) continue;
  const b64 = parts.map((name) => readFileSync(join(root, "scripts/brand-parts", name), "utf8").replace(/\s+/g, "")).join("");
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, Buffer.from(b64, "base64"));
  console.log("restored", rel);
}
