import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import { useSyncExternalStore } from "react";
import { cn, uid } from "@/lib/utils";

type ToastTone = "success" | "error" | "info" | "warning";

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
  action?: { label: string; onClick: () => void };
}

let toasts: ToastItem[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function dismiss(id: string) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

function push(tone: ToastTone, title: string, opts: Omit<ToastItem, "id" | "tone" | "title"> & { duration?: number } = {}) {
  const id = uid("toast");
  const { duration = 4500, ...rest } = opts;
  toasts = [...toasts.slice(-3), { id, tone, title, ...rest }];
  emit();
  if (duration > 0) window.setTimeout(() => dismiss(id), duration);
  return id;
}

type ToastOpts = Parameters<typeof push>[2];

/** Imperative toast API — callable from anywhere, including non-React code. */
export const toast = {
  success: (title: string, opts?: ToastOpts) => push("success", title, opts),
  error: (title: string, opts?: ToastOpts) => push("error", title, opts),
  info: (title: string, opts?: ToastOpts) => push("info", title, opts),
  warning: (title: string, opts?: ToastOpts) => push("warning", title, opts),
  dismiss,
};

const icons = { success: CheckCircle2, error: AlertCircle, info: Info, warning: TriangleAlert };
const tones = {
  success: "text-success",
  error: "text-destructive-text",
  info: "text-secondary",
  warning: "text-warning",
};

export function Toaster() {
  const items = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => toasts,
  );

  return (
    <div aria-live="polite" aria-relevant="additions" className="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2">
      <AnimatePresence initial={false}>
        {items.map((t) => {
          const Icon = icons[t.tone];
          return (
            <motion.div
              key={t.id}
              layout
              role={t.tone === "error" ? "alert" : "status"}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, transition: { duration: 0.15 } }}
              transition={{ type: "spring", stiffness: 500, damping: 36 }}
              className="pointer-events-auto flex items-start gap-3 rounded-xl border bg-surface-raised p-3.5 shadow-overlay"
            >
              <Icon className={cn("mt-0.5 size-4 shrink-0", tones[t.tone])} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{t.title}</p>
                {t.description ? <p className="mt-0.5 text-xs text-muted-foreground">{t.description}</p> : null}
                {t.action ? (
                  <button
                    type="button"
                    className="mt-2 text-xs font-semibold text-secondary hover:underline"
                    onClick={() => {
                      t.action?.onClick();
                      dismiss(t.id);
                    }}
                  >
                    {t.action.label}
                  </button>
                ) : null}
              </div>
              <button type="button" onClick={() => dismiss(t.id)} className="rounded p-0.5 text-subtle hover:text-foreground" aria-label="Dismiss notification">
                <X className="size-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
