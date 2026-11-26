import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ActivityItemProps {
  icon: LucideIcon;
  title: ReactNode;
  description?: ReactNode;
  time: string;
  tone?: "primary" | "secondary" | "warning" | "neutral";
  onClick?: () => void;
}

const tones = {
  primary: "bg-primary-soft text-primary",
  secondary: "bg-secondary-soft text-secondary",
  warning: "bg-warning-soft text-warning-foreground",
  neutral: "bg-muted text-muted-foreground",
};

export function ActivityItem({ icon: Icon, title, description, time, tone = "neutral", onClick }: ActivityItemProps) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn("flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left", onClick && "transition-colors hover:bg-surface-muted")}
    >
      <span className={cn("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg", tones[tone])} aria-hidden>
        <Icon className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-foreground">{title}</span>
        {description ? <span className="block truncate text-xs text-muted-foreground">{description}</span> : null}
      </span>
      <time className="tabular shrink-0 pt-0.5 text-xs text-subtle">{time}</time>
    </Comp>
  );
}
