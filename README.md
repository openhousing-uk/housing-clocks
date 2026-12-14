# Housing clocks

Housing clocks works out the legal deadlines social landlords in England must meet, the same way for everyone, with the law behind each one. It covers:

- **Awaab's Law:** emergency and significant hazards, from 27 October 2025 for damp and mould, and from 30 November 2026 for seven more types of hazard
- **The Housing Ombudsman's Complaint Handling Code:** acknowledging and responding at stage 1 and stage 2
- **STAIRs** (Social Tenant Access to Information Requirements): housing associations answering tenants' information requests and reviews, and complaints about their publication scheme

It's an [Open Housing](https://openhousing.org.uk/) project. Nothing here is legal advice, and no rule has yet been checked by a lawyer: each one says so until it has.

## I want to know when something is due

Use the calculator: **https://clocks.openhousing.org.uk**

Pick what happened and when. You'll see the deadline, how it was worked out, what may come next, whether more time can be given, and the law behind it. You can copy the answer as text, or share a link that recreates it. Nothing you enter leaves your device.

## I want to check my own system

If you build or run a housing management system, a CRM, a repairs system or a Power Automate flow, you can check it gets the same answers.

- **[Use the rules in your own system](https://clocks.openhousing.org.uk/api.html)** explains everything below.
- **The rules as files**, at fixed addresses, in any language: [`/v1/rules.json`](https://clocks.openhousing.org.uk/v1/rules.json), [`/v1/rules.csv`](https://clocks.openhousing.org.uk/v1/rules.csv), [`/v1/bank-holidays.json`](https://clocks.openhousing.org.uk/v1/bank-holidays.json) and [`/v1/index.json`](https://clocks.openhousing.org.uk/v1/index.json). Any website can fetch them.
- **The golden tests:** [`/v1/golden-tests.json`](https://clocks.openhousing.org.uk/v1/golden-tests.json), or the readable versions in [`tests/golden/`](tests/golden/). Each case was worked out by hand and says why its answer is right. They cover bank holidays, Christmas, the clocks changing and the days new rules began.
- **Our promise:** we add to the `/v1/` files but never rename, remove or change the meaning of a field. A breaking change gets a new `/v2/`, and `/v1/` stays for at least 12 months.

For decisions that have legal effect, keep your own copy of the rules and test it. Don't fetch the files at the moment of a decision.

**Would you use a hosted API?** We haven't built one. If your tool could call a web address but can't run code, such as Power Automate, Power Apps or a CRM, [tell us in a GitHub issue](https://github.com/openhousing-uk/housing-clocks/issues/new?template=hosted-api.yml) and say which tool you'd call it from. We'll build it when a few organisations say they would use it.

## I want to use the code

Two TypeScript packages on npm, with no runtime dependencies beyond each other. You need Node 22 or later.

```bash
npm install @openhousing/clocks
```

- **`@openhousing/legal-rules`** ([packages/legal-rules](packages/legal-rules)): every rule version as data, with its sources, dates in force and who it covers.
- **`@openhousing/clocks`** ([packages/clocks](packages/clocks)): the engine. It works in London time, counts working days, bank holidays and clock changes, and explains each deadline step by step. It's pure: you pass in the time and the bank holidays.

```ts
import { answer } from "@openhousing/clocks";

const result = answer("damp-and-mould", new Date("2026-12-24T16:55:00Z"), { now: new Date() });
if (result.status === "due") console.log(result.deadline.due.text); // Tuesday 12 January 2027 at 11:59pm
```

`answer()` returns everything the calculator shows, as plain JSON. For lower-level use there's `ruleApplying()`, `computeDue()` and `explainDue()`.

### Working on it

```bash
pnpm install
pnpm check            # schemas, types, lint, unit and golden tests, purity and bank holidays
pnpm build && pnpm pack:check   # the packages as npm would publish them, installed and tested
pnpm site:build       # builds the calculator and the /v1/ files into _site/, and checks them
pnpm site:serve       # serves _site/ at http://127.0.0.1:4173/
pnpm exec playwright install chromium
pnpm check:site       # accessibility, phone widths and browser tests
```

- The rules are in [`rules/`](rules/), one YAML file per family, checked against [`schema/`](schema/).
- [How to add a rule](docs/how-to-add-a-rule.md) explains how a change in the law becomes a reviewed rule version.
- [CONTRIBUTING.md](CONTRIBUTING.md) explains how to take part, and [GOVERNANCE.md](GOVERNANCE.md) how decisions are made.
- [docs/decisions.md](docs/decisions.md) records the choices made where the law or the spec was silent.

## Licences

- **Code** (everything in `packages/*/src`, `scripts`, `site` and the tests' code) is under the [Apache License 2.0](LICENSE).
- **Rule packs, golden tests, schemas and the calculator's text** (`rules/`, `tests/golden/*.yaml`, `schema/`, the compiled rule and bank holiday data, and the `/v1/` files) are under [Creative Commons Attribution 4.0](LICENSE-DATA). Please credit *Housing clocks, Open Housing*.

The bank holiday dates come from GOV.UK under the Open Government Licence v3.0. The Open Housing style sheet (`site/openhousing.css`) comes from the Open Housing homepage under the MIT licence, the fonts under the SIL Open Font License, and the logo under CC BY 4.0.
