import { AnimatePresence, motion } from "framer-motion";
import { CloudUpload } from "lucide-react";
import { ui } from "@/app/ui-store";
import { Progress } from "@/components/ui/progress";
import { useSyncStatus } from "./use-sync-status";

/** Shown during a manual sync so the doctor knows records are being uploaded. */
export function SyncOverlay() {
  const open = ui.use((s) => s.syncOverlay);
  const { progress, pending, status } = useSyncStatus();
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/30 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="sync-overlay-title"
        >
          <motion.div
            initial={{ y: 12, scale: 0.97 }}
            animate={{ y: 0, scale: 1 }}
            exit={{ y: 8, opacity: 0 }}
            className="w-full max-w-sm rounded-2xl border bg-surface-raised p-6 text-center shadow-overlay"
          >
            <motion.span
              className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary"
              animate={{ y: [0, -4, 0] }}
              transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut" }}
            >
              <CloudUpload className="size-6" aria-hidden />
            </motion.span>
            <h2 id="sync-overlay-title" className="mt-4 text-base font-semibold">
              {status === "error" ? "Sync interrupted" : status === "idle" ? "All records are up to date" : "Synchronising records"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">{pending ? `${pending} change(s) remaining` : "Fetching latest updates from the clinic server"}</p>
            <Progress className="mt-5 h-2" value={Math.max(progress, 0.05) * 100} label="Sync progress" />
            <p className="tabular mt-2 text-xs text-subtle">{Math.round(progress * 100)}%</p>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
