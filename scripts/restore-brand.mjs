/**
 * Recreate brand images from text parts when a fresh clone does not have them.
 * Existing files are left untouched. A missing or short part skips that image.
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
  const chunks = [];
  let missing = false;
  for (const name of parts) {
    const partPath = join(root, "scripts/brand-parts", name);
    if (!existsSync(partPath)) {
      missing = true;
      break;
    }
    chunks.push(readFileSync(partPath, "utf8").replace(/\s+/g, ""));
  }
  if (missing) {
    console.log("skip incomplete brand image", rel);
    continue;
  }
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, Buffer.from(chunks.join(""), "base64"));
  console.log("restored", rel);
}
