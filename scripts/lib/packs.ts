// Loads and checks the rule packs, hazard categories and golden tests.
// Used by `pnpm rules:build`, `pnpm validate` and the golden test runner.
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Ajv2020, type ErrorObject } from "ajv/dist/2020.js";
import { parse } from "yaml";
import type { RawRule, RawRuleData, RawSituation } from "../../packages/legal-rules/src/raw.js";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
export const RULES_DIR = join(ROOT, "rules");
export const GOLDEN_DIR = join(ROOT, "tests/golden");
export const COMPILED_RULES = join(ROOT, "packages/legal-rules/data/rules.json");
const HAZARDS_FILE = "hazard-categories.yaml";
const SITUATIONS_FILE = "situations.yaml";

export type RawPack = { family: RawRule["family"]; title: string; jurisdiction: RawRule["jurisdiction"]; rules: RawRule[] };
export type GoldenCase = {
  name: string;
  rule: string;
  trigger: string;
  hazard?: string;
  landlord?: "private_registered_providers" | "local_authorities";
  expect_version?: number;
  expect_due?: string;
  expect_not_covered?: "not_in_force" | "hazard_not_covered" | "landlord_not_covered";
  expect_extension?: { allowed: boolean; usual_latest_due?: string | null };
  why: string;
};
export type GoldenFile = { family: RawRule["family"]; cases: GoldenCase[] };

const readYaml = (path: string): unknown => parse(readFileSync(path, "utf8"));
const readJson = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));
const yamlFiles = (dir: string) => readdirSync(dir).filter((f) => f.endsWith(".yaml")).sort();

const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false });
const schema = (name: string) => readJson(join(ROOT, "schema", name)) as object;
const validators = {
  pack: ajv.compile(schema("rule-pack.schema.json")),
  hazards: ajv.compile(schema("hazard-categories.schema.json")),
  situations: ajv.compile(schema("situations.schema.json")),
  golden: ajv.compile(schema("golden-tests.schema.json")),
  // The files published under /v1/ from milestone 2. They refer to the schemas above.
  compiled: ajv.compile(schema("rules.schema.json")),
  holidays: ajv.compile(schema("bank-holidays.schema.json")),
};

/** Checks the compiled rules and the bundled bank holidays against their schemas. */
export function checkPublishedFormats(data: RawRuleData, holidays: unknown): Problems {
  const problems: Problems = [];
  if (!validators.compiled(data)) problems.push(...describeErrors("rules.json", validators.compiled.errors));
  if (!validators.holidays(holidays)) problems.push(...describeErrors("bank-holidays.json", validators.holidays.errors));
  return problems;
}

const describeErrors = (file: string, errors: ErrorObject[] | null | undefined) =>
  (errors ?? []).map((e) => `${file}: ${e.instancePath || "(top)"} ${e.message}${e.params ? ` ${JSON.stringify(e.params)}` : ""}`);

/** Every problem found, as plain sentences. Empty means all is well. */
export type Problems = string[];

/** Reads and checks every rule pack and the hazard categories. */
export function loadRulePacks(): { data: RawRuleData; problems: Problems } {
  const problems: Problems = [];
  const hazardsDoc = readYaml(join(RULES_DIR, HAZARDS_FILE));
  if (!validators.hazards(hazardsDoc)) problems.push(...describeErrors(HAZARDS_FILE, validators.hazards.errors));
  const categories = (hazardsDoc as { categories?: { id: string; label: string }[] }).categories ?? [];

  const packs: { file: string; pack: RawPack }[] = [];
  const situationsDoc = readYaml(join(RULES_DIR, SITUATIONS_FILE));
  if (!validators.situations(situationsDoc)) problems.push(...describeErrors(SITUATIONS_FILE, validators.situations.errors));
  const situations = (situationsDoc as { situations?: RawSituation[] }).situations ?? [];

  for (const file of yamlFiles(RULES_DIR).filter((f) => f !== HAZARDS_FILE && f !== SITUATIONS_FILE)) {
    const doc = readYaml(join(RULES_DIR, file));
    if (!validators.pack(doc)) problems.push(...describeErrors(file, validators.pack.errors));
    else packs.push({ file, pack: doc as RawPack });
  }
  const rules = packs.flatMap((p) => p.pack.rules);
  if (!problems.length) problems.push(...checkMeaning(packs, categories.map((c) => c.id)), ...checkSituations(situations, rules));

  const data: RawRuleData = {
    about: "Compiled from rules/*.yaml by `pnpm rules:build`. Don't edit by hand. Format: schema/rule-pack.schema.json.",
    families: packs.map(({ pack }) => ({ family: pack.family, title: pack.title, jurisdiction: pack.jurisdiction })),
    hazard_categories: categories,
    rules,
    situations,
  };
  return { data, problems };
}

/** Checks each situation points to real rules and hazards, and asks for what its rules need. */
function checkSituations(situations: RawSituation[], rules: RawRule[]): Problems {
  const problems: Problems = [];
  const seen = new Set<string>();
  for (const s of situations) {
    const at = `${SITUATIONS_FILE}: ${s.id}`;
    if (seen.has(s.id)) problems.push(`${at}: duplicate id`);
    seen.add(s.id);
    for (const id of [s.rule, ...(s.also ?? [])]) {
      const versions = rules.filter((r) => r.id === id);
      if (!versions.length) { problems.push(`${at}: unknown rule ${id}`); continue; }
      const restricted = versions.some((r) => Array.isArray(r.applies_to.hazards));
      if (restricted && !s.hazard && !s.asks?.includes("hazard")) problems.push(`${at}: ${id} covers only some hazards, so the situation must name or ask for one`);
      if (s.hazard && versions.every((r) => r.applies_to.hazards !== "all" && !r.applies_to.hazards?.includes(s.hazard!))) problems.push(`${at}: no version of ${id} covers ${s.hazard}`);
      const someLandlords = versions.some((r) => r.applies_to.landlords.length < 2);
      if (someLandlords && !s.asks?.includes("landlord")) problems.push(`${at}: ${id} covers only some landlords, so the situation must ask for the type`);
    }
    if (s.hazard && s.asks?.includes("hazard")) problems.push(`${at}: names a hazard and asks for one`);
    const family = rules.find((r) => r.id === s.rule)?.family;
    for (const id of s.also ?? []) if (rules.find((r) => r.id === id)?.family !== family) problems.push(`${at}: ${id} is in a different family`);
  }
  return problems;
}

/** Checks the schema can't express: versions, dates, links between rules. */
function checkMeaning(packs: { file: string; pack: RawPack }[], hazardIds: string[]): Problems {
  const problems: Problems = [];
  const all = packs.flatMap((p) => p.pack.rules);
  const ids = new Set(all.map((r) => r.id));
  const dupHazards = hazardIds.filter((id, i) => hazardIds.indexOf(id) !== i);
  if (dupHazards.length) problems.push(`${HAZARDS_FILE}: duplicate ids ${dupHazards.join(", ")}`);

  for (const { file, pack } of packs) {
    for (const r of pack.rules) {
      const at = `${file}: ${r.id} version ${r.version}`;
      if (r.family !== pack.family) problems.push(`${at}: family ${r.family} doesn't match the pack (${pack.family})`);
      if (r.jurisdiction !== pack.jurisdiction) problems.push(`${at}: jurisdiction doesn't match the pack`);
      if (!r.id.startsWith(`${r.family}.`)) problems.push(`${at}: id should start with "${r.family}."`);
      if (r.effective_to !== null && r.effective_to <= r.effective_from) problems.push(`${at}: effective_to must be after effective_from`);
      for (const next of r.follow_on) if (!ids.has(next)) problems.push(`${at}: follow_on names unknown rule ${next}`);
      if (r.warn_at.some((w, i) => i > 0 && w <= r.warn_at[i - 1]!)) problems.push(`${at}: warn_at must go up`);
      if (!r.extension.allowed && r.extension.usual_limit) problems.push(`${at}: usual_limit given but no extension is allowed`);
      if (r.duration.unit === "hours" && r.starts_next_day) problems.push(`${at}: an hours period can't start the next day`);
      const hazards = r.applies_to.hazards;
      if (r.family === "awaab" && hazards === undefined) problems.push(`${at}: Awaab's Law rules must say which hazards they cover`);
      if (r.family !== "awaab" && hazards !== undefined) problems.push(`${at}: only Awaab's Law rules have hazards`);
      if (Array.isArray(hazards)) for (const h of hazards) if (!hazardIds.includes(h)) problems.push(`${at}: unknown hazard category ${h}`);
    }
  }

  for (const id of ids) {
    const versions = all.filter((r) => r.id === id);
    versions.forEach((v, i) => {
      const at = `${id} version ${v.version}`;
      if (v.version !== i + 1) problems.push(`${id}: versions must count up from 1 in file order (found ${v.version} at position ${i + 1})`);
      if (i === 0 && v.supersedes !== null) problems.push(`${at}: the first version supersedes nothing`);
      if (i > 0) {
        const prev = versions[i - 1]!;
        if (v.supersedes !== prev.version) problems.push(`${at}: should supersede version ${prev.version}`);
        if (prev.effective_to !== v.effective_from) problems.push(`${at}: starts ${v.effective_from} but version ${prev.version} ends ${prev.effective_to} (gap or overlap)`);
        if (!v.change_note) problems.push(`${at}: needs a change_note saying what changed`);
      }
    });
    const last = versions[versions.length - 1]!;
    if (last.effective_to !== null) problems.push(`${id}: the latest version should have effective_to: null`);
    if (new Set(versions.map((v) => v.label)).size > 1) problems.push(`${id}: label should stay the same across versions`);
  }
  return problems;
}

/** Reads and checks every golden test file against the schema and the rule packs. */
export function loadGoldenTests(data: RawRuleData): { files: { file: string; doc: GoldenFile }[]; problems: Problems } {
  const problems: Problems = [];
  const files: { file: string; doc: GoldenFile }[] = [];
  const ids = new Set(data.rules.map((r) => r.id));
  const hazardIds = new Set(data.hazard_categories.map((c) => c.id));
  for (const file of yamlFiles(GOLDEN_DIR)) {
    const doc = readYaml(join(GOLDEN_DIR, file));
    if (!validators.golden(doc)) {
      problems.push(...describeErrors(file, validators.golden.errors));
      continue;
    }
    const golden = doc as GoldenFile;
    golden.cases.forEach((c, i) => {
      const at = `${file}: case ${i + 1} (${c.name})`;
      if (!ids.has(c.rule)) problems.push(`${at}: unknown rule ${c.rule}`);
      else if (!c.rule.startsWith(`${golden.family}.`)) problems.push(`${at}: rule ${c.rule} isn't in the ${golden.family} family`);
      if (c.hazard !== undefined && !hazardIds.has(c.hazard)) problems.push(`${at}: unknown hazard category ${c.hazard}`);
      if (c.hazard !== undefined && golden.family !== "awaab") problems.push(`${at}: only Awaab's Law cases have a hazard`);
    });
    const names = golden.cases.map((c) => c.name);
    for (const n of names.filter((n, i) => names.indexOf(n) !== i)) problems.push(`${file}: two cases are called "${n}"`);
    files.push({ file, doc: golden });
  }
  // Every rule version needs at least one case that lands on it.
  for (const r of data.rules) {
    const covered = files.some(({ doc }) => doc.cases.some((c) => c.rule === r.id && c.expect_version === r.version));
    if (!covered) problems.push(`No golden test lands on ${r.id} version ${r.version}`);
  }
  return { files, problems };
}

export const compiledJson = (data: RawRuleData): string => `${JSON.stringify(data, null, 2)}\n`;
