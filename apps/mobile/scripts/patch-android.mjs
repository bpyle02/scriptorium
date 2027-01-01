import { cpSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const android = join(root, "android");
const stylesPath = join(android, "app/src/main/res/values/styles.xml");
const pathsPath = join(android, "app/src/main/res/xml/file_paths.xml");

const items = [
  ["android:statusBarColor", "@android:color/transparent"],
  ["android:navigationBarColor", "@android:color/transparent"],
  ["android:windowLightStatusBar", "true"],
  ["android:windowLightNavigationBar", "true"],
  ["android:enforceNavigationBarContrast", "false"],
  ["android:enforceStatusBarContrast", "false"],
  ["android:windowLayoutInDisplayCutoutMode", "shortEdges"],
];

let styles = readFileSync(stylesPath, "utf8");
if (!styles.includes("xmlns:tools=")) {
  styles = styles.replace("<resources", '<resources xmlns:tools="http://schemas.android.com/tools"');
}
const match = styles.match(/(<style name="AppTheme\.NoActionBar"[^>]*>)([\s\S]*?)(<\/style>)/);
if (!match) throw new Error("Could not find AppTheme.NoActionBar in styles.xml");
let body = match[2];
for (const [name, value] of items) {
  if (body.includes(`name="${name}"`)) continue;
  const ignore = name.startsWith("android:enforce") || name === "android:windowLayoutInDisplayCutoutMode" ? ' tools:ignore="NewApi"' : "";
  body += `\n        <item name="${name}"${ignore}>${value}</item>`;
}
styles = styles.replace(match[0], `${match[1]}${body}${match[3]}`);
writeFileSync(stylesPath, styles);

let paths = readFileSync(pathsPath, "utf8");
if (!paths.includes("<cache-path")) {
  paths = paths.replace("</paths>", '    <cache-path name="cache" path="." />\n</paths>');
  writeFileSync(pathsPath, paths);
}
console.log("Android system bars and update file path are configured.");

copyBrand();

function copyBrand() {
  const brand = join(root, "resources", "android", "res");
  const dest = join(android, "app/src/main/res");
  copyTree(brand, dest);
  console.log("Scriptorium icon copied into the Android project.");
}

function copyTree(src, dest) {
  mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(src, { withFileTypes: true })) {
    const from = join(src, entry.name);
    const to = join(dest, entry.name);
    if (entry.isDirectory()) copyTree(from, to);
    else cpSync(from, to);
  }
}
