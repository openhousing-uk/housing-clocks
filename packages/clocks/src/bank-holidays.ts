// A bundled copy of the GOV.UK England and Wales bank holidays, so the engine
// works offline. The data lives in data/bank-holidays.json: refresh it with
// `pnpm holidays:refresh`. Callers can pass a newer list to WorkingCalendar.
import data from "../data/bank-holidays.json" with { type: "json" };

export type BankHoliday = { date: string; title: string };

export const BUNDLED_BANK_HOLIDAY_LIST: readonly BankHoliday[] = (data as { holidays: BankHoliday[] }).holidays.map((h) => ({ ...h }));

/** The bundled dates, YYYY-MM-DD. */
export const BUNDLED_BANK_HOLIDAYS: readonly string[] = BUNDLED_BANK_HOLIDAY_LIST.map((h) => h.date);

/** When the bundled list was last refreshed from GOV.UK. */
export const BUNDLED_BANK_HOLIDAYS_REFRESHED: string = (data as { refreshed: string }).refreshed;
