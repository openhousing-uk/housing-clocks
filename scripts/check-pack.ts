// pnpm pack:check: checks the packages as npm would publish them, before they're published.
//
// Run `pnpm build` first. For each package, this:
// - packs it with `pnpm pack`, as the release workflow does
// - checks the packed package.json: public, the right version and repository,
//   no workspace links, and every file its exports point at is in the tarball
// - checks the README and licences are included
// Then it installs both tarballs into an empty project with npm, as a stranger
// would, typechecks a small TypeScript file against them, and runs every golden
// test case through the installed answer(), using only the published code.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ROOT, loadGoldenTests, loadRulePacks } from "./lib/packs.js";

const REPOSITORY = "git+https://github.com/openhousing-uk/housing-clocks.git";
const PACKAGES = [
  { name: "@openhousing/legal-rules", dir: "packages/legal-rules", licences: ["LICENSE", "LICENSE-DATA"] },
  { name: "@openhousing/clocks", dir: "packages/clocks", licences: ["LICENSE"] },
];

// Plain JavaScript, run inside the empty project. The same checks as
// tests/golden/answer.test.ts, using only what was installed from the tarballs.
const GOLDEN_RUNNER = `
import { readFileSync } from "node:fs";
import { SITUATIONS, answer } from "@openhousing/clocks";

const cases = JSON.parse(readFileSync("cases.json", "utf8"));
const now = new Date("2026-12-11T12:00:00Z");
const failed = [];
let passed = 0;

function inputs(c) {
  const fits = (s) => !s.hazard || !c.hazard || s.hazard === c.hazard;
  const main = SITUATIONS.find((s) => s.rule === c.rule && fits(s)) ?? SITUATIONS.find((s) => s.rule === c.rule);
  const situation = main ?? SITUATIONS.find((s) => s.also?.includes(c.rule));
  if (!situation) throw new Error("No situation gives " + c.rule);
  const asks = situation.asks ?? [];
  return {
    situation, also: !main,
    hazard: asks.includes("hazard") ? (c.hazard ?? "damp_mould") : undefined,
    landlord: asks.includes("landlord") ? (c.landlord ?? "private_registered_providers") : undefined,
  };
}

function check(c) {
  const { situation, also, hazard, landlord } = inputs(c);
  const r = answer(situation.id, new Date(c.trigger), { now, hazard, landlord });
  if (c.expect_not_covered) {
    if (also) return r.status === "not_covered" || !r.alsoDue.some((d) => d.rule.id === c.rule) ? null : "expected not covered";
    return r.status === "not_covered" && r.reason === c.expect_not_covered ? null : "expected not covered (" + c.expect_not_covered + "), got " + r.status;
  }
  if (r.status !== "due") return "expected due, got " + r.status;
  const d = also ? r.alsoDue.find((x) => x.rule.id === c.rule) : r.deadline;
  if (!d) return "no deadline for " + c.rule;
  if (d.rule.version !== c.expect_version) return "expected version " + c.expect_version + ", got " + d.rule.version;
  const want = new Date(c.expect_due).toISOString();
  if (d.due.at !== want) return "expected " + want + ", got " + d.due.at;
  if (c.expect_extension && !also) {
    if (r.extension.allowed !== c.expect_extension.allowed) return "extension allowed should be " + c.expect_extension.allowed;
    if (c.expect_extension.usual_latest_due !== undefined) {
      const w = c.expect_extension.usual_latest_due;
      const got = r.extension.usualLatestDue?.at ?? null;
      if (got !== (w === null ? null : new Date(w).toISOString())) return "usual latest due should be " + w + ", got " + got;
    }
  }
  return null;
}

for (const c of cases) {
  const problem = check(c);
  if (problem) failed.push(c.name + ": " + problem); else passed++;
}
console.log(JSON.stringify({ passed, failed }));
`;

const version = (JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { version: string }).version;
const work = mkdtempSync(join(tmpdir(), "housing-clocks-pack-"));
const problems: string[] = [];
const run = (cmd: string, args: string[], cwd: string) => execFileSync(cmd, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

type Manifest = {
  name: string; version: string; private?: boolean; license?: string;
  repository?: { url?: string; directory?: string };
  exports?: Record<string, string | Record<string, string>>;
  dependencies?: Record<string, string>;
};

try {
  const tarballs: string[] = [];
  for (const pkg of PACKAGES) {
    const tarball = join(work, `${pkg.name.replace("@", "").replace("/", "-")}-${version}.tgz`);
    run("pnpm", ["pack", "--pack-destination", work], join(ROOT, pkg.dir));
    tarballs.push(tarball);
    const files = run("tar", ["-tzf", tarball], work).split("\n").filter(Boolean).map((f) => f.replace(/^package\//, ""));
    const manifest = JSON.parse(run("tar", ["-xOzf", tarball, "package/package.json"], work)) as Manifest;
    const say = (problem: string) => problems.push(`${pkg.name}: ${problem}`);

    if (manifest.private) say("is marked private");
    if (manifest.version !== version) say(`is version ${manifest.version}, but the root package.json says ${version}`);
    if (manifest.repository?.url !== REPOSITORY) say(`repository.url should be ${REPOSITORY}: npm's trusted publishing checks it`);
    if (manifest.repository?.directory !== pkg.dir) say(`repository.directory should be ${pkg.dir}`);
    if (!manifest.license) say("has no licence");
    for (const [dep, range] of Object.entries(manifest.dependencies ?? {})) {
      if (range !== version) say(`depends on ${dep} "${range}", not exactly ${version}`);
    }
    const targets = Object.values(manifest.exports ?? {}).flatMap((t) => (typeof t === "string" ? [t] : Object.values(t)));
    if (!targets.some((t) => t.endsWith(".js"))) say("exports no JavaScript");
    for (const target of targets) {
      if (target.endsWith(".ts") && !target.endsWith(".d.ts")) say(`exports TypeScript source (${target}): publishConfig.exports wasn't applied`);
      if (!files.includes(target.replace(/^\.\//, ""))) say(`exports ${target}, which isn't in the tarball: run pnpm build first`);
    }
    for (const file of ["README.md", ...pkg.licences]) if (!files.includes(file)) say(`has no ${file}`);
    if (files.some((f) => f.endsWith(".test.js") || f.endsWith(".test.ts"))) say("includes test files");
  }

  // Install the tarballs into an empty project, as someone using them would.
  const app = join(work, "app");
  mkdirSync(app);
  writeFileSync(join(app, "package.json"), JSON.stringify({ name: "pack-check", private: true, type: "module" }));
  run("npm", ["install", "--no-audit", "--no-fund", "--ignore-scripts", ...tarballs], app);

  // The types work for someone using TypeScript.
  writeFileSync(join(app, "check.ts"), [
    `import { answer, SITUATIONS, type AnswerResult } from "@openhousing/clocks";`,
    `import { ruleInForceOn, type ClockRule } from "@openhousing/legal-rules";`,
    `const result: AnswerResult = answer(SITUATIONS[0]!.id, new Date(0), { now: new Date(0) });`,
    `const rule: ClockRule | null = ruleInForceOn("awaab.emergency", "2026-01-01");`,
    `export { result, rule };`,
  ].join("\n"));
  try {
    writeFileSync(join(app, "tsconfig.json"), JSON.stringify({
      compilerOptions: { noEmit: true, strict: true, module: "nodenext", moduleResolution: "nodenext", target: "es2022", lib: ["es2023"], types: [] },
      files: ["check.ts"],
    }));
    run(join(ROOT, "node_modules/.bin/tsc"), ["-p", "tsconfig.json"], app);
  } catch (e) {
    problems.push(`The installed packages' types don't work:\n${(e as { stdout?: string }).stdout ?? e}`);
  }

  // Every golden test, through the installed answer().
  const { files: golden } = loadGoldenTests(loadRulePacks().data);
  writeFileSync(join(app, "cases.json"), JSON.stringify(golden.flatMap((f) => f.doc.cases)));
  writeFileSync(join(app, "golden.mjs"), GOLDEN_RUNNER);
  const out = run("node", ["golden.mjs"], app).trim();
  const result = JSON.parse(out) as { passed: number; failed: string[] };
  for (const f of result.failed) problems.push(`Golden test through the installed package: ${f}`);
  if (!problems.length) {
    console.log(`Pack checks passed: both packages pack correctly at ${version}, install into an empty project, typecheck, and give the right answer for all ${result.passed} golden tests.`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}

if (problems.length) {
  console.error(`Pack checks found ${problems.length} problem(s):\n${problems.map((p) => `  - ${p}`).join("\n")}`);
  process.exit(1);
}
