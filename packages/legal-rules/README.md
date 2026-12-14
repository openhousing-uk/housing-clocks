# @openhousing/legal-rules

The legal deadlines social landlords in England must meet, as versioned data with their sources: Awaab's Law, the Housing Ombudsman's Complaint Handling Code and STAIRs. Each rule version says when it's in force, who it covers, how the time is counted and which law it comes from.

It's part of [Housing clocks](https://github.com/openhousing-uk/housing-clocks), an Open Housing project. To work out an actual deadline, use [`@openhousing/clocks`](https://www.npmjs.com/package/@openhousing/clocks), which depends on this package.

**This isn't legal advice, and no rule has yet been checked by a lawyer.**

## Install

```bash
npm install @openhousing/legal-rules
```

You need Node 22 or later. It has no dependencies.

## Use

```ts
import { ruleInForceOn } from "@openhousing/legal-rules";

const rule = ruleInForceOn("awaab.significant.investigate", "2027-01-04");
console.log(rule?.duration, rule?.sources);
```

The same rules are published as files any system can read, at [clocks.openhousing.org.uk/api.html](https://clocks.openhousing.org.uk/api.html).

## Licence

Code: Apache License 2.0. The rules data (`data/rules.json`) is under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/) (CC BY 4.0): credit "Housing clocks, Open Housing". Both licences are included.
