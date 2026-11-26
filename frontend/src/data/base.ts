import type { BaseRecord } from "@/domain/types";

/** Reference data shares a fixed epoch so it never appears as "recently edited". */
export const SEED_EPOCH = "2026-01-01T00:00:00.000Z";

export const base = (id: string): BaseRecord => ({ id, createdAt: SEED_EPOCH, updatedAt: SEED_EPOCH });
