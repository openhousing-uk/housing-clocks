import { describe, expect, it } from "vitest";
import { ruleById } from "@openhousing/legal-rules";
import { WorkingCalendar } from "./calendar.js";
import { computeDue } from "./engine.js";
import { explainDue } from "./explain.js";

const cal = new WorkingCalendar();

describe("explainDue", () => {
  it("explains a working-day period over Christmas", () => {
    const start = new Date("2026-12-24T16:55:00Z");
    const { due, steps } = explainDue(ruleById("awaab.significant.investigate"), start, cal);
    expect(due).toEqual(computeDue(ruleById("awaab.significant.investigate"), start, cal));
    expect(steps).toEqual([
      "The landlord became aware of the hazard on Thursday 24 December 2026 at 4:55pm.",
      "The period starts on the next working day, Tuesday 29 December 2026, because 25 and 28 December are bank holidays and 26 and 27 December are a weekend.",
      "10 working days, counting Tuesday 29 December 2026 as day 1, ends on Tuesday 12 January 2027. This leaves out weekends and the bank holiday on 1 January.",
      "So it’s due by the end of Tuesday 12 January 2027 (11:59pm London time).",
    ]);
  });

  it("explains an hours period across the clocks going back", () => {
    const { steps } = explainDue(ruleById("awaab.emergency"), new Date("2026-10-24T09:40:00+01:00"), cal);
    expect(steps).toEqual([
      "The landlord became aware of the hazard on Saturday 24 October 2026 at 9:40am.",
      "The time limit is 24 hours, counted straight through, including nights, weekends and bank holidays.",
      "The clocks go back an hour in between, so in London time it ends at 8:40am, not 9:40am.",
      "So it’s due by Sunday 25 October 2026 at 8:40am.",
    ]);
  });

  it("explains a calendar-day period that ends on a weekend", () => {
    const { steps } = explainDue(ruleById("stairs.request.respond"), new Date("2027-04-01T09:00:00+01:00"), cal);
    expect(steps[1]).toBe("The period starts the next day, Friday 2 April 2027.");
    expect(steps[2]).toBe(
      "30 calendar days, counting Friday 2 April 2027 as day 1 and including weekends and bank holidays, ends on Saturday 1 May 2027. That’s a weekend, but this rule counts every day, so the deadline doesn’t move.",
    );
  });

  it("explains a period that starts the next day without skipping", () => {
    const { steps } = explainDue(ruleById("complaint.stage1.ack"), new Date("2026-12-01T10:00:00Z"), cal);
    expect(steps[0]).toBe("The complaint was received on Tuesday 1 December 2026 at 10:00am.");
    expect(steps[1]).toBe("The period starts the next day, Wednesday 2 December 2026.");
    expect(steps[2]).toBe("5 working days, counting Wednesday 2 December 2026 as day 1, ends on Tuesday 8 December 2026. This leaves out weekends.");
  });
});
