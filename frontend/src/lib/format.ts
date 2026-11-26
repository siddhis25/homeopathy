const dateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" });
const shortDateFmt = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });
const timeFmt = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit" });
const longDateFmt = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

export const formatDate = (iso: string | number | Date) => dateFmt.format(new Date(iso));
export const formatShortDate = (iso: string | number | Date) => shortDateFmt.format(new Date(iso));
export const formatTime = (iso: string | number | Date) => timeFmt.format(new Date(iso));
export const formatLongDate = (iso: string | number | Date) => longDateFmt.format(new Date(iso));
export const formatDateTime = (iso: string | number | Date) => `${formatDate(iso)}, ${formatTime(iso)}`;

export function formatRelative(iso: string | number | Date, now = Date.now()): string {
  const diff = new Date(iso).getTime() - now;
  const abs = Math.abs(diff);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31_536_000_000],
    ["month", 2_592_000_000],
    ["week", 604_800_000],
    ["day", 86_400_000],
    ["hour", 3_600_000],
    ["minute", 60_000],
  ];
  for (const [unit, ms] of units) {
    if (abs >= ms) return rtf.format(Math.round(diff / ms), unit);
  }
  return "just now";
}

export function ageFrom(dob: string, now = new Date()): number {
  const d = new Date(dob);
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
}

export const toISODate = (d: Date) => {
  const tz = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 10);
};

export const addDays = (d: Date, days: number) => {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
};

export const isSameDay = (a: string | Date, b: string | Date) => toISODate(new Date(a)) === toISODate(new Date(b));

export const pluralize = (n: number, word: string, plural = `${word}s`) => `${n} ${n === 1 ? word : plural}`;
