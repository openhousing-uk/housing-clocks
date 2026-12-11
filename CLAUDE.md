# Housing clocks: notes for Claude Code

Read `SPEC.md` first, then `docs/decisions.md` once it exists.

## What this is

An Open Housing project (github.com/openhousing-uk). It works out the legal deadlines social landlords in England must meet: Awaab's Law, the Housing Ombudsman's Complaint Handling Code and STAIRs. It has rule packs as data, a pure TypeScript engine, and a static calculator page.

## Rules you must follow

- **Never change a legal timescale, date, hazard list or rule meaning without Richard's agreement.** If something looks wrong, record it under "Questions for Richard" in `docs/decisions.md` and carry on.
- **No hard-coded durations or dates in code.** They live in `rules/*.yaml`.
- **Golden test answers are worked out by hand, not by running the engine.** Explain each one in its `why` field.
- **The engine is pure:** no network, file access or `Date.now()` inside calculations. Time and bank holidays are passed in.
- **London time.** Use the helpers in `packages/clocks/src/time.ts`. Never use the machine's time zone.
- **No personal data, ever.** Not in tests, fixtures, examples or issues.
- **Plain English** in everything people read. Short sentences, no jargon, British spelling.
- **Accessibility:** the calculator must pass the axe checks in light and dark mode at 320 and 390px, and work with a keyboard alone.
- **No licence files** until Richard confirms the licences (SPEC.md, Decisions).
- **Work one milestone at a time,** and stop at the end of each one with a summary.
- **Don't push, publish to npm or change GitHub settings.** Richard does those.
- **The `/v1/` files are a public contract.** Add to them, never rename, remove or change the meaning of a field. A breaking change needs Richard's agreement and a `/v2/`.
- **The calculator gets its answer only through `answer()`,** so a future hosted API returns exactly what the page shows.
- **Don't build the hosted API.** It's on the roadmap, to build when there's demand.

## Checks

Before saying a milestone is done, run typecheck, lint, unit tests, golden tests, the schema validation, the dependency check and (from milestone 2) the site accessibility checks. All must pass.
