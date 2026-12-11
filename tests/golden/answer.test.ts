// Runs every golden test case through answer(), the function the calculator
// uses, so the page gives the same answers as the engine.
import { describe, expect, it } from "vitest";
import { SITUATIONS, answer } from "@openhousing/clocks";
import { loadGoldenTests, loadRulePacks } from "../../scripts/lib/packs.js";
import { situationForCase } from "../lib/situation-for-case.js";

const { data } = loadRulePacks();
const { files } = loadGoldenTests(data);
const now = new Date("2026-12-11T12:00:00Z");

it("every rule can be reached from a situation", () => {
  for (const id of new Set(data.rules.map((r) => r.id))) {
    expect(SITUATIONS.some((s) => s.rule === id || s.also?.includes(id)), id).toBe(true);
  }
});

for (const { file, doc } of files) {
  describe(`${file} through answer()`, () => {
    for (const c of doc.cases) {
      it(c.name, () => {
        const { situation, also, hazard, landlord } = situationForCase(c);
        const result = answer(situation.id, new Date(c.trigger), { now, hazard, landlord });
        if (c.expect_not_covered) {
          if (also) {
            expect(result.status === "not_covered" || !result.alsoDue.some((d) => d.rule.id === c.rule), c.why).toBe(true);
            return;
          }
          expect(result.status, c.why).toBe("not_covered");
          if (result.status === "not_covered") expect(result.reason).toBe(c.expect_not_covered);
          return;
        }
        expect(result.status, c.why).toBe("due");
        if (result.status !== "due") return;
        const deadline = also ? result.alsoDue.find((d) => d.rule.id === c.rule)! : result.deadline;
        expect(deadline.rule.version).toBe(c.expect_version);
        expect(deadline.due.at, c.why).toBe(new Date(c.expect_due!).toISOString());
        if (c.expect_extension && !also) {
          expect(result.extension.allowed).toBe(c.expect_extension.allowed);
          if (c.expect_extension.usual_latest_due !== undefined) {
            const want = c.expect_extension.usual_latest_due;
            expect(result.extension.usualLatestDue?.at ?? null).toBe(want === null ? null : new Date(want).toISOString());
          }
        }
      });
    }
  });
}
