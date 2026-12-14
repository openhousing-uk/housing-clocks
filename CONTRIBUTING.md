# Contributing

Thank you for helping make housing deadlines clearer. Contributions are welcome from anyone who works in, lives in or works with social housing: tenants and advocates, complaints and repairs staff, housing lawyers, system suppliers and developers.

## Ways to take part

| If you want to… | Do this | Git needed? |
|---|---|---|
| Say a deadline looks wrong | Fill in [A deadline looks wrong](https://github.com/openhousing-uk/housing-clocks/issues/new?template=wrong-deadline.yml) | No |
| Tell us the law has changed | Fill in [The law has changed](https://github.com/openhousing-uk/housing-clocks/issues/new?template=law-change.yml) | No |
| Say you'd use a hosted API | Fill in [I'd use a hosted API](https://github.com/openhousing-uk/housing-clocks/issues/new?template=hosted-api.yml) | No |
| Check a rule against the law | Comment on its issue or pull request, saying which source and paragraph you checked | No |
| Change a rule or add one | Follow [How to add a rule](docs/how-to-add-a-rule.md) and open a pull request | A little |
| Improve the code, the calculator or the docs | Open a pull request | Yes |

Maintainers turn agreed suggestions into changes, so an issue is always a good place to start.

## No personal data, ever

Never put a real tenant's, resident's or case's details anywhere in this project: not in issues, tests, examples or screenshots. Golden tests use made-up situations. A link from the calculator holds only the situation and the time, so it's safe to share.

## What's where

- `rules/`: the rule packs (YAML), one file per family, plus hazard categories and the calculator's situations. Checked against `schema/`.
- `tests/golden/`: the golden test cases, worked out by hand. Each one explains its answer in `why`.
- `packages/legal-rules`: loads the compiled rules. `packages/clocks`: the engine, London time, the working-day calendar and `answer()`.
- `site/`: the calculator and its pages. `pnpm site:build` builds them, and the `/v1/` files, into `_site/`.
- `docs/decisions.md`: choices made where the law or the spec was silent, and open questions.

## Rules about rules

- **Never change what a published rule version means.** A change in the law is a new version with a future start date. See [How to add a rule](docs/how-to-add-a-rule.md).
- **Every version has a legal source,** with a link and, where possible, a paragraph.
- **Golden test answers are worked out by hand,** not by running the engine, and explained in `why`.
- **Dates and durations live only in `rules/*.yaml`,** never in code. The dependency check enforces this.
- **Situation ids, rule ids and `/v1/` fields are permanent.** Add to them; never rename or remove one. A breaking change needs a new `/v2/` and the stewards' agreement.

## Rules about code

- **The engine is pure:** no network, no files and no reading the clock inside a calculation. Time and bank holidays are passed in.
- **London time, always.** Use the helpers in `packages/clocks/src/time.ts`, never the machine's time zone.
- **The calculator gets its answer only from `answer()`,** so a hosted API built later would return exactly what the page shows.
- **`@openhousing/legal-rules` has no runtime dependencies, and `@openhousing/clocks` depends only on it.**

## Plain English and accessibility

Everything people read is written plainly: short sentences, no jargon, British spelling. The calculator meets WCAG 2.2 AA. It must pass the axe checks in light and dark mode at 320 and 390px wide, and work with a keyboard alone. Automated checks catch some problems, not all: if you change how the page works, try it with a keyboard and on a phone too.

## Checks

Every pull request runs these. To run them yourself:

```bash
pnpm install
pnpm check                              # schemas, types, lint, unit and golden tests, purity, bank holidays
pnpm build                              # the packages build
pnpm pack:check                         # the packages as npm would publish them, installed and run through every golden test
pnpm exec playwright install chromium
pnpm check:site                         # builds the site and /v1/, then accessibility, phone widths and browser tests
```

## Licence of contributions

By contributing, you agree that your contribution is published under the project's licences: CC BY 4.0 for the rule packs, golden tests, schemas and text, and the Apache License 2.0 for code.
