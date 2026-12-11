## What does this change?

<!-- e.g. Adds version 3 of awaab.significant.investigate for Awaab's Law Phase 3, from 1 October 2027 -->

## Why?

<!-- Link to the issue: Closes #... -->

## If it changes a rule

- **Source checked:** <!-- title, link and paragraph -->
- **Checked against the source by:** <!-- name, and the date. Required before version 1.0 -->

- [ ] A change in meaning is a new rule version with a future `effective_from`, and the previous version has a matching `effective_to`
- [ ] Every new version has at least one golden test, worked out by hand, with the working in `why`
- [ ] The golden tests cover the start date, around midnight London time, and a bank holiday, weekend or clock change
- [ ] No rule id, situation id or `/v1/` field was renamed or removed
- [ ] No personal data anywhere, including in examples

## Checks

- [ ] `pnpm check` passes (or the automatic check on this pull request is green)
- [ ] For changes to the calculator: tried with a keyboard alone, and at 320px wide
