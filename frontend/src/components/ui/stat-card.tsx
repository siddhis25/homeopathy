import { motion } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  tone?: "primary" | "secondary" | "warning" | "destructive" | "neutral";
  delta?: { value: string; positive: boolean };
  footnote?: ReactNode;
  onClick?: () => void;
  className?: string;
}

const iconTones = {
  primary: "bg-primary-soft text-primary",
  secondary: "bg-secondary-soft text-secondary",
  warning: "bg-warning-soft text-warning-foreground",
  destructive: "bg-destructive-soft text-destructive-text",
  neutral: "bg-muted text-muted-foreground",
};

export function StatCard({ label, value, icon: Icon, tone = "primary", delta, footnote, onClick, className }: StatCardProps) {
  const Comp = onClick ? motion.button : motion.div;
  return (
    <Comp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      whileHover={onClick ? { y: -2 } : undefined}
      transition={{ type: "spring", stiffness: 400, damping: 30 }}
      className={cn(
        "group flex w-full flex-col gap-4 rounded-2xl border bg-surface p-5 text-left shadow-sm transition-[box-shadow,border-color]",
        onClick && "hover:border-input hover:shadow-md",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        <span className={cn("flex size-8 items-center justify-center rounded-lg", iconTones[tone])} aria-hidden>
          <Icon className="size-4" />
        </span>
      </div>
      <div className="flex items-end justify-between gap-2">
        <span className="tabular text-3xl font-semibold tracking-tight text-foreground">{value}</span>
        {delta ? (
          <span
            className={cn(
              "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-medium",
              delta.positive ? "bg-success-soft text-success-foreground" : "bg-destructive-soft text-destructive-text",
            )}
          >
            {delta.positive ? <ArrowUpRight className="size-3" aria-hidden /> : <ArrowDownRight className="size-3" aria-hidden />}
            {delta.value}
          </span>
        ) : null}
      </div>
      {footnote ? <p className="-mt-2 text-xs text-subtle">{footnote}</p> : null}
    </Comp>
  );
}
