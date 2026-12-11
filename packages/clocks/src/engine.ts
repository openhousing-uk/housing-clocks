import { ruleVersion, type ClockRule, type Duration } from "@openhousing/legal-rules";
import type { WorkingCalendar } from "./calendar.js";
import { addDays, endOfLondonDay, londonDate } from "./time.js";

const MS_PER_HOUR = 3600_000;

/** The London date a period's day 1 falls on (before skipping non-working days). */
export function firstDay(startedAt: Date, startsNextDay: boolean): string {
  const base = londonDate(startedAt);
  return startsNextDay ? addDays(base, 1) : base;
}

/** The end of a period of `duration` that starts at `startedAt`. */
export function endOfPeriod(duration: Duration, startsNextDay: boolean, startedAt: Date, calendar: WorkingCalendar): Date {
  const { unit, value } = duration;
  if (unit === "hours") return new Date(startedAt.getTime() + value * MS_PER_HOUR);
  const first = firstDay(startedAt, startsNextDay);
  if (unit === "working_days") return endOfLondonDay(calendar.nthWorkingDay(first, value));
  const days = unit === "weeks" ? value * 7 : value;
  return endOfLondonDay(addDays(first, days - 1));
}

/**
 * When an obligation is due, from when the clock started. Hours count straight
 * through. Day-based periods end at the last moment of their last London day.
 */
export function computeDue(rule: ClockRule, startedAt: Date, calendar: WorkingCalendar): Date {
  return endOfPeriod(rule.duration, rule.startsNextDay, startedAt, calendar);
}

/**
 * The latest due date with the most extra time normally allowed, counted from
 * the original due date. Null when no extension is allowed, or when the source
 * sets no usual limit.
 */
export function usualExtendedDue(rule: ClockRule, dueAt: Date, calendar: WorkingCalendar): Date | null {
  const limit = rule.extension.allowed ? rule.extension.usualLimit : null;
  if (!limit) return null;
  return endOfPeriod(limit, limit.unit !== "hours", dueAt, calendar);
}

export type ClockSnapshot = {
  ruleId: string;
  /** The rule version pinned when the clock started (1 for clocks from before versions). */
  ruleVersion?: number;
  startedAt: Date;
  dueAt: Date;
  extendedTo: Date | null;
  status: "running" | "paused" | "met" | "breached" | "stopped";
  warned?: number[];
};

export type ClockState = "on_track" | "at_risk" | "breached" | "met" | "stopped";
/** Display only: the share of the period after which a clock shows as at risk. */
const AT_RISK = 0.8;

/** The rule version a clock runs under. */
export function ruleOf(c: Pick<ClockSnapshot, "ruleId" | "ruleVersion">): ClockRule {
  return ruleVersion(c.ruleId, c.ruleVersion ?? 1);
}

export function effectiveDue(c: ClockSnapshot): Date {
  return c.extendedTo ?? c.dueAt;
}

/** Fraction of the period used, by wall-clock time. */
export function elapsedFraction(c: ClockSnapshot, now: Date): number {
  const total = effectiveDue(c).getTime() - c.startedAt.getTime();
  return total <= 0 ? 1 : (now.getTime() - c.startedAt.getTime()) / total;
}

/** Display state: on track, at risk (80% elapsed), breached, met or stopped. */
export function clockState(c: ClockSnapshot, now: Date): ClockState {
  if (c.status === "met") return "met";
  if (c.status === "stopped") return "stopped";
  if (c.status === "breached" || now.getTime() > effectiveDue(c).getTime()) return "breached";
  return elapsedFraction(c, now) >= AT_RISK ? "at_risk" : "on_track";
}

/** Warning thresholds reached but not yet announced. */
export function warningsDue(c: ClockSnapshot, now: Date): number[] {
  if (c.status !== "running") return [];
  const f = elapsedFraction(c, now);
  return ruleOf(c).warnAt.filter((t) => f >= t && !(c.warned ?? []).includes(t));
}

export function isBreachDue(c: ClockSnapshot, now: Date): boolean {
  return c.status === "running" && now.getTime() > effectiveDue(c).getTime();
}

const dayFmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", weekday: "short", day: "numeric", month: "short" });
const timeFmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/London", hour: "numeric", minute: "2-digit" });

function hm(ms: number): string {
  const mins = Math.max(0, Math.round(ms / 60_000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h} h ${m} m` : `${m} m`;
}

export type ClockText = {
  /** "Thu 22 Oct" or "Fri 9:40" for hour-based rules. */
  due: string;
  /** "4 working days left", "2 h 10 m left", "due today", "2 hours over", "met Tue 13 Oct". */
  remaining: string;
};

/** Plain words for a clock, in the voice of the Frontdoor designs. */
export function describeClock(c: ClockSnapshot & { metAt?: Date | null }, now: Date, calendar: WorkingCalendar): ClockText {
  const rule = ruleOf(c);
  const due = effectiveDue(c);
  const dueText = rule.duration.unit === "hours" ? `${dayFmt.format(due).split(" ")[0]} ${timeFmt.format(due)}` : dayFmt.format(due);
  if (c.status === "met") return { due: dueText, remaining: c.metAt ? `met ${dayFmt.format(c.metAt)}` : "met" };
  if (c.status === "stopped") return { due: dueText, remaining: "stopped" };
  const msLeft = due.getTime() - now.getTime();
  if (msLeft < 0) {
    const over = -msLeft;
    if (over < 48 * MS_PER_HOUR) {
      const hours = Math.max(1, Math.round(over / MS_PER_HOUR));
      return { due: dueText, remaining: `${hours} ${hours === 1 ? "hour" : "hours"} over` };
    }
    const days = calendar.workingDaysBetween(londonDate(due), londonDate(now));
    return { due: dueText, remaining: `${days} working ${days === 1 ? "day" : "days"} over` };
  }
  if (rule.duration.unit === "hours" || msLeft < 24 * MS_PER_HOUR) return { due: dueText, remaining: `${hm(msLeft)} left` };
  const days = calendar.workingDaysBetween(londonDate(now), londonDate(due));
  if (days === 0) return { due: dueText, remaining: "due today" };
  return { due: dueText, remaining: `${days} working ${days === 1 ? "day" : "days"} left` };
}
