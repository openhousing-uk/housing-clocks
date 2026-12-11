import { BUNDLED_BANK_HOLIDAY_LIST, type BankHoliday } from "./bank-holidays.js";
import { addDays, weekday } from "./time.js";

type HolidayInput = string | BankHoliday;

/**
 * Working days exclude Saturdays, Sundays and England and Wales bank holidays.
 *
 * `new WorkingCalendar()` uses the bundled bank holidays. Pass extra dates (for
 * example from a fresher copy of the GOV.UK feed) to add to them, or use
 * `WorkingCalendar.withHolidays(list)` to use only the list you give.
 */
export class WorkingCalendar {
  private readonly holidays = new Map<string, string>();

  constructor(extraHolidays: Iterable<HolidayInput> = [], options: { bundled?: boolean } = {}) {
    if (options.bundled !== false) for (const h of BUNDLED_BANK_HOLIDAY_LIST) this.holidays.set(h.date, h.title);
    for (const h of extraHolidays) {
      if (typeof h === "string") this.holidays.set(h, this.holidays.get(h) ?? "Bank holiday");
      else this.holidays.set(h.date, h.title);
    }
  }

  /** A calendar that uses only these bank holidays, not the bundled ones. */
  static withHolidays(holidays: Iterable<HolidayInput>): WorkingCalendar {
    return new WorkingCalendar(holidays, { bundled: false });
  }

  isBankHoliday(date: string): boolean {
    return this.holidays.has(date);
  }

  /** The bank holiday's name, such as "Boxing Day", or null. */
  holidayName(date: string): string | null {
    return this.holidays.get(date) ?? null;
  }

  /** The last bank holiday the calendar knows about. Deadlines after its year may be wrong. */
  get lastKnownHoliday(): string | null {
    let last: string | null = null;
    for (const d of this.holidays.keys()) if (last === null || d > last) last = d;
    return last;
  }

  isWorkingDay(date: string): boolean {
    const wd = weekday(date);
    return wd !== 0 && wd !== 6 && !this.holidays.has(date);
  }

  /** The nth working day counting from `from` inclusive (n >= 1). */
  nthWorkingDay(from: string, n: number): string {
    let date = from;
    let count = 0;
    for (;;) {
      if (this.isWorkingDay(date)) {
        count++;
        if (count === n) return date;
      }
      date = addDays(date, 1);
    }
  }

  /** Working days strictly after `from` up to and including `to`. */
  workingDaysBetween(from: string, to: string): number {
    let n = 0;
    for (let d = addDays(from, 1); d <= to; d = addDays(d, 1)) if (this.isWorkingDay(d)) n++;
    return n;
  }
}
