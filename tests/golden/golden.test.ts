// Runs every golden test case in tests/golden/*.yaml through the engine.
// The expected answers were worked out by hand; this checks the engine agrees.
import { describe, expect, it } from "vitest";
import { WorkingCalendar, computeDue, ruleApplying, usualExtendedDue } from "@openhousing/clocks";
import { loadGoldenTests, loadRulePacks } from "../../scripts/lib/packs.js";

const { data, problems: packProblems } = loadRulePacks();
const { files, problems } = loadGoldenTests(data);
const calendar = new WorkingCalendar();

it("the rule packs and golden test files are valid, and every rule version has a case", () => {
  expect([...packProblems, ...problems]).toEqual([]);
});

for (const { file, doc } of files) {
  describe(file, () => {
    for (const c of doc.cases) {
      it(c.name, () => {
        const trigger = new Date(c.trigger);
        const found = ruleApplying(c.rule, trigger, { hazard: c.hazard, landlord: c.landlord });
        if (c.expect_not_covered) {
          expect(found.rule, c.why).toBeNull();
          expect(found.reason).toBe(c.expect_not_covered);
          return;
        }
        expect(found.reason, c.why).toBeNull();
        const rule = found.rule!;
        expect(rule.version).toBe(c.expect_version);
        const due = computeDue(rule, trigger, calendar);
        expect(due.toISOString(), c.why).toBe(new Date(c.expect_due!).toISOString());
        if (c.expect_extension) {
          expect(rule.extension.allowed).toBe(c.expect_extension.allowed);
          if (c.expect_extension.usual_latest_due !== undefined) {
            const latest = usualExtendedDue(rule, due, calendar);
            expect(latest?.toISOString() ?? null).toBe(
              c.expect_extension.usual_latest_due === null ? null : new Date(c.expect_extension.usual_latest_due).toISOString(),
            );
          }
        }
      });
    }
  });
}
