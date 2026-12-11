// Which calculator situation gives a golden test case's rule, and the answers
// to give it. Shared by the answer() tests and the page tests.
import { SITUATIONS, type Situation } from "@openhousing/clocks";
import type { GoldenCase } from "../../scripts/lib/packs.js";

export type CaseInputs = { situation: Situation; also: boolean; hazard?: string; landlord?: "private_registered_providers" | "local_authorities" };

export function situationForCase(c: GoldenCase): CaseInputs {
  const fits = (s: Situation) => !s.hazard || !c.hazard || s.hazard === c.hazard;
  const main = SITUATIONS.find((s) => s.rule === c.rule && fits(s)) ?? SITUATIONS.find((s) => s.rule === c.rule);
  const alsoSituation = main ? null : SITUATIONS.find((s) => s.also?.includes(c.rule));
  const situation = main ?? alsoSituation;
  if (!situation) throw new Error(`No situation gives ${c.rule}`);
  const asks = situation.asks ?? [];
  return {
    situation,
    also: !main,
    hazard: asks.includes("hazard") ? (c.hazard ?? "damp_mould") : undefined,
    landlord: asks.includes("landlord") ? (c.landlord ?? "private_registered_providers") : undefined,
  };
}
