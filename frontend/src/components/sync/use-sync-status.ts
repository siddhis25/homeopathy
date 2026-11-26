import { useEffect, useState } from "react";
import { useAppState } from "@/store/store";

/** Re-renders every 30s so "last synced 2 minutes ago" stays accurate. */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function useSyncStatus() {
  const online = useAppState((s) => s.online);
  const sync = useAppState((s) => s.sync);
  const pending = useAppState((s) => s.outbox.length);
  const mode = useAppState((s) => s.session?.mode ?? "local");
  return { online, pending, mode, ...sync };
}
