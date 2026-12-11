# Build spec: Housing clocks

5 December 2026 · Richard Sage · for Claude Code

**Housing clocks** is an Open Housing project. It works out the legal deadlines social landlords in England must meet, the same way for everyone, with the law behind each one shown. It has three parts:

1. **Rule packs:** the legal timescales as data files, with their legal sources, dates in force and test cases.
2. **A clock engine:** a small TypeScript library that turns a rule and a start time into a due date, counting working days, bank holidays and UK clock changes correctly.
3. **A due-date calculator:** one public web page at `clocks.openhousing.org.uk` where anyone can pick a situation, enter when it started, and see the deadline and the law behind it.

It lives at `github.com/openhousing-uk/housing-clocks`.

## Why this project

The same deadlines apply to every social landlord, because the law sets them. Every landlord, housing management system, repairs contractor and complaints team works them out separately, sometimes wrongly, with no shared reference to check against. A single open, tested, sourced set of rules lets anyone check their own system, and lets tenants and advocates check a landlord's deadline.

Three sets of rules are in scope for the first release:
- **Awaab's Law:** emergency hazards and significant hazards. Phase 1 began on 27 October 2025, covering damp and mould. Phase 2 began on 30 November 2026, adding seven more hazard categories with the same timescales.
- **The Housing Ombudsman's Complaint Handling Code:** stage 1 and stage 2 acknowledgement and response.
- **STAIRs** (Social Tenant Access to Information Requirements): from 1 April 2027, housing associations must respond to tenants' information requests, and to review requests, within 30 calendar days. STAIRs applies to private registered providers only, not council landlords.

## How to use this spec

- Work one milestone at a time. Finish each one, with every check passing, then stop and summarise what you built, how to run it and what's left.
- Where this spec is silent, choose the simplest option that keeps the principles below, and record it in `docs/decisions.md`.
- Where this spec lists a **decision for Richard**, stop and ask. Don't guess.
- Never change a legal timescale, date or hazard list without Richard's agreement. If you think a rule is wrong, list it under "Questions for Richard" in `docs/decisions.md`.
- There is no personal data anywhere in this project, and there never should be. Test cases use made-up situations, never real ones.

## Principles

1. **Rules are data, not code.** Every timescale lives in a rule pack file with its legal source. Code never hard-codes a duration or a date.
2. **Rules are versioned by date.** A new law means a new version with a future effective date. A clock always uses the version in force when the duty arose (the trigger date), for life.
3. **Every rule shows where it comes from.** Each version has at least one legal source with a URL, and a review record that stays empty until someone qualified has checked it. The calculator shows both.
4. **The engine is pure.** No network, no storage, no clock reads inside calculations. The current time and the bank holiday list are passed in.
5. **London time, always.** Calculations happen in the Europe/London calendar. Results are absolute instants.
6. **Reusable from day one.** Other landlords and suppliers should be able to use the rule packs without the engine, and the engine without the calculator. The test cases are the most reusable part, so write them for people, not just for the test runner.
7. **Plain English and accessible.** Everything a person reads (labels, the calculator, the README) is written plainly. The calculator meets WCAG 2.2 AA.

## Starting point

The clock engine already exists in Richard's Frontdoor Commons project, at `~/claude/frontdoor-commons/packages/clocks/src/`:

| File | What it does |
| --- | --- |
| `rules.ts` | Every rule version as TypeScript: Awaab's Law (emergency, investigate, written summary, safety work, supplementary work; phase 1 and 2) and the Complaint Handling Code (stage 1 and 2, acknowledge and respond). It also has the 13 hazard categories and the phase 2 list |
| `engine.ts` | `computeDue`, clock state (on track, at risk, breached, met), warnings, and plain-words descriptions |
| `calendar.ts` | `WorkingCalendar`: working days excluding weekends and bank holidays |
| `bank-holidays.ts` | A bundled copy of the GOV.UK England and Wales bank holidays, 2024 to 2027 |
| `time.ts` | Europe/London date arithmetic |

There are tests in `engine.test.ts` and `rules.test.ts`. Copy these files in as the starting point and keep their behaviour. This project replaces milestone 1 of the Frontdoor Commons spec: Frontdoor Commons will later use housing clocks rather than its own copy.

## Repository layout

```
housing-clocks/
├── rules/                     rule packs (YAML), one file per family
│   ├── awaab.yaml
│   ├── complaint-handling-code.yaml
│   ├── stairs.yaml
│   └── hazard-categories.yaml
├── tests/golden/              golden test cases (YAML), one file per family
├── schema/                    JSON Schemas for rule packs and golden tests
├── packages/
│   ├── legal-rules/           loads, validates and exports the rule packs (compiled to JSON)
│   └── clocks/                the engine, the calendar and London time
├── site/                      the calculator: one static page, no build server
├── scripts/                   build, check sources, refresh bank holidays
├── docs/                      decisions.md, how-to-add-a-rule.md
├── README.md  CHANGELOG.md  CONTRIBUTING.md  GOVERNANCE.md
└── LICENSE (see Decisions)
```

Use pnpm workspaces, TypeScript, Vitest and ESLint, as in Frontdoor Commons. `packages/legal-rules` has no runtime dependencies. `packages/clocks` may depend only on `packages/legal-rules`. Enforce this with a dependency check in CI. Both packages build to plain JavaScript with type declarations, and are named `@openhousing/legal-rules` and `@openhousing/clocks`. Don't publish them to npm yet.

## Milestone 1: Rules as data, and the engine

**1.1 Rule pack format.** Move every rule version from `rules.ts` into YAML. A rule version has:

- `id` and `version`, for example `awaab.significant.investigate` and `2`
- `label` and `short_label`, written plainly
- `family`: `awaab`, `complaint` or `stairs`
- `jurisdiction`: `england`
- `applies_to`:
  - `landlords`: `private_registered_providers`, `local_authorities` or both. STAIRs is private registered providers only.
  - `hazards`: for Awaab's Law, the hazard categories that start this clock, or `all`
- `starts`: what starts the clock, in words and as a code: `aware_of_hazard`, `complaint_received`, `escalation_received`, `investigation_concluded`, `information_request_received`, `review_request_received`
- `duration`: a value and a unit, one of `hours`, `working_days`, `calendar_days` or `weeks`
- `starts_next_day`: true where the period begins the day after the trigger
- `effective_from`, `effective_to`, `supersedes`
- `transition`: `new_triggers` (the version only governs duties that arise on or after its date)
- `extension`: whether more time is allowed, and the condition in plain words. For example, Complaint Handling Code extensions must be agreed and explained to the resident; Awaab's Law has none
- `follow_on`: rule ids that start when this one is met
- `warn_at`: fractions of the period at which to warn, for example `[0.5, 0.8]`
- `met_by_message`: whether a message to the resident can meet it
- `sources`: one or more, each with a `title`, a `url` (legislation.gov.uk, GOV.UK or the Housing Ombudsman), a `section` where there is one, and the `ohom_register_id` of the matching entry in the Open Housing Operating Model's regulation register
- `ohom_activities`: the operating model activity codes this rule governs, for example the damp and mould activities in 11.5 or the complaint handling activities. Check the codes against the operating model's published data (see 1.6)
- `change_note`: what changed from the previous version, in plain words
- `review`: `{ by, on }` once someone qualified has checked it, otherwise empty

Write a JSON Schema for the format and validate every pack in CI.

**1.2 Content.**
- Carry over every rule and version from `rules.ts` unchanged in meaning, including the hazard categories.
- Add the legal source URLs that `rules.ts` leaves as null: the Awaab's Law regulations on legislation.gov.uk, the GOV.UK phase 1 and phase 2 guidance for landlords, and the Housing Ombudsman's Complaint Handling Code.
- Add two STAIRs rules, in force from 1 April 2027, for private registered providers only:
  - `stairs.request.respond`: respond to an information request within 30 calendar days of receipt. More time is allowed in exceptional circumstances, if the tenant is told when to expect a response.
  - `stairs.review.respond`: respond to a review request within 30 calendar days.

  Source: the STAIRs policy statement on GOV.UK. How a calendar-day period ending on a weekend or bank holiday is treated is a **question for Richard**: until he answers, count plain calendar days and record the question.
- Check every rule against its source before moving it, and list any doubt in `docs/decisions.md`.

**1.3 Golden tests.** For every rule version, write plain-language test cases as data, for example:

```yaml
- name: Significant damp hazard reported late on Christmas Eve
  rule: awaab.significant.investigate
  trigger: 2026-12-24T16:55:00Z
  expect_due: "..."   # worked out by hand, not by the engine
  why: The period starts the next working day. 25, 26 and 28 December are bank holidays, so ...
```

Cover:
- bank holidays and the Christmas and Easter periods
- the clocks changing, in both directions
- triggers just before and just after midnight London time
- triggers either side of every effective date. For example, a falls hazard on 29 November 2026 doesn't start a significant-hazard clock, and one on 30 November does
- STAIRs requests received just before and on 1 April 2027
- each extension case

Work out every `expect_due` by hand and explain it in `why`, so a person can check the case without running the code. The engine runs every case in CI.

**1.4 Bank holidays.** Keep the bundled England and Wales list. Add `pnpm holidays:refresh`, which updates it from `https://www.gov.uk/bank-holidays.json` and shows the difference. Make the calendar injectable, so a caller can pass a newer list. Fail CI if the bundled list ends within 12 months of today, with a message saying how to refresh it.

**1.5 The engine.** Keep the existing API (`computeDue`, `clockState`, `warningsDue`, `describeClock` and so on), reading rules through `@openhousing/legal-rules`. Add `calendar_days`. Add `explainDue(rule, startedAt, calendar)`, which returns the steps in plain words, for the calculator. For example: "The hazard was reported on Thursday 24 December. The period starts on the next working day, Tuesday 29 December, because 25, 26 and 28 December are bank holidays. Ten working days from then is …".

**1.6 Link to the operating model.** Add `pnpm rules:check`. It downloads the operating model's published data from its latest GitHub release and reports:
- every rule source with no matching regulation register entry
- every register entry with a dated change that no rule version reflects
- every `ohom_activities` code that doesn't exist in the model

It doesn't change any rule. Run it in CI weekly and on demand, not on every pull request, so an operating model release can't break someone else's change.

**Done when**
- Every rule from `rules.ts` is in a rule pack, plus the two STAIRs rules, and every pack passes the schema.
- There are golden tests for every rule version, covering everything in 1.3, and they all pass.
- `rules.ts` is gone, and no duration or date is hard-coded in TypeScript.
- Typecheck, lint, unit tests, golden tests and the dependency check all pass in CI.
- `docs/decisions.md` lists every question and doubt for Richard.

## Milestone 2: The due-date calculator

**What it does.** One page that answers "when is this due?" for staff, tenants and advocates.

1. **Pick a situation**, worded the way a person would say it, grouped by family. For example: "A tenant reported damp and mould", "A tenant reported a hazard that's an immediate danger", "We received a stage 1 complaint", "A tenant asked for information (STAIRs)". For Awaab's Law, also pick the type of hazard, from the hazard categories.
2. **Say when it started**: date and time, defaulting to now.
3. **Choose the landlord type** only where it matters (STAIRs).
4. **See the answer:**
   - the deadline, in large text: day, date and time
   - "X working days from now", or "X days overdue"
   - the steps from `explainDue`
   - any follow-on deadlines, such as the written summary and the safety work after an investigation
   - whether more time can be agreed, and on what condition
   - the law behind it, linked
   - the rule's review status. If nobody has checked it yet, say so plainly: "This rule hasn't yet been checked by a lawyer."
5. **Copy or share:** a link that recreates the calculation, with the inputs in the URL, and a "copy as text" button.

Show "This isn't legal advice" near the answer, not hidden in a footer.

**How it's built.**
- One static page in `site/`, using the compiled rule packs and engine, with no server.
- It works offline once loaded. Nothing you enter leaves the browser.
- Use the Open Housing look from `openhousing-uk/openhousing-uk.github.io`: its `site.css`, fonts and logo, with a link back to openhousing.org.uk.
- Meet WCAG 2.2 AA:
  - real form controls with labels
  - the answer announced to screen readers when it changes
  - works at 320px wide and at 400% zoom
  - keyboard only
  - light and dark mode
- Copy the accessibility checks from the operating model (`scripts/check_site.py`: Playwright and axe-core, light and dark, 320 and 390px). Run them in CI on every pull request.
- Add a short accessibility statement page, like the operating model's.

**Publishing.** A GitHub Actions workflow builds the site and publishes it with GitHub Pages on every merge to `main`. Richard will set the custom domain `clocks.openhousing.org.uk` himself (see "Setting up").

**Also publish the rules as a static API.** Most housing management systems are written in .NET or Java, and many small associations build in Power Automate or a CRM, so they can't use the TypeScript packages. Publish the rules as versioned files at fixed addresses, so any system in any language can download them, cache them and check its own answers against the golden tests. No server is needed.

| Address | Contents |
| --- | --- |
| `/v1/rules.json` | Every rule version, in the rule pack format, plus the hazard categories |
| `/v1/rules.csv` | One row per rule version, for spreadsheets |
| `/v1/golden-tests.json` | Every golden test case, with its expected answer and its `why` |
| `/v1/bank-holidays.json` | The England and Wales bank holidays the rules and tests use |
| `/v1/index.json` | What's here: the project version, when it was built, each file's address, and the JSON Schema for each |

Rules for the `v1` files:
- **`v1` is a promise.** You can add fields and rules, but never rename, remove or change the meaning of one. A breaking change means a new `/v2/`, with `/v1/` kept for at least 12 months and the change announced in the changelog.
- **Validate before publishing.** CI validates every file against its schema, and checks that `golden-tests.json` passes against `rules.json` using the engine.
- **Write `site/api.html`, "Use the rules in your own system".** It explains:
  - the files and their addresses
  - the stability promise
  - how to check a system against the golden tests
  - how to stay up to date: watch the GitHub releases, or check `index.json`
  - that for anything legally binding, a system should hold and test its own copy of the rules, not fetch them at the moment of a decision

  Link to it from the calculator and the README.
- **Allow use from other sites.** GitHub Pages serves these files to any website, so browser-based tools can fetch them directly. Check this works with a Playwright test that fetches `/v1/rules.json` from a page on another address.

**Design for a hosted API later.** Don't build one now (see Roadmap), but make it easy:
- Keep the engine pure, as the principles say.
- Add one function, `answer(situation, reportedAt, options)`, that returns everything the calculator shows, as a plain JSON-serialisable object:
  - the deadline
  - the steps in plain words
  - follow-on deadlines
  - extension rules
  - legal sources
  - rule id and version
  - review status

  The calculator should use only this function to get its answer, so a future API returns exactly what the page shows.
- Give each situation a stable, readable id, such as `damp-and-mould`, `immediate-danger`, `stage-1-complaint` and `stairs-information-request`. Use these ids in the calculator's share links, so the same ids will work in an API.

**Done when**
- The calculator gives the right answer for every golden test case. Add a test that drives the page with Playwright for a sample of them.
- The accessibility checks pass on every page, including `api.html`, in light and dark mode, at 320 and 390px.
- The site builds and deploys from `main`, with every `/v1/` file published, valid against its schema, and fetchable from another site.
- The calculator gets its answer only through `answer()`.

## Milestone 3: First release

- Write the README for three readers, in this order:
  - someone who wants a deadline: the link to the calculator
  - someone who wants to check their own system: the `/v1/` files, `api.html` and the golden tests
  - someone who wants to use the code: the packages
- Add a line to the README and `api.html` asking anyone who'd use a hosted API to say so in a GitHub issue, and which tool they'd call it from. Add a `hosted api` label for those issues.
- Write `docs/how-to-add-a-rule.md`: how a change in the law becomes a reviewed rule version, from the regulation watcher's issue in the operating model to a merged pull request here.
- Add `CONTRIBUTING.md` and `GOVERNANCE.md`, adapted from the operating model's. A change to a rule needs approval from a steward and, before version 1.0, a note of who checked it against the source.
- Tag version `0.1.0`, with a changelog entry and the published files attached to the GitHub release.

**Done when** the release is tagged and the README, contribution guide and governance are in place.

## Decisions for Richard

Ask before acting on any of these.

1. **Licences.** The suggestion is Apache-2.0 for the code, so suppliers can build it into their systems without legal worries, and CC BY 4.0 for the rule packs, golden tests and calculator text, as for the operating model. Don't add licence files until Richard confirms.
2. **Name.** "Housing clocks" is the working name. Keep it in one place (the site's config and the package names) so it's easy to change.
3. **A legal reviewer.** Every rule shows "not yet checked by a lawyer" until someone qualified signs it off. Who, and how is their review recorded?
4. **STAIRs details:**
   - how a 30-day period ending on a weekend or bank holiday is treated
   - whether there's an acknowledgement deadline
   - how "exceptional circumstances" extensions should be shown
5. **Awaab's Law phase 3,** expected in 2027. Don't add it until it has a confirmed date and published regulations.
6. **Publishing to npm,** under an `@openhousing` scope, after 0.1.0.

## Roadmap: build when there's demand

These need their own spec before work starts. Don't build them in milestones 1 to 3.

**A hosted API.** A small web service that wraps `answer()`, for tools that can call a web address but can't run code, such as Power Automate, Power Apps and CRMs:

```
GET /v1/due?situation=damp-and-mould&reported=2026-12-24T16:55:00Z
```

It returns the same JSON as `answer()`. Build it when two or three organisations say they'd use it; ask when the calculator is announced. The intended shape:
- **Where it runs:** a free serverless platform, such as Cloudflare Workers, at `api.clocks.openhousing.org.uk`.
- **Stateless:** no database, no accounts and no API keys.
- **No logging** of requests beyond counts. Requests hold no personal data, and it should stay that way.
- **Versioned** like the static files: `/v1/` never breaks.
- **Honest about its limits:**
  - no uptime guarantee, stated plainly
  - every answer names the rule version it used and its review status
  - the documentation says it's for checking and for low-code tools, and that legally binding systems should hold their own copy of the rules

**Packages for other languages,** such as .NET or Python, only if a supplier or landlord offers to help look after one. The static files and golden tests mean anyone can write their own and prove it's right.

## Not in scope

- Storing, tracking or reminding anyone about clocks. This project calculates; it doesn't keep records. That's for Frontdoor Commons and landlords' own systems.
- Compliance cycles, such as gas safety, electrical checks and fire risk assessments. They're a good later rule family, but they're not request deadlines.
- Wales, Scotland and Northern Ireland. Keep `jurisdiction` in the format so they can be added.
- Accounts, analytics, cookies or tracking of any kind on the calculator.
