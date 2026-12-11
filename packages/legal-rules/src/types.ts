// Types for the rule packs. The data files use snake_case (rules/*.yaml and the
// compiled data/rules.json); this package gives the same data in camelCase.

export type Family = "awaab" | "complaint" | "stairs";
export type Jurisdiction = "england";
export type LandlordType = "private_registered_providers" | "local_authorities";
export type DurationUnit = "hours" | "working_days" | "calendar_days" | "weeks";
export type Duration = { value: number; unit: DurationUnit };

/** What starts the clock. */
export type StartCode =
  | "aware_of_hazard"
  | "investigation_concluded"
  | "physical_inspection_requested"
  | "complaint_received"
  | "complaint_acknowledged"
  | "escalation_received"
  | "escalation_acknowledged"
  | "information_request_received"
  | "review_request_received"
  | "publication_complaint_received";

/** A hazard category id from rules/hazard-categories.yaml, such as "damp_mould". */
export type HazardCategory = string;
export type HazardCategoryInfo = {
  id: HazardCategory;
  label: string;
  /** Anything people need to know about the category, such as an exclusion. */
  note?: string;
};

export type LegalSource = {
  title: string;
  url: string;
  section: string | null;
  /** The matching entry in the Open Housing Operating Model's regulation register. */
  ohomRegisterId: string;
};

export type Extension = {
  allowed: boolean;
  /** When more time is allowed, in plain words. */
  condition: string;
  /** The most extra time normally allowed, counted from the original due date, or null if the source sets none. */
  usualLimit: Duration | null;
};

/** Someone qualified checked this version against its sources. */
export type Review = { by: string; on: string };

export type ClockRule = {
  id: string;
  /** Versions of one rule share an id and count up from 1. */
  version: number;
  label: string;
  /** Short wording for lists and cards, such as "Investigate hazard". */
  shortLabel: string;
  family: Family;
  jurisdiction: Jurisdiction;
  appliesTo: {
    landlords: LandlordType[];
    /** Awaab's Law only: the hazard categories that start this clock, or "all". */
    hazards?: HazardCategory[] | "all";
  };
  starts: {
    code: StartCode;
    /** "When the landlord receives the complaint" */
    text: string;
    /** "the complaint was received" */
    event: string;
  };
  duration: Duration;
  /** True where the period begins the day after the trigger. */
  startsNextDay: boolean;
  /** First London date the version applies to, by trigger date. */
  effectiveFrom: string;
  /** First London date it no longer applies to, or null while in force. */
  effectiveTo: string | null;
  supersedes: number | null;
  /** Which clocks a version governs: only those whose duty arises on or after its date. */
  transition: "new_triggers";
  extension: Extension;
  /** Rules that start when this one is met. */
  followOn: string[];
  /** Fractions of the period at which to warn. */
  warnAt: number[];
  /** Can a message to the resident meet it? */
  metByMessage: boolean;
  sources: LegalSource[];
  /** Open Housing Operating Model activity codes this rule governs. */
  ohomActivities: string[];
  /** What changed from the version before, in plain words. */
  changeNote: string | null;
  /** Null until someone qualified has checked it. */
  review: Review | null;
};

export type FamilyInfo = { family: Family; title: string; jurisdiction: Jurisdiction };

/** What else a situation needs before it can give a deadline. */
export type SituationQuestion = "hazard" | "landlord";

/** A choice in the calculator, worded the way a person would say it. Its id is stable. */
export type Situation = {
  /** Stable, readable id, such as "damp-and-mould". Used in share links. */
  id: string;
  /** "A tenant reported damp and mould" */
  label: string;
  /** The rule whose deadline it gives. */
  rule: string;
  /** Other rules whose deadlines start at the same moment. */
  also?: string[];
  /** A fixed hazard category, where the situation names one. */
  hazard?: HazardCategory;
  /** What else to ask: the type of hazard, or the type of landlord. */
  asks?: SituationQuestion[];
  /** The question for the start date and time. */
  when: string;
  /** Anything people should know, in plain words. */
  note?: string;
};
