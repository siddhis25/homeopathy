import { useMemo, useSyncExternalStore } from "react";
import { DISEASES } from "@/data/diseases";
import { KNOWLEDGE } from "@/data/knowledge";
import { REMEDIES } from "@/data/remedies";
import { SYMPTOMS } from "@/data/symptoms";
import { buildDemoData } from "@/data/demo";
import { COLLECTIONS, type Activity, type ActivityType, type CollectionName, type Collections, type DoctorProfile, type Mutation, type Settings } from "@/domain/types";
import { kv } from "@/lib/idb";
import { uid } from "@/lib/utils";

export type SyncStatus = "idle" | "syncing" | "error" | "offline" | "local";

export interface Session {
  mode: "server" | "local";
  token?: string;
  doctor: DoctorProfile;
  signedInAt: string;
}

export interface SyncState {
  status: SyncStatus;
  progress: number;
  lastSyncedAt?: string;
  lastError?: string;
  cursor?: string;
}

type Data = { [K in CollectionName]: Collections[K][] };

export interface AppState {
  ready: boolean;
  data: Data;
  outbox: Mutation[];
  settings: Settings;
  session: Session | null;
  online: boolean;
  sync: SyncState;
}

export const DEFAULT_DOCTOR: DoctorProfile = {
  name: "Dr. Sushant Sutar",
  email: "doctor@homeoguide.app",
  qualification: "M.D. (Hom.)",
  registrationNo: "MCH-2014-0457",
  clinicName: "Siddhi Homeopathy Clinic",
  clinicAddress: "Pune, Maharashtra",
  clinicPhone: "+91 72493 66084",
};

const DEFAULT_SETTINGS: Settings = {
  doctor: DEFAULT_DOCTOR,
  autoSync: true,
  syncIntervalSec: 60,
  defaultPotency: "30C",
  defaultFollowUpDays: 14,
  compactTables: false,
};

const emptyData = (): Data => Object.fromEntries(COLLECTIONS.map((c) => [c, []])) as unknown as Data;

let state: AppState = {
  ready: false,
  data: emptyData(),
  outbox: [],
  settings: DEFAULT_SETTINGS,
  session: null,
  online: typeof navigator === "undefined" ? true : navigator.onLine,
  sync: { status: "idle", progress: 0 },
};

const listeners = new Set<() => void>();
const mutationListeners = new Set<() => void>();

function setState(patch: Partial<AppState> | ((s: AppState) => Partial<AppState>)) {
  const next = typeof patch === "function" ? patch(state) : patch;
  state = { ...state, ...next };
  listeners.forEach((l) => l());
  schedulePersist();
}

export const getState = () => state;

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Notified after every local mutation — the sync engine uses this to schedule pushes. */
export function onLocalMutation(listener: () => void) {
  mutationListeners.add(listener);
  return () => mutationListeners.delete(listener);
}

/* ---------------------------------------------------------------- persistence */

const META_KEY = "meta";
let persistTimer: number | undefined;
let dirtyCollections = new Set<CollectionName>();

function schedulePersist() {
  if (!state.ready) return;
  window.clearTimeout(persistTimer);
  persistTimer = window.setTimeout(persist, 250);
}

if (typeof window !== "undefined") {
  // Flush pending writes when the tab is hidden or closed.
  window.addEventListener("pagehide", () => {
    if (state.ready) void persist();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden" && state.ready) void persist();
  });
}

async function persist() {
  const toWrite = [...dirtyCollections];
  dirtyCollections = new Set();
  await Promise.all([
    ...toWrite.map((c) => kv.set(`col:${c}`, state.data[c])),
    kv.set(META_KEY, {
      outbox: state.outbox,
      settings: state.settings,
      session: state.session,
      sync: { lastSyncedAt: state.sync.lastSyncedAt, cursor: state.sync.cursor },
    }),
  ]);
}

function seedData(): Data {
  const demo = buildDemoData();
  return {
    ...emptyData(),
    remedies: REMEDIES,
    symptoms: SYMPTOMS,
    diseases: DISEASES,
    knowledge: KNOWLEDGE,
    ...demo,
  };
}

let hydrating: Promise<void> | null = null;

export function hydrate(): Promise<void> {
  hydrating ??= load();
  return hydrating;
}

async function load() {
  const meta = await kv.get<{ outbox: Mutation[]; settings: Settings; session: Session | null; sync: Partial<SyncState> }>(META_KEY);
  let data: Data;
  if (!meta) {
    data = seedData();
    dirtyCollections = new Set(COLLECTIONS);
  } else {
    const loaded = await Promise.all(COLLECTIONS.map((c) => kv.get<unknown[]>(`col:${c}`)));
    data = Object.fromEntries(COLLECTIONS.map((c, i) => [c, loaded[i] ?? []])) as unknown as Data;
  }
  setState({
    ready: true,
    data,
    outbox: meta?.outbox ?? [],
    settings: { ...DEFAULT_SETTINGS, ...meta?.settings, doctor: { ...DEFAULT_DOCTOR, ...meta?.settings?.doctor } },
    session: meta?.session ?? null,
    sync: { status: "idle", progress: 0, ...meta?.sync },
  });
  if (!meta) await persist();
}

export async function resetWorkspace(withDemo: boolean) {
  const session = state.session;
  const settings = state.settings;
  await kv.clear();
  const data = seedData();
  if (!withDemo) {
    for (const c of ["patients", "consultations", "prescriptions", "followUps", "attachments", "activity", "notifications"] as const) data[c] = [];
  }
  dirtyCollections = new Set(COLLECTIONS);
  setState({ data, outbox: [], session, settings, sync: { status: "idle", progress: 0 } });
}

/* ---------------------------------------------------------------- mutations */

const now = () => new Date().toISOString();

function enqueue(m: Omit<Mutation, "id" | "at">) {
  // Coalesce: only the latest change per record needs to be sent.
  const outbox = state.outbox.filter((x) => !(x.collection === m.collection && x.recordId === m.recordId));
  return [...outbox, { ...m, id: uid("mut"), at: now() }];
}

type Input<C extends CollectionName> = Omit<Collections[C], "createdAt" | "updatedAt" | "id"> & { id?: string; createdAt?: string };

export function upsert<C extends CollectionName>(collection: C, input: Input<C>): Collections[C] {
  const list = state.data[collection] as Collections[C][];
  const existing = input.id ? list.find((r) => r.id === input.id) : undefined;
  const record = {
    ...existing,
    ...input,
    id: input.id ?? uid(collection.slice(0, 3)),
    createdAt: existing?.createdAt ?? input.createdAt ?? now(),
    updatedAt: now(),
  } as Collections[C];
  const next = existing ? list.map((r) => (r.id === record.id ? record : r)) : [record, ...list];
  dirtyCollections.add(collection);
  setState((s) => ({
    data: { ...s.data, [collection]: next },
    outbox: collection === "notifications" ? s.outbox : enqueue({ collection, op: "upsert", recordId: record.id, record }),
  }));
  mutationListeners.forEach((l) => l());
  return record;
}

export function remove(collection: CollectionName, id: string) {
  const list = state.data[collection] as { id: string; deleted?: boolean; updatedAt: string }[];
  const target = list.find((r) => r.id === id);
  if (!target) return;
  const record = { ...target, deleted: true, updatedAt: now() };
  dirtyCollections.add(collection);
  setState((s) => ({
    data: { ...s.data, [collection]: list.map((r) => (r.id === id ? record : r)) },
    outbox: enqueue({ collection, op: "delete", recordId: id, record: record as never }),
  }));
  mutationListeners.forEach((l) => l());
}

export function logActivity(type: ActivityType, title: string, description?: string, ref?: Activity["ref"]) {
  upsert("activity", { type, title, description, ref });
}

/** Merge server changes using last-write-wins on updatedAt; never overwrite a record with a pending local change. */
export function applyRemote(changes: { collection: CollectionName; record: { id: string; updatedAt: string } }[]) {
  if (!changes.length) return;
  const pending = new Set(state.outbox.map((m) => `${m.collection}:${m.recordId}`));
  const data = { ...state.data };
  for (const { collection, record } of changes) {
    if (!COLLECTIONS.includes(collection) || pending.has(`${collection}:${record.id}`)) continue;
    const list = data[collection] as unknown as { id: string; updatedAt: string }[];
    const idx = list.findIndex((r) => r.id === record.id);
    if (idx === -1) data[collection] = [record, ...list] as never;
    else if (list[idx]!.updatedAt < record.updatedAt) data[collection] = list.map((r, i) => (i === idx ? record : r)) as never;
    dirtyCollections.add(collection);
  }
  setState({ data });
}

export function acknowledge(ids: string[]) {
  const done = new Set(ids);
  setState((s) => ({ outbox: s.outbox.filter((m) => !done.has(m.id)) }));
}

export const setSync = (patch: Partial<SyncState>) => setState((s) => ({ sync: { ...s.sync, ...patch } }));
export const setOnline = (online: boolean) => setState({ online });
export const setSession = (session: Session | null) => {
  setState({ session });
  window.clearTimeout(persistTimer);
  void persist();
};
export const updateSettings = (patch: Partial<Settings>) => setState((s) => ({ settings: { ...s.settings, ...patch } }));

/* ---------------------------------------------------------------- hooks */

export function useAppState<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state));
}

/** Live, non-deleted records of a collection. */
export function useCollection<C extends CollectionName>(collection: C): Collections[C][] {
  const list = useAppState((s) => s.data[collection]);
  return useMemo(() => list.filter((r) => !r.deleted), [list]);
}

export function useRecord<C extends CollectionName>(collection: C, id: string | undefined): Collections[C] | undefined {
  const list = useCollection(collection);
  return useMemo(() => (id ? list.find((r) => r.id === id) : undefined), [list, id]);
}

/** O(1) lookup map, memoised per collection snapshot. */
export function useLookup<C extends CollectionName>(collection: C): Map<string, Collections[C]> {
  const list = useCollection(collection);
  return useMemo(() => new Map(list.map((r) => [r.id, r])), [list]);
}
