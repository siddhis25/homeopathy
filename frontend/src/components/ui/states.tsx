import { AlertTriangle, Inbox, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface StateProps {
  title: string;
  description?: ReactNode;
  icon?: LucideIcon;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
}

export function EmptyState({ title, description, icon: Icon = Inbox, action, className, compact }: StateProps) {
  return (
    <div className={cn("flex flex-col items-center justify-center text-center", compact ? "gap-2 py-8" : "gap-3 py-16", className)}>
      <div className="relative">
        <div className="absolute inset-0 scale-150 rounded-full bg-primary/5 blur-xl" aria-hidden />
        <span className="relative flex size-12 items-center justify-center rounded-2xl border bg-surface text-subtle shadow-sm">
          <Icon className="size-5" aria-hidden />
        </span>
      </div>
      <div className="max-w-sm space-y-1">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {action ? <div className="mt-1">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ title = "Something went wrong", description, action, className }: Partial<StateProps>) {
  return (
    <div role="alert" className={cn("flex flex-col items-center gap-3 rounded-2xl border border-destructive/20 bg-destructive-soft px-6 py-10 text-center", className)}>
      <span className="flex size-11 items-center justify-center rounded-xl bg-surface text-destructive-text shadow-sm">
        <AlertTriangle className="size-5" aria-hidden />
      </span>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        {description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}
