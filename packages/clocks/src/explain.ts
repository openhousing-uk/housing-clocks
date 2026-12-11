// explainDue: how a deadline was worked out, step by step, in plain words.
import type { ClockRule } from "@openhousing/legal-rules";
import type { WorkingCalendar } from "./calendar.js";
import { computeDue, firstDay } from "./engine.js";
import { capitalise, dayMonth, joinWords, listDates, londonTime, longDate, longDateTime } from "./format.js";
import { addDays, londonDate, londonOffsetMinutes, weekday } from "./time.js";

export type Explanation = {
  /** The deadline: the same instant computeDue gives. */
  due: Date;
  /** The steps, in order, each a sentence. */
  steps: string[];
};

const isWeekend = (date: string) => weekday(date) === 0 || weekday(date) === 6;

function daysFrom(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}

/** "25 and 28 December are bank holidays, and 26 and 27 December are a weekend" */
function whyNotWorking(days: string[], calendar: WorkingCalendar): string {
  const holidays = days.filter((d) => calendar.isBankHoliday(d));
  const weekend = days.filter((d) => !calendar.isBankHoliday(d) && isWeekend(d));
  const parts: string[] = [];
  if (holidays.length) parts.push(`${listDates(holidays)} ${holidays.length === 1 ? "is a bank holiday" : "are bank holidays"}`);
  if (weekend.length) parts.push(`${listDates(weekend)} ${weekend.length === 1 ? "is a weekend day" : "are a weekend"}`);
  return joinWords(parts);
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/**
 * The steps that lead from the start of a clock to its deadline, for people to
 * check. For example: "The landlord became aware of the hazard on Thursday 24
 * December 2026 at 4:55pm." then "The period starts on the next working day,
 * Tuesday 29 December 2026, because 25 and 28 December are bank holidays, and
 * 26 and 27 December are a weekend." and so on.
 */
export function explainDue(rule: ClockRule, startedAt: Date, calendar: WorkingCalendar): Explanation {
  const due = computeDue(rule, startedAt, calendar);
  const steps = [`${capitalise(rule.starts.event)} on ${longDateTime(startedAt)}.`];
  const { unit, value } = rule.duration;

  if (unit === "hours") {
    steps.push(`The time limit is ${plural(value, "hour", "hours")}, counted straight through, including nights, weekends and bank holidays.`);
    const shift = londonOffsetMinutes(due) - londonOffsetMinutes(startedAt);
    if (shift !== 0) {
      const sameClock = new Date(due.getTime() - shift * 60_000);
      steps.push(
        `The clocks go ${shift < 0 ? "back" : "forward"} an hour in between, so in London time it ends at ${londonTime(due)}, not ${londonTime(sameClock)}.`,
      );
    }
    steps.push(`So it’s due by ${longDateTime(due)}.`);
    return { due, steps };
  }

  const dueDay = londonDate(due);
  const nominalFirst = firstDay(startedAt, rule.startsNextDay);
  const dayWord = rule.startsNextDay ? "the next day" : "the same day";

  if (unit === "working_days") {
    const first = calendar.nthWorkingDay(nominalFirst, 1);
    if (first === nominalFirst) {
      steps.push(`The period starts ${dayWord}, ${longDate(first)}.`);
    } else {
      const skipped = daysFrom(nominalFirst, addDays(first, -1));
      steps.push(`The period starts on the next working day, ${longDate(first)}, because ${whyNotWorking(skipped, calendar)}.`);
    }
    const within = daysFrom(first, dueDay).filter((d) => !calendar.isWorkingDay(d));
    const holidays = within.filter((d) => calendar.isBankHoliday(d));
    let leftOut = "";
    if (holidays.length) leftOut = ` This leaves out weekends and the ${holidays.length === 1 ? "bank holiday" : "bank holidays"} on ${joinWords(holidays.map(dayMonth))}.`;
    else if (within.length) leftOut = " This leaves out weekends.";
    steps.push(`${plural(value, "working day", "working days")}, counting ${longDate(first)} as day 1, ends on ${longDate(dueDay)}.${leftOut}`);
  } else {
    steps.push(`The period starts ${dayWord}, ${longDate(nominalFirst)}.`);
    const length = unit === "weeks" ? `${plural(value, "week", "weeks")} (${value * 7} days)` : plural(value, "calendar day", "calendar days");
    const lastDay = calendar.isBankHoliday(dueDay) || isWeekend(dueDay)
      ? ` That’s a ${calendar.isBankHoliday(dueDay) ? "bank holiday" : "weekend"}, but this rule counts every day, so the deadline doesn’t move.`
      : "";
    steps.push(`${length}, counting ${longDate(nominalFirst)} as day 1 and including weekends and bank holidays, ends on ${longDate(dueDay)}.${lastDay}`);
  }
  steps.push(`So it’s due by the end of ${longDate(dueDay)} (11:59pm London time).`);
  return { due, steps };
}
