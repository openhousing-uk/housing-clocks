// Ported from Frontdoor Commons rules.test.ts: which version applies, by trigger date.
import { describe, expect, it } from "vitest";
import { AWAAB_PHASE_2, HAZARD_CATEGORY_IDS, awaabCoverageFrom, ruleVersion } from "@openhousing/legal-rules";
import { awaabRuleFor, ruleApplying, ruleFor } from "./applicable.js";

describe("rule versions by trigger date", () => {
  it("switch at midnight London time on the effective date", () => {
    // 23:59 on 29 November is still Phase 1; 00:00 on 30 November (GMT) is Phase 2.
    expect(ruleFor("awaab.significant.investigate", new Date("2026-11-29T23:59:00Z"))!.version).toBe(1);
    expect(ruleFor("awaab.significant.investigate", new Date("2026-11-30T00:00:00Z"))!.version).toBe(2);
    expect(ruleFor("awaab.significant.investigate", new Date("2025-10-26T12:00:00Z"))).toBeNull();
  });

  it("use the London date in summer time", () => {
    // 23:30 UTC on 31 March 2027 is 00:30 on 1 April in London.
    expect(ruleFor("stairs.request.respond", new Date("2027-03-31T22:30:00Z"))).toBeNull();
    expect(ruleFor("stairs.request.respond", new Date("2027-03-31T23:30:00Z"))!.version).toBe(1);
  });
});

describe("Awaab's Law Phase 2", () => {
  const before = new Date("2026-11-29T10:00:00Z");
  const after = new Date("2026-12-01T10:00:00Z");

  it("covers damp and mould throughout, and the seven new categories from 30 November 2026", () => {
    expect(AWAAB_PHASE_2).toHaveLength(7);
    expect(awaabRuleFor("significant", "damp_mould", before)?.version).toBe(1);
    expect(awaabRuleFor("significant", "damp_mould", after)?.version).toBe(2);
    for (const c of AWAAB_PHASE_2) {
      expect(awaabRuleFor("significant", c, before)).toBeNull();
      expect(awaabRuleFor("significant", c, after)?.id).toBe("awaab.significant.investigate");
      expect(awaabCoverageFrom(c)).toBe("2026-11-30");
    }
  });

  it("leaves other significant hazards to staff, but covers every emergency", () => {
    expect(awaabRuleFor("significant", "water_supply", after)).toBeNull();
    expect(awaabRuleFor("significant", "hot_surfaces", after)).toBeNull();
    for (const c of HAZARD_CATEGORY_IDS) expect(awaabRuleFor("emergency", c, before)?.id).toBe("awaab.emergency");
  });

  it("keeps the timescales the same", () => {
    expect(ruleVersion("awaab.significant.investigate", 2).duration).toEqual(ruleVersion("awaab.significant.investigate", 1).duration);
  });
});

describe("ruleApplying", () => {
  const april = new Date("2027-04-01T09:00:00+01:00");
  it("says why no clock starts", () => {
    expect(ruleApplying("stairs.request.respond", new Date("2027-03-31T12:00:00+01:00")).reason).toBe("not_in_force");
    expect(ruleApplying("stairs.request.respond", april, { landlord: "local_authorities" }).reason).toBe("landlord_not_covered");
    expect(ruleApplying("awaab.significant.investigate", april, { hazard: "pollutants" }).reason).toBe("hazard_not_covered");
    expect(ruleApplying("stairs.request.respond", april, { landlord: "private_registered_providers" }).rule?.version).toBe(1);
  });
});
