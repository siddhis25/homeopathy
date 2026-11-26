/** Minimal promise-based IndexedDB key-value store (no dependency). Falls back to memory if IDB is unavailable. */
const DB_NAME = "homeoguide";
const STORE = "kv";

let dbPromise: Promise<IDBDatabase | null> | null = null;
const memory = new Map<string, unknown>();

function open(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    let req: IDBOpenDBRequest;
    try {
      if (typeof indexedDB === "undefined") return resolve(null);
      req = indexedDB.open(DB_NAME, 1); // can throw where site data is blocked
    } catch {
      return resolve(null);
    }
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
  return dbPromise;
}

function tx<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T | undefined> {
  return open().then(
    (db) =>
      new Promise((resolve, reject) => {
        if (!db) return resolve(undefined);
        const t = db.transaction(STORE, mode);
        const req = fn(t.objectStore(STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );
}

export const kv = {
  async get<T>(key: string): Promise<T | undefined> {
    const db = await open();
    if (!db) return memory.get(key) as T | undefined;
    return tx<T>("readonly", (s) => s.get(key) as IDBRequest<T>);
  },
  async set(key: string, value: unknown): Promise<void> {
    const db = await open();
    if (!db) {
      memory.set(key, value);
      return;
    }
    await tx("readwrite", (s) => s.put(value, key));
  },
  async clear(): Promise<void> {
    memory.clear();
    await tx("readwrite", (s) => s.clear());
  },
};
