// Ported from Frontdoor Commons rules.test.ts: the shape of the rule data.
import { describe, expect, it } from "vitest";
import { HAZARD_CATEGORIES, HAZARD_CATEGORY_IDS, RULES, RULE_IDS, RULE_VERSIONS, ruleById, ruleInForceOn, ruleVersion, versionsOf } from "./index.js";

describe("rule versions", () => {
  it("never overlap or leave gaps, and count up from 1", () => {
    for (const id of RULE_IDS) {
      const versions = versionsOf(id);
      versions.forEach((v, i) => {
        expect(v.version).toBe(i + 1);
        if (i > 0) {
          expect(v.supersedes).toBe(i);
          expect(versions[i - 1]!.effectiveTo).toBe(v.effectiveFrom);
        }
      });
      expect(versions[versions.length - 1]!.effectiveTo).toBeNull();
    }
  });

  it("each name a legal source and only start clocks for new triggers", () => {
    for (const r of RULE_VERSIONS) {
      expect(r.sources.length).toBeGreaterThan(0);
      for (const s of r.sources) {
        expect(s.title.length).toBeGreaterThan(10);
        expect(s.url).toMatch(/^https:\/\//);
      }
      expect(r.transition).toBe("new_triggers");
    }
  });

  it("are all unreviewed until someone qualified checks them", () => {
    for (const r of RULE_VERSIONS) expect(r.review).toBeNull();
  });

  it("only name hazards that exist and rules that exist", () => {
    for (const r of RULE_VERSIONS) {
      const h = r.appliesTo.hazards;
      if (Array.isArray(h)) for (const c of h) expect(HAZARD_CATEGORY_IDS).toContain(c);
      for (const next of r.followOn) expect(RULE_IDS).toContain(next);
    }
  });

  it("carry over every rule from Frontdoor Commons, plus the STAIRs rules and the added Awaab's Law rules", () => {
    expect([...RULE_IDS]).toEqual([
      "awaab.emergency", "awaab.emergency.safety_work", "awaab.significant.investigate",
      "awaab.significant.inspection_requested", "awaab.renewed.investigate", "awaab.significant.summary",
      "awaab.significant.safety_work", "awaab.supplementary.begin", "awaab.supplementary.start", "complaint.stage1.ack", "complaint.stage1.respond", "complaint.stage2.ack",
      "complaint.stage2.respond", "stairs.request.respond", "stairs.review.respond", "stairs.publication_scheme.review",
    ]);
    expect(RULES).toHaveLength(16);
    expect(RULE_VERSIONS).toHaveLength(18);
  });
});

describe("lookups", () => {
  it("find versions by id, number and date", () => {
    expect(ruleById("awaab.significant.investigate").version).toBe(2);
    expect(ruleVersion("awaab.significant.investigate", 1).appliesTo.hazards).toEqual(["damp_mould"]);
    expect(ruleInForceOn("stairs.review.respond", "2027-03-31")).toBeNull();
    expect(ruleInForceOn("stairs.review.respond", "2027-04-01")?.version).toBe(1);
    expect(() => ruleById("nope.nothing")).toThrow("Unknown clock rule nope.nothing");
  });

  it("notes the fire hazards Awaab's Law doesn't cover", () => {
    expect(HAZARD_CATEGORIES.find((c) => c.id === "fire_explosion")?.note).toMatch(/Fire Safety Order/);
    expect(HAZARD_CATEGORY_IDS).toHaveLength(14);
  });

  it("lists every possible next deadline after an investigation", () => {
    expect(ruleById("awaab.significant.investigate").followOn).toEqual([
      "awaab.significant.summary", "awaab.significant.safety_work", "awaab.emergency.safety_work",
      "awaab.supplementary.begin", "awaab.supplementary.start",
    ]);
  });

  it("STAIRs applies to housing associations only", () => {
    expect(ruleById("stairs.request.respond").appliesTo.landlords).toEqual(["private_registered_providers"]);
  });
});
