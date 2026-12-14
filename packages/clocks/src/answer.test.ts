import { describe, expect, it } from "vitest";
import { SITUATIONS } from "@openhousing/legal-rules";
import { AnswerInputError, answer, answerText } from "./answer.js";
import { londonClock, londonInstant, londonInstants } from "./time.js";

const at = (iso: string) => new Date(iso);

describe("answer()", () => {
  it("gives the deadline, steps, follow-ons, sources and review status", () => {
    const a = answer("damp-and-mould", at("2026-12-24T16:55:00Z"), { now: at("2026-12-24T17:00:00Z") });
    expect(a.status).toBe("due");
    if (a.status !== "due") return;
    expect(a.deadline.due.at).toBe("2027-01-12T23:59:59.999Z");
    expect(a.deadline.due.text).toBe("Tuesday 12 January 2027 at 11:59pm");
    expect(a.deadline.rule).toEqual({ id: "awaab.significant.investigate", version: 2, label: "Awaab’s Law: investigate significant hazard" });
    expect(a.deadline.steps.length).toBeGreaterThan(2);
    expect(a.followOn.map((f) => f.rule.id)).toContain("awaab.significant.summary");
    expect(a.followOn.find((f) => f.rule.id === "awaab.significant.summary")?.latestDue?.at).toBe("2027-01-15T23:59:59.999Z");
    expect(a.review).toEqual({ checked: false, by: null, on: null, text: "This rule hasn’t yet been checked by a lawyer." });
    expect(a.sources[0]?.url).toMatch(/^https:\/\//);
    expect(a.disclaimer).toMatch(/isn’t legal advice/);
  });

  it("is plain JSON: it survives a round trip unchanged", () => {
    const a = answer("stage-1-complaint", at("2026-12-01T10:00:00Z"), { now: at("2026-12-01T10:00:00Z") });
    expect(JSON.parse(JSON.stringify(a))).toEqual(a);
  });

  it("gives deadlines that start at the same moment", () => {
    const a = answer("supplementary-work", at("2026-12-01T10:00:00Z"), { now: at("2026-12-01T10:00:00Z") });
    expect(a.status === "due" && a.alsoDue.map((d) => d.rule.id)).toEqual(["awaab.supplementary.start"]);
  });

  it("says why there's no deadline", () => {
    const water = answer("significant-hazard", at("2026-12-01T10:00:00Z"), { now: at("2026-12-01T10:00:00Z"), hazard: "water_supply" });
    expect(water.status === "not_covered" && water.reason).toBe("hazard_not_covered");
    const early = answer("significant-hazard", at("2026-11-01T10:00:00Z"), { now: at("2026-12-01T10:00:00Z"), hazard: "falls" });
    expect(early.status === "not_covered" && early.explanation).toMatch(/covers this type of hazard from Monday 30 November 2026/);
    const council = answer("stairs-information-request", at("2027-04-01T10:00:00Z"), { now: at("2027-04-01T10:00:00Z"), landlord: "local_authorities" });
    expect(council.status === "not_covered" && council.reason).toBe("landlord_not_covered");
    const before = answer("stairs-information-request", at("2027-03-01T10:00:00Z"), { now: at("2027-03-01T10:00:00Z"), landlord: "private_registered_providers" });
    expect(before.status === "not_covered" && before.explanation).toMatch(/from Thursday 1 April 2027/);
  });

  it("shows a hazard category's note", () => {
    const a = answer("immediate-danger", at("2026-12-01T10:00:00Z"), { now: at("2026-12-01T10:00:00Z"), hazard: "fire_explosion" });
    expect(a.hazard?.note).toMatch(/Fire Safety Order/);
  });

  it("refuses inputs it can't answer", () => {
    const now = at("2026-12-01T10:00:00Z");
    const code = (f: () => unknown) => { try { f(); } catch (e) { return (e as AnswerInputError).code; } return null; };
    expect(code(() => answer("no-such-thing", now, { now }))).toBe("unknown_situation");
    expect(code(() => answer("significant-hazard", now, { now }))).toBe("hazard_needed");
    expect(code(() => answer("significant-hazard", now, { now, hazard: "dragons" }))).toBe("unknown_hazard");
    expect(code(() => answer("stairs-information-request", now, { now }))).toBe("landlord_needed");
    expect(code(() => answer("stage-1-complaint", new Date(Number.NaN), { now }))).toBe("invalid_time");
  });

  it("every situation answers", () => {
    const now = at("2027-06-01T10:00:00Z");
    for (const s of SITUATIONS) {
      const a = answer(s.id, now, { now, hazard: "damp_mould", landlord: "private_registered_providers" });
      expect(a.status, s.id).toBe("due");
    }
  });
});

describe("from now", () => {
  const started = at("2026-12-01T10:00:00Z"); // stage 1 acknowledgement due Tuesday 8 December 2026
  const fromNow = (now: string) => {
    const a = answer("stage-1-complaint", started, { now: at(now) });
    return a.status === "due" ? a.deadline.fromNow : "";
  };
  it("counts working days ahead", () => expect(fromNow("2026-12-04T09:00:00Z")).toBe("2 working days from now"));
  it("says when it's due today", () => expect(fromNow("2026-12-08T09:00:00Z")).toBe("Due by the end of today"));
  it("counts days overdue", () => expect(fromNow("2026-12-11T09:00:00Z")).toBe("3 days overdue"));
  it("counts hours for an hours limit", () => {
    const a = answer("immediate-danger", at("2026-12-01T10:00:00Z"), { now: at("2026-12-01T13:30:00Z") });
    expect(a.status === "due" && a.deadline.fromNow).toBe("20 hours and 30 minutes from now");
    const late = answer("immediate-danger", at("2026-12-01T10:00:00Z"), { now: at("2026-12-02T13:30:00Z") });
    expect(late.status === "due" && late.deadline.fromNow).toBe("3 hours overdue");
  });
  it("counts calendar days for STAIRs", () => {
    const a = answer("stairs-information-request", at("2027-04-01T10:00:00Z"), { now: at("2027-04-01T10:00:00Z"), landlord: "private_registered_providers" });
    expect(a.status === "due" && a.deadline.fromNow).toBe("30 days from now");
  });
});

describe("answer as text", () => {
  it("includes the deadline, the law, the link and the disclaimer", () => {
    const a = answer("stage-1-complaint", at("2026-12-01T10:00:00Z"), { now: at("2026-12-01T10:00:00Z") });
    const text = answerText(a, "https://clocks.example/?situation=stage-1-complaint");
    expect(text).toContain("Due by: Tuesday 8 December 2026 at 11:59pm (5 working days)");
    expect(text).toContain("https://www.housing-ombudsman.org.uk/");
    expect(text).toContain("Check it: https://clocks.example/?situation=stage-1-complaint");
    expect(text).toContain("isn’t legal advice");
  });
});

describe("London local time", () => {
  it("reads a winter time as GMT and a summer time as BST", () => {
    expect(londonInstant("2026-12-24", "16:55").toISOString()).toBe("2026-12-24T16:55:00.000Z");
    expect(londonInstant("2026-07-01", "09:00").toISOString()).toBe("2026-07-01T08:00:00.000Z");
  });
  it("takes the first of a time that happens twice when the clocks go back", () => {
    expect(londonInstant("2026-10-25", "01:30").toISOString()).toBe("2026-10-25T00:30:00.000Z");
  });
  it("reads a time skipped when the clocks go forward as GMT", () => {
    expect(londonInstant("2027-03-28", "01:30").toISOString()).toBe("2027-03-28T01:30:00.000Z");
  });
  it("gives every instant a London time names: usually one", () => {
    expect(londonInstants("2026-12-24", "16:55").map((d) => d.toISOString())).toEqual(["2026-12-24T16:55:00.000Z"]);
    expect(londonInstants("2026-07-01", "09:00").map((d) => d.toISOString())).toEqual(["2026-07-01T08:00:00.000Z"]);
  });
  it("gives both instants, BST first, of a time that happens twice when the clocks go back", () => {
    // 25 October 2026: at 2am BST the clocks go back to 1am GMT, so 01:30 happens at 00:30 UTC and again at 01:30 UTC.
    expect(londonInstants("2026-10-25", "01:30").map((d) => d.toISOString())).toEqual(["2026-10-25T00:30:00.000Z", "2026-10-25T01:30:00.000Z"]);
    // The edges of the repeated hour: 00:59 and 02:00 happen once.
    expect(londonInstants("2026-10-25", "00:59").map((d) => d.toISOString())).toEqual(["2026-10-24T23:59:00.000Z"]);
    expect(londonInstants("2026-10-25", "02:00").map((d) => d.toISOString())).toEqual(["2026-10-25T02:00:00.000Z"]);
  });
  it("gives none for a time skipped when the clocks go forward", () => {
    // 28 March 2027: at 1am GMT the clocks go forward to 2am BST, so 01:00 to 01:59 never happen.
    expect(londonInstants("2027-03-28", "01:30")).toEqual([]);
    expect(londonInstants("2027-03-28", "01:00")).toEqual([]);
    expect(londonInstants("2027-03-28", "02:00").map((d) => d.toISOString())).toEqual(["2027-03-28T01:00:00.000Z"]);
  });
  it("agrees with londonInstant on its first instant", () => {
    for (const [date, time] of [["2026-12-24", "16:55"], ["2026-07-01", "09:00"], ["2026-10-25", "01:30"]] as const) {
      expect(londonInstants(date, time)[0]).toEqual(londonInstant(date, time));
    }
  });
  it("gives the London time of day", () => {
    expect(londonClock(at("2026-07-01T08:05:00Z"))).toBe("09:05");
  });
});
