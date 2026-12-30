import type { ReactNode } from "react";
import { splitScriptureLinks, type ScriptureRef } from "@/lib/bible/refs";
import { useDesk } from "@/lib/desk/store";

type Props = {
  source: string;
  className?: string;
};

export function MarkdownView({ source, className }: Props) {
  const openScripture = useDesk((state) => state.openScripture);
  const blocks = parseBlocks(source);
  return (
    <div className={className}>
      {blocks.map((block, index) => renderBlock(block, index, openScripture))}
    </div>
  );
}

export function RichText({ text, className }: { text: string; className?: string }) {
  const openScripture = useDesk((state) => state.openScripture);
  return <p className={className}>{inlineNodes(text, "p", openScripture)}</p>;
}

type Block =
  | { type: "h"; level: number; text: string }
  | { type: "p"; text: string }
  | { type: "quote"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "code"; text: string }
  | { type: "hr" };

function parseBlocks(source: string): Block[] {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: Block[] = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index] ?? "";
    if (line.trim().startsWith("```")) {
      const buffer: string[] = [];
      index += 1;
      while (index < lines.length && !(lines[index] ?? "").trim().startsWith("```")) {
        buffer.push(lines[index] ?? "");
        index += 1;
      }
      index += 1;
      blocks.push({ type: "code", text: buffer.join("\n") });
      continue;
    }
    if (!line.trim()) {
      index += 1;
      continue;
    }
    if (/^---+$/.test(line.trim())) {
      blocks.push({ type: "hr" });
      index += 1;
      continue;
    }
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) {
      blocks.push({ type: "h", level: heading[1]?.length ?? 1, text: heading[2] ?? "" });
      index += 1;
      continue;
    }
    if (line.startsWith(">")) {
      const buffer: string[] = [];
      while (index < lines.length && (lines[index] ?? "").startsWith(">")) {
        buffer.push((lines[index] ?? "").replace(/^>\s?/, ""));
        index += 1;
      }
      blocks.push({ type: "quote", text: buffer.join(" ") });
      continue;
    }
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (index < lines.length && /^\s*[-*]\s+/.test(lines[index] ?? "")) {
        items.push((lines[index] ?? "").replace(/^\s*[-*]\s+/, ""));
        index += 1;
      }
      blocks.push({ type: "ul", items });
      continue;
    }
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (index < lines.length && /^\s*\d+\.\s+/.test(lines[index] ?? "")) {
        items.push((lines[index] ?? "").replace(/^\s*\d+\.\s+/, ""));
        index += 1;
      }
      blocks.push({ type: "ol", items });
      continue;
    }
    const buffer: string[] = [];
    while (
      index < lines.length &&
      (lines[index] ?? "").trim() &&
      !/^(#{1,3})\s+/.test(lines[index] ?? "") &&
      !(lines[index] ?? "").startsWith(">") &&
      !/^\s*[-*]\s+/.test(lines[index] ?? "") &&
      !/^\s*\d+\.\s+/.test(lines[index] ?? "") &&
      !(lines[index] ?? "").trim().startsWith("```") &&
      !/^---+$/.test((lines[index] ?? "").trim())
    ) {
      buffer.push(lines[index] ?? "");
      index += 1;
    }
    blocks.push({ type: "p", text: buffer.join(" ") });
  }
  return blocks;
}

function renderBlock(block: Block, index: number, open: (ref: ScriptureRef) => void): ReactNode {
  const key = `b${index}`;
  if (block.type === "hr") return <hr key={key} className="my-4 border-border" />;
  if (block.type === "h") {
    const className = "font-serif text-fg mt-4 mb-2 text-balance";
    if (block.level === 1) {
      return (
        <h2 key={key} className={`${className} text-2xl`}>
          {inlineNodes(block.text, key, open)}
        </h2>
      );
    }
    if (block.level === 2) {
      return (
        <h3 key={key} className={`${className} text-xl`}>
          {inlineNodes(block.text, key, open)}
        </h3>
      );
    }
    return (
      <h4 key={key} className={`${className} text-lg`}>
        {inlineNodes(block.text, key, open)}
      </h4>
    );
  }
  if (block.type === "quote") {
    return (
      <blockquote key={key} className="my-3 border-l-2 border-accent pl-3 text-muted">
        {inlineNodes(block.text, key, open)}
      </blockquote>
    );
  }
  if (block.type === "ul" || block.type === "ol") {
    const List = block.type === "ul" ? "ul" : "ol";
    return (
      <List key={key} className={block.type === "ul" ? "my-3 list-disc pl-5" : "my-3 list-decimal pl-5"}>
        {block.items.map((item, itemIndex) => (
          <li key={`${key}-${itemIndex}`} className="mb-1">
            {inlineNodes(item, `${key}-${itemIndex}`, open)}
          </li>
        ))}
      </List>
    );
  }
  if (block.type === "code") {
    return (
      <pre key={key} className="my-3 overflow-x-auto rounded-md bg-surface-2 p-3 text-sm">
        <code>{block.text}</code>
      </pre>
    );
  }
  return (
    <p key={key} className="my-3 leading-relaxed">
      {inlineNodes(block.text, key, open)}
    </p>
  );
}

function inlineNodes(text: string, keyPrefix: string, open: (ref: ScriptureRef) => void): ReactNode[] {
  const matcher = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)|`([^`]+)`|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  const nodes: ReactNode[] = [];
  let last = 0;
  let token = 0;
  for (const match of text.matchAll(matcher)) {
    const index = match.index ?? 0;
    if (index > last) nodes.push(...scriptureNodes(text.slice(last, index), `${keyPrefix}-${token}`, open));
    token += 1;
    if (match[1] && match[2]) {
      nodes.push(
        <a key={`${keyPrefix}-a${token}`} href={match[2]} className="ref-link" target="_blank" rel="noreferrer">
          {match[1]}
        </a>,
      );
    } else if (match[3]) {
      nodes.push(
        <code key={`${keyPrefix}-c${token}`} className="rounded bg-surface-2 px-1">
          {match[3]}
        </code>,
      );
    } else if (match[4]) {
      nodes.push(<strong key={`${keyPrefix}-b${token}`}>{inlineNodes(match[4], `${keyPrefix}-b${token}`, open)}</strong>);
    } else if (match[5]) {
      nodes.push(<em key={`${keyPrefix}-i${token}`}>{inlineNodes(match[5], `${keyPrefix}-i${token}`, open)}</em>);
    }
    last = index + match[0].length;
  }
  if (last < text.length) nodes.push(...scriptureNodes(text.slice(last), `${keyPrefix}-end`, open));
  return nodes;
}

function scriptureNodes(text: string, keyPrefix: string, open: (ref: ScriptureRef) => void): ReactNode[] {
  return splitScriptureLinks(text).map((part, index) => {
    if (part.type === "text") return <span key={`${keyPrefix}-t${index}`}>{part.text}</span>;
    return (
      <button
        key={`${keyPrefix}-r${index}`}
        type="button"
        className="ref-link"
        onClick={() => open(part.ref)}
      >
        {part.text}
      </button>
    );
  });
}
