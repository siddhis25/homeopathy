import { api, ApiError } from "@/lib/api";
import { acknowledge, applyRemote, getState, logActivity, onLocalMutation, setOnline, setSession, setSync } from "@/store/store";

const BATCH = 25;
let running: Promise<void> | null = null;
let debounce: number | undefined;
let interval: number | undefined;

/**
 * Pushes the outbox to the server in batches, then pulls remote changes since the last cursor.
 * Safe to call at any time — concurrent calls share the in-flight run.
 */
export function syncNow(opts: { manual?: boolean } = {}): Promise<void> {
  if (running) return running;
  running = run(opts).finally(() => {
    running = null;
  });
  return running;
}

async function run({ manual }: { manual?: boolean }) {
  const { session, online } = getState();
  if (!session || session.mode === "local" || !session.token) {
    setSync({ status: "local", progress: 0 });
    return;
  }
  if (!online) {
    setSync({ status: "offline", progress: 0 });
    return;
  }

  const token = session.token;
  setSync({ status: "syncing", progress: 0.02, lastError: undefined });
  try {
    const outbox = getState().outbox;
    const total = Math.max(1, Math.ceil(outbox.length / BATCH));
    for (let i = 0; i < outbox.length; i += BATCH) {
      const batch = outbox.slice(i, i + BATCH);
      const { accepted } = await api.push(token, batch);
      acknowledge(accepted);
      setSync({ progress: 0.1 + 0.7 * ((i / BATCH + 1) / total) });
    }
    setSync({ progress: 0.85 });
    let received = 0;
    for (let page = 0; page < 20; page++) {
      const { changes, cursor, hasMore } = await api.pull(token, getState().sync.cursor);
      applyRemote(changes);
      received += changes.length;
      setSync({ cursor });
      if (!hasMore) break;
    }
    setSync({ status: "idle", progress: 1, lastSyncedAt: new Date().toISOString() });
    if (manual) logActivity("sync", "Records synchronised", `${outbox.length} local change(s) uploaded, ${received} received`);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      setSession(null);
    }
    setSync({ status: "error", progress: 0, lastError: err instanceof Error ? err.message : "Sync failed" });
  }
}

/** Wires online/offline events, auto-sync interval and debounced push-after-edit. */
export function startSyncEngine(): () => void {
  const goOnline = () => {
    setOnline(true);
    void syncNow();
  };
  const goOffline = () => {
    setOnline(false);
    setSync({ status: "offline", progress: 0 });
  };
  window.addEventListener("online", goOnline);
  window.addEventListener("offline", goOffline);
  if (!navigator.onLine) goOffline();

  const unsub = onLocalMutation(() => {
    if (!getState().settings.autoSync) return;
    window.clearTimeout(debounce);
    debounce = window.setTimeout(() => void syncNow(), 2000);
  });

  const schedule = () => {
    window.clearInterval(interval);
    interval = window.setInterval(() => {
      if (getState().settings.autoSync) void syncNow();
    }, getState().settings.syncIntervalSec * 1000);
  };
  schedule();
  void syncNow();

  return () => {
    window.removeEventListener("online", goOnline);
    window.removeEventListener("offline", goOffline);
    window.clearInterval(interval);
    unsub();
  };
}
