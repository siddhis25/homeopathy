import { ChevronRight, FileText, Folder, FolderOpen } from "lucide-react";
import { useMemo, useState, type KeyboardEvent } from "react";
import { NavLink } from "react-router-dom";
import type { KnowledgeEntry } from "@/domain/types";
import { cn } from "@/lib/utils";

interface Props {
  entries: KnowledgeEntry[];
  activeId?: string;
}

/** Accessible tree (role=tree) with arrow-key navigation: ↑/↓ move, → expand, ← collapse. */
export function KnowledgeTree({ entries, activeId }: Props) {
  const children = useMemo(() => {
    const map = new Map<string | null, KnowledgeEntry[]>();
    for (const e of entries) map.set(e.parentId, [...(map.get(e.parentId) ?? []), e]);
    for (const list of map.values()) list.sort((a, b) => (a.kind === b.kind ? a.title.localeCompare(b.title) : a.kind === "folder" ? -1 : 1));
    return map;
  }, [entries]);
  const [open, setOpen] = useState<Set<string>>(() => new Set(entries.filter((e) => e.kind === "folder").map((e) => e.id)));

  const toggle = (id: string, value?: boolean) =>
    setOpen((s) => {
      const n = new Set(s);
      if (value ?? !n.has(id)) n.add(id);
      else n.delete(id);
      return n;
    });

  const onKey = (e: KeyboardEvent<HTMLElement>, entry: KnowledgeEntry) => {
    const items = [...(e.currentTarget.closest('[role="tree"]')?.querySelectorAll<HTMLElement>('[data-tree-item="true"]') ?? [])];
    const idx = items.indexOf(e.currentTarget);
    if (e.key === "ArrowDown") items[idx + 1]?.focus();
    else if (e.key === "ArrowUp") items[idx - 1]?.focus();
    else if (e.key === "ArrowRight" && entry.kind === "folder") toggle(entry.id, true);
    else if (e.key === "ArrowLeft" && entry.kind === "folder") toggle(entry.id, false);
    else return;
    e.preventDefault();
  };

  const render = (parent: string | null, depth: number) =>
    (children.get(parent) ?? []).map((entry) => {
      const isOpen = open.has(entry.id);
      const pad = { paddingLeft: `${8 + depth * 14}px` };
      return (
        <li key={entry.id} role="treeitem" aria-expanded={entry.kind === "folder" ? isOpen : undefined} aria-selected={entry.id === activeId}>
          {entry.kind === "folder" ? (
            <button
              type="button"
              data-tree-item="true"
              onClick={() => toggle(entry.id)}
              onKeyDown={(e) => onKey(e, entry)}
              className="flex h-8 w-full items-center gap-1.5 rounded-md pr-2 text-left text-sm font-medium text-foreground hover:bg-accent"
              style={pad}
            >
              <ChevronRight className={cn("size-3.5 shrink-0 text-subtle transition-transform", isOpen && "rotate-90")} aria-hidden />
              {isOpen ? <FolderOpen className="size-4 shrink-0 text-subtle" aria-hidden /> : <Folder className="size-4 shrink-0 text-subtle" aria-hidden />}
              <span className="truncate">{entry.title}</span>
            </button>
          ) : (
            <NavLink
              to={`/knowledge/${entry.id}`}
              data-tree-item="true"
              onKeyDown={(e) => onKey(e, entry)}
              className={({ isActive }) => cn("flex h-8 items-center gap-2 rounded-md pr-2 text-sm transition-colors", isActive ? "bg-surface font-medium text-foreground shadow-sm ring-1 ring-border" : "text-muted-foreground hover:bg-accent hover:text-foreground")}
              style={{ paddingLeft: `${28 + depth * 14}px` }}
            >
              <FileText className="size-3.5 shrink-0 text-subtle" aria-hidden />
              <span className="truncate">{entry.title}</span>
            </NavLink>
          )}
          {entry.kind === "folder" && isOpen ? (
            <ul role="group" className="space-y-0.5">
              {render(entry.id, depth + 1)}
            </ul>
          ) : null}
        </li>
      );
    });

  return (
    <ul role="tree" aria-label="Knowledge base" className="space-y-0.5">
      {render(null, 0)}
    </ul>
  );
}
