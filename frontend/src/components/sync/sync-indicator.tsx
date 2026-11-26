import { motion } from "framer-motion";
import { AlertCircle, CheckCircle2, CloudOff, CloudUpload, HardDrive, Loader2, RefreshCw } from "lucide-react";
import { ui } from "@/app/ui-store";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Progress } from "@/components/ui/progress";
import { formatDateTime, formatRelative } from "@/lib/format";
import { cn } from "@/lib/utils";
import { syncNow } from "@/sync/engine";
import { useNow, useSyncStatus } from "./use-sync-status";

export function useSyncLabel() {
  const s = useSyncStatus();
  const now = useNow();
  if (s.mode === "local") return { tone: "neutral" as const, icon: HardDrive, label: "Local only", detail: "Saved on this device. Sign in to a server to sync." };
  if (!s.online || s.status === "offline") return { tone: "warning" as const, icon: CloudOff, label: s.pending ? `${s.pending} pending` : "Offline", detail: "Changes will sync when you're back online." };
  if (s.status === "syncing") return { tone: "secondary" as const, icon: Loader2, label: "Syncing…", detail: "Uploading local changes" };
  if (s.status === "error") return { tone: "destructive" as const, icon: AlertCircle, label: "Sync failed", detail: s.lastError ?? "Will retry automatically." };
  if (s.pending) return { tone: "warning" as const, icon: CloudUpload, label: `${s.pending} pending`, detail: "Waiting to upload" };
  return { tone: "primary" as const, icon: CheckCircle2, label: "Synced", detail: s.lastSyncedAt ? `Last synced ${formatRelative(s.lastSyncedAt, now)}` : "Up to date" };
}

const toneClasses = {
  neutral: "text-muted-foreground",
  warning: "text-warning-foreground",
  secondary: "text-secondary",
  destructive: "text-destructive-text",
  primary: "text-primary",
};

export function startManualSync() {
  ui.set({ syncOverlay: true });
  void syncNow({ manual: true }).finally(() => window.setTimeout(() => ui.set({ syncOverlay: false }), 600));
}

/** Panel body reused by the header popover and the sidebar footer. */
export function SyncPanel() {
  const s = useSyncStatus();
  const { icon: Icon, label, detail, tone } = useSyncLabel();
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3">
        <span className={cn("flex size-9 items-center justify-center rounded-lg bg-muted", toneClasses[tone])}>
          <Icon className={cn("size-4", s.status === "syncing" && "animate-spin")} aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold">{label}</p>
          <p className="text-xs text-muted-foreground">{detail}</p>
        </div>
      </div>
      {s.status === "syncing" ? <Progress value={s.progress * 100} label="Sync progress" /> : null}
      <dl className="grid grid-cols-2 gap-3 rounded-xl border bg-surface-muted/50 p-3 text-xs">
        <div>
          <dt className="text-subtle">Pending changes</dt>
          <dd className="tabular mt-0.5 text-base font-semibold">{s.pending}</dd>
        </div>
        <div>
          <dt className="text-subtle">Connection</dt>
          <dd className="mt-0.5 text-base font-semibold">{s.online ? "Online" : "Offline"}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-subtle">Last synced</dt>
          <dd className="mt-0.5 font-medium">{s.lastSyncedAt ? formatDateTime(s.lastSyncedAt) : "Never"}</dd>
        </div>
      </dl>
      <Button className="w-full" variant="outline" onClick={startManualSync} disabled={s.mode === "local" || !s.online || s.status === "syncing"}>
        <RefreshCw className={cn(s.status === "syncing" && "animate-spin")} />
        Sync now
      </Button>
    </div>
  );
}

export function SyncIndicator() {
  const s = useSyncStatus();
  const { icon: Icon, label, tone } = useSyncLabel();
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="relative inline-flex h-8 items-center gap-1.5 rounded-full border bg-surface px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent"
          aria-label={`Sync status: ${label}. Open sync details`}
        >
          <Icon className={cn("size-3.5", toneClasses[tone], s.status === "syncing" && "animate-spin")} aria-hidden />
          <span className="hidden md:inline">{label}</span>
          {s.pending > 0 ? (
            <motion.span
              key={s.pending}
              initial={{ scale: 0.5 }}
              animate={{ scale: 1 }}
              className="tabular absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-warning px-1 text-[10px] font-semibold text-slate-900 md:hidden"
            >
              {s.pending}
            </motion.span>
          ) : null}
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-4">
        <SyncPanel />
      </PopoverContent>
    </Popover>
  );
}
