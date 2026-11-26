import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface TimelineEntry {
  id: string;
  icon: LucideIcon;
  tone?: "primary" | "secondary" | "warning" | "destructive" | "neutral";
  title: ReactNode;
  meta?: ReactNode;
  body?: ReactNode;
}

const tones = {
  primary: "bg-primary-soft text-primary",
  secondary: "bg-secondary-soft text-secondary",
  warning: "bg-warning-soft text-warning-foreground",
  destructive: "bg-destructive-soft text-destructive-text",
  neutral: "bg-muted text-muted-foreground",
};

export function Timeline({ items, className }: { items: TimelineEntry[]; className?: string }) {
  return (
    <ol className={cn("relative", className)}>
      {items.map((item, i) => {
        const Icon = item.icon;
        return (
          <motion.li
            key={item.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(i, 8) * 0.03 }}
            className="relative flex gap-3 pb-5 last:pb-0"
          >
            {i < items.length - 1 ? <span className="absolute left-[15px] top-8 h-[calc(100%-2rem)] w-px bg-border" aria-hidden /> : null}
            <span className={cn("relative z-[1] flex size-8 shrink-0 items-center justify-center rounded-full ring-4 ring-surface", tones[item.tone ?? "neutral"])} aria-hidden>
              <Icon className="size-3.5" />
            </span>
            <div className="min-w-0 flex-1 pt-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <p className="text-sm font-medium text-foreground">{item.title}</p>
                {item.meta ? <p className="tabular text-xs text-subtle">{item.meta}</p> : null}
              </div>
              {item.body ? <div className="mt-1 text-sm text-muted-foreground">{item.body}</div> : null}
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
