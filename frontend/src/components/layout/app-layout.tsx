import { AnimatePresence, motion } from "framer-motion";
import { Suspense } from "react";
import { Navigate, useLocation, useOutlet } from "react-router-dom";
import { useGlobalShortcuts } from "@/app/use-shortcuts";
import { SyncOverlay } from "@/components/sync/sync-overlay";
import { PageSkeleton } from "@/components/ui/skeleton";
import { useAppState } from "@/store/store";
import { CommandPalette } from "./command-palette";
import { Header } from "./header";
import { ShortcutsDialog } from "./shortcuts-dialog";
import { MobileSidebar, Sidebar } from "./sidebar";

/** Authenticated application frame: sidebar, header, animated page outlet and global overlays. */
export function AppLayout() {
  const session = useAppState((s) => s.session);
  const location = useLocation();
  const outlet = useOutlet();
  useGlobalShortcuts();

  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  // Full-bleed workspace pages manage their own padding and scrolling.
  const fullBleed = location.pathname.startsWith("/consultation/") || location.pathname.startsWith("/knowledge");

  return (
    <div className="flex min-h-screen">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Sidebar />
      <MobileSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname.startsWith("/knowledge") ? "/knowledge" : location.pathname}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.2, 0, 0, 1] }}
              className={fullBleed ? "h-full" : "mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8"}
            >
              <Suspense fallback={<PageSkeleton />}>{outlet}</Suspense>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <CommandPalette />
      <ShortcutsDialog />
      <SyncOverlay />
    </div>
  );
}
