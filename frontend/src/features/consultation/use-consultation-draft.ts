import { useCallback, useEffect, useRef, useState } from "react";
import type { Consultation } from "@/domain/types";
import { getState, upsert } from "@/store/store";

/**
 * Local editing state for a consultation with debounced autosave to the offline store.
 * Typing stays instant; the store (and therefore the sync outbox) is written at most every 500ms.
 */
export function useConsultationDraft(id: string) {
  const [draft, setDraft] = useState<Consultation | undefined>(() => getState().data.consultations.find((c) => c.id === id));
  const [savedAt, setSavedAt] = useState<number>();
  const timer = useRef<number>();
  const latest = useRef(draft);

  useEffect(() => {
    const found = getState().data.consultations.find((c) => c.id === id);
    setDraft(found);
    latest.current = found;
  }, [id]);

  const flush = useCallback(() => {
    window.clearTimeout(timer.current);
    if (latest.current) {
      upsert("consultations", latest.current);
      setSavedAt(Date.now());
    }
  }, []);

  useEffect(() => () => flush(), [flush]);

  const update = useCallback((patch: Partial<Consultation> | ((c: Consultation) => Partial<Consultation>)) => {
    setDraft((cur) => {
      if (!cur) return cur;
      const next = { ...cur, ...(typeof patch === "function" ? patch(cur) : patch) };
      latest.current = next;
      return next;
    });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      if (latest.current) {
        upsert("consultations", latest.current);
        setSavedAt(Date.now());
      }
    }, 500);
  }, []);

  return { draft, update, flush, savedAt };
}
