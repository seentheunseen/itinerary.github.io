// Date, money and id helpers, ported from the old app with the same output.
import type { TripMeta } from "./types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Parses a yyyy-mm-dd string as a local date (not UTC). */
export function parseISODate(iso: string): Date {
  return new Date(iso + "T00:00:00");
}

/** Local yyyy-mm-dd (never toISOString, which shifts to UTC). */
export function toISODate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function uid(): string {
  return Math.random().toString(36).slice(2);
}

/** Firebase returns arrays as arrays or as index-keyed objects. */
export function toArr<T>(v: unknown): T[] {
  if (!v) return [];
  return Object.values(v as Record<string, T>);
}

/** "2025-07-24" → "Jul 24 (Thu)". Text that is already a display date is returned as-is. */
export function isoToDisplayDate(iso: string): string {
  if (!iso) return "";
  if (/[a-zA-Z]/.test(iso)) return iso;
  const d = parseISODate(iso);
  return `${MONTHS[d.getMonth()]} ${d.getDate()} (${WEEKDAYS[d.getDay()]})`;
}

/** Long form used when a new trip seeds its days: "July 24 (Thu)". */
export function longDisplayDate(d: Date): string {
  return `${MONTHS_LONG[d.getMonth()]} ${d.getDate()} (${WEEKDAYS[d.getDay()]})`;
}

/** The date after the last day, for the Add day form. */
export function suggestNextDate(meta: TripMeta, dayCount: number): string {
  if (!meta.startDate) return "";
  const d = parseISODate(meta.startDate);
  d.setDate(d.getDate() + dayCount);
  return toISODate(d);
}

export function formatDateRange(start?: string, end?: string): string {
  if (!start) return "";
  const s = parseISODate(start);
  const e = end ? parseISODate(end) : null;
  if (e && s.getFullYear() !== e.getFullYear()) {
    return `${MONTHS[s.getMonth()]} ${s.getDate()}, ${s.getFullYear()} – ${MONTHS[e.getMonth()]} ${e.getDate()}, ${e.getFullYear()}`;
  }
  if (!e || s.getMonth() === e.getMonth()) {
    const same = !e || e.getDate() === s.getDate();
    return `${MONTHS[s.getMonth()]} ${s.getDate()}${same ? "" : "–" + e!.getDate()}, ${s.getFullYear()}`;
  }
  return `${MONTHS[s.getMonth()]} ${s.getDate()} – ${MONTHS[e.getMonth()]} ${e.getDate()}, ${s.getFullYear()}`;
}

/** "Jul 24–28, 2025 · 5 days" */
export function formatTripDates(meta: TripMeta, dayCount: number): string {
  const range = formatDateRange(meta.startDate, meta.endDate);
  if (!range) return "";
  const count = dayCount || meta.daysCount;
  return range + (count ? ` · ${count} ${count === 1 ? "day" : "days"}` : "");
}

export type TripPhase = "upcoming" | "live" | "past";

function today(): Date {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}

/** Same rules as the old landing page's deriveStatus. */
export function tripPhase(meta: TripMeta): TripPhase {
  if (!meta.startDate) return meta.status === "past" ? "past" : "upcoming";
  const t = today();
  const start = parseISODate(meta.startDate);
  const end = meta.endDate ? parseISODate(meta.endDate) : start;
  if (t > end) return "past";
  if (t >= start) return "live";
  return "upcoming";
}

/** Countdown text for the header, or "" once the trip has ended. */
export function countdown(meta: TripMeta): string {
  if (!meta.startDate) return "";
  const phase = tripPhase(meta);
  if (phase === "past") return "";
  if (phase === "live") return "Trip is live";
  const days = Math.round((parseISODate(meta.startDate).getTime() - today().getTime()) / 86_400_000);
  return `${days} ${days === 1 ? "day" : "days"} to go`;
}

/** Index (0-based) of today's day in the trip, or -1 outside the trip. */
export function todayDayIndex(meta: TripMeta, dayCount: number): number {
  if (!meta.startDate) return -1;
  const diff = Math.round((today().getTime() - parseISODate(meta.startDate).getTime()) / 86_400_000);
  return diff >= 0 && diff < dayCount ? diff : -1;
}

/** ₱ amounts, same as the old app's "₱" + toLocaleString(). */
export function peso(n: number): string {
  return "₱" + n.toLocaleString();
}

export function num(v: unknown): number {
  const n = +(v as number);
  return Number.isFinite(n) ? n : 0;
}

/** "July 24 (Thu)" → "Jul 24"; anything else is returned as-is. */
export function shortDate(date: string): string {
  const m = date.match(/^([A-Za-z]{3})[a-z]*\s+(\d{1,2})/);
  return m ? `${m[1]} ${m[2]}` : date;
}

/** "MNL → KIX" (or "MNL - KIX", "MNL to KIX") → ["MNL", "KIX"], else null. */
export function parseRoute(route?: string): [string, string] | null {
  if (!route) return null;
  const parts = route.split(/\s*(?:→|->|–|—|\s-\s|\sto\s)\s*/i).map((p) => p.trim()).filter(Boolean);
  return parts.length === 2 && parts.every((p) => p.length <= 5) ? [parts[0], parts[1]] : null;
}

/** Whole days from today to the trip's start (0 on the day), or null without a start date. */
export function daysUntil(meta: TripMeta): number | null {
  if (!meta.startDate) return null;
  return Math.round((parseISODate(meta.startDate).getTime() - today().getTime()) / 86_400_000);
}
