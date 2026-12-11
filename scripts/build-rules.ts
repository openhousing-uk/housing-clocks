// pnpm rules:build: checks rules/*.yaml and compiles them into
// packages/legal-rules/data/rules.json. With --check, fails if that file is
// out of date instead of writing it (CI uses this).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { relative } from "node:path";
import { COMPILED_RULES, ROOT, compiledJson, loadRulePacks } from "./lib/packs.js";

const check = process.argv.includes("--check");
const { data, problems } = loadRulePacks();
if (problems.length) {
  console.error(`The rule packs have ${problems.length} problem(s):\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  process.exit(1);
}

const json = compiledJson(data);
const where = relative(ROOT, COMPILED_RULES);
const current = existsSync(COMPILED_RULES) ? readFileSync(COMPILED_RULES, "utf8") : "";
if (check) {
  if (current !== json) {
    console.error(`${where} is out of date with rules/*.yaml. Run pnpm rules:build and commit the result.`);
    process.exit(1);
  }
  console.log(`${where} is up to date (${data.rules.length} rule versions).`);
} else {
  writeFileSync(COMPILED_RULES, json);
  console.log(`Wrote ${where}: ${data.rules.length} rule versions in ${data.families.length} families, ${data.hazard_categories.length} hazard categories.`);
}
