import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}

const widths = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" };

/** Accessible modal dialog (focus trap, Esc, aria-labelledby) with spring entrance. */
export function Dialog({ open, onOpenChange, title, description, children, footer, size = "md", className }: DialogProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open ? (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-[2px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
              />
            </DialogPrimitive.Overlay>
            <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
              <DialogPrimitive.Content asChild forceMount aria-describedby={description ? undefined : undefined}>
                <motion.div
                  className={cn("relative w-full rounded-2xl border bg-surface-raised shadow-overlay focus:outline-none", widths[size], className)}
                  initial={{ opacity: 0, scale: 0.96, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97, y: 4 }}
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                >
                  <div className="flex items-start justify-between gap-4 border-b px-6 py-4">
                    <div>
                      <DialogPrimitive.Title className="text-base font-semibold">{title}</DialogPrimitive.Title>
                      {description ? <DialogPrimitive.Description className="mt-1 text-sm text-muted-foreground">{description}</DialogPrimitive.Description> : null}
                    </div>
                    <DialogPrimitive.Close className="-mr-2 rounded-lg p-1.5 text-subtle transition-colors hover:bg-accent hover:text-foreground" aria-label="Close">
                      <X className="size-4" />
                    </DialogPrimitive.Close>
                  </div>
                  {children ? <div className="px-6 py-5">{children}</div> : null}
                  {footer ? <div className="flex flex-wrap justify-end gap-2 border-t bg-surface-muted/50 px-6 py-3 rounded-b-2xl">{footer}</div> : null}
                </motion.div>
              </DialogPrimitive.Content>
            </div>
          </DialogPrimitive.Portal>
        ) : null}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}
