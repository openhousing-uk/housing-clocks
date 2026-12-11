// The shape of data/rules.json, compiled from rules/*.yaml by `pnpm rules:build`.
import type { ClockRule, Duration, FamilyInfo, HazardCategoryInfo, Situation } from "./types.js";

type RawDuration = { value: number; unit: Duration["unit"] };

export type RawRule = {
  id: string;
  version: number;
  label: string;
  short_label: string;
  family: ClockRule["family"];
  jurisdiction: ClockRule["jurisdiction"];
  applies_to: { landlords: ClockRule["appliesTo"]["landlords"]; hazards?: string[] | "all" };
  starts: ClockRule["starts"];
  duration: RawDuration;
  starts_next_day: boolean;
  effective_from: string;
  effective_to: string | null;
  supersedes: number | null;
  transition: "new_triggers";
  extension: { allowed: boolean; condition: string; usual_limit?: RawDuration | null };
  follow_on: string[];
  warn_at: number[];
  met_by_message: boolean;
  sources: { title: string; url: string; section: string | null; ohom_register_id: string }[];
  ohom_activities: string[];
  change_note: string | null;
  review: { by: string; on: string } | null;
};

export type RawRuleData = {
  /** How the file was made; not used by the code. */
  about: string;
  families: FamilyInfo[];
  hazard_categories: HazardCategoryInfo[];
  rules: RawRule[];
  situations: RawSituation[];
};

/** Situations use the same field names in the data and in code. */
export type RawSituation = Situation;

export function fromRaw(r: RawRule): ClockRule {
  return {
    id: r.id,
    version: r.version,
    label: r.label,
    shortLabel: r.short_label,
    family: r.family,
    jurisdiction: r.jurisdiction,
    appliesTo: r.applies_to.hazards === undefined
      ? { landlords: [...r.applies_to.landlords] }
      : { landlords: [...r.applies_to.landlords], hazards: r.applies_to.hazards === "all" ? "all" : [...r.applies_to.hazards] },
    starts: { ...r.starts },
    duration: { ...r.duration },
    startsNextDay: r.starts_next_day,
    effectiveFrom: r.effective_from,
    effectiveTo: r.effective_to,
    supersedes: r.supersedes,
    transition: r.transition,
    extension: {
      allowed: r.extension.allowed,
      condition: r.extension.condition,
      usualLimit: r.extension.usual_limit ? { ...r.extension.usual_limit } : null,
    },
    followOn: [...r.follow_on],
    warnAt: [...r.warn_at],
    metByMessage: r.met_by_message,
    sources: r.sources.map((s) => ({ title: s.title, url: s.url, section: s.section, ohomRegisterId: s.ohom_register_id })),
    ohomActivities: [...r.ohom_activities],
    changeNote: r.change_note,
    review: r.review ? { ...r.review } : null,
  };
}
