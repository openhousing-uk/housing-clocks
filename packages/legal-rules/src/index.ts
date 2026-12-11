// The legal deadlines for social landlords in England, as versioned data.
//
// Every rule version says when it is in force, what it supersedes, where it
// comes from in law and who it applies to. A clock keeps the version in force
// when the duty arose (the trigger date), for life. New law means a new version
// with a future effective date.
//
// The data is compiled from rules/*.yaml into data/rules.json by
// `pnpm rules:build`. This package has no runtime dependencies and reads no
// files: the data is imported as JSON.
import data from "../data/rules.json" with { type: "json" };
import { fromRaw, type RawRuleData } from "./raw.js";
import type { ClockRule, FamilyInfo, HazardCategory, HazardCategoryInfo, LandlordType, Situation } from "./types.js";

export type * from "./types.js";

const raw = data as RawRuleData;

/** Rule families (Awaab's Law, the Complaint Handling Code, STAIRs). */
export const FAMILIES: readonly FamilyInfo[] = raw.families.map((f) => ({ ...f }));

/** Hazard categories, grouped from the HHSRS hazards the way Awaab's Law phases them. */
export const HAZARD_CATEGORIES: readonly HazardCategoryInfo[] = raw.hazard_categories.map((c) => ({ ...c }));
export const HAZARD_CATEGORY_IDS: readonly HazardCategory[] = HAZARD_CATEGORIES.map((c) => c.id);
export const hazardLabel = (id: string): string => HAZARD_CATEGORIES.find((c) => c.id === id)?.label ?? "Hazard";

/** Every version of every rule, in file order (oldest version first). */
export const RULE_VERSIONS: readonly ClockRule[] = raw.rules.map(fromRaw);

/** One entry per rule id, in display order. */
export const RULE_IDS: readonly string[] = [...new Set(RULE_VERSIONS.map((r) => r.id))];

/** Every version of one rule, oldest first. */
export function versionsOf(id: string): ClockRule[] {
  return RULE_VERSIONS.filter((r) => r.id === id).sort((a, b) => a.version - b.version);
}

/** The latest version of a rule. Clocks use ruleVersion, because durations may change between versions. */
export function ruleById(id: string): ClockRule {
  const versions = versionsOf(id);
  if (!versions.length) throw new Error(`Unknown clock rule ${id}`);
  return versions[versions.length - 1]!;
}

/** The latest version of each rule, for labels and lists. */
export const RULES: readonly ClockRule[] = RULE_IDS.map((id) => ruleById(id));

export function ruleVersion(id: string, version: number): ClockRule {
  const rule = RULE_VERSIONS.find((r) => r.id === id && r.version === version);
  if (!rule) throw new Error(`Unknown clock rule ${id} version ${version}`);
  return rule;
}

/** Is this version in force for a duty that arose on this London date (YYYY-MM-DD)? */
export const inForceOn = (r: ClockRule, londonDay: string): boolean =>
  r.effectiveFrom <= londonDay && (r.effectiveTo === null || londonDay < r.effectiveTo);

/** The version in force for a duty that arose on this London date, or null if none was. */
export function ruleInForceOn(id: string, londonDay: string): ClockRule | null {
  return versionsOf(id).find((r) => inForceOn(r, londonDay)) ?? null;
}

/** Does this version cover the hazard category? Rules without a hazard list cover any. */
export function coversHazard(r: ClockRule, category: HazardCategory): boolean {
  const h = r.appliesTo.hazards;
  return h === undefined || h === "all" || h.includes(category);
}

export function coversLandlord(r: ClockRule, landlord: LandlordType): boolean {
  return r.appliesTo.landlords.includes(landlord);
}

/** When a category first starts a significant-hazard clock, if it does. */
export function awaabCoverageFrom(category: HazardCategory): string | null {
  return versionsOf("awaab.significant.investigate").find((r) => Array.isArray(r.appliesTo.hazards) && r.appliesTo.hazards.includes(category))?.effectiveFrom ?? null;
}

/** Categories added for significant hazards by Awaab's Law Phase 2 (version 2), worked out from the data. */
export const AWAAB_PHASE_2: readonly HazardCategory[] = (() => {
  const [v1, v2] = versionsOf("awaab.significant.investigate");
  const before = Array.isArray(v1?.appliesTo.hazards) ? v1.appliesTo.hazards : [];
  const after = Array.isArray(v2?.appliesTo.hazards) ? v2.appliesTo.hazards : [];
  return after.filter((c) => !before.includes(c));
})();

/** The calculator's situations, in display order. Their ids are stable. */
export const SITUATIONS: readonly Situation[] = raw.situations.map((s) => ({ ...s }));

/** A situation by its id, or null if there's none. */
export function situationById(id: string): Situation | null {
  return SITUATIONS.find((s) => s.id === id) ?? null;
}

/** "Housing association (private registered provider)" */
export const LANDLORD_TYPES: readonly { id: LandlordType; label: string }[] = [
  { id: "private_registered_providers", label: "Housing association (private registered provider)" },
  { id: "local_authorities", label: "Council (local authority)" },
];
