# Decisions and questions

This file records choices made where `SPEC.md` is silent, and questions for Richard. Newest milestone first.

## Questions for Richard

Nothing below was changed without your agreement. On 11 December 2026 you answered or agreed a recommendation on every question except who the legal reviewer will be.

### Open

- **Who the legal reviewer will be** (question 15). Every rule has `review: null` until someone qualified checks it, and the calculator says so.
- **Three from milestone 2:** the situation wording and ids, the message for council landlords under STAIRs, and setting up GitHub Pages. See "Questions for Richard (milestone 2)" below.
- **From milestone 3:** create the labels `hosted api`, `rule question` and `law change`, and decide whether Open Housing wants a shared code of conduct.

### Answered

1. **STAIRs: a period that ends on a weekend or bank holiday.** Answered 11 December 2026: don't move it. Plain calendar days.
2. **STAIRs: day 1.** Answered 11 December 2026: the day after the request arrives.
3. **STAIRs: acknowledgement.** Answered 11 December 2026: no rule, because the source says "promptly" with no number of days.
4. **STAIRs: extensions.** Answered 11 December 2026: keep them as they are, with the condition in words and no limit.
5. **STAIRs: publication scheme reviews.** Answered 11 December 2026: add a separate rule. Added as `stairs.publication_scheme.review`: 30 calendar days, from 1 October 2026, housing associations only, with a new start code `publication_complaint_received` and 6 hand-worked golden tests.
6. **Complaint responses count from acknowledgement.** Answered 11 December 2026: keep both start codes, `complaint_acknowledged` and `escalation_acknowledged`. (When Frontdoor Commons moves to these packages, it should stop starting the response clock at receipt, or it will start it twice.)
7. **Extensions for acknowledgements.** Answered 11 December 2026: no extension, as the Code says. Both acknowledgement rules now say the Code doesn't allow more time, and their golden tests were updated. This changes the meaning carried over from `rules.ts`.
8. **"Agreed" or "explained".** Answered 11 December 2026: use the Code's wording (explain the reason and give the new date). No change.
9. **Supplementary work: the 5-working-day limit.** Answered 11 December 2026: added as `awaab.supplementary.begin`, and agreed.
10. **Other Awaab's Law time limits.** Answered 11 December 2026: added as `awaab.emergency.safety_work`, `awaab.significant.inspection_requested` and `awaab.renewed.investigate`, and agreed.
11. **Which hazards Phase 2 covers.** Recommendation agreed 11 December 2026. The HHSRS schedule was rewritten on 23 June 2026 (SI 2026/571), and Phase 2 covers paragraphs 2, 3, 14A, 18A, 21, 22, 23, 23A and 29 (SI 2026/1195). Two categories straddled that line, so before `/v1/` is published:
    - `domestic_hygiene_pests` is now "Domestic hygiene, pests, refuse, sanitation and drainage" (paragraph 14A, in Phase 2)
    - `water_sanitation` is renamed `water_supply`, "Water supply" (paragraph 18, not in Phase 2)
    - `fire_explosion` is now "Fire and explosions" (paragraph 23A, in Phase 2), with a `note` that fire hazards from faults in the parts of a block covered by the Fire Safety Order aren't covered
    - new category `hot_surfaces`, "Flames and hot surfaces" (paragraph 25, not in Phase 2)
    - hazard categories can have an optional `note`

    Golden tests were updated and three were added (water supply and hot surfaces not covered; sanitation covered). Frontdoor Commons uses `water_sanitation` in one test and will need `water_supply` when it moves over.
12. **Phase 1 guidance.** Recommendation agreed: version 1 rules keep citing the Phase 2 guidance, which also explains Phase 1. No change.
13. **Definition changes in Phase 2.** Recommendation agreed: the version 2 change notes of `awaab.significant.investigate` and `awaab.significant.inspection_requested` now say Phase 2 changed the meaning of a significant hazard. No new version of `awaab.emergency`, because no time limit changed.
14. **Operating model activity codes.** Recommendation agreed: keep them. A steward should look again when the operating model changes.
15. **Legal reviewer.** Format agreed: `by` is the person's name, qualification and organisation (for example "A. Name, solicitor, Firm LLP"), `on` is the date, one review per version. **Still open: who.** Suggested: a housing solicitor or barrister, for example through the Housing Law Practitioners Association.
16. **Licences.** Agreed 11 December 2026: Apache-2.0 for the code (`LICENSE`) and CC BY 4.0 for the rule packs, golden tests, schemas, compiled data and calculator text (`LICENSE-DATA`). Both are the official texts, unchanged. `@openhousing/clocks` is `Apache-2.0`; `@openhousing/legal-rules` is `Apache-2.0 AND CC-BY-4.0`, because it ships the rule data. The README says which covers what, asks for credit as "Housing clocks, Open Housing", and notes the bank holiday dates come from GOV.UK under the Open Government Licence. (CLAUDE.md still says "No licence files"; you may want to update that line.)
17. **Follow-ons.** Recommendation agreed. After `awaab.significant.investigate`, `awaab.significant.inspection_requested` and `awaab.renewed.investigate`: written summary, safety work, emergency safety work, begin supplementary work and the 12-week supplementary limit. After `awaab.emergency`: the same, less emergency safety work. Each applies only if the investigation finds that kind of hazard or work; the calculator should show each with its `starts.text`.
18. **Which date picks the version for an inspection request.** Recommendation agreed: the request date, because regulation 21 means it always gives the right version. No change. In milestone 2, the calculator should say that a hazard reported before its phase began is covered once it's reported again.
19. **The "relevant day" for supplementary work.** Recommendation agreed: no new start code. `awaab.supplementary.begin` now starts "When the investigation that identifies supplementary work is completed, or the further investigation if one is needed first".
20. **Limits with no fixed time.** Recommendation agreed: further investigations, finishing supplementary work and temporary rehousing get no clock. The calculator can mention them in words.

### New Awaab's Law rules (agreed 11 December 2026)

- **`awaab.emergency.safety_work`**: 24 hours, counted from when an investigation that finds an emergency hazard (and the safety work it needs) is completed (regulation 5, condition 2).
- **`awaab.significant.inspection_requested`**, versions 1 and 2: if the tenant asks for a physical inspection before the investigation is finished, the investigation is due 10 working days from the day after the request, instead of the usual deadline (regulation 6, the "extended investigation period"). Its versions and hazards copy `awaab.significant.investigate`.
- **`awaab.renewed.investigate`**: if an investigation finished without a physical inspection and the tenant then asks for one, a renewed investigation is due 10 working days from the day after the request (regulation 7). It covers all hazards, because it only follows an Awaab's Law investigation.
- **`awaab.supplementary.begin`**: begin supplementary work, or take steps to, within 5 working days, starting the day after the investigation is completed (regulation 13(2)). Its condition explains the 12-week backstop, which stays in `awaab.supplementary.start`.
- **One new start code**, `physical_inspection_requested`, used by the inspection and renewed investigation rules.

Like every rule, they have `review: null` until someone qualified checks them (question 15). Their follow-ons were widened on 11 December 2026 (question 17).

## Publishing to npm (14 December 2026)

For the Open Housing connector (`openhousing-uk/connector`, its milestone 0), which needs the packages from npm. You agreed on 14 December 2026 to publish them under the `openhousing` organisation on npm.

- **Both packages are public,** version 0.1.1. It's a patch release: no rule or deadline changes, only how the packages are built and published. `v0.1.0` was tagged before there was an npm workflow, so the first npm release is `v0.1.1`.
- **What's published:** the JavaScript and type declarations in `dist/`, the data, a README and the licences. `legal-rules` includes `LICENSE-DATA` (CC BY 4.0), because its data is under that licence. `pnpm pack` swaps in `publishConfig.exports` (pointing at `dist/`) and turns `workspace:*` into the exact version, so `@openhousing/clocks` 0.1.1 depends on exactly `@openhousing/legal-rules` 0.1.1. They're released together.
- **`./package.json` is exported,** so a project using the packages can read their version (Housing updates shows it on its page).
- **`pnpm pack:check`** packs both packages, checks what's in them, installs them into an empty project with npm, typechecks against them, and runs all 76 golden tests through the installed `answer()`. It runs on every pull request, and before every publish.
- **`.github/workflows/npm.yml`** runs when a steward publishes a GitHub release. It runs every check, checks the tag matches all three versions, runs `pnpm pack:check`, then stages `legal-rules` and then `clocks` (see "Staged publishing" below). A version already on npm is skipped, so it's safe to run again.
- **Trusted publishing, not a token.** The workflow signs in to npm with OpenID Connect, so no npm token is stored in GitHub. npm adds provenance, which shows which commit and workflow built each version. It needs npm 11.5.1 or later; the workflow installs npm 11. It runs in a GitHub environment called `npm`, so you can require a steward's approval before anything is published.
- **The first publish.** npm's documentation doesn't say clearly whether trusted publishing can be set up for a package that has never been published. So the workflow also accepts an `NPM_TOKEN` secret in the `npm` environment, for the first publish only. Delete it afterwards.
- **`publishConfig.provenance` is true,** so publishing by hand from a laptop fails. Packages are published only from the workflow.
- **Staged publishing (14 December 2026).** The second try at `v0.1.1` signed in with the token, but npm asked for a one-time password (`EOTP`): npm is withdrawing direct publishing from tokens that skip two-factor authentication, and says to use trusted publishing or staged publishing. So the workflow now runs `npm stage publish` (npm 11.15 or later). npm holds each version, with its provenance, until a maintainer approves it on npmjs.com with two-factor authentication. Staging can create a package that doesn't exist yet, which settles the first-publish question; npm adds a placeholder version, `0.0.0-stage`, when it does. A person approving every release suits a project where a wrong version could mean a wrong legal deadline.
- **The workflow can be run by hand** for a tag ("Run workflow" in the Actions tab), so a fix to it no longer means deleting and recreating the release.
- **Fixed 14 December 2026:** the first `v0.1.1` release didn't publish, because the step that reads `NPM_TOKEN` was always skipped (a step's own `env` isn't available to its `if:`). It now checks in the shell. A release runs the workflow as it was at the tagged commit, so after the fix the `v0.1.1` release and tag were recreated on the new `main`. Nothing had reached npm, so the version didn't need to change.

## Every instant a London time names (0.1.2, 14 December 2026)

- **`londonInstants(date, time)`,** beside `londonInstant`. The Open Housing connector must refuse a London time that's ambiguous, instead of guessing, and was working that out itself. London time belongs here, so the helper moved here. `londonInstant` is unchanged, so no answer changes.
- **Both packages go to 0.1.2,** though `legal-rules` hasn't changed: they're always released together, and the npm workflow checks every version matches the tag. This release also tests trusted publishing for both packages.

## Milestone 3 decisions

- **README** is written for three readers in the spec's order: someone who wants a deadline, someone checking their own system, and someone using the code.
- **Hosted API demand:** a line in the README and `api.html`, and an issue form ("I'd use a hosted API") that asks which tool they'd call it from. Two more forms: "A deadline looks wrong" and "The law has changed". Each warns against including personal data.
- **Labels:** the forms apply the labels `hosted api`, `rule question` and `law change`. GitHub only applies labels that exist, so **Richard needs to create those three labels** in the repository (a GitHub setting, which I don't change).
- **`docs/how-to-add-a-rule.md`** follows a change from the operating model's `regulation-watch` issue (or our weekly `rules:check`, or a person) through a new rule version, hand-worked golden tests, the checks and a pull request, to a release.
- **`CONTRIBUTING.md` and `GOVERNANCE.md`** are adapted from the operating model's. A rule change needs a steward's approval, at least 7 days open for comment (less only if the law starts sooner), and, before 1.0, a note of who checked it against the source. The pull request template asks for that note. Version 1.0 should mark the point where every rule version has had a legal review. `CODEOWNERS` asks the stewards to review every change.
- **One version number** covers the rules, packages and `/v1/` files. A change to any deadline is a minor release.
- **Version 0.1.0** is set in all three `package.json` files, so `index.json` says 0.1.0. `CHANGELOG.md` has the 0.1.0 entry.
- **Releases:** `.github/workflows/release.yml` runs when a steward publishes a GitHub release. It checks the tag matches the version, rebuilds and checks the `/v1/` files, and attaches them to the release, as the operating model does with its CSV and JSON.
- **Not done, because it needs a commit, a push or GitHub:** nothing has been committed, so there's nothing to tag yet. To release: commit, push to `main` (which publishes the site), create the three labels, then publish a GitHub release tagged `v0.1.0`.
- **Not added:** a code of conduct. The operating model links one; Open Housing may want one shared across its projects.

## Milestone 2 decisions

### Situations and `answer()`

- **Situations are data**, in `rules/situations.yaml`, compiled into `rules.json` (so they're in `/v1/rules.json` too) and checked by `schema/situations.schema.json`. Each has a stable id, the wording a person would use, the rule it gives, the question for the start time, and what else it asks (the type of hazard or landlord). There are 16: 9 for Awaab’s Law, 4 for complaints and 3 for STAIRs. `pnpm validate` checks each points to a real rule, and asks for a hazard or landlord wherever its rule covers only some.
- **Every rule can be reached from a situation.** `awaab.supplementary.start` (12 weeks) has no situation of its own: it shows as "also due" with beginning supplementary work, because both start when the investigation finishes.
- **`answer(situation, startedAt, { now, hazard, landlord, calendar })`** returns plain JSON: the deadline (as an instant and in words), how far away it is, the steps, other deadlines from the same start, what may come next, whether more time is allowed, the sources, the rule id and version, the review status, notes and "This isn’t legal advice". If the law sets no deadline, it says why. Missing or unknown inputs throw `AnswerInputError` with a code, so a future API can turn them into a clear error. `now` is passed in, so the engine stays pure.
- **What may come next** shows each follow-on rule with when it starts and its time limit, and the latest date it could be due: the date if this step is done at its last moment. A follow-on's real start can't be known in advance.
- **The type of hazard is asked for every hazard report and inspection request,** including emergencies, as the spec says. For emergencies it doesn't change the deadline, but it shows the fire note.
- **The landlord type** is asked only for STAIRs. "Housing association (private registered provider)" and "Council (local authority)" are the labels.
- **"From now"** counts working days for working-day rules, calendar days for calendar-day and week rules, and hours and minutes for hour rules. Overdue is counted in days, or hours on the day it fell due.
- **`answerText()`** turns an answer into plain text for "Copy as text". It only formats what `answer()` returned.

### The calculator

- **One page, built by `pnpm site:build`** into `_site/` (not committed): esbuild bundles `site/app.ts` with the engine and rules. No server, no framework.
- **It reads only `answer()`.** The page reads the clock for "now" (the engine never does) and draws what `answer()` returns.
- **Nothing leaves the browser.** The pages set a Content Security Policy with `connect-src 'none'`, so the page can't send anything anywhere, and a test checks no request is made after it loads. Everything it needs is in the page and `app.js`, so it keeps working if the connection drops.
- **London time, whatever the device.** The date and time boxes are read as London time. A time that happens twice when the clocks go back is read as the first (BST) one; a time that doesn't exist when the clocks go forward is read as GMT. The page tests run the browser in New York time to prove it.
- **Share links** use the situation ids: `?situation=damp-and-mould&reported=2026-12-24T16:55&hazard=…&landlord=…`, with `reported` in London time. A `reported` value with a time zone, such as `2026-12-24T16:55:00Z`, works too, like the hosted API in the roadmap.
- **The answer updates as you change the form,** once everything is filled in. A screen reader hears a one-sentence summary each time (a polite live region). Pressing "Show the deadline" also moves focus to the answer, and shows what's missing next to the field.
- **The Open Housing look** comes from `openhousing-uk/openhousing-uk.github.io`: `site.css` copied unchanged as `site/openhousing.css` (MIT licence, credited in its header and the README), the fonts (SIL Open Font License) and the logo. The header links back to openhousing.org.uk. `site/clocks.css` adds the form and answer styles.
- **The name** "Housing clocks" is set once, in `site/site.json`, with the address and repository. The package names are the other place it appears, as the spec says.
- **No 404 page.** GitHub Pages' own one is used, because a custom page's links break at deeper addresses.

### The `/v1/` files

- **`rules.json`** is the compiled rules (now with `situations`), with a longer `about`.
- **`rules.csv`** has one row per rule version. Lists inside a cell are separated by ` | `. Lines end in CRLF, as RFC 4180 says, and the file is UTF-8 without a byte order mark. Its schema (`rules-csv.schema.json`) describes one row, and lists the columns in order; new columns can only go at the end.
- **`golden-tests.json`** is `{ about, families: [...] }`, where each family has exactly the format of a `tests/golden/*.yaml` file (`golden-tests-all.schema.json` refers to that schema).
- **`bank-holidays.json`** is the bundled copy.
- **`index.json`** gives the project version (from the root `package.json`, 0.0.0 until the first release), when it was built, the licence, each file's address and schema, and some counts.
- **The schemas** are published at `/schema/`, where their `$id`s point.
- **Checked as a stranger would:** `pnpm site:build` validates every file against its schema, checks the CSV against `rules.json`, and runs every golden test using only the published `rules.json` and `bank-holidays.json`, not the packages' own data.

### Checks

- **`pnpm site:check`** is the operating model's `check_site.py`, rewritten in TypeScript so the project needs no Python: axe-core WCAG 2.2 AA in light and dark mode, and phone widths. It runs axe at 1300, 390 and 320px wide (the operating model runs it at 1300px only), because CLAUDE.md asks for the axe checks at 320 and 390px. It covers the calculator empty and with four answers (due, not covered, STAIRs and a hazard with a note), `api.html` and `accessibility.html`. CI runs it in Chromium, and in Firefox and WebKit without blocking, like the operating model.
- **`pnpm site:test`** (Playwright) drives the calculator through a sample of 32 golden cases, checks share links, the screen reader summary, keyboard-only use, error messages, that no request is sent, and that a page on another address can fetch every `/v1/` file. CI runs it on every pull request. After each deploy, the publish workflow runs the cross-site test against the live site.
- **400% zoom** is covered by the 320px check: 1280px at 400% is 320px wide.

### Questions for Richard (milestone 2)

- **Situation wording.** The 16 situations are in `rules/situations.yaml` and listed on `api.html`. Their ids become a public promise once published, so it's worth checking the ids and wording before the first deploy.
- **The `landlord_not_covered` message** says councils answer requests under the Freedom of Information Act instead. Is that how you want to put it?
- **GitHub Pages setup** (yours to do): in the repository's Settings, Pages, choose "GitHub Actions" as the source, then set the custom domain `clocks.openhousing.org.uk` and its DNS record.

## Answers, 11 December 2026

Richard answered the questions about the `/v1/` format:

- **Start codes:** keep `complaint_acknowledged` and `escalation_acknowledged`. Responses start on acknowledgement.
- **Fields added to the spec's format:** keep all of them in `v1`: `starts.text`, `starts.event`, `extension.usual_limit`, and the `family`, `title` and `jurisdiction` pack header (also in the compiled `rules.json`).
- **Golden test format:** keep it as it is, including `expect_not_covered`, `expect_extension.usual_latest_due`, and `landlord` with the plural values used in `applies_to.landlords`.
- **New Awaab's Law time limits:** add them now. I drafted four rules (five versions), one new start code (`physical_inspection_requested`) and 16 hand-worked golden tests, and Richard agreed them as drafted. See "New Awaab's Law rules" under the questions.

So the `v1` format is settled. The open questions left change rule values or add rules, which a new rule version can do after publishing.

Later the same day Richard answered questions 1 to 5, 7 and 8 (see "Answered" above) and asked for a recommendation on the rest. Changes made from those answers: the new rule `stairs.publication_scheme.review` and its start code `publication_complaint_received`; no extensions for the two complaint acknowledgement rules. Richard then agreed all my recommendations on questions 11 to 20, and they were applied the same day (see "Answered"). Only the choice of legal reviewer is still open.

## Spec update, 6 December 2026

The spec now adds the `/v1/` static files, `answer()` and `api.html` to milestone 2, a line about a hosted API to milestone 3, and a roadmap. The milestone 1 section is unchanged, so no rule, golden test or engine behaviour changed. What I did now:

- **Schemas for the files that will be published.** `schema/rules.schema.json` describes the compiled `rules.json` (it reuses the rule pack definitions), and `schema/bank-holidays.schema.json` describes the bundled bank holidays. `pnpm validate` now checks both, so a change that would break the future `v1` format fails before it's published. The golden test schema already exists. `index.json` and `rules.csv` come in milestone 2.
- **Not built yet, on purpose:** `answer()`, situation ids, the `/v1/` files, `api.html` and the cross-site fetch test are milestone 2. The hosted API is on the roadmap and isn't to be built.
- **Still true for the hosted API later:** the engine stays pure and takes time and bank holidays as inputs, so `answer()` can run the same way in the page and in a serverless function.

## Milestone 1 decisions

### Rule pack format

- **Data in snake_case, code in camelCase.** The YAML and the compiled `rules.json` use the field names in the spec. `@openhousing/legal-rules` gives the same data as camelCase TypeScript objects (`ClockRule`), so engine code reads naturally.
- **Fields added to the spec's list:**
  - `starts.text` ("When the landlord receives the complaint") and `starts.event` ("the complaint was received"), so the calculator and `explainDue` can use the rule's own words.
  - `extension.usual_limit`: the most extra time normally allowed, counted from the original due date, or null. Only the Complaint Handling Code responses have one.
  - Each pack has a `family`, `title` and `jurisdiction` at the top, and each rule repeats `family` and `jurisdiction`.
  - Start codes `complaint_acknowledged` and `escalation_acknowledged` (question 6, agreed), `physical_inspection_requested` (for the new Awaab's Law rules) and `publication_complaint_received` (question 5).
- **Hazard categories** are in `rules/hazard-categories.yaml`. They started with the same ids and labels as `rules.ts`; question 11 changed three and added one. The Phase 2 list is no longer a separate constant; it's the difference between version 1 and version 2 of `awaab.significant.investigate`, and `AWAAB_PHASE_2` is worked out from that.
- **`applies_to.landlords`** is both landlord types for Awaab's Law and the Complaint Handling Code, and private registered providers only for STAIRs.
- **Sources** link to the regulations as made on legislation.gov.uk, with the regulation number in `section`. Version 2 of the investigation rule also cites the amending regulations.
- **Compiled JSON is committed.** `pnpm rules:build` writes `packages/legal-rules/data/rules.json`; `pnpm validate` fails if it's out of date. That keeps `legal-rules` free of a YAML parser at runtime.
- **Checks beyond the schema** (in `scripts/lib/packs.ts`): versions count up from 1 with no gaps or overlaps, each later version supersedes the one before and has a change note, labels stay the same across versions, follow-on rules and hazard categories exist, Awaab's Law rules (and only they) list hazards, and an hours period can't start the next day.

### Engine

- **API kept**, with these changes for Frontdoor Commons to pick up when it moves over:
  - `ClockRule` fields: `startsNextWorkingDay` is now `startsNextDay`; `allowExtension` is now `extension.allowed`; `hazards` is now `appliesTo.hazards`; `source` (one) is now `sources` (a list); `reviewed` is now `review`; `start: "on_event"` is now `starts`.
  - `ruleFor` and `awaabRuleFor` (which take a `Date`) live in `@openhousing/clocks`, because `legal-rules` doesn't do London time. `legal-rules` has `ruleInForceOn(id, "YYYY-MM-DD")`.
  - `@openhousing/clocks` re-exports everything from `legal-rules` that the old `index.ts` exported.
- **New:** `ruleApplying(id, trigger, { hazard, landlord })` says which version applies or why none does (`not_in_force`, `hazard_not_covered`, `landlord_not_covered`). `usualExtendedDue(rule, due, calendar)` gives the latest date with the usual extension. `explainDue(rule, startedAt, calendar)` returns `{ due, steps }`.
- **How periods are counted:**
  - hours: straight through, in real time (so across a clock change London shows a different time of day)
  - working days: day 1 is the first working day on or after the start day
  - calendar days and weeks: every day counts; weeks are 7 × the value. This gives the same result as `rules.ts` for the 12-week rule.
  - a day-based deadline is the last moment of its London day (23:59:59.999), as before
- **Extensions** are counted the same way as the rule, starting the day after the original due date.
- **Display thresholds stay in code.** The 80% "at risk" point and the 24- and 48-hour switches in `describeClock` are how Frontdoor shows a clock, not law. Warnings use each rule's `warn_at`.

### Bank holidays

- The bundled list moved from TypeScript to `packages/clocks/data/bank-holidays.json`, with each holiday's name, so `explainDue` and the check script can use it.
- I ran `pnpm holidays:refresh` once. All 32 dates from Frontdoor Commons are unchanged; it added 2021 to 2023 and 2028 to 2029. Without this, `pnpm holidays:check` would have started failing on 28 December 2026.
- `new WorkingCalendar(extra)` adds dates to the bundled list (as before); `WorkingCalendar.withHolidays(list)` uses only the given list.

### Checks

- `pnpm deps:check` checks package dependencies, that package code imports only its own files (and `clocks` only `legal-rules` as well), that it reads no clock, network, randomness or process, and that it has no date or duration literals. ESLint also blocks `Date.now()`, `new Date()` and Node imports in package code.
- `pnpm rules:check` reads the latest operating model release from `openhousing-uk/open-housing-operating-model` (the old `RichardSage` address redirects there): the model CSV from the release, and the regulation register from the release tag. It checks only register entries that a rule links to, ignores changes with no full date (it lists them for information), and exits with an error if it finds anything. On 5 December 2026 against v0.3.0 it found nothing.

### Packages

- During development, each package's `exports` points at its TypeScript source, so tests and scripts need no build step. `publishConfig.exports` points at `dist/`, which is what's published (see "Publishing to npm"). `pnpm build` writes plain JavaScript and type declarations to each package's `dist/`.
