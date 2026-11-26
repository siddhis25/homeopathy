import { MotionConfig } from "framer-motion";
import { Suspense, useEffect } from "react";
import { RouterProvider } from "react-router-dom";
import { LogoMark } from "@/components/layout/logo";
import { Toaster } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";
import { hydrate, useAppState } from "@/store/store";
import { startSyncEngine } from "@/sync/engine";
import { router } from "./router";
import { ThemeProvider } from "./theme";

function Splash() {
  return (
    <div className="grid min-h-screen place-items-center" role="status" aria-label="Loading HomeoGuide">
      <div className="flex flex-col items-center gap-3">
        <LogoMark className="size-12 animate-pulse" />
        <p className="text-sm text-muted-foreground">Opening your clinic workspace…</p>
      </div>
    </div>
  );
}

export function App() {
  const ready = useAppState((s) => s.ready);
  const compact = useAppState((s) => s.settings.compactTables);
  useEffect(() => {
    document.documentElement.classList.toggle("density-compact", compact);
  }, [compact]);
  useEffect(() => {
    void hydrate();
  }, []);
  useEffect(() => (ready ? startSyncEngine() : undefined), [ready]);

  return (
    <ThemeProvider>
      {/* Respect the OS "reduce motion" setting for every Framer Motion animation. */}
      <MotionConfig reducedMotion="user">
        <TooltipProvider delayDuration={300}>
          {ready ? (
            <Suspense fallback={<Splash />}>
              <RouterProvider router={router} />
            </Suspense>
          ) : (
            <Splash />
          )}
          <Toaster />
        </TooltipProvider>
      </MotionConfig>
    </ThemeProvider>
  );
}
