# WP-L5-I4D contract — UTF-8 email links, Bilibili build-failure state, and LQIP regeneration (2026-12-13)

Work package `WP-L5-I4D`, acceptance gate `GATE-L5-I4D`, review `REV-L5-I4D`. Base: the `dev` head the
dispatch names (`ce93f7085fb4fbd3dba36cf893269fee6372c7de` when written). Provenance: upstream
`CuteLeaf/Firefly` PR #745 (`src/utils/email-utils.ts`, `src/plugins/rehype-email-protection.mjs`
hunks only), PR #744 (`src/utils/bilibili-utils.ts`, `src/pages/bilibili.astro`, i18n keys only) and
PR #747 (`scripts/generate-lqips.ts` only), adopted under the Owner's D-4 extension (2026-12-13).
This contract is committed to the repository together with the code it governs, in the same commit
range, and its bytes are frozen once dispatched.

## 0. Why these four requirements share one gate

The Owner's D-4 extension asks for compatible fixes to be grouped rather than split into one work
package each. These four are grouped because they are all **small, build- or render-time correctness
defects with no shared runtime state**: two share one defect class (base64 of UTF-8 text handled as
Latin-1), one is a silent build-time failure, one is a generator that keeps stale output. They touch
disjoint files. Grouping them changes nothing about how each is accepted: §3 gives each its own
observable, and §4 requires a separate RED per requirement.

Two candidates that were part of the same upstream pull requests are **not** adopted, with reasons
recorded in §2's exclusions and in §7.

## 1. Scope

Paths this work package may change:

- `src/utils/email-utils.ts`
- `src/plugins/rehype-email-protection.mjs`
- `src/utils/bilibili-utils.ts`
- `src/pages/bilibili.astro`
- `src/i18n/i18nKey.ts`
- `src/i18n/languages/en.ts`, `es.ts`, `ja.ts`, `ko.ts`, `ru.ts`, `zh_CN.ts`, `zh_TW.ts`
- `scripts/generate-lqips.ts`
- `src/constants/lqips.json` — regenerated output only, no hand edit
- new test files under `scripts/` and `tests/`, and any fixture files they need under `tests/`
- `docs/wp-l5-i4d-contract.md` (this file)
- `receipts/wp-l5-i4d-contractor-<date>.json` and `receipts/captures/*.txt`

Every other path is out of scope. In particular: `astro.config.mjs`, `src/integration/theme-markdown.mjs`,
`scripts/new-post.js`, `src/plugins/rehype-figure.mjs`, `src/plugins/rehype-mermaid.mjs`,
`src/plugins/remark-excerpt.js`, `src/plugins/remark-mermaid.js`, `src/styles/markdown.css`,
`src/utils/feed-utils.ts`, `src/utils/date-utils.ts`, `src/utils/nsfw-utils.ts`,
`src/utils/vndb-utils.ts`, `scripts/subset-fonts.ts`, `src/components/features/SakuraEffect.astro`,
`src/pages/posts/[...slug].astro`, `src/plugins/rehype-component-github-card.mjs`,
`src/plugins/rehype-plantuml.mjs`, `src/workers/sakura.worker.ts`, `package.json`,
`pnpm-lock.yaml`, `pnpm-workspace.yaml`.

## 2. Atomic requirements

### D1 — a non-ASCII mailbox survives the click handler

`encodeMailto` produces base64 of the UTF-8 bytes of the address (it already does). The inline
handler in `MAILTO_ONCLICK_SCRIPT` must decode those bytes back to the original string. Today it uses
`atob` alone, which yields one character per byte, so any address outside Latin-1 becomes mojibake
in the resulting `mailto:` href.

Observable: for an address containing non-Latin-1 characters, encode it, run the handler against an
element whose `data-encoded-email` is that value, and the element's `href` must equal
`mailto:` + the original address, character for character. The same test against the base commit
yields a different string — that is D1's RED.

Consumers that must keep working: `src/components/widget/Profile.astro` and
`src/components/layout/BannerHomeTextOverlay.astro`, which render the encoded value and the handler.

### D2 — a post containing a non-ASCII mailto link builds

`src/plugins/rehype-email-protection.mjs` encodes with `btoa(str)` at build time. `btoa` throws
`InvalidCharacterError` for any code point above U+00FF, so a post whose mailto link contains a
non-ASCII address fails the build. Its generated inline decoder also uses `atob` alone, so even the
Latin-1 range decodes only by accident of byte-per-character identity.

Both halves must change: encode the UTF-8 bytes to base64, and decode base64 back to UTF-8 text in
the generated script.

Observable, two parts, both at build level:

- a fixture post with a non-ASCII `mailto:` link builds without error, and the anchor it produces
  carries a `data-encoded-email` value that decodes to the original address;
- the generated decoder, executed against that value, yields the original address.

The base commit fails the first part with `InvalidCharacterError` — that is D2's RED. It is a real
build failure, not a missing fixture.

The plugin stays registered where it is (`src/integration/theme-markdown.mjs`); this work package
does not move it. `method: "rot13"` stays available and unchanged.

### D3 — a failed Bilibili fetch is visible, not an empty list

`fetchBilibiliByType` currently treats a non-200 response or a non-zero API `code` as "no items",
so a build-time outage renders the page as if the account followed nothing. It must instead raise an
error for those two conditions, and return an empty list only when the API answered successfully with
an empty list. `fetchBilibiliList` propagates the error. `src/pages/bilibili.astro` records the
failure and renders a dedicated error state — a heading and a description from new i18n keys
`bilibiliFetchError` and `bilibiliFetchErrorDesc` — instead of the statistics cards and grid.

Observable: with the Bilibili API stubbed to fail (non-200, or `code !== 0`), a production build of
the bilibili page contains the error heading and description text for the active locale and contains
no statistics card; with the API stubbed to answer successfully with an empty list, the page renders
its normal empty state and no error panel. The base commit renders the normal page in the failure
case — that is D3's RED.

The i18n keys must exist in all seven locales named in §1. A locale that falls back to English is not
acceptable: the page is built per locale and must not show English where a translation is expected.

Excluded from D3, with reasons: the upstream `import.meta.env.DEV` guard on the success log (a log
line is not a defect), and the upstream changes to `date-utils.ts`, `nsfw-utils.ts` and
`vndb-utils.ts` bundled in the same pull request (different defects, different surfaces, not
authorized here).

### D4 — the LQIP map reflects the images that exist now

`scripts/generate-lqips.ts` skips every key already present in `src/constants/lqips.json`. Replacing
an image in place at the same path therefore keeps the old placeholder colour forever.

It must recompute every image on every run, use the existing map only as a fallback for an image that
fails to process, and delete keys whose image no longer exists.

Observable, three parts:

- **replacement**: with a fixture tree, generate; replace one image's bytes at the same path;
  generate again; the entry for that key must differ from the first run's value. The base commit
  yields the identical value — that is D4's RED.
- **removal**: delete an image and generate; its key must be absent from the output.
- **idempotence**: two consecutive runs over an unchanged tree must produce byte-identical output.
  This is mandatory, not a nicety: the file is tracked and `pnpm build` runs this script, so a
  generator whose output varies between runs dirties the tree on every build.

The upstream stability guard (snapshot inputs before and after, skip the write if any image changed
during the run) is **not** adopted as a requirement: its failure mode is a placeholder computed from
an image that changed mid-run, which the next run recomputes because D4 now always recomputes. A
requirement whose only observable needs a test seam invented for it is not adopted.

## 3. Acceptance surfaces and their level

- **D1** — unit test in Node with a fake element; the handler is executed, not merely inspected.
- **D2** — build-level: a fixture post is built through the real markdown pipeline; the produced
  anchor is read from the build output; the generated decoder is executed against its value.
- **D3** — build-level: a production build of the bilibili page with the API stubbed. The stub is the
  Contractor's choice of mechanism (a preload module that replaces `fetch`, or an injected fixture),
  and the receipt names it.
- **D4** — script-level: `scripts/generate-lqips.ts` run against a fixture tree in a temporary
  directory, with the output compared across runs. No real image asset outside the fixture is touched.

No requirement is satisfied by reading source text alone. A source-text assertion may accompany a
behavioural test but never replace it.

## 4. TDD classification

Every requirement above is developed Red–Green–Refactor and classified in the receipt as
`DEMONSTRATED_TDD`, `RETROSPECTIVE_REGRESSION` or `NOT_VERIFIED_ORDER`. For each:

- the RED must fail **for the stated reason** — the mojibake value, the `InvalidCharacterError`, the
  absent error panel, the unchanged placeholder — not for a missing import, a missing fixture, a
  syntax error or a path that does not exist;
- at least one negative control per requirement must fire its own predicate (for example, D3's test
  must fail when the page's failure branch is removed; D4's idempotence test must fail when the
  output is written with a timestamp or in glob-iteration order that is not stable);
- the RED capture is retained with the command that produced it and its exit status.

A requirement that the base commit already satisfies is classified `NOT_VERIFIED_ORDER` with the
structural reason recorded. Do not manufacture a RED for it.

## 5. Prohibited

- No new dependency, no dependency version change, no lockfile change.
- No change to `pnpm-workspace.yaml`. Upstream PR #739 adds `@mermanjs/*@0.11.0` to
  `minimumReleaseAgeExclude`; this repository sets no `minimumReleaseAge` anywhere
  (`pnpm config get minimumReleaseAge` is undefined at the base commit), so those entries would
  exempt nothing and change no behaviour. Not adopted.
- No change to `package.json`. Upstream PR #746 part A moves `@astrojs/check`, `@types/hast`,
  `@types/mdast`, `tsx` and `typescript` from `dependencies` to `devDependencies`; all five are
  already in `devDependencies` at the base commit. Nothing to adopt.
- No reformatting sweep, rename or refactor outside the listed files.
- No removal or weakening of an existing test to make this work pass.
- No hand edit of `src/constants/lqips.json`; it is written by the script.

## 6. Retained obligations

- Email protection keeps working end to end for ASCII addresses: profile, banner and post links
  still open a `mailto:` without exposing the address in the served HTML.
- The bilibili page keeps working on a successful fetch, including statistics, grid, modal and
  per-locale labels.
- `pnpm build` keeps producing the same site; the LQIP output for an unchanged tree is unchanged in
  value, and byte-identical between runs.
- The existing WP-L5-I4A, I4-B, I4-C, ML1 and security-regression suites continue to pass unchanged.
  If a change here makes one fail, that is a finding, not a licence to edit it.

## 7. Evidence

The receipt reports, per requirement: the command, its exit status, the observed value before and
after, and the path of the retained capture. Every digest in the receipt is computed with
`sha256sum` from the file on disk at the time of writing. A value copied from an earlier report is a
finding.

## 8. Deliverables

1. The four requirements implemented within §1's paths.
2. Tests and their RED captures, retained under `receipts/captures/`.
3. `docs/wp-l5-i4d-contract.md` committed with the code, byte-identical to this file.
4. A receipt at `receipts/wp-l5-i4d-contractor-<date>.json` reporting per-requirement evidence, TDD
   classification, and the exact candidate identity (head, tree, base).
5. One pull request against `dev`, with the contract and the code in the same range.
