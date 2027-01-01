/** Notion-flavored Markdown (markdown_version v2): CommonMark, GFM, and Notion’s tags. */

export type Inline =
  | { kind: "text"; text: string }
  | { kind: "break" }
  | { kind: "code"; text: string }
  | { kind: "strong"; children: Inline[] }
  | { kind: "em"; children: Inline[] }
  | { kind: "strike"; children: Inline[] }
  | { kind: "underline"; children: Inline[] }
  | { kind: "link"; href: string; children: Inline[] }
  | { kind: "color"; color: string; children: Inline[] }
  | { kind: "math"; text: string }
  | { kind: "mention"; url: string; label: string }
  | { kind: "date"; label: string };

export type Cell = { inlines: Inline[]; color?: string };
export type ListItem = { checked?: boolean; color?: string; blocks: Block[] };

export type Block =
  | { kind: "heading"; level: 1 | 2 | 3 | 4; color?: string; inlines: Inline[] }
  | { kind: "paragraph"; color?: string; inlines: Inline[] }
  | { kind: "quote"; color?: string; blocks: Block[] }
  | { kind: "callout"; icon?: string; color?: string; blocks: Block[] }
  | { kind: "toggle"; level?: 1 | 2 | 3 | 4; color?: string; title: Inline[]; blocks: Block[] }
  | { kind: "list"; ordered: boolean; listType?: "1" | "a" | "i"; items: ListItem[] }
  | { kind: "code"; lang?: string; text: string }
  | { kind: "rule" }
  | { kind: "table"; header: Cell[]; rows: Cell[][]; headerColumn?: boolean; widths?: string[] }
  | { kind: "equation"; color?: string; text: string }
  | { kind: "image"; source: string; caption: Inline[]; media?: "audio" | "video" | "file" }
  | { kind: "columns"; columns: { ratio?: string; blocks: Block[] }[] }
  | { kind: "column"; ratio?: string; blocks: Block[] }
  | { kind: "tabs"; tabs: { title: Inline[]; blocks: Block[] }[] }
  | { kind: "tab"; title: Inline[]; blocks: Block[] }
  | { kind: "note"; label: string; blocks: Block[] }
  | { kind: "toc" };

const COLORS = new Set(["gray", "brown", "orange", "yellow", "green", "blue", "purple", "pink", "red"]);
const EMOJI: Record<string, string> = {
  smile: "😄", grin: "😁", joy: "😂", heart: "❤️", blue_heart: "💙", green_heart: "💚", yellow_heart: "💛",
  purple_heart: "💜", orange_heart: "🧡", pray: "🙏", bulb: "💡", fire: "🔥", star: "⭐", sparkles: "✨",
  warning: "⚠️", white_check_mark: "✅", x: "❌", check: "✔️", book: "📖", books: "📚", open_book: "📖",
  pencil: "✏️", memo: "📝", calendar: "📅", pushpin: "📌", link: "🔗", wave: "👋", thinking: "🤔", eyes: "👀",
  tada: "🎉", "+1": "👍", "-1": "👎", thumbsup: "👍", thumbsdown: "👎", cross: "✝️", dove: "🕊️", scroll: "📜",
  candle: "🕯️", sun: "☀️", moon: "🌙", wink: "😉", blush: "😊", sob: "😭", cry: "😢", clap: "👏", raised_hands: "🙌",
  question: "❓", exclamation: "❗", lock: "🔒", key: "🔑", speech_balloon: "💬", muscle: "💪", heart_eyes: "😍",
};
const INLINE_TAGS = new Set(["b", "i", "s", "u", "span", "mention", "date", "link-preview", "br"]);
const BLOCK_TAGS = new Set([
  "p", "h1", "h2", "h3", "h4", "quote", "toggle", "ul", "ol", "li", "todo", "callout", "equation", "image",
  "columns", "column", "tabs", "tab", "table", "table-of-contents", "pdf", "file", "audio", "video", "bookmark", "embed",
  "page", "folder", "database", "synced-block", "synced-block-reference", "external_object_instance", "meeting-notes",
  "meeting-notes-section-notes", "meeting-notes-section-summary", "meeting-notes-section-transcript", "mail", "custom-block",
]);

export function parseNotion(source: string): Block[] {
  return parseChunk(source.replace(/\r\n/g, "\n").replace(/\r/g, "\n"));
}

export function colorClass(color?: string): string {
  if (!color) return "";
  const background = color.endsWith("_bg");
  const name = background ? color.slice(0, -3) : color;
  if (!COLORS.has(name)) return "";
  return background ? `nfm-bg-${name}` : `nfm-fg-${name}`;
}

function parseChunk(src: string): Block[] {
  const lines = src.split("\n");
  const blocks: Block[] = [];
  let index = 0;
  while (index < lines.length) {
    if (!(lines[index] ?? "").trim()) {
      index += 1;
      continue;
    }
    const next = readBlock(lines, index);
    if (!next) {
      index += 1;
      continue;
    }
    blocks.push(next.block);
    index = next.next;
  }
  return blocks;
}

function readBlock(lines: string[], index: number): { block: Block; next: number } | null {
  const line = lines[index] ?? "";
  const fence = openingFence(line);
  if (fence) return readFence(lines, index, fence);
  const tag = openingTag(line.trim());
  if (tag && BLOCK_TAGS.has(tag.name)) return readXml(lines, index, tag);
  if (line.trim() === "$$") return readDisplayMath(lines, index);
  if (isRule(line)) return { block: { kind: "rule" }, next: index + 1 };
  const heading = /^(#{1,4})\s+(.*)$/.exec(line);
  if (heading) {
    return {
      block: { kind: "heading", level: heading[1].length as 1 | 2 | 3 | 4, inlines: parseInline(heading[2] ?? "") },
      next: index + 1,
    };
  }
  if (/^\s*>/.test(line)) return readQuote(lines, index);
  if (isTableStart(lines, index)) return readTable(lines, index);
  if (listItem(line)) return readList(lines, index);
  const image = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(line.trim());
  if (image) return { block: { kind: "image", source: image[2] ?? "", caption: parseInline(image[1] ?? "") }, next: index + 1 };
  return readParagraph(lines, index);
}

function openingFence(line: string): { marker: string; length: number; lang: string } | null {
  const match = /^( {0,3})(`{3,}|~{3,})([^`]*)$/.exec(line);
  if (!match) return null;
  const marker = match[2] ?? "";
  return { marker: marker[0] ?? "`", length: marker.length, lang: (match[3] ?? "").trim() };
}

function readFence(lines: string[], index: number, fence: { marker: string; length: number; lang: string }): { block: Block; next: number } {
  const body: string[] = [];
  let cursor = index + 1;
  while (cursor < lines.length && !closingFence(lines[cursor] ?? "", fence)) {
    body.push(lines[cursor] ?? "");
    cursor += 1;
  }
  if (cursor < lines.length) cursor += 1;
  return { block: { kind: "code", lang: fence.lang || undefined, text: body.join("\n") }, next: cursor };
}

function closingFence(line: string, fence: { marker: string; length: number }): boolean {
  const match = new RegExp(`^ {0,3}(\\${fence.marker}{${fence.length},})\\s*$`).exec(line);
  return Boolean(match);
}

function readDisplayMath(lines: string[], index: number): { block: Block; next: number } {
  const body: string[] = [];
  let cursor = index + 1;
  while (cursor < lines.length && (lines[cursor] ?? "").trim() !== "$$") {
    body.push(lines[cursor] ?? "");
    cursor += 1;
  }
  if (cursor < lines.length) cursor += 1;
  return { block: { kind: "equation", text: body.join("\n").trim() }, next: cursor };
}

function readQuote(lines: string[], index: number): { block: Block; next: number } {
  const body: string[] = [];
  let cursor = index;
  while (cursor < lines.length) {
    const line = lines[cursor] ?? "";
    if (line.startsWith(">")) {
      body.push(line.replace(/^>\s?/, ""));
      cursor += 1;
      continue;
    }
    if (!line.trim() && (lines[cursor + 1] ?? "").startsWith(">")) {
      body.push("");
      cursor += 1;
      continue;
    }
    break;
  }
  return { block: { kind: "quote", blocks: parseChunk(body.join("\n")) }, next: cursor };
}

function isTableStart(lines: string[], index: number): boolean {
  return (lines[index] ?? "").includes("|") && isSeparator(lines[index + 1] ?? "");
}

function isSeparator(line: string): boolean {
  return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line);
}

function readTable(lines: string[], index: number): { block: Block; next: number } {
  const header = splitRow(lines[index] ?? "").map(cellOf);
  let cursor = index + 2;
  const rows: Cell[][] = [];
  while (cursor < lines.length && (lines[cursor] ?? "").includes("|") && (lines[cursor] ?? "").trim()) {
    rows.push(splitRow(lines[cursor] ?? "").map(cellOf));
    cursor += 1;
  }
  return { block: { kind: "table", header, rows }, next: cursor };
}

function cellOf(text: string): Cell {
  return { inlines: parseInline(text) };
}

function splitRow(line: string): string[] {
  let trimmed = line.trim();
  if (trimmed.startsWith("|")) trimmed = trimmed.slice(1);
  if (trimmed.endsWith("|") && !trimmed.endsWith("\\|")) trimmed = trimmed.slice(0, -1);
  const cells: string[] = [];
  let current = "";
  for (let i = 0; i < trimmed.length; i += 1) {
    if (trimmed[i] === "\\" && trimmed[i + 1] === "|") {
      current += "|";
      i += 1;
      continue;
    }
    if (trimmed[i] === "|") {
      cells.push(current.trim());
      current = "";
      continue;
    }
    current += trimmed[i];
  }
  cells.push(current.trim());
  return cells;
}

function listItem(line: string): RegExpExecArray | null {
  return /^(\s*)([-*]|\d+[.)])\s+(?:\[([ xX])\]\s+)?(.*)$/.exec(line);
}

function readList(lines: string[], index: number): { block: Block; next: number } {
  const first = listItem(lines[index] ?? "");
  const base = first?.[1].length ?? 0;
  const ordered = Boolean(first && /\d/.test(first[2] ?? ""));
  const items: ListItem[] = [];
  let cursor = index;
  while (cursor < lines.length) {
    const line = lines[cursor] ?? "";
    if (!line.trim()) {
      const peek = listItem(lines[cursor + 1] ?? "");
      if (!peek || peek[1].length < base) break;
      cursor += 1;
      continue;
    }
    const match = listItem(line);
    if (!match || match[1].length < base) break;
    if (match[1].length > base) {
      const nested = readList(lines, cursor);
      const last = items.at(-1);
      if (last) last.blocks.push(nested.block);
      cursor = nested.next;
      continue;
    }
    const checked = match[3] === undefined ? undefined : match[3].toLowerCase() === "x";
    const itemLines = [match[4] ?? ""];
    cursor += 1;
    while (cursor < lines.length && (lines[cursor] ?? "").trim() && !listItem(lines[cursor] ?? "") && !startsBlock(lines[cursor] ?? "")) {
      itemLines.push((lines[cursor] ?? "").trim());
      cursor += 1;
    }
    items.push({ checked, blocks: [{ kind: "paragraph", inlines: joinLines(itemLines) }] });
  }
  return { block: { kind: "list", ordered, items }, next: cursor };
}

function startsBlock(line: string): boolean {
  return /^(#{1,4}\s|>|```|~~~)/.test(line.trim()) || Boolean(openingTag(line.trim()) && BLOCK_TAGS.has(openingTag(line.trim())?.name ?? ""));
}

function readParagraph(lines: string[], index: number): { block: Block; next: number } {
  const body = [lines[index] ?? ""];
  let cursor = index + 1;
  while (cursor < lines.length && (lines[cursor] ?? "").trim() && !startsBlock(lines[cursor] ?? "") && !listItem(lines[cursor] ?? "") && !isRule(lines[cursor] ?? "") && !isTableStart(lines, cursor)) {
    body.push(lines[cursor] ?? "");
    cursor += 1;
  }
  return { block: { kind: "paragraph", inlines: joinLines(body) }, next: cursor };
}

function joinLines(lines: string[]): Inline[] {
  const inlines: Inline[] = [];
  lines.forEach((line, lineIndex) => {
    const hard = /\\$/.test(line);
    const text = hard ? line.slice(0, -1) : line;
    inlines.push(...parseInline(text));
    if (lineIndex < lines.length - 1) inlines.push(hard ? { kind: "break" } : { kind: "text", text: " " });
  });
  return inlines;
}

function isRule(line: string): boolean {
  return /^( {0,3})([-*_])\2{2,}\s*$/.test(line.trim()) || line.trim() === "---";
}

type Tag = { name: string; attrs: Record<string, string>; selfClosing: boolean; rest: string };

function openingTag(line: string): Tag | null {
  const match = /^<([A-Za-z][\w-]*)([^<>]*?)(\/?)>\s*(.*)$/.exec(line);
  if (!match) return null;
  return { name: (match[1] ?? "").toLowerCase(), attrs: readAttrs(match[2] ?? ""), selfClosing: Boolean(match[3]), rest: match[4] ?? "" };
}

function readAttrs(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  for (const match of raw.matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g)) attrs[match[1] ?? ""] = match[2] ?? "";
  return attrs;
}

function readXml(lines: string[], index: number, tag: Tag): { block: Block; next: number } {
  if (tag.selfClosing) return { block: xmlBlock(tag.name, tag.attrs, ""), next: index + 1 };
  const sameLine = new RegExp(`^([\\s\\S]*)</${tag.name}\\s*>\\s*$`, "i").exec(tag.rest);
  if (sameLine && !new RegExp(`<${tag.name}\\b`, "i").test(sameLine[1] ?? "")) {
    return { block: xmlBlock(tag.name, tag.attrs, (sameLine[1] ?? "").trim()), next: index + 1 };
  }
  const collected = [tag.rest];
  let depth = 1;
  let cursor = index + 1;
  const open = new RegExp(`<${tag.name}(?=[\\s>/])`, "i");
  const close = new RegExp(`</${tag.name}\\s*>`, "i");
  while (cursor < lines.length && depth > 0) {
    const trimmed = (lines[cursor] ?? "").trim();
    if (open.test(trimmed) && !/\/>\s*$/.test(trimmed)) depth += 1;
    if (close.test(trimmed)) {
      depth -= 1;
      if (depth === 0) {
        const before = trimmed.replace(close, "");
        if (before.trim()) collected.push(before);
        cursor += 1;
        break;
      }
    }
    collected.push(lines[cursor] ?? "");
    cursor += 1;
  }
  return { block: xmlBlock(tag.name, tag.attrs, collected.join("\n").trim()), next: cursor };
}

function xmlBlock(name: string, attrs: Record<string, string>, inner: string): Block {
  const color = attrs.color;
  if (name === "table-of-contents") return { kind: "toc" };
  if (name === "equation") return { kind: "equation", color, text: inner };
  if (name === "table") return styledTable(attrs, inner);
  if (name === "image" || name === "pdf" || name === "file" || name === "audio" || name === "video" || name === "bookmark" || name === "embed") {
    const media = name === "audio" ? "audio" : name === "video" ? "video" : name === "image" ? undefined : "file";
    return { kind: "image", source: attrs.source || attrs.url || "", caption: parseInline(inner), media };
  }
  if (/^h[1-4]$/.test(name)) return { kind: "heading", level: Number(name[1]) as 1 | 2 | 3 | 4, color, inlines: parseInline(inner) };
  if (name === "p") return { kind: "paragraph", color, inlines: parseInline(inner) };
  if (name === "columns") {
    const nested = parseChunk(inner);
    const columns = nested.flatMap((block) => (block.kind === "column" ? [{ ratio: block.ratio, blocks: block.blocks }] : []));
    return { kind: "columns", columns: columns.length ? columns : [{ blocks: nested }] };
  }
  if (name === "column") return { kind: "column", ratio: attrs.ratio, blocks: titled(inner).blocks };
  if (name === "tabs") {
    const tabs = parseChunk(inner).flatMap((block) => (block.kind === "tab" ? [{ title: block.title, blocks: block.blocks }] : []));
    return { kind: "tabs", tabs };
  }
  if (name === "tab") {
    const piece = titled(inner);
    return { kind: "tab", title: piece.title, blocks: piece.rest };
  }
  if (name === "ul" || name === "ol") return listFromInner(inner, name === "ol", attrs.type);
  if (name === "li" || name === "todo") {
    const piece = titled(inner);
    const checked = name === "todo" ? attrs.checked === "true" : undefined;
    return { kind: "list", ordered: false, items: [{ checked, color, blocks: piece.blocks }] };
  }
  if (name === "quote" || name === "callout" || name === "toggle") {
    const piece = titled(inner);
    if (name === "quote") return { kind: "quote", color, blocks: piece.blocks };
    if (name === "callout") return { kind: "callout", icon: attrs.icon, color, blocks: piece.blocks };
    const level = attrs.heading?.replace("h", "");
    return {
      kind: "toggle",
      level: level === "1" || level === "2" || level === "3" || level === "4" ? Number(level) as 1 | 2 | 3 | 4 : undefined,
      color,
      title: piece.title,
      blocks: piece.rest,
    };
  }
  const label = name.replaceAll("-", " ");
  return { kind: "note", label, blocks: titled(inner).blocks };
}

function styledTable(attrs: Record<string, string>, inner: string): Block {
  const widths = [...inner.matchAll(/<col\b([^>]*)\/?>/gi)].map((match) => readAttrs(match[1] ?? "").width ?? "").filter(Boolean);
  const rows: Cell[][] = [];
  for (const row of inner.matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/gi)) {
    const rowColor = readAttrs(row[1] ?? "").color;
    const cells: Cell[] = [];
    for (const cell of (row[2] ?? "").matchAll(/<(th|td)\b([^>]*)>([\s\S]*?)<\/\1>/gi)) {
      const cellAttrs = readAttrs(cell[2] ?? "");
      cells.push({ inlines: parseInline((cell[3] ?? "").replace(/\s*\n\s*/g, " ").trim()), color: cellAttrs.color || rowColor });
    }
    if (cells.length) rows.push(cells);
  }
  const headerRow = attrs["header-row"] === "true";
  return {
    kind: "table",
    header: headerRow ? rows[0] ?? [] : [],
    rows: headerRow ? rows.slice(1) : rows,
    headerColumn: attrs["header-column"] === "true" || undefined,
    widths: widths.length ? widths : undefined,
  };
}

function titled(inner: string): { title: Inline[]; rest: Block[]; blocks: Block[] } {
  const trimmed = inner.trim();
  if (!trimmed) return { title: [], rest: [], blocks: [] };
  if (trimmed.startsWith("<")) {
    const blocks = parseChunk(trimmed);
    return { title: [], rest: blocks, blocks };
  }
  const split = trimmed.split(/\n[ \t]*\n/);
  const title = parseInline((split[0] ?? "").trim());
  const rest = parseChunk(split.slice(1).join("\n\n"));
  const blocks = title.length ? [{ kind: "paragraph" as const, inlines: title }, ...rest] : rest;
  return { title, rest, blocks };
}

function listFromInner(inner: string, ordered: boolean, type: string | undefined): Block {
  const listType = type === "a" || type === "i" || type === "1" ? type : undefined;
  const blocks = parseChunk(inner);
  const items: ListItem[] = [];
  for (const block of blocks) {
    if (block.kind === "list") items.push(...block.items);
    else items.push({ blocks: [block] });
  }
  return { kind: "list", ordered, listType, items };
}

export function parseInline(input: string): Inline[] {
  const inlines: Inline[] = [];
  let index = 0;
  while (index < input.length) {
    const found = matchAt(input, index);
    if (found) {
      inlines.push(found.node);
      index = found.end;
      continue;
    }
    const next = input.slice(index + 1).search(/[<*_~`\[$\\:]/);
    const end = next === -1 ? input.length : index + 1 + next;
    inlines.push({ kind: "text", text: decodeEntities(input.slice(index, end)) });
    index = end;
  }
  return mergeText(inlines);
}

function matchAt(input: string, index: number): { end: number; node: Inline } | null {
  return (
    readTagInline(input, index) ??
    readWrapped(input, index, "**", "strong") ??
    readWrapped(input, index, "__", "strong") ??
    readWrapped(input, index, "~~", "strike") ??
    readCode(input, index) ??
    readLink(input, index) ??
    readCitation(input, index) ??
    readMath(input, index) ??
    readWrapped(input, index, "*", "em") ??
    readWrapped(input, index, "_", "em") ??
    readEscape(input, index) ??
    readEmoji(input, index)
  );
}

function readEmoji(input: string, index: number): { end: number; node: Inline } | null {
  if (input[index] !== ":") return null;
  const match = /^:([a-z0-9_+-]+):/.exec(input.slice(index));
  const emoji = match ? EMOJI[match[1] ?? ""] : undefined;
  if (!match || !emoji) return null;
  return { end: index + match[0].length, node: { kind: "text", text: emoji } };
}

function decodeEntities(text: string): string {
  return text
    .replaceAll("&" + "lt;", "<")
    .replaceAll("&" + "gt;", ">")
    .replaceAll("&" + "quot;", '"')
    .replaceAll("&" + "#39;", "'")
    .replaceAll("&" + "apos;", "'")
    .replaceAll("&" + "amp;", "&");
}

function readEscape(input: string, index: number): { end: number; node: Inline } | null {
  if (input[index] !== "\\") return null;
  const next = input[index + 1];
  if (!next) return null;
  return { end: index + 2, node: { kind: "text", text: next } };
}

function readCode(input: string, index: number): { end: number; node: Inline } | null {
  if (input[index] !== "`") return null;
  const close = input.indexOf("`", index + 1);
  if (close <= index + 1) return null;
  return { end: close + 1, node: { kind: "code", text: input.slice(index + 1, close) } };
}

function readWrapped(input: string, index: number, marker: string, kind: "strong" | "em" | "strike"): { end: number; node: Inline } | null {
  if (!input.startsWith(marker, index)) return null;
  if (marker === "*" && input.startsWith("**", index)) return null;
  if (marker === "_" && input.startsWith("__", index)) return null;
  const close = input.indexOf(marker, index + marker.length);
  if (close === -1) return null;
  const inner = input.slice(index + marker.length, close);
  if (!inner.trim()) return null;
  const node: Inline =
    kind === "strong"
      ? { kind, children: parseInline(inner) }
      : kind === "em"
        ? { kind, children: parseInline(inner) }
        : { kind, children: parseInline(inner) };
  return { end: close + marker.length, node };
}

function readLink(input: string, index: number): { end: number; node: Inline } | null {
  if (input[index] !== "[") return null;
  const match = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+|mailto:[^)\s]+)\)/.exec(input.slice(index));
  if (!match) return null;
  return { end: index + match[0].length, node: { kind: "link", href: match[2] ?? "", children: parseInline(match[1] ?? "") } };
}

function readCitation(input: string, index: number): { end: number; node: Inline } | null {
  const match = /^\[\^(https?:\/\/[^\]\s]+)\]/.exec(input.slice(index));
  if (!match) return null;
  return { end: index + match[0].length, node: { kind: "link", href: match[1] ?? "", children: [{ kind: "text", text: "source" }] } };
}

function readMath(input: string, index: number): { end: number; node: Inline } | null {
  if (input[index] !== "$" || input[index + 1] === "$") return null;
  const close = input.indexOf("$", index + 1);
  if (close === -1) return null;
  const text = input.slice(index + 1, close);
  if (!text.trim()) return null;
  return { end: close + 1, node: { kind: "math", text } };
}

function readTagInline(input: string, index: number): { end: number; node: Inline } | null {
  if (input[index] !== "<") return null;
  const match = /^<([A-Za-z][\w-]*)([^<>]*?)(\/?)>/.exec(input.slice(index));
  if (!match || !INLINE_TAGS.has((match[1] ?? "").toLowerCase())) return null;
  const name = (match[1] ?? "").toLowerCase();
  const attrs = readAttrs(match[2] ?? "");
  const openEnd = index + match[0].length;
  if (match[3] || name === "br") return { end: openEnd, node: inlineFromTag(name, attrs, []) };
  const close = input.indexOf(`</${name}>`, openEnd);
  if (close === -1) return null;
  return { end: close + name.length + 3, node: inlineFromTag(name, attrs, parseInline(input.slice(openEnd, close))) };
}

function inlineFromTag(name: string, attrs: Record<string, string>, children: Inline[]): Inline {
  if (name === "br") return { kind: "break" };
  if (name === "b") return { kind: "strong", children };
  if (name === "i") return { kind: "em", children };
  if (name === "s") return { kind: "strike", children };
  if (name === "u") return { kind: "underline", children };
  if (name === "span") return { kind: "color", color: attrs.color ?? "", children };
  if (name === "mention" || name === "link-preview") {
    const label = children.length ? inlineText(children) : attrs.url || "link";
    return { kind: "mention", url: attrs.url || attrs.source || "", label };
  }
  const start = attrs.start ?? "";
  const end = attrs.end && attrs.end !== start ? `–${attrs.end}` : "";
  const time = attrs["start-time"] ? ` ${attrs["start-time"]}` : "";
  const zone = attrs["time-zone"] ? ` (${attrs["time-zone"]})` : "";
  return { kind: "date", label: `${start}${end}${time}${zone}`.trim() || "date" };
}

function inlineText(inlines: Inline[]): string {
  return inlines
    .map((inline) => {
      if (inline.kind === "text" || inline.kind === "code" || inline.kind === "math") return inline.text;
      if (inline.kind === "break") return " ";
      if (inline.kind === "mention" || inline.kind === "date") return inline.label;
      if (inline.kind === "link") return inlineText(inline.children);
      if ("children" in inline) return inlineText(inline.children);
      return "";
    })
    .join("");
}

function mergeText(inlines: Inline[]): Inline[] {
  const merged: Inline[] = [];
  for (const inline of inlines) {
    const previous = merged.at(-1);
    if (inline.kind === "text" && previous?.kind === "text") previous.text += inline.text;
    else if (!(inline.kind === "text" && inline.text === "")) merged.push(inline);
  }
  return merged;
}
