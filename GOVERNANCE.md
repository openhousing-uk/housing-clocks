# Governance

Housing clocks is a small, open project. People may rely on its deadlines, so these rules aim to keep it accurate and trustworthy as more people contribute.

## Roles

- **Stewards** set the project's direction, review changes, merge them and publish releases. They're the `stewards` team in the [Open Housing organisation](https://github.com/openhousing-uk) on GitHub. Where this document says "maintainers", it means the stewards.
- **Contributors** are anyone who suggests, checks, discusses or edits.
- **Legal reviewers** are qualified people (solicitors, barristers or others with the right expertise) who check rule versions against their sources. A review is recorded in the rule version's `review` field: who (name, qualification and organisation) and when.
- **Organisation owners** manage the GitHub organisation. There should always be at least two.

The project was started by Richard Sage, who is its first steward.

## Stewards

Stewards should come from across the sector: landlords, tenants and advocates, suppliers, and people with legal, data or accessibility knowledge. No single organisation should make up most of the stewards. To become one, contribute for a while, then ask or be invited. The stewards agree new stewards between them. Stewards who are inactive for six months are thanked and moved to an emeritus list, and can come back at any time.

## How decisions are made

| Change | How it's decided |
|---|---|
| Typos, wording, code tidying, accessibility fixes | Any steward can merge after review |
| A source's link or paragraph, with no change of meaning | Any steward can merge after review |
| **A rule change:** a new rule, a new rule version, or a change to a hazard category | Approved by a steward, open for comment for at least 7 days (less only if the law starts sooner), with a note of who checked it against the source |
| A new situation in the calculator | Approved by a steward, open for comment for at least 7 days |
| A change to the `/v1/` format, or anything breaking it | Proposed in an issue first, open for at least 30 days, then decided by the stewards. A breaking change means a new `/v2/` |

**Before version 1.0, every rule change needs a note of who checked it against the source,** in the pull request, even when that's the author. Version 1.0 should mark the point where every rule version has had a legal review.

Stewards aim for consensus. When views differ, the deciding question is: *does this give the deadline the law actually sets, as a court or the Ombudsman would read it?* Where the law is unclear, the project says so in plain words rather than guessing, and records the choice in `docs/decisions.md`.

## What the project won't do

- Store, track or remind anyone about clocks, or keep any record of what people enter.
- Add rules from drafts, consultations or announcements. A rule needs published law, a final Code or a final policy, with a confirmed start date.
- Give legal advice. Every answer says so.
- Promote a product or supplier.

## Versions and releases

The project uses [semantic versioning](https://semver.org/). One version covers the rule packs, the packages and the `/v1/` files:

- **Patch** (0.1.**1**): wording, sources' links, fixes that don't change any deadline, and code fixes
- **Minor** (0.**2**.0): rules, rule versions, situations, hazard categories or fields added, and any change to a deadline
- **Major** (**1**.0.0): version 1.0, once every rule version has been legally reviewed; after that, only a breaking change to the packages

The `/v1/` files keep their own promise whatever the version number: fields are added, never renamed, removed or changed in meaning. A breaking change to them is a new `/v2/`, with `/v1/` kept for at least 12 months and the change announced in the changelog.

### Publishing a release

1. Update `version` in `package.json` and in both packages' `package.json` files. They always have the same version.
2. Move the "Unreleased" notes in `CHANGELOG.md` under the new version and date. Say which rules changed, so people checking their own systems know to run the golden tests again.
3. Merge to `main`. The site and `/v1/` files are published automatically.
4. Create a GitHub release with a tag such as `v0.1.1`. Two workflows run:
   - **Attach the published files** attaches the `/v1/` files to the release.
   - **Publish the packages to npm** checks everything again and stages `@openhousing/legal-rules` and `@openhousing/clocks` on npm, with provenance. If the `npm` environment asks for approval, a steward approves it in the Actions tab.
5. A maintainer of the `openhousing` organisation on npm approves the two staged versions, `legal-rules` first, at npmjs.com under **Staged Packages**, with two-factor authentication. Only then are they published.

Nobody publishes to npm by hand. The workflow signs in to npm with trusted publishing, so no npm token is kept, and a person approves every version with two-factor authentication. To run the workflow again for a tag (for example after fixing it), use **Run workflow** in the Actions tab and give the tag: there's no need to delete the release. Projects that depend on the packages, such as Housing updates and the Open Housing connector, move to a new version with their own pull request.

## Protecting the main branch

Every change reaches `main` through a pull request that:
- is approved by at least one steward who isn't its author
- passes the automatic checks (the **Checks** workflow: schemas, types, lint, unit and golden tests, purity, the site's accessibility and browser tests)

Nobody can force-push to `main`. Organisation owners can bypass these rules in an emergency, such as to fix a wrong deadline that's live, and should say why in the pull request.

## Accounts and the domain

`clocks.openhousing.org.uk` is part of the `openhousing.org.uk` domain, held for the Open Housing project as described in the operating model's governance.
