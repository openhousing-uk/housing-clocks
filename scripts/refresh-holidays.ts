// pnpm holidays:refresh: updates the bundled England and Wales bank holidays
// from GOV.UK and shows what changed. Review the difference, then commit it.
import { existsSync, writeFileSync } from "node:fs";
import { GOV_UK_FEED, HOLIDAYS_FILE, readHolidays, type BankHolidayData } from "./lib/holidays.js";

type Feed = Record<string, { division: string; events: { title: string; date: string }[] }>;

const res = await fetch(GOV_UK_FEED, { headers: { accept: "application/json" } });
if (!res.ok) {
  console.error(`Couldn't fetch ${GOV_UK_FEED}: HTTP ${res.status}`);
  process.exit(1);
}
const feed = (await res.json()) as Feed;
const events = feed["england-and-wales"]?.events;
if (!events?.length) {
  console.error("The GOV.UK feed has no England and Wales bank holidays. Nothing changed.");
  process.exit(1);
}

const old = existsSync(HOLIDAYS_FILE) ? readHolidays().holidays : [];
const next: BankHolidayData = {
  about: "England and Wales bank holidays, bundled so the engine works offline. Refresh with pnpm holidays:refresh.",
  source: GOV_UK_FEED,
  division: "england-and-wales",
  refreshed: new Date().toISOString().slice(0, 10),
  holidays: events.map((e) => ({ date: e.date, title: e.title })).sort((a, b) => a.date.localeCompare(b.date)),
};

const key = (h: { date: string }) => h.date;
const before = new Set(old.map(key));
const after = new Set(next.holidays.map(key));
const added = next.holidays.filter((h) => !before.has(key(h)));
const removed = old.filter((h) => !after.has(key(h)));

writeFileSync(HOLIDAYS_FILE, `${JSON.stringify(next, null, 2)}\n`);
console.log(`Bank holidays: ${next.holidays.length}, from ${next.holidays[0]!.date} to ${next.holidays.at(-1)!.date}.`);
if (!added.length && !removed.length) console.log("No change to the dates.");
for (const h of added) console.log(`  + ${h.date}  ${h.title}`);
for (const h of removed) console.log(`  - ${h.date}  ${h.title}`);
if (removed.length) console.log("\nSome dates were removed. Check why before you commit: a moved bank holiday changes deadlines.");
