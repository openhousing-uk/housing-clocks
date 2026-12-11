// pnpm site:build: builds the calculator and the /v1/ files into _site/, then
// checks every published file. GitHub Pages publishes _site/ from main.
//
// _site/
//   index.html, api.html, accessibility.html   the pages
//   app.js                                     the calculator, with the engine and rules bundled in
//   openhousing.css, clocks.css, fonts/, brand/
//   v1/                                        rules.json, rules.csv, golden-tests.json, bank-holidays.json, index.json
//   schema/                                    the JSON Schema for each file
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { build } from "esbuild";
import { COMPILED_RULES, ROOT, compiledJson, loadGoldenTests, loadRulePacks } from "./lib/packs.js";
import { SCHEMA_DIR, V1_FILES, checkV1, rulesCsv, site } from "./lib/v1.js";

const OUT = join(ROOT, "_site");
const SITE = join(ROOT, "site");
const { name, url, repository } = site();
const version = (JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { version: string }).version;

// The rule packs must be valid and compiled.
const { data, problems } = loadRulePacks();
const golden = loadGoldenTests(data);
const all = [...problems, ...golden.problems];
if (readFileSync(COMPILED_RULES, "utf8") !== compiledJson(data)) all.push(`${relative(ROOT, COMPILED_RULES)} is out of date: run pnpm rules:build`);
if (all.length) {
  console.error(`Can't build the site:\n${all.map((p) => `  - ${p}`).join("\n")}`);
  process.exit(1);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, "v1"), { recursive: true });

// ------------------------------------------------------------------ the calculator
await build({
  entryPoints: [join(SITE, "app.ts")],
  outfile: join(OUT, "app.js"),
  bundle: true,
  format: "esm",
  target: "es2022",
  minify: true,
  legalComments: "none",
  banner: { js: `/* ${name}: ${repository}. Code under the Apache License 2.0; rules under CC BY 4.0. */` },
});
for (const f of ["openhousing.css", "clocks.css"]) cpSync(join(SITE, f), join(OUT, f));
for (const d of ["fonts", "brand"]) cpSync(join(SITE, d), join(OUT, d), { recursive: true, filter: (p) => !p.endsWith("README.md") });

// ------------------------------------------------------------------ the pages
const partial = (f: string) => readFileSync(join(SITE, "partials", f), "utf8").trim();
const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function situationsTable(): string {
  const family = (rule: string) => data.families.find((f) => f.family === data.rules.find((r) => r.id === rule)?.family)?.title ?? "";
  const rows = data.situations.map((s) => `<tr><td><code>${escape(s.id)}</code></td><td>${escape(s.label)}</td><td>${escape(family(s.rule))}</td><td><code>${escape(s.rule)}</code></td><td>${escape((s.asks ?? []).join(", ") || "nothing")}</td></tr>`);
  return `<div class="table-wrap" tabindex="0" role="region" aria-labelledby="situations-caption">
<table>
<caption class="vh" id="situations-caption">Situations and their ids</caption>
<thead><tr><th scope="col">Id</th><th scope="col">Situation</th><th scope="col">Rules</th><th scope="col">Rule id</th><th scope="col">Also asks</th></tr></thead>
<tbody>
${rows.join("\n")}
</tbody>
</table>
</div>`;
}

const pages = readdirSync(SITE).filter((f) => f.endsWith(".html"));
for (const page of pages) {
  let html = readFileSync(join(SITE, page), "utf8");
  html = html.replace("<!--head-->", partial("head.html"));
  html = html.replace(/<!--header:([a-z]+)-->/, (_, current: string) =>
    partial("header.html").replace(/\{\{current:([a-z]+)\}\}/g, (_m, p: string) => (p === current ? ' aria-current="page"' : "")));
  html = html.replace("<!--footer-->", partial("footer.html"));
  html = html.replace("<!--situations-->", situationsTable());
  html = html.replace(/\{\{(name|url|repository)\}\}/g, (_, k: "name" | "url" | "repository") => ({ name, url, repository })[k]);
  const left = html.match(/\{\{[^}]*\}\}|<!--(head|header|footer|situations)[^>]*-->/);
  if (left) {
    console.error(`${page}: ${left[0]} wasn't filled in`);
    process.exit(1);
  }
  writeFileSync(join(OUT, page), html);
}

// ------------------------------------------------------------------ /v1/ and the schemas
mkdirSync(join(OUT, "schema"));
for (const f of readdirSync(SCHEMA_DIR).filter((f) => f.endsWith(".json"))) cpSync(join(SCHEMA_DIR, f), join(OUT, "schema", f));

const v1 = (f: string, text: string) => writeFileSync(join(OUT, "v1", f), text);
const json = (o: unknown) => `${JSON.stringify(o, null, 2)}\n`;
const holidays = readFileSync(join(ROOT, "packages/clocks/data/bank-holidays.json"), "utf8");
const holidayList = (JSON.parse(holidays) as { holidays: { date: string }[] }).holidays;

v1("rules.json", json({ ...data, about: `Every rule version from ${name}, compiled from rules/*.yaml. Format: ${url}/schema/rules.schema.json. Licence: CC BY 4.0; credit "Housing clocks, Open Housing".` }));
v1("rules.csv", rulesCsv(data.rules));
v1("golden-tests.json", json({
  about: `Every golden test case from ${name}, worked out by hand. Each family has the same format as tests/golden/*.yaml. Format: ${url}/schema/golden-tests-all.schema.json. Licence: CC BY 4.0.`,
  families: golden.files.map((f) => f.doc),
}));
v1("bank-holidays.json", holidays);
v1("index.json", json({
  name,
  format: 1,
  version,
  built: new Date().toISOString(),
  home: url,
  licence: {
    data: "Creative Commons Attribution 4.0 (CC BY 4.0), https://creativecommons.org/licenses/by/4.0/",
    code: "Apache License 2.0, https://www.apache.org/licenses/LICENSE-2.0",
    credit: "Housing clocks, Open Housing",
  },
  files: V1_FILES.map((f) => ({ name: f.name, path: `v1/${f.name}`, url: `${url}/v1/${f.name}`, media_type: f.media_type, schema: `${url}/schema/${f.schema}`, description: f.description })),
  counts: {
    rule_versions: data.rules.length,
    rules: new Set(data.rules.map((r) => r.id)).size,
    situations: data.situations.length,
    golden_tests: golden.files.reduce((n, f) => n + f.doc.cases.length, 0),
    bank_holidays_until: holidayList.at(-1)!.date,
  },
}));

// GitHub Pages: serve files as they are, without Jekyll.
writeFileSync(join(OUT, ".nojekyll"), "");

// ------------------------------------------------------------------ check what's published
const check = checkV1(join(OUT, "v1"));
if (check.problems.length) {
  console.error(`The /v1/ files have ${check.problems.length} problem(s):\n${check.problems.map((p) => `  - ${p}`).join("\n")}`);
  process.exit(1);
}
if (!existsSync(join(OUT, "index.html"))) throw new Error("No index.html");
console.log(`Built _site/: ${pages.length} pages, and /v1/ with ${data.rules.length} rule versions and ${check.cases} golden tests, all valid. Every golden test passes using only the published files.`);
