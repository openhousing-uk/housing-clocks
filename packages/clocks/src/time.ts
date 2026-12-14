// Europe/London calendar arithmetic. Calculations happen in London time and
// results are absolute instants (stored in UTC).
const TZ = "Europe/London";

const parts = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});

function londonFields(d: Date) {
  const f = Object.fromEntries(parts.formatToParts(d).map((p) => [p.type, p.value]));
  return { y: +f.year!, m: +f.month!, d: +f.day!, h: +f.hour!, mi: +f.minute!, s: +f.second! };
}

/** Minutes London is ahead of UTC at this instant (0 or 60). */
export function londonOffsetMinutes(d: Date): number {
  const f = londonFields(d);
  const asUtc = Date.UTC(f.y, f.m - 1, f.d, f.h, f.mi, f.s);
  return Math.round((asUtc - Math.floor(d.getTime() / 1000) * 1000) / 60_000);
}

/** The London calendar date of an instant, as YYYY-MM-DD. */
export function londonDate(d: Date): string {
  const f = londonFields(d);
  return `${f.y}-${String(f.m).padStart(2, "0")}-${String(f.d).padStart(2, "0")}`;
}

/** Adds calendar days to a YYYY-MM-DD date. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** 0 = Sunday ... 6 = Saturday. */
export function weekday(date: string): number {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** The instant London midnight starts on this date, whatever the offset. */
export function londonMidnight(date: string): Date {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const guess = Date.UTC(y, m - 1, d);
  let t = guess - londonOffsetMinutes(new Date(guess)) * 60_000;
  t = guess - londonOffsetMinutes(new Date(t)) * 60_000;
  return new Date(t);
}

/** The last instant of this London date. */
export function endOfLondonDay(date: string): Date {
  return new Date(londonMidnight(addDays(date, 1)).getTime() - 1);
}

/**
 * The instant a London date and time ("2026-12-24", "16:55") names. When the
 * clocks go back and the time happens twice, this is the first (BST) one. When
 * the clocks go forward and the time doesn't exist, it's read as GMT, so
 * 1:30am becomes 2:30am BST.
 */
export function londonInstant(date: string, time: string): Date {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const [h, mi] = time.split(":").map(Number) as [number, number];
  const asUtc = Date.UTC(y, m - 1, d, h, mi);
  const bst = asUtc - 60 * 60_000;
  if (londonOffsetMinutes(new Date(bst)) === 60) return new Date(bst);
  return new Date(asUtc);
}

/**
 * Every instant a London date and time ("2026-10-25", "01:30") names, earliest
 * first. Usually one. Two when the clocks go back and the time happens twice
 * (BST, then GMT). None when the clocks go forward and the time is skipped.
 * Use it to ask which time someone meant, rather than guess as londonInstant does.
 */
export function londonInstants(date: string, time: string): Date[] {
  const [y, m, d] = date.split("-").map(Number) as [number, number, number];
  const [h, mi] = time.split(":").map(Number) as [number, number];
  const asUtc = Date.UTC(y, m - 1, d, h, mi);
  // London is UTC+1 (BST) or UTC (GMT): keep the readings London's clock agrees with.
  return [asUtc - 60 * 60_000, asUtc]
    .map((t) => new Date(t))
    .filter((t) => londonDate(t) === date && londonClock(t) === time);
}

/** "16:55": the London time of day of an instant, in 24-hour form. */
export function londonClock(d: Date): string {
  const f = londonFields(d);
  return `${String(f.h).padStart(2, "0")}:${String(f.mi).padStart(2, "0")}`;
}
