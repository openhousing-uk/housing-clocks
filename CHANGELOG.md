# Changelog

All notable changes are recorded here. Versions follow the rules in [GOVERNANCE.md](GOVERNANCE.md). When a release changes a rule, it says which, so anyone checking their own system knows to run the golden tests again.

## Unreleased

Nothing yet.

## 0.1.2: every instant a London time names

No rule or deadline has changed. You don't need to run the golden tests again.

- `@openhousing/clocks` has a new helper, `londonInstants(date, time)`. It gives every instant a London date and time names: usually one, two when the clocks go back and the time happens twice, and none when the clocks go forward and the time is skipped. `londonInstant` still gives the first (or reads a skipped time as GMT), as the calculator does. The new helper lets a system ask which time someone meant instead. The Open Housing connector needs it.
- `@openhousing/legal-rules` hasn't changed. It's released at 0.1.2 too, because the two packages are always released together.

## 0.1.1: the packages on npm

No rule or deadline has changed. You don't need to run the golden tests again.

- `@openhousing/legal-rules` and `@openhousing/clocks` are published on npm, with provenance. Each version is approved by a maintainer with two-factor authentication before it's published. Install them with `npm install @openhousing/clocks`.
- Each package has a README, and `@openhousing/legal-rules` includes the CC BY 4.0 licence for its data.
- A new check, `pnpm pack:check`, installs the packages as npm would publish them into an empty project and runs every golden test through them.

## 0.1.0: first release

The first release of Housing clocks: the legal deadlines social landlords in England must meet, as data, an engine and a calculator. No rule has yet been checked by a lawyer.

**Rules (18 rule versions, 16 rules)**
- **Awaab's Law**, from 27 October 2025, with Phase 2 from 30 November 2026:
  - investigate and make safe an emergency hazard (24 hours)
  - investigate a significant hazard (10 working days), for damp and mould, then for seven more types of hazard from Phase 2
  - investigate when the tenant asks for a physical inspection, before the investigation is finished or after one without an inspection (10 working days)
  - send a written summary (3 working days), begin safety work (5 working days), and make safe an emergency hazard an investigation finds (24 hours)
  - begin supplementary work (5 working days), and physically start it (12 weeks)
- **The Housing Ombudsman's Complaint Handling Code:** acknowledge (5 working days) and respond (10 working days at stage 1, 20 at stage 2). Responses count from acknowledgement. A response can usually be extended by up to the same again (more with good reason); an acknowledgement can't.
- **STAIRs**, for housing associations only: review a complaint about the publication scheme (30 calendar days, from 1 October 2026), and respond to an information request or a review request (30 calendar days, from 1 April 2027).
- **14 hazard categories,** following the HHSRS hazards as rewritten in June 2026, with a note on the fire hazards Awaab's Law doesn't cover.
- **76 golden test cases,** worked out by hand, covering bank holidays, Christmas, the clocks changing and the days new rules began.

**The calculator,** at clocks.openhousing.org.uk
- Pick what happened and when, and see the deadline, how it was worked out, what may come next, whether more time can be given and the law behind it.
- Copy the answer as text, or share a link that recreates it. Nothing you enter leaves your device.
- Meets WCAG 2.2 AA as far as we know: checked with axe-core in light and dark mode at 320, 390 and 1300px, and by hand with a keyboard. Not yet tested with disabled people.

**The rules as files,** under `/v1/`: `rules.json`, `rules.csv`, `golden-tests.json`, `bank-holidays.json` and `index.json`, each with a JSON Schema. Any website can fetch them. They're attached to this release too. See [Use the rules in your own system](https://clocks.openhousing.org.uk/api.html).

**Packages** (not yet on npm): `@openhousing/legal-rules`, the rules as data, and `@openhousing/clocks`, the engine and `answer()`.

**Licences:** Apache-2.0 for the code, CC BY 4.0 for the rules, tests and text.
