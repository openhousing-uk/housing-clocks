import { describe, expect, it } from "vitest";
import { RULES, ruleById } from "@openhousing/legal-rules";
import { WorkingCalendar } from "./calendar.js";
import { clockState, computeDue, describeClock, usualExtendedDue, warningsDue } from "./engine.js";
import { endOfLondonDay, londonDate, londonMidnight } from "./time.js";

const cal = new WorkingCalendar();
const iso = (d: Date) => d.toISOString();

describe("London time", () => {
  it("finds midnight in summer (BST) and winter (GMT)", () => {
    expect(iso(londonMidnight("2026-07-01"))).toBe("2026-06-30T23:00:00.000Z");
    expect(iso(londonMidnight("2026-12-01"))).toBe("2026-12-01T00:00:00.000Z");
  });

  it("handles the days the clocks change", () => {
    // 25 Oct 2026: clocks go back at 02:00 BST, so the day is 25 hours long.
    expect(iso(londonMidnight("2026-10-25"))).toBe("2026-10-24T23:00:00.000Z");
    expect(iso(endOfLondonDay("2026-10-25"))).toBe("2026-10-25T23:59:59.999Z");
    // 29 Mar 2026: clocks go forward at 01:00 GMT.
    expect(iso(endOfLondonDay("2026-03-29"))).toBe("2026-03-29T22:59:59.999Z");
  });

  it("dates an instant in London, not UTC", () => {
    expect(londonDate(new Date("2026-07-01T23:30:00Z"))).toBe("2026-07-02");
    expect(londonDate(new Date("2026-12-01T23:30:00Z"))).toBe("2026-12-01");
  });
});

describe("working-day calendar", () => {
  it("skips weekends and bank holidays", () => {
    expect(cal.isWorkingDay("2026-10-17")).toBe(false); // Saturday
    expect(cal.isWorkingDay("2026-12-28")).toBe(false); // Boxing Day substitute
    expect(cal.isWorkingDay("2026-12-29")).toBe(true);
    expect(cal.nthWorkingDay("2026-12-24", 2)).toBe("2026-12-29");
  });

  it("accepts extra holidays from the GOV.UK feed", () => {
    expect(new WorkingCalendar(["2026-10-20"]).isWorkingDay("2026-10-20")).toBe(false);
  });
});

describe("computeDue", () => {
  it("awaab.emergency: 24 hours from awareness, across the clock change", () => {
    const start = new Date("2026-10-24T09:40:00+01:00");
    expect(iso(computeDue(ruleById("awaab.emergency"), start, cal))).toBe("2026-10-25T08:40:00.000Z");
  });

  it("awaab.significant.investigate: 10 working days from the day after awareness", () => {
    // Aware Monday 19 Oct 2026 -> days 20 Oct .. 2 Nov.
    const due = computeDue(ruleById("awaab.significant.investigate"), new Date("2026-10-19T09:12:00+01:00"), cal);
    expect(londonDate(due)).toBe("2026-11-02");
    expect(iso(due)).toBe("2026-11-02T23:59:59.999Z");
  });

  it("a Friday evening report starts counting on Monday", () => {
    const due = computeDue(ruleById("complaint.stage1.ack"), new Date("2026-10-16T18:00:00+01:00"), cal);
    expect(londonDate(due)).toBe("2026-10-23");
  });

  it("skips Christmas bank holidays", () => {
    const due = computeDue(ruleById("complaint.stage1.ack"), new Date("2026-12-22T10:00:00Z"), cal);
    // 23, 24, 29, 30, 31 Dec (25 and 28 are bank holidays; 26-27 weekend)
    expect(londonDate(due)).toBe("2026-12-31");
  });

  it("stage 2 response: 20 working days", () => {
    expect(londonDate(computeDue(ruleById("complaint.stage2.respond"), new Date("2026-10-19T10:00:00+01:00"), cal))).toBe("2026-11-16");
  });

  it("supplementary work: 12 calendar weeks", () => {
    expect(londonDate(computeDue(ruleById("awaab.supplementary.start"), new Date("2026-10-19T10:00:00+01:00"), cal))).toBe("2027-01-11");
  });

  it("every rule produces a due date after its start", () => {
    const start = new Date("2026-10-19T10:00:00+01:00");
    for (const rule of RULES) expect(computeDue(rule, start, cal).getTime()).toBeGreaterThan(start.getTime());
  });
});

describe("clock state", () => {
  const started = new Date("2026-10-19T00:00:00Z");
  const due = new Date("2026-10-29T00:00:00Z");
  const c = { ruleId: "complaint.stage1.respond", startedAt: started, dueAt: due, extendedTo: null, status: "running" as const };

  it("is on track, then at risk at 80%, then breached", () => {
    expect(clockState(c, new Date("2026-10-20T00:00:00Z"))).toBe("on_track");
    expect(clockState(c, new Date("2026-10-27T00:00:00Z"))).toBe("at_risk");
    expect(clockState(c, new Date("2026-10-29T01:00:00Z"))).toBe("breached");
    expect(clockState({ ...c, status: "met" }, new Date("2026-11-30T00:00:00Z"))).toBe("met");
  });

  it("uses the extended due date", () => {
    expect(clockState({ ...c, extendedTo: new Date("2026-11-20T00:00:00Z") }, new Date("2026-10-29T01:00:00Z"))).toBe("on_track");
  });

  it("announces each warning once", () => {
    const now = new Date("2026-10-27T00:00:00Z");
    expect(warningsDue(c, now)).toEqual([0.5, 0.8]);
    expect(warningsDue({ ...c, warned: [0.5] }, now)).toEqual([0.8]);
  });

  it("describes time left in the designs' words", () => {
    const now = new Date("2026-10-19T09:00:00+01:00");
    const investigate = { ruleId: "awaab.significant.investigate", startedAt: now, dueAt: computeDue(ruleById("awaab.significant.investigate"), now, cal), extendedTo: null, status: "running" as const };
    expect(describeClock(investigate, now, cal)).toEqual({ due: "Mon 2 Nov", remaining: "10 working days left" });
    const emergency = { ruleId: "awaab.emergency", startedAt: new Date("2026-10-19T07:40:00+01:00"), dueAt: new Date("2026-10-20T07:40:00+01:00"), extendedTo: null, status: "running" as const };
    expect(describeClock(emergency, new Date("2026-10-20T05:30:00+01:00"), cal)).toEqual({ due: "Tue 7:40", remaining: "2 h 10 m left" });
    expect(describeClock(emergency, new Date("2026-10-20T09:40:00+01:00"), cal).remaining).toBe("2 hours over");
  });
});

describe("calendar days and extensions", () => {
  it("counts 30 calendar days from the day after, ignoring weekends and bank holidays", () => {
    // Received Thursday 1 April 2027: day 1 is Friday 2 April, day 30 is Saturday 1 May.
    const due = computeDue(ruleById("stairs.request.respond"), new Date("2027-04-01T09:00:00+01:00"), cal);
    expect(iso(due)).toBe("2027-05-01T22:59:59.999Z");
  });

  it("works out the usual most extra time from the original due date", () => {
    // Stage 1 response due Thursday 17 December 2026; 10 more working days skip Christmas and New Year.
    const rule = ruleById("complaint.stage1.respond");
    const due = computeDue(rule, new Date("2026-12-03T10:00:00Z"), cal);
    expect(iso(due)).toBe("2026-12-17T23:59:59.999Z");
    expect(iso(usualExtendedDue(rule, due, cal)!)).toBe("2027-01-05T23:59:59.999Z");
  });

  it("gives no extended date where none is allowed or no limit is set", () => {
    const now = new Date("2026-12-03T10:00:00Z");
    expect(usualExtendedDue(ruleById("awaab.significant.investigate"), now, cal)).toBeNull();
    expect(usualExtendedDue(ruleById("stairs.request.respond"), now, cal)).toBeNull();
  });
});

describe("injectable calendar", () => {
  it("can use only the bank holidays it is given", () => {
    const bare = WorkingCalendar.withHolidays(["2030-01-01"]);
    expect(bare.isWorkingDay("2026-12-28")).toBe(true);
    expect(bare.isWorkingDay("2030-01-01")).toBe(false);
    expect(bare.lastKnownHoliday).toBe("2030-01-01");
  });

  it("names bundled bank holidays", () => {
    expect(cal.holidayName("2026-12-28")).toBe("Boxing Day");
    expect(cal.holidayName("2026-12-29")).toBeNull();
  });
});
