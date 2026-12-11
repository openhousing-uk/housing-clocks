// Which rule version applies to a duty, from its trigger time in London.
import {
  coversHazard, coversLandlord, ruleInForceOn,
  type ClockRule, type HazardCategory, type LandlordType,
} from "@openhousing/legal-rules";
import { londonDate } from "./time.js";

/** The version in force for a duty that arose at `trigger`, or null if the rule didn't apply then. */
export function ruleFor(id: string, trigger: Date): ClockRule | null {
  return ruleInForceOn(id, londonDate(trigger));
}

export type NotCoveredReason = "not_in_force" | "hazard_not_covered" | "landlord_not_covered";
export type Applicability = { rule: ClockRule; reason: null } | { rule: null; reason: NotCoveredReason };

/**
 * The rule version that governs a duty, or why none does: the rule wasn't in
 * force on the trigger date, it doesn't cover this hazard, or it doesn't cover
 * this type of landlord.
 */
export function ruleApplying(
  id: string,
  trigger: Date,
  context: { hazard?: HazardCategory; landlord?: LandlordType } = {},
): Applicability {
  const rule = ruleFor(id, trigger);
  if (!rule) return { rule: null, reason: "not_in_force" };
  if (context.landlord && !coversLandlord(rule, context.landlord)) return { rule: null, reason: "landlord_not_covered" };
  if (context.hazard && !coversHazard(rule, context.hazard)) return { rule: null, reason: "hazard_not_covered" };
  return { rule, reason: null };
}

/**
 * The Awaab's Law clock a hazard starts, if any, under the law on the trigger
 * date. Emergencies are covered whatever the category; significant hazards
 * only for the categories in force. Callers pass "damp_mould" when they can't
 * tell the category of a damp and mould report, so it is never silently dropped.
 */
export function awaabRuleFor(severity: "emergency" | "significant", category: HazardCategory, trigger: Date): ClockRule | null {
  return ruleApplying(severity === "emergency" ? "awaab.emergency" : "awaab.significant.investigate", trigger, { hazard: category }).rule;
}
