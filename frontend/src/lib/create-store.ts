import { useSyncExternalStore } from "react";

/** Tiny external store for UI state (zustand-style, no dependency). */
export function createStore<T extends object>(initial: T) {
  let state = initial;
  const listeners = new Set<() => void>();
  const get = () => state;
  const set = (patch: Partial<T> | ((s: T) => Partial<T>)) => {
    state = { ...state, ...(typeof patch === "function" ? patch(state) : patch) };
    listeners.forEach((l) => l());
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  };
  function use<U>(selector: (s: T) => U): U {
    return useSyncExternalStore(subscribe, () => selector(state));
  }
  return { get, set, subscribe, use };
}
