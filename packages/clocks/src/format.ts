// Plain-English dates and times in London, GOV.UK style:
// "Thursday 24 December 2026", "4:55pm".
import { londonDate, londonOffsetMinutes, weekday } from "./time.js";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const parts = (date: string) => {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return { y, m, d };
};

/** "Thursday 24 December 2026" for a YYYY-MM-DD date. */
export function longDate(date: string): string {
  const { y, m, d } = parts(date);
  return `${DAYS[weekday(date)]} ${d} ${MONTHS[m - 1]} ${y}`;
}

/** "24 December" for a YYYY-MM-DD date. */
export function dayMonth(date: string): string {
  const { m, d } = parts(date);
  return `${d} ${MONTHS[m - 1]}`;
}

/** "4:55pm", "12 midnight" or "12 noon", in London time. */
export function londonTime(instant: Date): string {
  const local = new Date(instant.getTime() + londonOffsetMinutes(instant) * 60_000);
  const h = local.getUTCHours();
  const m = local.getUTCMinutes();
  if (m === 0 && h === 0) return "12 midnight";
  if (m === 0 && h === 12) return "12 noon";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")}${h < 12 ? "am" : "pm"}`;
}

/** "Thursday 24 December 2026 at 4:55pm", in London time. */
export function longDateTime(instant: Date): string {
  return `${longDate(londonDate(instant))} at ${londonTime(instant)}`;
}

/** "25 and 28 December", "31 December 2026 and 1 January 2027": a short list of dates in order. */
export function listDates(dates: string[]): string {
  if (!dates.length) return "";
  const years = new Set(dates.map((d) => parts(d).y));
  const groups: { label: string; days: number[] }[] = [];
  for (const date of dates) {
    const { y, m, d } = parts(date);
    const label = years.size > 1 ? `${MONTHS[m - 1]} ${y}` : MONTHS[m - 1]!;
    const last = groups.at(-1);
    if (last?.label === label) last.days.push(d);
    else groups.push({ label, days: [d] });
  }
  return joinWords(groups.map((g) => `${joinWords(g.days.map(String))} ${g.label}`));
}

/** "a", "a and b", "a, b and c" */
export function joinWords(items: string[]): string {
  if (items.length <= 1) return items[0] ?? "";
  return `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

export const capitalise = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
