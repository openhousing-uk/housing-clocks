// answer(): everything the calculator shows for one situation, as plain
// JSON-friendly data. The calculator gets its answer only from here, so a
// hosted API built later would return exactly what the page shows.
import {
  FAMILIES, HAZARD_CATEGORIES, LANDLORD_TYPES, awaabCoverageFrom, hazardLabel, situationById, versionsOf,
  type ClockRule, type Duration, type Family, type HazardCategory, type LandlordType, type Situation,
} from "@openhousing/legal-rules";
import { ruleApplying, ruleFor, type NotCoveredReason } from "./applicable.js";
import { WorkingCalendar } from "./calendar.js";
import { computeDue, usualExtendedDue } from "./engine.js";
import { explainDue } from "./explain.js";
import { longDate, longDateTime } from "./format.js";
import { londonDate } from "./time.js";

/** The version of the answer format. It goes up only if a field's meaning changes. */
export const ANSWER_FORMAT = 1 as const;

export const NOT_LEGAL_ADVICE = "This isn’t legal advice. Check the law behind the rule, and get advice if you’re unsure.";
export const NOT_REVIEWED = "This rule hasn’t yet been checked by a lawyer.";

export type AnswerOptions = {
  /** The current time, used only for "X working days from now". */
  now: Date;
  /** The type of hazard, where the situation asks for it. */
  hazard?: HazardCategory;
  /** The type of landlord, where the situation asks for it. */
  landlord?: LandlordType;
  /** The working-day calendar. Defaults to the bundled bank holidays. */
  calendar?: WorkingCalendar;
};

/** A moment in time, as an ISO 8601 instant and in words (London time). */
export type When = { at: string; text: string };

export type RuleRef = { id: string; version: number; label: string };

export type Deadline = {
  rule: RuleRef;
  /** "When the investigation is completed" */
  starts: string;
  /** "3 working days" */
  timeLimit: string;
  due: When;
  /** "4 working days from now", "Due today", "2 days overdue" */
  fromNow: string;
  overdue: boolean;
  /** How the deadline was worked out, step by step. */
  steps: string[];
};

export type FollowOn = {
  rule: RuleRef;
  starts: string;
  timeLimit: string;
  /** The deadline if the step before is done on its own deadline: the latest it can be. Null if the rule wouldn't apply. */
  latestDue: When | null;
};

export type SourceRef = { title: string; url: string; section: string | null };

export type Answer = {
  format: typeof ANSWER_FORMAT;
  status: "due";
  situation: { id: string; label: string; family: Family; familyTitle: string };
  startedAt: When;
  hazard: { id: HazardCategory; label: string; note: string | null } | null;
  landlord: { id: LandlordType; label: string } | null;
  /** The main deadline. */
  deadline: Deadline;
  /** Other deadlines that start at the same moment. */
  alsoDue: Deadline[];
  /** What may come next, once the main step is done. */
  followOn: FollowOn[];
  extension: { allowed: boolean; condition: string; usualLatestDue: When | null };
  sources: SourceRef[];
  review: { checked: boolean; by: string | null; on: string | null; text: string };
  notes: string[];
  disclaimer: string;
};

export type NotCovered = {
  format: typeof ANSWER_FORMAT;
  status: "not_covered";
  situation: { id: string; label: string; family: Family; familyTitle: string };
  startedAt: When;
  hazard: { id: HazardCategory; label: string; note: string | null } | null;
  landlord: { id: LandlordType; label: string } | null;
  reason: NotCoveredReason;
  /** Why there's no deadline, in plain words. */
  explanation: string;
  rule: { id: string; label: string };
  sources: SourceRef[];
  disclaimer: string;
};

export type AnswerResult = Answer | NotCovered;

/** The inputs can't give an answer: an unknown situation, or something missing. */
export class AnswerInputError extends Error {
  constructor(
    readonly code: "unknown_situation" | "hazard_needed" | "unknown_hazard" | "landlord_needed" | "unknown_landlord" | "invalid_time",
    message: string,
  ) {
    super(message);
    this.name = "AnswerInputError";
  }
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const UNIT_WORDS: Record<Duration["unit"], [string, string]> = {
  hours: ["hour", "hours"], working_days: ["working day", "working days"], calendar_days: ["calendar day", "calendar days"], weeks: ["week", "weeks"],
};
export const durationText = (d: Duration) => plural(d.value, ...UNIT_WORDS[d.unit]);
const when = (d: Date): When => ({ at: d.toISOString(), text: longDateTime(d) });
const ref = (r: ClockRule): RuleRef => ({ id: r.id, version: r.version, label: r.label });
const sources = (r: ClockRule): SourceRef[] => r.sources.map((s) => ({ title: s.title, url: s.url, section: s.section }));
const familyTitle = (f: Family) => FAMILIES.find((x) => x.family === f)?.title ?? f;

/** "4 working days from now", "Due today", "3 hours from now", "2 days overdue". */
export function fromNow(rule: ClockRule, due: Date, now: Date, calendar: WorkingCalendar): { text: string; overdue: boolean } {
  const today = londonDate(now);
  const dueDay = londonDate(due);
  const ms = due.getTime() - now.getTime();
  if (ms <= 0) {
    const days = (Date.parse(today) - Date.parse(dueDay)) / 86_400_000;
    if (days >= 1) return { text: `${plural(days, "day", "days")} overdue`, overdue: true };
    const hours = Math.floor(-ms / 3_600_000);
    return { text: hours < 1 ? "Less than an hour overdue" : `${plural(hours, "hour", "hours")} overdue`, overdue: true };
  }
  if (rule.duration.unit === "hours") {
    const hours = Math.floor(ms / 3_600_000);
    const minutes = Math.floor((ms % 3_600_000) / 60_000);
    if (hours < 1) return { text: `${plural(minutes, "minute", "minutes")} from now`, overdue: false };
    return { text: `${plural(hours, "hour", "hours")}${minutes ? ` and ${plural(minutes, "minute", "minutes")}` : ""} from now`, overdue: false };
  }
  if (dueDay === today) return { text: "Due by the end of today", overdue: false };
  if (rule.duration.unit === "working_days") {
    return { text: `${plural(calendar.workingDaysBetween(today, dueDay), "working day", "working days")} from now`, overdue: false };
  }
  const days = (Date.parse(dueDay) - Date.parse(today)) / 86_400_000;
  return { text: `${plural(days, "day", "days")} from now`, overdue: false };
}

function deadline(rule: ClockRule, startedAt: Date, now: Date, calendar: WorkingCalendar): Deadline {
  const { due, steps } = explainDue(rule, startedAt, calendar);
  const rel = fromNow(rule, due, now, calendar);
  return { rule: ref(rule), starts: rule.starts.text, timeLimit: durationText(rule.duration), due: when(due), fromNow: rel.text, overdue: rel.overdue, steps };
}

function notCoveredText(reason: NotCoveredReason, situation: Situation, startedAt: Date, hazard: HazardCategory | undefined): string {
  const day = longDate(londonDate(startedAt));
  if (reason === "landlord_not_covered") {
    return "STAIRs applies to housing associations (private registered providers), not to councils. Councils answer requests for information under the Freedom of Information Act instead.";
  }
  if (reason === "not_in_force") {
    const later = versionsOf(situation.rule).find((r) => r.effectiveFrom > londonDate(startedAt));
    return later
      ? `This rule didn’t apply on ${day}. It applies to anything from ${longDate(later.effectiveFrom)}.`
      : `This rule didn’t apply on ${day}.`;
  }
  const label = hazardLabel(hazard ?? "").toLowerCase();
  const from = hazard ? awaabCoverageFrom(hazard) : null;
  const covered = from && from > londonDate(startedAt)
    ? ` It covers this type of hazard from ${longDate(from)}.`
    : " It doesn’t yet cover this type of hazard unless it’s an emergency.";
  return `Awaab’s Law doesn’t set a deadline for a significant ${label} hazard reported on ${day}.${covered} If the hazard is an immediate danger, choose “A tenant reported a hazard that’s an immediate danger”: that deadline covers every type of hazard. The landlord’s other duties to repair and keep the home safe still apply.`;
}

/**
 * Everything the calculator shows for a situation that started at `startedAt`:
 * the deadline and how it was worked out, other deadlines that start at the
 * same time, what may come next, whether more time is allowed, the law behind
 * it and whether a lawyer has checked the rule. Or, if the law sets no
 * deadline, why not.
 *
 * Throws AnswerInputError for an unknown situation or a missing answer.
 */
export function answer(situationId: string, startedAt: Date, options: AnswerOptions): AnswerResult {
  const situation = situationById(situationId);
  if (!situation) throw new AnswerInputError("unknown_situation", `There’s no situation called “${situationId}”.`);
  if (Number.isNaN(startedAt.getTime())) throw new AnswerInputError("invalid_time", "The start date and time aren’t valid.");
  const calendar = options.calendar ?? new WorkingCalendar();
  const asks = situation.asks ?? [];

  let hazard = situation.hazard;
  if (asks.includes("hazard")) {
    hazard = options.hazard;
    const needed = versionsOf(situation.rule).some((r) => Array.isArray(r.appliesTo.hazards));
    if (!hazard && needed) throw new AnswerInputError("hazard_needed", "Choose the type of hazard.");
  }
  if (hazard && !HAZARD_CATEGORIES.some((c) => c.id === hazard)) throw new AnswerInputError("unknown_hazard", `There’s no hazard type called “${hazard}”.`);

  let landlord: LandlordType | undefined;
  if (asks.includes("landlord")) {
    landlord = options.landlord;
    if (!landlord) throw new AnswerInputError("landlord_needed", "Choose the type of landlord.");
    if (!LANDLORD_TYPES.some((l) => l.id === landlord)) throw new AnswerInputError("unknown_landlord", `There’s no landlord type called “${landlord}”.`);
  }

  const info = HAZARD_CATEGORIES.find((c) => c.id === hazard);
  const common = {
    format: ANSWER_FORMAT,
    situation: { id: situation.id, label: situation.label, family: ruleFamily(situation), familyTitle: familyTitle(ruleFamily(situation)) },
    startedAt: when(startedAt),
    hazard: info ? { id: info.id, label: info.label, note: info.note ?? null } : null,
    landlord: landlord ? { id: landlord, label: LANDLORD_TYPES.find((l) => l.id === landlord)!.label } : null,
  };

  const found = ruleApplying(situation.rule, startedAt, { hazard, landlord });
  if (!found.rule) {
    const latest = versionsOf(situation.rule).at(-1)!;
    return {
      ...common,
      status: "not_covered",
      reason: found.reason,
      explanation: notCoveredText(found.reason, situation, startedAt, hazard),
      rule: { id: latest.id, label: latest.label },
      sources: sources(latest),
      disclaimer: NOT_LEGAL_ADVICE,
    };
  }

  const rule = found.rule;
  const now = options.now;
  const main = deadline(rule, startedAt, now, calendar);
  const due = new Date(main.due.at);

  const alsoDue = (situation.also ?? []).flatMap((id) => {
    const r = ruleApplying(id, startedAt, { hazard, landlord }).rule;
    return r ? [deadline(r, startedAt, now, calendar)] : [];
  });

  const followOn = rule.followOn.map((id): FollowOn => {
    const r = ruleFor(id, due) ?? versionsOf(id).at(-1)!;
    const applies = ruleApplying(id, due, { hazard, landlord }).rule;
    return {
      rule: ref(r),
      starts: r.starts.text,
      timeLimit: durationText(r.duration),
      latestDue: applies ? when(computeDue(applies, due, calendar)) : null,
    };
  });

  const usual = usualExtendedDue(rule, due, calendar);
  const notes: string[] = [];
  if (situation.note) notes.push(situation.note);
  if (followOn.length) {
    notes.push(`The next deadlines start when this step is done. Each applies only if it fits what happened. The latest dates shown assume this step is done at the last moment, by ${main.due.text}.`);
  }
  const lastHoliday = calendar.lastKnownHoliday;
  const lastDue = [due, ...alsoDue.map((d) => new Date(d.due.at))].reduce((a, b) => (b > a ? b : a));
  if (lastHoliday && londonDate(lastDue) > lastHoliday) {
    notes.push(`Bank holidays are only known up to ${longDate(lastHoliday)}. A deadline after that may move when new bank holidays are announced.`);
  }

  return {
    ...common,
    status: "due",
    deadline: main,
    alsoDue,
    followOn,
    extension: { allowed: rule.extension.allowed, condition: rule.extension.condition, usualLatestDue: usual ? when(usual) : null },
    sources: sources(rule),
    review: rule.review
      ? { checked: true, by: rule.review.by, on: rule.review.on, text: `Checked by ${rule.review.by} on ${longDate(rule.review.on)}.` }
      : { checked: false, by: null, on: null, text: NOT_REVIEWED },
    notes,
    disclaimer: NOT_LEGAL_ADVICE,
  };
}

function ruleFamily(s: Situation): Family {
  return versionsOf(s.rule)[0]!.family;
}

/** The answer as plain text, for copying into an email or a case note. */
export function answerText(a: AnswerResult, link?: string): string {
  const lines = [a.situation.label, `Started: ${a.startedAt.text}`];
  if (a.hazard) lines.push(`Hazard: ${a.hazard.label}`);
  if (a.landlord) lines.push(`Landlord: ${a.landlord.label}`);
  lines.push("");
  if (a.status === "not_covered") {
    lines.push(`No deadline: ${a.explanation}`);
  } else {
    const d = a.deadline;
    lines.push(`${d.rule.label}`, `Due by: ${d.due.text} (${d.timeLimit})`, "", "How it was worked out:", ...d.steps.map((s) => `- ${s}`));
    for (const x of a.alsoDue) lines.push("", `${x.rule.label}`, `Due by: ${x.due.text} (${x.timeLimit})`);
    if (a.followOn.length) {
      lines.push("", "What may come next:");
      for (const f of a.followOn) lines.push(`- ${f.rule.label}: ${f.timeLimit}, ${lowerFirst(f.starts)}${f.latestDue ? `. At the latest: ${f.latestDue.text}` : ""}.`);
    }
    lines.push("", a.extension.allowed ? `More time: ${a.extension.condition}` : `More time: no. ${a.extension.condition}`);
    if (a.extension.usualLatestDue) lines.push(`Usual latest date with more time: ${a.extension.usualLatestDue.text}`);
    lines.push(`Rule: ${d.rule.id}, version ${d.rule.version}. ${a.review.text}`);
  }
  lines.push("", "The law:", ...a.sources.map((s) => `- ${s.title}${s.section ? `, ${s.section}` : ""}: ${s.url}`));
  if (link) lines.push("", `Check it: ${link}`);
  lines.push("", a.disclaimer);
  return lines.join("\n");
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

