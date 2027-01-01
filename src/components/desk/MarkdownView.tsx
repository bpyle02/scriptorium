import { useState, type CSSProperties, type ReactNode } from "react";
import { splitScriptureLinks, type ScriptureRef } from "@/lib/bible/refs";
import { useDesk } from "@/lib/desk/store";
import { colorClass, parseInline, parseNotion, type Block, type Cell, type Inline } from "@/lib/markdown/notion";
import { cn } from "@/lib/utils";

type Props = {
  source: string;
  className?: string;
};

export function MarkdownView({ source, className }: Props) {
  const openScripture = useDesk((state) => state.openScripture);
  const blocks = parseNotion(source);
  return (
    <div className={cn("nfm", className)}>
      {blocks.map((block, index) => renderBlock(block, `b${index}`, openScripture, blocks))}
    </div>
  );
}

export function RichText({ text, className }: { text: string; className?: string }) {
  const openScripture = useDesk((state) => state.openScripture);
  return <p className={className}>{renderInlines(richLines(text), "p", openScripture)}</p>;
}

function richLines(text: string): Inline[] {
  const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  const inlines: Inline[] = [];
  lines.forEach((line, index) => {
    inlines.push(...parseInline(line));
    if (index < lines.length - 1) inlines.push({ kind: "break" });
  });
  return inlines;
}

function renderBlock(block: Block, key: string, open: (ref: ScriptureRef) => void, root: Block[]): ReactNode {
  const color = "color" in block ? colorClass(block.color) : "";
  if (block.kind === "rule") return <hr key={key} className="my-4 border-border" />;
  if (block.kind === "heading") {
    const Tag = block.level === 1 ? "h2" : block.level === 2 ? "h3" : block.level === 3 ? "h4" : "h5";
    const size = block.level === 1 ? "text-2xl" : block.level === 2 ? "text-xl" : block.level === 3 ? "text-lg" : "text-base";
    return (
      <Tag key={key} className={cn("mt-4 mb-2 font-serif text-balance text-fg", size, color)}>
        {renderInlines(block.inlines, key, open)}
      </Tag>
    );
  }
  if (block.kind === "paragraph") {
    return (
      <p key={key} className={cn("my-3 leading-relaxed", color)}>
        {renderInlines(block.inlines, key, open)}
      </p>
    );
  }
  if (block.kind === "quote") {
    return (
      <blockquote key={key} className={cn("my-3 border-l-2 border-accent pl-3 text-muted", color)}>
        {block.blocks.map((child, index) => renderBlock(child, `${key}-${index}`, open, root))}
      </blockquote>
    );
  }
  if (block.kind === "callout") {
    return (
      <aside key={key} className={cn("nfm-callout my-3", color)}>
        {block.icon ? <span className="nfm-callout-icon">{block.icon}</span> : null}
        <div>{block.blocks.map((child, index) => renderBlock(child, `${key}-${index}`, open, root))}</div>
      </aside>
    );
  }
  if (block.kind === "toggle") {
    return (
      <details key={key} className={cn("nfm-toggle my-3", color)}>
        <summary className={block.level && block.level < 3 ? "font-serif text-xl" : "font-medium"}>
          {block.title.length ? renderInlines(block.title, key, open) : "Toggle"}
        </summary>
        {block.blocks.map((child, index) => renderBlock(child, `${key}-${index}`, open, root))}
      </details>
    );
  }
  if (block.kind === "list") {
    const List = block.ordered ? "ol" : "ul";
    const listStyle = block.listType === "a" ? "list-[lower-alpha]" : block.listType === "i" ? "list-[lower-roman]" : block.ordered ? "list-decimal" : "list-disc";
    return (
      <List key={key} className={cn("my-3 pl-5", listStyle)}>
        {block.items.map((item, index) => (
          <li key={`${key}-${index}`} className={cn("mb-1", colorClass(item.color), item.checked !== undefined && "list-none")}>
            {item.checked !== undefined ? <span className="mr-2">{item.checked ? "☑" : "☐"}</span> : null}
            {item.blocks.map((child, childIndex) => renderBlock(child, `${key}-${index}-${childIndex}`, open, root))}
          </li>
        ))}
      </List>
    );
  }
  if (block.kind === "code") {
    return (
      <pre key={key} className="my-3 overflow-x-auto rounded-md bg-surface-2 p-3 text-sm">
        <code>{block.text}</code>
      </pre>
    );
  }
  if (block.kind === "table") {
    return (
      <div key={key} className="my-3 overflow-x-auto">
        <table className="nfm-table">
          {block.widths?.length ? (
            <colgroup>
              {block.widths.map((width, index) => (
                <col key={`${key}-w${index}`} style={{ width: /^\d+$/.test(width) ? `${width}px` : width }} />
              ))}
            </colgroup>
          ) : null}
          {block.header.length ? (
            <thead>
              <tr>
                {block.header.map((cell, index) => renderTableCell(cell, `${key}-h${index}`, true, open))}
              </tr>
            </thead>
          ) : null}
          <tbody>
            {block.rows.map((row, rowIndex) => (
              <tr key={`${key}-r${rowIndex}`}>
                {row.map((cell, cellIndex) => renderTableCell(cell, `${key}-r${rowIndex}-${cellIndex}`, Boolean(block.headerColumn && cellIndex === 0), open))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (block.kind === "equation") {
    return (
      <p key={key} className={cn("nfm-math my-3 text-center", color)}>
        {block.text}
      </p>
    );
  }
  if (block.kind === "image") {
    const caption = renderInlines(block.caption, key, open);
    const safe = /^https?:\/\//.test(block.source);
    if (!safe) {
      return (
        <p key={key} className="my-3">
          {caption} {block.source ? <span className="text-muted">{block.source}</span> : null}
        </p>
      );
    }
    if (block.media === "audio") {
      return (
        <figure key={key} className="my-3">
          <audio controls src={block.source} className="w-full" />
          {block.caption.length ? <figcaption className="mt-1 text-sm text-muted">{caption}</figcaption> : null}
        </figure>
      );
    }
    if (block.media === "video") {
      return (
        <figure key={key} className="my-3">
          <video controls src={block.source} className="max-w-full rounded-md" />
          {block.caption.length ? <figcaption className="mt-1 text-sm text-muted">{caption}</figcaption> : null}
        </figure>
      );
    }
    if (block.media === "file") {
      return (
        <p key={key} className="my-3">
          <a href={block.source} className="ref-link" target="_blank" rel="noreferrer">
            {block.caption.length ? caption : block.source}
          </a>
        </p>
      );
    }
    return (
      <figure key={key} className="my-3">
        <img src={block.source} alt="" className="max-w-full rounded-md" />
        {block.caption.length ? <figcaption className="mt-1 text-sm text-muted">{caption}</figcaption> : null}
      </figure>
    );
  }
  if (block.kind === "columns") {
    const template = block.columns.map((column) => (column.ratio ? `${column.ratio}fr` : "1fr")).join(" ");
    return (
      <div key={key} className="nfm-columns my-3" style={{ "--nfm-cols": template } as CSSProperties}>
        {block.columns.map((column, index) => (
          <div key={`${key}-c${index}`}>{column.blocks.map((child, childIndex) => renderBlock(child, `${key}-${index}-${childIndex}`, open, root))}</div>
        ))}
      </div>
    );
  }
  if (block.kind === "column") {
    return <div key={key}>{block.blocks.map((child, index) => renderBlock(child, `${key}-${index}`, open, root))}</div>;
  }
  if (block.kind === "tabs") return <TabSet key={key} tabs={block.tabs} open={open} root={root} id={key} />;
  if (block.kind === "tab") {
    return (
      <section key={key} className="my-3">
        {block.title.length ? <p className="font-medium">{renderInlines(block.title, key, open)}</p> : null}
        {block.blocks.map((child, index) => renderBlock(child, `${key}-${index}`, open, root))}
      </section>
    );
  }
  if (block.kind === "toc") {
    const headings = collectHeadings(root);
    return (
      <nav key={key} className="my-3 text-sm">
        <p className="kicker">Contents</p>
        <ul className="mt-1 list-disc pl-5">
          {headings.map((heading) => (
            <li key={heading}>{heading}</li>
          ))}
        </ul>
      </nav>
    );
  }
  return (
    <section key={key} className="my-3 rounded-md border border-border p-3">
      <p className="kicker">{block.label}</p>
      {block.blocks.map((child, index) => renderBlock(child, `${key}-${index}`, open, root))}
    </section>
  );
}

function collectHeadings(blocks: Block[]): string[] {
  const headings: string[] = [];
  const visit = (block: Block) => {
    if (block.kind === "heading") headings.push(plain(block.inlines));
    if (block.kind === "quote" || block.kind === "callout" || block.kind === "note") block.blocks.forEach(visit);
    if (block.kind === "toggle") {
      if (block.title.length) headings.push(plain(block.title));
      block.blocks.forEach(visit);
    }
    if (block.kind === "columns") block.columns.forEach((column) => column.blocks.forEach(visit));
    if (block.kind === "column") block.blocks.forEach(visit);
    if (block.kind === "tabs") {
      block.tabs.forEach((tab) => {
        if (tab.title.length) headings.push(plain(tab.title));
        tab.blocks.forEach(visit);
      });
    }
    if (block.kind === "tab") {
      if (block.title.length) headings.push(plain(block.title));
      block.blocks.forEach(visit);
    }
    if (block.kind === "list") block.items.forEach((item) => item.blocks.forEach(visit));
  };
  blocks.forEach(visit);
  return headings;
}

function renderTableCell(cell: Cell, key: string, header: boolean, open: (ref: ScriptureRef) => void) {
  const Tag = header ? "th" : "td";
  return (
    <Tag key={key} className={colorClass(cell.color)}>
      {renderInlines(cell.inlines, key, open)}
    </Tag>
  );
}

function TabSet({ tabs, open, root, id }: { tabs: { title: Inline[]; blocks: Block[] }[]; open: (ref: ScriptureRef) => void; root: Block[]; id: string }) {
  const [active, setActive] = useState(0);
  const current = tabs[active] ?? tabs[0];
  if (!current) return null;
  return (
    <div className="nfm-tabs my-3">
      <div className="flex flex-wrap gap-1">
        {tabs.map((tab, index) => (
          <button key={`${id}-t${index}`} type="button" className={cn("btn-ghost", index === active && "bg-surface-2")} aria-pressed={index === active} onClick={() => setActive(index)}>
            {tab.title.length ? renderInlines(tab.title, `${id}-t${index}`, open) : `Tab ${index + 1}`}
          </button>
        ))}
      </div>
      <div className="mt-2">{current.blocks.map((child, index) => renderBlock(child, `${id}-p${index}`, open, root))}</div>
    </div>
  );
}

function plain(inlines: Inline[]): string {
  return inlines
    .map((inline) => {
      if (inline.kind === "text" || inline.kind === "code" || inline.kind === "math") return inline.text;
      if (inline.kind === "mention" || inline.kind === "date") return inline.label;
      if (inline.kind === "break") return " ";
      if (inline.kind === "link" || inline.kind === "strong" || inline.kind === "em" || inline.kind === "strike" || inline.kind === "underline" || inline.kind === "color") {
        return plain(inline.children);
      }
      return "";
    })
    .join("");
}

function renderInlines(inlines: Inline[], keyPrefix: string, open: (ref: ScriptureRef) => void): ReactNode[] {
  return inlines.map((inline, index) => {
    const key = `${keyPrefix}-${index}`;
    if (inline.kind === "text") return <span key={key}>{scriptureNodes(inline.text, key, open)}</span>;
    if (inline.kind === "break") return <br key={key} />;
    if (inline.kind === "code") {
      return (
        <code key={key} className="rounded bg-surface-2 px-1">
          {inline.text}
        </code>
      );
    }
    if (inline.kind === "math") return <span key={key} className="nfm-math">{inline.text}</span>;
    if (inline.kind === "strong") return <strong key={key}>{renderInlines(inline.children, key, open)}</strong>;
    if (inline.kind === "em") return <em key={key}>{renderInlines(inline.children, key, open)}</em>;
    if (inline.kind === "strike") return <s key={key}>{renderInlines(inline.children, key, open)}</s>;
    if (inline.kind === "underline") return <u key={key}>{renderInlines(inline.children, key, open)}</u>;
    if (inline.kind === "color") return <span key={key} className={colorClass(inline.color)}>{renderInlines(inline.children, key, open)}</span>;
    if (inline.kind === "mention") {
      if (/^https?:\/\//.test(inline.url)) {
        return (
          <a key={key} href={inline.url} className="ref-link" target="_blank" rel="noreferrer">
            {inline.label}
          </a>
        );
      }
      return <span key={key} className="nfm-mention">{inline.label}</span>;
    }
    if (inline.kind === "date") return <span key={key} className="nfm-date">{inline.label}</span>;
    if (/^https?:\/\//.test(inline.href) || inline.href.startsWith("mailto:")) {
      return (
        <a key={key} href={inline.href} className="ref-link" target="_blank" rel="noreferrer">
          {renderInlines(inline.children, key, open)}
        </a>
      );
    }
    return <span key={key}>{renderInlines(inline.children, key, open)}</span>;
  });
}

function scriptureNodes(text: string, keyPrefix: string, open: (ref: ScriptureRef) => void): ReactNode[] {
  return splitScriptureLinks(text).map((part, index) => {
    if (part.type === "text") return <span key={`${keyPrefix}-t${index}`}>{part.text}</span>;
    return (
      <button key={`${keyPrefix}-r${index}`} type="button" className="ref-link" onClick={() => open(part.ref)}>
        {part.text}
      </button>
    );
  });
}
