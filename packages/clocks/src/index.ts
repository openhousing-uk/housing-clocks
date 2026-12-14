// The clock engine: works out legal deadlines for social landlords in England,
// in London time, from rules in @openhousing/legal-rules.
//
// Pure: no network, no files, no clock reads. Pass in the start time, the
// current time and the working-day calendar.
export {
  RULES, RULE_VERSIONS, RULE_IDS, FAMILIES, ruleById, ruleVersion, versionsOf, ruleInForceOn, inForceOn,
  coversHazard, coversLandlord, awaabCoverageFrom,
  HAZARD_CATEGORIES, HAZARD_CATEGORY_IDS, AWAAB_PHASE_2, hazardLabel, SITUATIONS, situationById, LANDLORD_TYPES,
  type ClockRule, type HazardCategory, type HazardCategoryInfo, type LegalSource, type LandlordType, type Family,
  type Duration, type DurationUnit, type Extension, type Review, type StartCode, type Situation, type SituationQuestion,
} from "@openhousing/legal-rules";
export { ruleFor, ruleApplying, awaabRuleFor, type Applicability, type NotCoveredReason } from "./applicable.js";
export { WorkingCalendar } from "./calendar.js";
export { BUNDLED_BANK_HOLIDAYS, BUNDLED_BANK_HOLIDAY_LIST, BUNDLED_BANK_HOLIDAYS_REFRESHED, type BankHoliday } from "./bank-holidays.js";
export {
  computeDue, usualExtendedDue, endOfPeriod, clockState, warningsDue, ruleOf, isBreachDue, describeClock, effectiveDue, elapsedFraction,
  type ClockSnapshot, type ClockState, type ClockText,
} from "./engine.js";
export { explainDue, type Explanation } from "./explain.js";
export { londonDate, londonMidnight, endOfLondonDay, addDays, londonInstant, londonInstants, londonClock } from "./time.js";
export {
  answer, answerText, fromNow, durationText, AnswerInputError, ANSWER_FORMAT, NOT_LEGAL_ADVICE, NOT_REVIEWED,
  type Answer, type AnswerOptions, type AnswerResult, type NotCovered, type Deadline, type FollowOn, type When, type RuleRef, type SourceRef,
} from "./answer.js";
export { longDate, longDateTime, londonTime } from "./format.js";
