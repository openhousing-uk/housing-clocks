// pnpm holidays:check: fails if the bundled bank holidays run out within 12
// months of today, because deadlines after the last known year would then
// count bank holidays as working days.
import { readHolidays } from "./lib/holidays.js";

const { holidays, refreshed } = readHolidays();
const last = holidays.at(-1)?.date ?? "";
const today = new Date();
const limit = new Date(Date.UTC(today.getUTCFullYear() + 1, today.getUTCMonth(), today.getUTCDate())).toISOString().slice(0, 10);

if (last < limit) {
  console.error(
    `The bundled bank holidays end on ${last}, which is within 12 months of today.\n` +
      "Run pnpm holidays:refresh to update them from GOV.UK, check the difference it shows, and commit it.\n" +
      "If GOV.UK hasn't published the next year yet, wait until it has.",
  );
  process.exit(1);
}
console.log(`Bank holidays run to ${last} (refreshed ${refreshed}). That's more than 12 months away.`);
