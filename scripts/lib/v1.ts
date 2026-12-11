// The files published under /v1/: building them, and checking them as a
// stranger would, from the published files alone.
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { Ajv2020, type ErrorObject } from "ajv/dist/2020.js";
import { WorkingCalendar, computeDue, coversHazard, coversLandlord, inForceOn, londonDate, usualExtendedDue } from "../../packages/clocks/src/index.js";
import { fromRaw, type RawRule, type RawRuleData } from "../../packages/legal-rules/src/raw.js";
import { ROOT, type GoldenFile } from "./packs.js";

export const SCHEMA_DIR = join(ROOT, "schema");
export type Site = { name: string; url: string; repository: string };
export const site = (): Site => JSON.parse(readFileSync(join(ROOT, "site/site.json"), "utf8")) as Site;

/** The published files, in the order index.json lists them. */
export const V1_FILES = [
  { name: "rules.json", media_type: "application/json", schema: "rules.schema.json", description: "Every rule version, in the rule pack format, plus the hazard categories and the calculator's situations." },
  { name: "rules.csv", media_type: "text/csv", schema: "rules-csv.schema.json", description: "One row per rule version, for spreadsheets. The schema describes one row." },
  { name: "golden-tests.json", media_type: "application/json", schema: "golden-tests-all.schema.json", description: "Every golden test case, with its expected answer and why." },
  { name: "bank-holidays.json", media_type: "application/json", schema: "bank-holidays.schema.json", description: "The England and Wales bank holidays the rules and tests use, from GOV.UK." },
  { name: "index.json", media_type: "application/json", schema: "index.schema.json", description: "What's here: the project version, when it was built, and each file's address and schema." },
] as const;

// ------------------------------------------------------------------ CSV

/** The CSV columns, in order: the schema's required list. */
export function csvColumns(): string[] {
  const schema = JSON.parse(readFileSync(join(SCHEMA_DIR, "rules-csv.schema.json"), "utf8")) as { required: string[] };
  return schema.required;
}

const LIST = " | ";
const cell = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

export function rulesCsv(rules: RawRule[]): string {
  const row = (r: RawRule): Record<string, string> => ({
    id: r.id,
    version: String(r.version),
    family: r.family,
    label: r.label,
    short_label: r.short_label,
    jurisdiction: r.jurisdiction,
    landlords: r.applies_to.landlords.join(LIST),
    hazards: r.applies_to.hazards === undefined ? "" : r.applies_to.hazards === "all" ? "all" : r.applies_to.hazards.join(LIST),
    starts_code: r.starts.code,
    starts_text: r.starts.text,
    duration_value: String(r.duration.value),
    duration_unit: r.duration.unit,
    starts_next_day: String(r.starts_next_day),
    effective_from: r.effective_from,
    effective_to: r.effective_to ?? "",
    supersedes: r.supersedes === null ? "" : String(r.supersedes),
    extension_allowed: String(r.extension.allowed),
    extension_condition: r.extension.condition,
    usual_limit_value: r.extension.usual_limit ? String(r.extension.usual_limit.value) : "",
    usual_limit_unit: r.extension.usual_limit?.unit ?? "",
    follow_on: r.follow_on.join(LIST),
    met_by_message: String(r.met_by_message),
    source_titles: r.sources.map((s) => s.title).join(LIST),
    source_urls: r.sources.map((s) => s.url).join(LIST),
    source_sections: r.sources.map((s) => s.section ?? "").join(LIST),
    ohom_activities: r.ohom_activities.join(LIST),
    change_note: r.change_note ?? "",
    reviewed_by: r.review?.by ?? "",
    reviewed_on: r.review?.on ?? "",
  });
  const columns = csvColumns();
  const lines = [columns.join(","), ...rules.map((r) => { const v = row(r); return columns.map((c) => cell(v[c] ?? "")).join(","); })];
  return `${lines.join("\r\n")}\r\n`;
}

/** Reads CSV text into rows (RFC 4180: quoted fields, doubled quotes, CRLF). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

// ------------------------------------------------------------------ checking

const describe = (file: string, errors: ErrorObject[] | null | undefined) =>
  (errors ?? []).map((e) => `${file}: ${e.instancePath || "(top)"} ${e.message}${e.params ? ` ${JSON.stringify(e.params)}` : ""}`);

/**
 * Checks a folder of published /v1/ files: each against its schema, the CSV
 * against rules.json, and every golden test against rules.json and
 * bank-holidays.json, using only what's in the folder.
 */
export function checkV1(dir: string): { problems: string[]; cases: number } {
  const problems: string[] = [];
  const ajv = new Ajv2020({ allErrors: true, strict: true, strictRequired: false });
  for (const f of readdirSync(SCHEMA_DIR).filter((f) => f.endsWith(".json"))) ajv.addSchema(JSON.parse(readFileSync(join(SCHEMA_DIR, f), "utf8")) as object);
  const validate = (name: string) => ajv.getSchema(`https://clocks.openhousing.org.uk/schema/${name}`)!;
  const read = (name: string) => readFileSync(join(dir, name), "utf8");

  const json: Record<string, unknown> = {};
  for (const f of V1_FILES.filter((f) => f.media_type === "application/json")) {
    try {
      json[f.name] = JSON.parse(read(f.name));
    } catch (e) {
      problems.push(`${f.name}: can't be read (${(e as Error).message})`);
      continue;
    }
    const v = validate(f.schema);
    if (!v(json[f.name])) problems.push(...describe(f.name, v.errors));
  }
  if (problems.length) return { problems, cases: 0 };

  const data = json["rules.json"] as RawRuleData;
  const golden = json["golden-tests.json"] as { families: GoldenFile[] };
  const holidays = json["bank-holidays.json"] as { holidays: { date: string; title: string }[] };
  const index = json["index.json"] as { files: { name: string; path: string }[]; counts: Record<string, unknown> };

  // index.json lists every file, and they exist.
  for (const f of V1_FILES) if (!index.files.some((x) => x.name === f.name && x.path === `v1/${f.name}`)) problems.push(`index.json doesn't list ${f.name}`);

  // The CSV: right columns, one valid row per rule version, matching rules.json.
  const rows = parseCsv(read("rules.csv"));
  const [header, ...body] = rows;
  const columns = csvColumns();
  if (header?.join(",") !== columns.join(",")) problems.push(`rules.csv: the columns should be ${columns.join(",")}`);
  const csv = validate("rules-csv.schema.json");
  body.forEach((cells, i) => {
    const row = Object.fromEntries(columns.map((c, j) => [c, cells[j] ?? ""]));
    if (cells.length !== columns.length) problems.push(`rules.csv: row ${i + 2} has ${cells.length} cells, not ${columns.length}`);
    if (!csv(row)) problems.push(...describe(`rules.csv row ${i + 2}`, csv.errors));
    const r = data.rules[i];
    if (!r || row.id !== r.id || row.version !== String(r.version) || row.duration_value !== String(r.duration.value) || row.duration_unit !== r.duration.unit || row.effective_from !== r.effective_from) {
      problems.push(`rules.csv: row ${i + 2} doesn't match rule version ${i + 1} in rules.json`);
    }
  });
  if (body.length !== data.rules.length) problems.push(`rules.csv has ${body.length} rows but rules.json has ${data.rules.length} rule versions`);

  // Every golden test, worked out from the published files only.
  const rules = data.rules.map(fromRaw);
  const calendar = WorkingCalendar.withHolidays(holidays.holidays);
  let cases = 0;
  for (const file of golden.families) {
    for (const c of file.cases) {
      cases++;
      const at = `golden-tests.json: ${file.family}: ${c.name}`;
      const trigger = new Date(c.trigger);
      const day = londonDate(trigger);
      const rule = rules.find((r) => r.id === c.rule && inForceOn(r, day));
      let reason: string | null = null;
      if (!rule) reason = "not_in_force";
      else if (c.landlord && !coversLandlord(rule, c.landlord)) reason = "landlord_not_covered";
      else if (c.hazard && !coversHazard(rule, c.hazard)) reason = "hazard_not_covered";
      if (c.expect_not_covered) {
        if (reason !== c.expect_not_covered) problems.push(`${at}: expected not covered (${c.expect_not_covered}), got ${reason ?? "a deadline"}`);
        continue;
      }
      if (reason || !rule) { problems.push(`${at}: expected a deadline, got ${reason}`); continue; }
      if (rule.version !== c.expect_version) problems.push(`${at}: expected version ${c.expect_version}, got ${rule.version}`);
      const due = computeDue(rule, trigger, calendar);
      if (due.getTime() !== new Date(c.expect_due!).getTime()) problems.push(`${at}: expected ${c.expect_due}, got ${due.toISOString()}`);
      if (c.expect_extension) {
        if (rule.extension.allowed !== c.expect_extension.allowed) problems.push(`${at}: extension allowed should be ${c.expect_extension.allowed}`);
        const want = c.expect_extension.usual_latest_due;
        if (want !== undefined) {
          const got = usualExtendedDue(rule, due, calendar)?.getTime() ?? null;
          if (got !== (want === null ? null : new Date(want).getTime())) problems.push(`${at}: usual latest due should be ${want}`);
        }
      }
    }
  }
  if (index.counts.golden_tests !== cases) problems.push(`index.json counts ${String(index.counts.golden_tests)} golden tests, but there are ${cases}`);
  return { problems, cases };
}
