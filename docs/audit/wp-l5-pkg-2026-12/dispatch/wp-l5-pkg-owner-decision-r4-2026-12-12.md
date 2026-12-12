# Owner Decision — Remove Private Article Status and Complete WP-L5-PKG (r4)

| Field | Value |
|---|---|
| Source | Orca room `WP-l5`, message `b46baac1-4030-4d28-9b77-d3ae601498f8`, 2026-12-12 |
| Work package / Gate | `WP-L5-PKG` / `GATE-L5-PKG` (one each; no new WP, Gate, approval stage, retrospective audit or governance framework) |
| Versioned normative expression | `dispatch/wp-l5-pkg-contract-delta-r2-2026-12-12.md`, sha256 `883ba11c691a29670e9f7b57e8622695645a12ad96f2b99000fbe5060f0099c3`, committed in the candidate at `docs/wp-l5-pkg-contract-delta-r2.md` |
| Record status | Archive record. The delta carries the Owner's verbatim excerpts for §1 and §4–§7; §2 (scope mapping) and §3 (runtime) are summarized below with their operative effect. |

## 1. Product scope (verbatim, as carried by delta §1)

> REMOVE the article-level `private` publication status and `devPrivatePreview` configuration, including any associated
> preview or runtime behavior.
>
> KEEP the approved semantics of `draft`, `unlisted`, and `noindex`.
>
> Article encryption, password protection and decryption remain removed.
>
> No replacement privacy feature, compatibility alias or automatic migration mechanism.
>
> This removal applies only to the article publication status. Preserve npm `package.json` `private: true`, server-only
> configuration boundaries, credential protection, language-level private members and unrelated security controls.

## 2. Scope mapping and governance constraints (operative content)

- Record the amendment against `OD-03`, `OD-07`, `ICR-OD-16`, `ICR-OD-05` and every affected normative reference.
- Produce a versioned delta to the existing SPEC, PLAN and `WP-L5-PKG` acceptance contract; preserve historical frozen
  documents and receipts without rewriting them.
- Extend the WP write scope only as necessary for affected schemas, configuration, visibility predicates, attachments,
  routes, derived outputs, tests and repository documentation.
- Retain one WP (`WP-L5-PKG`), one Gate (`GATE-L5-PKG`), exactly one accountable Contractor and exactly one independent
  Gate Owner. No new WP, Gate, approval stage, retrospective audit or governance framework.
- The scope amendment is approved in the decision; no further approval is to be requested for the same bounded change.

## 3. Runtime (operative content)

- Codex + `gpt-6.3-astra`, High reasoning, separate fresh Contractor and Independent Gate Owner sessions; native
  subagents permitted within Contractor scope; no silent fallback or additional paid usage.
- Superseded on 2026-12-12 by the Owner's later room instruction `4ecc088c-3255-4bae-8918-5a7b6f83c28d`: switch to
  cursor + composer-2.5 and continue. The delivered Contractor and Gate sessions ran on cursor + composer-2.5.

## 4. Removal and migration safety (verbatim, as carried by delta §1)

> Remove the supported `private` article field, its default, public types, configuration, preview behavior and obsolete
> conditional branches.
>
> Retain only the minimum legacy rejection logic necessary to prevent accidental publication.
>
> Any resolved top-level legacy `private` frontmatter key, regardless of value, must fail closed with an actionable
> file-and-field diagnostic before public output is emitted.
>
> For previously private articles, suggest explicit author-controlled migration to `draft: true`. For `private: false`,
> suggest manual removal of the obsolete field.
>
> Do not automatically mutate, move, delete or publish author-owned content.
>
> Treat `devPrivatePreview` as a recognized removed configuration key under the existing P-13 diagnostic policy:
> actionable warning, no runtime effect, no privacy preview.
>
> Preserve the existing rejection of legacy encryption fields.

## 5. Attachment remediation (verbatim, as carried by delta §1)

> Fix the confirmed or independently reproduced in-contract attachment defects:
>
> - Repository-native YAML parser shim incorrectly used for post-frontmatter visibility.
> - Nested bundle attachment destination and actual route identity mismatch.
> - Bundle classification inconsistent with supported content extensions.
>
> Derive the correction from authoritative content and route contracts.
>
> Preserve valid attachment behavior, locale identity, lexical and realpath containment, collision protection and
> stale-output safety.
>
> Use the existing canonical visibility implementation. Do not introduce parallel policy systems or unnecessary
> abstraction.
>
> Update affected Suntory documentation, including obsolete encryption instructions. Identify necessary Firefly-Docs
> follow-up, but do not modify or merge another repository without authorization.

## 6. TDD and independent acceptance (verbatim, as carried by delta §1)

> Use genuine RED/GREEN tests. … Require a fresh independent execution of all amended P-01 through P-14 predicates
> against the exact new candidate and tarball. No inherited PASS. No weakened retained predicate. Required CI must be
> green.

## 7. Closeout and exclusions (verbatim, as carried by delta §1)

> Archive the Owner Decision, versioned contract delta, implementation evidence and independent Gate receipt under the
> existing audit-and-analysis policy. … PR #127 remains on HOLD pending final Owner integration authorization.

The decision also excludes, in its own words: no main merge, no npm publication, no deployment, no version bump, no
dependency-version change, no Stage-2 admission, and fail-closed throughout.

## 8. Disposition

Delivered candidate `7b216e8a431c7d76054b84134e8e5c3474acc5ff` (tree `6d1c8ecfcc19b1afa012ce2547964feed3d7faa5`),
independent `GATE-L5-PKG` verdict **PASS**, 14/14 amended predicates, required CI green at that commit. PR #127 remains
on HOLD; integration, publication, deployment and Stage-2 admission remain Owner-reserved and undecided.
