import { AnimatePresence, motion } from "framer-motion";
import { Wifi, WifiOff } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useSyncStatus } from "./use-sync-status";

/** Connection pill: green when online, amber when working offline. */
export function OfflineIndicator({ className }: { className?: string }) {
  const { online, pending } = useSyncStatus();
  return (
    <Tooltip content={online ? "Connected to the internet" : `Working offline — ${pending} change(s) saved on this device`}>
      <span
        role="status"
        aria-live="polite"
        className={cn(
          "inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors",
          online ? "border-success/25 bg-success-soft text-success-foreground" : "border-warning/30 bg-warning-soft text-warning-foreground",
          className,
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={String(online)} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} className="flex">
            {online ? <Wifi className="size-3.5" aria-hidden /> : <WifiOff className="size-3.5" aria-hidden />}
          </motion.span>
        </AnimatePresence>
        <span className="hidden sm:inline">{online ? "Online" : "Offline"}</span>
      </span>
    </Tooltip>
  );
}
