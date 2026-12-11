// pnpm validate: checks every rule pack, the hazard categories and every golden
// test file against their JSON Schemas and against each other, and checks the
// compiled rules.json is up to date. It also checks the compiled rules and the
// bundled bank holidays against the schemas for the files published under /v1/.
import { existsSync, readFileSync } from "node:fs";
import { readHolidays } from "./lib/holidays.js";
import { COMPILED_RULES, checkPublishedFormats, compiledJson, loadGoldenTests, loadRulePacks } from "./lib/packs.js";

const { data, problems } = loadRulePacks();
const golden = loadGoldenTests(data);
problems.push(...golden.problems, ...checkPublishedFormats(data, readHolidays()));
if (!existsSync(COMPILED_RULES) || readFileSync(COMPILED_RULES, "utf8") !== compiledJson(data)) {
  problems.push("packages/legal-rules/data/rules.json is out of date with rules/*.yaml. Run pnpm rules:build.");
}

if (problems.length) {
  console.error(`Found ${problems.length} problem(s):\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  process.exit(1);
}
const cases = golden.files.reduce((n, f) => n + f.doc.cases.length, 0);
console.log(`All valid: ${data.rules.length} rule versions, ${data.hazard_categories.length} hazard categories, ${cases} golden test cases in ${golden.files.length} files.`);
