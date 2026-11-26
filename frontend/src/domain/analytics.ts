import { addDays, formatShortDate, toISODate } from "@/lib/format";
import type { Consultation, Disease, Prescription, Remedy } from "./types";

export const startOfWeek = (d: Date) => {
  const x = new Date(d);
  const day = (x.getDay() + 6) % 7; // Monday = 0
  x.setHours(0, 0, 0, 0);
  return addDays(x, -day);
};

export function weeklyCounts(consultations: Consultation[], weeks = 8, now = new Date()) {
  const thisWeek = startOfWeek(now);
  return Array.from({ length: weeks }, (_, i) => {
    const start = addDays(thisWeek, -7 * (weeks - 1 - i));
    const end = addDays(start, 7);
    const value = consultations.filter((c) => {
      const d = new Date(c.date);
      return d >= start && d < end;
    }).length;
    return { label: formatShortDate(start), value };
  });
}

export function dailyCounts(consultations: Consultation[], days = 30, now = new Date()) {
  return Array.from({ length: days }, (_, i) => {
    const day = toISODate(addDays(now, -(days - 1 - i)));
    return { label: formatShortDate(day), value: consultations.filter((c) => c.date.slice(0, 10) === day).length };
  });
}

export function diseaseDistribution(consultations: Consultation[], diseases: Map<string, Disease>, top = 6) {
  const counts = new Map<string, number>();
  for (const c of consultations) for (const id of c.diagnosisIds) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...counts.entries()]
    .map(([id, value]) => ({ label: diseases.get(id)?.name ?? id, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, top);
}

export function medicineUsage(prescriptions: Prescription[], remedies: Map<string, Remedy>, top = 6) {
  const counts = new Map<string, number>();
  for (const p of prescriptions) for (const it of p.items) counts.set(it.remedyId, (counts.get(it.remedyId) ?? 0) + 1);
  return [...counts.entries()]
    .map(([id, value]) => ({ label: remedies.get(id)?.name ?? id, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, top);
}

export const DURATION_BUCKETS = ["< 15 min", "15–20", "20–30", "30–40", "40+ min"] as const;

export function durationHistogram(consultations: Consultation[]) {
  const edges = [15, 20, 30, 40, Infinity];
  const counts = edges.map(() => 0);
  for (const c of consultations) {
    const idx = edges.findIndex((e) => c.durationMin < e);
    counts[idx] = (counts[idx] ?? 0) + 1;
  }
  return DURATION_BUCKETS.map((label, i) => ({ label, value: counts[i] ?? 0 }));
}

export function average(nums: number[]) {
  return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
}

export function percentChange(current: number, previous: number) {
  if (!previous) return current ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}
