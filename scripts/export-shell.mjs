import { cp, mkdir, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const www = path.join(root, "apps", "shell", "www");
const port = "8791";

const child = spawn(
  process.execPath,
  ["node_modules/vite/bin/vite.js", "preview", "--host", "127.0.0.1", "--port", port, "--strictPort"],
  {
    cwd: root,
    env: { ...process.env, SERVE_WEB: "1", SCRIPTORIUM_STORAGE: "0" },
    stdio: "ignore",
  },
);

try {
  const deadline = Date.now() + 120000;
  let html = "";
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/`);
      if (response.ok) {
        html = await response.text();
        if (html.includes("<html")) break;
      }
    } catch {
      // The preview server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  if (!html.includes("<html")) throw new Error("The desk did not render a page to package.");
  await mkdir(www, { recursive: true });
  await cp(path.join(root, ".vercel", "output", "static"), www, { recursive: true });
  await writeFile(path.join(www, "index.html"), html);
} finally {
  child.kill();
}
