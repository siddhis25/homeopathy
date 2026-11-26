import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  side?: "right" | "left";
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
  /** Keep the title for screen readers but don't render the header bar. */
  hideHeader?: boolean;
}

/** Side sheet built on Radix Dialog — used for detail panes and mobile navigation. */
export function Drawer({ open, onOpenChange, title, description, side = "right", children, footer, className, hideHeader }: DrawerProps) {
  const offset = side === "right" ? "100%" : "-100%";
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open ? (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div className="fixed inset-0 z-50 bg-slate-950/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            </DialogPrimitive.Overlay>
            <DialogPrimitive.Content asChild forceMount>
              <motion.aside
                className={cn(
                  "fixed inset-y-0 z-50 flex w-full max-w-md flex-col border-l bg-surface-raised shadow-overlay focus:outline-none",
                  side === "right" ? "right-0" : "left-0 border-l-0 border-r",
                  className,
                )}
                initial={{ x: offset }}
                animate={{ x: 0 }}
                exit={{ x: offset }}
                transition={{ type: "spring", stiffness: 380, damping: 38 }}
              >
                {hideHeader ? (
                  <DialogPrimitive.Title className="sr-only">{title}</DialogPrimitive.Title>
                ) : (
                <header className="flex items-start justify-between gap-4 border-b px-6 py-4">
                  <div className="min-w-0">
                    <DialogPrimitive.Title className="truncate text-base font-semibold">{title}</DialogPrimitive.Title>
                    {description ? <DialogPrimitive.Description className="mt-0.5 text-sm text-muted-foreground">{description}</DialogPrimitive.Description> : null}
                  </div>
                  <DialogPrimitive.Close className="-mr-2 rounded-lg p-1.5 text-subtle hover:bg-accent hover:text-foreground" aria-label="Close panel">
                    <X className="size-4" />
                  </DialogPrimitive.Close>
                </header>
                )}
                <div className={cn("scrollbar-thin flex-1 overflow-y-auto", !hideHeader && "px-6 py-5")}>{children}</div>
                {footer ? <footer className="flex justify-end gap-2 border-t px-6 py-3">{footer}</footer> : null}
              </motion.aside>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        ) : null}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}
