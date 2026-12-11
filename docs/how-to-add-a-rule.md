# How to add a rule

This guide follows a change in the law from the moment someone spots it to a merged pull request. It's for anyone who changes `rules/`: stewards, contributors and suppliers who've found a mistake.

The short version: **a change in the law is a new rule version, with a future start date, its sources, hand-worked golden tests and a note of who checked it.** Never edit a version that's already published to change what it means.

## 1. Spotting a change

Changes usually arrive in one of three ways.

- **The operating model's regulation watcher.** Once a week, the [Open Housing Operating Model](https://github.com/openhousing-uk/open-housing-operating-model) checks GOV.UK and legislation.gov.uk and opens an issue labelled `regulation-watch` when a source changes or a dated change comes close. When one touches Awaab's Law (`awaabs-law`), the Complaint Handling Code (`complaint-handling-code`) or STAIRs (`rsh-stairs`), open a ["The law has changed" issue](https://github.com/openhousing-uk/housing-clocks/issues/new?template=law-change.yml) here and link to it.
- **Our own weekly check.** `pnpm rules:check` (the "Check rules against the operating model" workflow) compares our rules with the operating model's latest release. It fails when the register has a dated change that no rule version starts on, or when a rule links to a register entry or activity code that no longer exists.
- **Someone tells us,** through a ["The law has changed"](https://github.com/openhousing-uk/housing-clocks/issues/new?template=law-change.yml) or ["A deadline looks wrong"](https://github.com/openhousing-uk/housing-clocks/issues/new?template=wrong-deadline.yml) issue.

Don't change a rule because of a draft, a consultation or an announcement. Wait for the regulations, the final Code or the published policy, with a confirmed start date.

## 2. Deciding what kind of change it is

| What's changed | What to do |
|---|---|
| A time limit, a start, a hazard list, who's covered, or whether more time is allowed | Add a **new version** of the rule |
| A brand new deadline | Add a **new rule** (version 1), and usually a new situation |
| A source's address or paragraph number, a typo, clearer wording | Edit the existing version, with no change to its meaning |
| The law no longer sets the deadline | Set `effective_to` on the last version. Never delete a rule |

If you're unsure whether a change alters the meaning, treat it as a new version.

## 3. Writing the new version

Rules live in `rules/<family>.yaml`. The format is in `schema/rule-pack.schema.json`. Copy the latest version of the rule and change it:

```yaml
  - id: awaab.significant.investigate
    version: 3                      # one more than the last
    effective_from: "2027-10-01"    # the first London date the new law applies to
    effective_to: null
    supersedes: 2
    transition: new_triggers        # duties that arose before keep the old version
    change_note: Phase 3 adds noise and lighting. Timescales unchanged.
    review: null                    # stays empty until a lawyer has checked it
    sources:
      - title: The Hazards in Social Housing (…) (Amendment) Regulations 2027
        url: https://www.legislation.gov.uk/uksi/2027/…
        section: Regulation 2
        ohom_register_id: awaabs-law
```

Then set the previous version's `effective_to` to the same date (`"2027-10-01"`).

- **Dates are London dates.** A version applies to a duty whose trigger falls on or after `effective_from`, and before `effective_to`, in London time.
- **Every source needs a link** and, where it can, a section or paragraph. `ohom_register_id` names the matching entry in the operating model's regulation register.
- **Plain English** for `label`, `starts.text`, `extension.condition` and `change_note`: short sentences, no jargon, British spelling.
- **No dates or durations in code.** They live only in the YAML.
- **New hazard categories** go in `rules/hazard-categories.yaml`. **New start codes** need adding to `schema/rule-pack.schema.json` and `packages/legal-rules/src/types.ts`.
- **A new rule** usually needs a situation in `rules/situations.yaml`, so the calculator can offer it. Situation ids are permanent: never rename or remove one.

## 4. Working out the golden tests by hand

Every rule version needs at least one golden test that lands on it, and the check fails until it has one. Add cases to `tests/golden/<family>.yaml` (format: `schema/golden-tests.schema.json`).

**Work each answer out by hand, from the law and the GOV.UK bank holiday list. Don't run the engine to get it.** The point of a golden test is that a person checked it. Write the working in `why`, so anyone can follow it.

For a new version, include at least:

- **the boundary:** a trigger the day before it starts (the old version, or `expect_not_covered: not_in_force`) and one on the day it starts
- **around midnight:** a trigger just before and just after midnight London time on the start date, in UTC, so systems that use UTC get it right
- **a hard case:** a period that crosses a bank holiday, a weekend or a clock change, whichever the rule's counting is most likely to get wrong
- **anything it doesn't cover:** a hazard or type of landlord outside it, with `expect_not_covered`

```yaml
  - name: Phase 3 hazard reported on the day Phase 3 began
    rule: awaab.significant.investigate
    hazard: noise
    trigger: "2027-10-01T10:00:00+01:00"
    expect_version: 3
    expect_due: "2027-10-15T22:59:59.999Z"
    why: >-
      Reported Friday 1 October 2027. Day 1 is Monday 4 October: 4 to 8 October (5), 11 to 15 October (10).
      Due by the end of Friday 15 October, 11:59pm BST, which is 22:59:59.999 UTC.
```

Use made-up situations only. Never a real tenant, address or case.

## 5. Checking it

```bash
pnpm rules:build      # compiles rules/*.yaml into packages/legal-rules/data/rules.json
pnpm check            # schemas, types, lint, unit and golden tests, purity, bank holidays
pnpm site:build       # builds the calculator and /v1/ files, and runs every golden test against them
pnpm rules:check      # compares with the operating model
```

If a golden test fails, find out whether the test or the rule is wrong before changing either. If the engine can't count the new rule (a new kind of period, say), that's a code change: raise it in the issue first.

Try the calculator too (`pnpm site:serve`), and read the steps it shows for your new cases.

## 6. The pull request

Open a pull request that links to the issue. Fill in the checklist, including:

- **the source** you checked the rule against, with the paragraph
- **who checked it against the source,** and when. Before version 1.0, every rule change needs this note, even if it's the author. When a lawyer has reviewed a version, record it in `review` (`by`: name, qualification and organisation; `on`: the date).

A steward must approve it before it's merged (see [GOVERNANCE.md](../GOVERNANCE.md)). Changes to rules stay open for comment for at least 7 days, unless the law starts sooner.

## 7. After it's merged

- The site and the `/v1/` files are published automatically from `main`.
- Add an entry to `CHANGELOG.md`, and publish a release (see GOVERNANCE.md). A new rule or rule version is a minor release, such as 0.2.0. The release says which rules changed, so people checking their own systems know to run the golden tests again.
- Close the "The law has changed" issue, and comment on the operating model's `regulation-watch` issue if there was one.
