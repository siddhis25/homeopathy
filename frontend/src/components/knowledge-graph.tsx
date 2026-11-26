import { motion } from "framer-motion";
import { memo, useId, useMemo } from "react";
import { cn } from "@/lib/utils";

export type GraphNodeKind = "remedy" | "symptom" | "disease" | "entry" | "related";

export interface GraphNode {
  id: string;
  label: string;
  kind: GraphNodeKind;
  href?: string;
}

interface Props {
  center: GraphNode;
  nodes: GraphNode[];
  height?: number;
  onSelect?: (node: GraphNode) => void;
  className?: string;
}

/* Node colours follow the categorical chart order so kinds stay consistent across the app. */
const kindStyle: Record<GraphNodeKind, { fill: string; label: string }> = {
  remedy: { fill: "hsl(var(--chart-1))", label: "Remedy" },
  symptom: { fill: "hsl(var(--chart-2))", label: "Symptom" },
  disease: { fill: "hsl(var(--chart-3))", label: "Condition" },
  entry: { fill: "hsl(var(--chart-4))", label: "Article" },
  related: { fill: "hsl(var(--chart-5))", label: "Related remedy" },
};

const truncate = (s: string, n = 18) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** Radial relationship graph (pure SVG, no layout engine) for knowledge previews. */
export const KnowledgeGraph = memo(function KnowledgeGraph({ center, nodes, height = 260, onSelect, className }: Props) {
  const W = 360;
  const H = height;
  const cx = W / 2;
  const cy = H / 2;
  const visible = nodes.slice(0, 12);

  const placed = useMemo(() => {
    const r = Math.min(W, H) / 2 - 34;
    return visible.map((n, i) => {
      const angle = (i / Math.max(visible.length, 1)) * Math.PI * 2 - Math.PI / 2;
      const ring = visible.length > 8 && i % 2 ? r * 0.72 : r;
      return { ...n, x: cx + Math.cos(angle) * ring * 1.25, y: cy + Math.sin(angle) * ring };
    });
  }, [visible, cx, cy, H]);

  const descId = useId();
  const kinds = [...new Set([center.kind, ...visible.map((n) => n.kind)])];

  return (
    <figure className={cn("m-0", className)} aria-label={`Relationship graph for ${center.label}`}>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role={onSelect ? "group" : "img"} aria-describedby={descId}>
        <desc id={descId}>
          {center.label} is linked to {visible.map((n) => `${n.label} (${kindStyle[n.kind].label})`).join(", ")}.
        </desc>
        {placed.map((n, i) => (
          <motion.line
            key={`l-${n.id}`}
            x1={cx}
            y1={cy}
            x2={n.x}
            y2={n.y}
            stroke="hsl(var(--border))"
            strokeWidth={1.5}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: i * 0.03, duration: 0.4 }}
          />
        ))}
        {placed.map((n, i) => (
          <motion.g
            key={n.id}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 + i * 0.03 }}
            style={{ transformOrigin: `${n.x}px ${n.y}px` }}
            className={onSelect ? "cursor-pointer" : undefined}
            onClick={onSelect ? () => onSelect(n) : undefined}
            onKeyDown={onSelect ? (e) => (e.key === "Enter" || e.key === " ") && onSelect(n) : undefined}
            tabIndex={onSelect ? 0 : undefined}
            role={onSelect ? "button" : undefined}
            aria-label={onSelect ? `${kindStyle[n.kind].label}: ${n.label}` : undefined}
          >
            <circle cx={n.x} cy={n.y} r={6} fill={kindStyle[n.kind].fill} stroke="hsl(var(--surface))" strokeWidth={2} />
            <text x={n.x} y={n.y + (n.y < cy ? -11 : 18)} textAnchor="middle" fontSize={10} fill="hsl(var(--muted-foreground))" fontWeight={500}>
              {truncate(n.label)}
            </text>
          </motion.g>
        ))}
        <g>
          <circle cx={cx} cy={cy} r={22} fill={kindStyle[center.kind].fill} opacity={0.14} />
          <circle cx={cx} cy={cy} r={11} fill={kindStyle[center.kind].fill} stroke="hsl(var(--surface))" strokeWidth={3} />
          <text x={cx} y={cy + 36} textAnchor="middle" fontSize={11.5} fontWeight={600} fill="hsl(var(--foreground))">
            {truncate(center.label, 26)}
          </text>
        </g>
      </svg>
      <ul className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-2xs text-muted-foreground" aria-label="Legend">
        {kinds.map((k) => (
          <li key={k} className="flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: kindStyle[k].fill }} aria-hidden />
            {kindStyle[k].label}
          </li>
        ))}
      </ul>
    </figure>
  );
});
