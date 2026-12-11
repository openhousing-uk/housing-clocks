// pnpm rules:check: compares the rule packs with the Open Housing Operating
// Model's latest published data and reports:
//
//   1. rule sources whose ohom_register_id has no regulation register entry
//   2. register entries (that rules link to) with a dated change no rule version reflects
//   3. ohom_activities codes that don't exist in the model
//
// It changes nothing. It runs weekly in CI and on demand, not on every pull
// request, so an operating model release can't break someone else's change.
// Exits 1 if it finds anything, so the weekly run shows up as failed.
import { parse } from "yaml";
import { loadRulePacks } from "./lib/packs.js";

const REPO = process.env.OHOM_REPO ?? "openhousing-uk/open-housing-operating-model";
const MODEL_ASSET = "open-housing-operating-model.csv";

type Release = { tag_name: string; published_at: string; assets: { name: string; browser_download_url: string }[] };
type Obligation = { id: string; name: string; changes?: { date: string; certainty: string; summary: string }[] };

async function get(url: string, accept?: string): Promise<string> {
  const headers: Record<string, string> = { "user-agent": "housing-clocks-rules-check" };
  if (accept) headers.accept = accept;
  if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`Couldn't fetch ${url}: HTTP ${res.status}`);
  return res.text();
}

/** The first column of the model CSV: activity codes such as 11.5.1. */
function activityCodes(csv: string): Set<string> {
  const codes = new Set<string>();
  for (const line of csv.split(/\r?\n/).slice(1)) {
    const code = line.split(",")[0]?.trim();
    if (code && /^\d{2}\.\d+\.\d+$/.test(code)) codes.add(code);
  }
  return codes;
}

const { data, problems } = loadRulePacks();
if (problems.length) {
  console.error("Fix the rule packs first (pnpm validate).");
  process.exit(1);
}

const release = JSON.parse(await get(`https://api.github.com/repos/${REPO}/releases/latest`, "application/vnd.github+json")) as Release;
const modelUrl = release.assets.find((a) => a.name === MODEL_ASSET)?.browser_download_url;
if (!modelUrl) throw new Error(`Release ${release.tag_name} has no ${MODEL_ASSET}`);
const raw = `https://raw.githubusercontent.com/${REPO}/${release.tag_name}`;
const [modelCsv, registerYaml] = await Promise.all([get(modelUrl), get(`${raw}/layers/regulation/register.yaml`)]);
const codes = activityCodes(modelCsv);
const register = (parse(registerYaml) as { obligations: Obligation[] }).obligations;
const byId = new Map(register.map((o) => [o.id, o]));

console.log(`Operating model ${release.tag_name} (published ${release.published_at.slice(0, 10)}): ${codes.size} activities, ${register.length} register entries.\n`);

const missingEntries: string[] = [];
const unreflected: string[] = [];
const notDated: string[] = [];
const missingCodes: string[] = [];

const linked = new Map<string, string[]>();
for (const r of data.rules) {
  for (const s of r.sources) {
    if (!byId.has(s.ohom_register_id)) missingEntries.push(`${r.id} v${r.version}: "${s.title}" names register entry "${s.ohom_register_id}", which doesn't exist`);
    linked.set(s.ohom_register_id, [...new Set([...(linked.get(s.ohom_register_id) ?? []), r.id])]);
  }
  for (const code of r.ohom_activities) if (!codes.has(code)) missingCodes.push(`${r.id} v${r.version}: activity ${code} isn't in the model`);
}

for (const [entryId, ruleIds] of linked) {
  const entry = byId.get(entryId);
  if (!entry) continue;
  const starts = new Set(data.rules.filter((r) => ruleIds.includes(r.id)).map((r) => r.effective_from));
  for (const change of entry.changes ?? []) {
    const line = `${entryId}: ${change.date} (${change.certainty}): ${change.summary}`;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(change.date)) notDated.push(line);
    else if (!starts.has(change.date)) unreflected.push(`${line}. No rule version takes effect on that date.`);
  }
}

const report = (title: string, items: string[]) => {
  console.log(`${title}: ${items.length ? items.length : "none"}`);
  for (const i of items) console.log(`  - ${i}`);
  console.log("");
};
report("1. Rule sources with no matching register entry", missingEntries);
report("2. Dated register changes that no rule version reflects", unreflected);
report("3. Activity codes that aren't in the model", missingCodes);
if (notDated.length) report("For information: changes without a full date, so not checked", notDated);

process.exit(missingEntries.length + unreflected.length + missingCodes.length ? 1 : 0);
