import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./packs.js";

export const HOLIDAYS_FILE = join(ROOT, "packages/clocks/data/bank-holidays.json");
export const GOV_UK_FEED = "https://www.gov.uk/bank-holidays.json";

export type BankHolidayData = {
  about: string;
  source: string;
  division: "england-and-wales";
  /** The date the list was last refreshed from GOV.UK. */
  refreshed: string;
  holidays: { date: string; title: string }[];
};

export const readHolidays = (): BankHolidayData => JSON.parse(readFileSync(HOLIDAYS_FILE, "utf8")) as BankHolidayData;
