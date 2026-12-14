# @openhousing/clocks

Works out when a legal deadline for a social landlord in England is due, in London time: Awaab's Law, the Housing Ombudsman's Complaint Handling Code and STAIRs. It counts working days, bank holidays and clock changes, and explains each deadline step by step.

It's part of [Housing clocks](https://github.com/openhousing-uk/housing-clocks), an Open Housing project. The [calculator at clocks.openhousing.org.uk](https://clocks.openhousing.org.uk/) uses this package to get every answer it shows.

**This isn't legal advice, and no rule has yet been checked by a lawyer.** Each answer says so.

## Install

```bash
npm install @openhousing/clocks
```

You need Node 22 or later. The package has no dependencies except [`@openhousing/legal-rules`](https://www.npmjs.com/package/@openhousing/legal-rules), which holds the rules as data.

## Use

```ts
import { answer } from "@openhousing/clocks";

const result = answer("damp-and-mould", new Date("2026-12-24T16:55:00Z"), { now: new Date() });
if (result.status === "due") console.log(result.deadline.due.text); // Tuesday 12 January 2027 at 11:59pm
```

`answer()` returns everything the calculator shows, as plain JSON: the deadline, how it was worked out, the rule and its version, the law behind it, and what may come next. Or it says why the situation isn't covered. `SITUATIONS` lists the situations it understands.

The package is pure: it reads no clock, files or network. You pass in the time, and it uses a bundled copy of the GOV.UK bank holidays (or a list you give it).

For lower-level use there's `ruleApplying()`, `computeDue()` and `explainDue()`.

## Check your own system

The [golden test cases](https://github.com/openhousing-uk/housing-clocks/tree/main/tests/golden) were worked out by hand, each with its working. Run them against your own system as well as this package.

## Versions

A patch release doesn't change any deadline. A minor release may: the changelog says which rules changed, so you know to run the golden tests again. See [GOVERNANCE.md](https://github.com/openhousing-uk/housing-clocks/blob/main/GOVERNANCE.md).

## Licence

Code: Apache License 2.0.
