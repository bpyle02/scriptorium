const { app, BrowserWindow } = require("electron");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
};

function deskDir() {
  const candidates = [
    process.env.SCRIPTORIUM_WWW,
    path.join(process.resourcesPath, "www"),
    path.join(__dirname, "..", "shell", "www"),
  ].filter(Boolean);
  return candidates.find((dir) => fs.existsSync(path.join(dir, "index.html")));
}

function serve(root) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const url = new URL(req.url || "/", "http://127.0.0.1");
      const requested = decodeURIComponent(url.pathname);
      const relative = requested === "/" ? "index.html" : requested.replace(/^\/+/, "");
      const file = path.resolve(root, relative);
      if (!file.startsWith(path.resolve(root))) {
        res.writeHead(403);
        res.end();
        return;
      }
      fs.readFile(file, (error, body) => {
        if (error) {
          res.writeHead(404);
          res.end();
          return;
        }
        res.writeHead(200, { "content-type": TYPES[path.extname(file)] || "application/octet-stream" });
        res.end(body);
      });
    });
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      resolve({ server, port: typeof address === "object" && address ? address.port : 0 });
    });
  });
}

app.whenReady().then(async () => {
  const window = new BrowserWindow({
    width: 1280,
    height: 840,
    autoHideMenuBar: true,
    title: "Scriptorium",
    icon: path.join(__dirname, "build", "icon.png"),
  });
  const root = deskDir();
  if (!root) {
    await window.loadURL(
      "data:text/html," +
        encodeURIComponent(
          "<body style='font-family:serif;background:#f3eee6;color:#1c1916;padding:2rem'><h1>Scriptorium</h1><p>This copy is missing its desk files.</p></body>",
        ),
    );
    return;
  }
  const { port } = await serve(root);
  await window.loadURL(`http://127.0.0.1:${port}/`);
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
