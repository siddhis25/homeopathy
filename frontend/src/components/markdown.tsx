import { Fragment, memo, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Minimal, dependency-free Markdown renderer for knowledge articles.
 * Builds React elements directly (never injects HTML), supporting:
 * headings, paragraphs, ordered/unordered lists, tables, **bold**, *italic* and `code`.
 */
function inline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**")) return <strong key={i} className="font-semibold text-foreground">{p.slice(2, -2)}</strong>;
    if (p.startsWith("*") && p.endsWith("*") && p.length > 2) return <em key={i}>{p.slice(1, -1)}</em>;
    if (p.startsWith("`") && p.endsWith("`")) return <code key={i} className="rounded bg-muted px-1 py-0.5 font-mono text-[0.85em]">{p.slice(1, -1)}</code>;
    return <Fragment key={i}>{p}</Fragment>;
  });
}

export const Markdown = memo(function Markdown({ source, className }: { source: string; className?: string }) {
  const lines = source.replace(/\r/g, "").split("\n");
  const blocks: ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i] ?? "";
    if (!line.trim()) {
      i++;
      continue;
    }
    const heading = /^(#{1,3})\s+(.*)$/.exec(line);
    if (heading) {
      const level = heading[1]!.length;
      const cls = level === 1 ? "text-2xl font-semibold tracking-tight mt-2 mb-4" : level === 2 ? "text-lg font-semibold mt-8 mb-3" : "text-base font-semibold mt-6 mb-2";
      const Tag = (`h${level + 1}`) as "h2" | "h3" | "h4";
      blocks.push(<Tag key={i} className={cn(cls, "text-foreground")}>{inline(heading[2]!)}</Tag>);
      i++;
      continue;
    }
    if (line.trim().startsWith("|")) {
      const rows: string[][] = [];
      while (i < lines.length && (lines[i] ?? "").trim().startsWith("|")) {
        const cells = (lines[i] ?? "").trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
        if (!cells.every((c) => /^:?-+:?$/.test(c))) rows.push(cells);
        i++;
      }
      const [head, ...body] = rows;
      blocks.push(
        <div key={i} className="my-4 overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            {head ? (
              <thead className="bg-surface-muted">
                <tr>
                  {head.map((c, k) => (
                    <th key={k} className="border-b px-3 py-2 text-left text-xs font-semibold text-muted-foreground">
                      {inline(c)}
                    </th>
                  ))}
                </tr>
              </thead>
            ) : null}
            <tbody>
              {body.map((r, k) => (
                <tr key={k} className="border-b last:border-0">
                  {r.map((c, j) => (
                    <td key={j} className="px-3 py-2 align-top">
                      {inline(c)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }
    const isUl = /^\s*[-*]\s+/.test(line);
    const isOl = /^\s*\d+\.\s+/.test(line);
    if (isUl || isOl) {
      const items: string[] = [];
      const re = isUl ? /^\s*[-*]\s+/ : /^\s*\d+\.\s+/;
      while (i < lines.length && re.test(lines[i] ?? "")) {
        items.push((lines[i] ?? "").replace(re, ""));
        i++;
      }
      const List = isUl ? "ul" : "ol";
      blocks.push(
        <List key={i} className={cn("my-3 space-y-1.5 pl-5", isUl ? "list-disc marker:text-primary" : "list-decimal marker:font-semibold marker:text-subtle")}>
          {items.map((it, k) => (
            <li key={k}>{inline(it)}</li>
          ))}
        </List>,
      );
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && (lines[i] ?? "").trim() && !/^(#{1,3}\s|\s*[-*]\s|\s*\d+\.\s|\|)/.test(lines[i] ?? "")) {
      para.push(lines[i] ?? "");
      i++;
    }
    blocks.push(
      <p key={i} className="my-3">
        {para.map((p, k) => (
          <Fragment key={k}>
            {k ? <br /> : null}
            {inline(p)}
          </Fragment>
        ))}
      </p>,
    );
  }
  return <div className={cn("text-[15px] leading-7 text-muted-foreground", className)}>{blocks}</div>;
});
