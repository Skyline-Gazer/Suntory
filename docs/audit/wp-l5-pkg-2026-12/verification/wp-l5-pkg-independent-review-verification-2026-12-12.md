# WP-L5-PKG — Independent PR #127 review verification (2026-12-12)

**This document is independent verification input for the Owner’s disposition. It is not a `GATE-L5-PKG` verdict. PR #127 remains on HOLD.**

## Candidate

| Field | Value |
| --- | --- |
| Commit | `19793cd0ada19a8b1e9d1aae8ef9b3fe8f618b91` |
| Tree | `8f2cd208fe7dc60654cc6ee61c403b023862a6de` |
| PR | [#127](https://github.com/Skyline-Gazer/Suntory/pull/127) (base `dev`, head `l5-pkg`) |
| Contract | sha256 `9cdb3fae69c770c370eace6927fa23b7dfe381975ad3659c47b526ffae33d418` |

Preflight: worktree clean; HEAD and tree match the assigned candidate. Read-only verification; no product-tree writes. Disk check reported critical root usage (`tmp_write=OK`); npm pack dry-run and scratch repros used `/home/ian/workspace/l5-pkg-verify-scratch/`.

## Enumeration

| Source | Inline comments |
| --- | ---: |
| CodeRabbit | 18 |
| Devin | 7 |
| Sourcery | 17 |
| Human | 0 |
| **Total** | **42** |

Issue-thread bot summaries (Vercel, Sourcery review guide, CodeRabbit stack summary) were excluded as non-findings. Duplicates collapsed by path + claim → **35** verification rows.

## Counts

| Metric | Value |
| --- | ---: |
| Substantive | 33 |
| Non-substantive | 2 |
| Confirmed blocking | 2 |
| Confirmed non-blocking | 23 |
| Refuted | 4 |
| Unverifiable | 4 |

**Mandatory retained contract at candidate:** **E5 violated** (attachment containment through the package path). No shared dependency *version* string changes were found between baseline and candidate for packages present in both manifests (reclassification only).

## Blocking findings (confirmed)

### F-29 — Cross-bundle symlink leaks private attachment bytes (E5, P-12)

- **Location:** `src/lib/attachment-containment.ts` (planner used by `publishBundleAttachments`)
- **Introduced by PR:** **No** (same logic on baseline `scripts/lib/attachment-containment.ts`)
- **Clause:** Contract §2 E5; predicate P-12 attachment containment negatives
- **Evidence:** Scratch repro with `pnpm exec tsx` / `planBundleAttachments`: public bundle `leak.png` → symlink to `private-post/secret.png` produced plan entry `posts/public-post/leak.png` with `sourceReal` under the draft bundle. Exit 0.

### F-30 — Nested protected child bundle files included in public parent plan (E5, P-12)

- **Location:** `src/lib/attachment-containment.ts:271-286` (`walkBundle` does not stop at nested bundle roots)
- **Introduced by PR:** **No** (inherited containment semantics)
- **Clause:** Contract §2 E5; predicate P-12
- **Evidence:** Scratch repro: public `parent/index.md`, protected `parent/child/index.md` + `secret.pdf` → plan `["posts/parent/child/secret.pdf"]`. Exit 0.

Gate `controls.py` negative fixtures cover traversal and symlink escape **outside** the content root; they do not exercise these **in-root** cross-bundle paths, so P-12 PASS does not refute these defects.

## Refuted claims (notable)

| ID | Claim | Why refuted |
| --- | --- | --- |
| F-10 | Vendored adapter regression undetected | `pnpm test:package-boundary` passed 9/9 including `P-04 negative: vendored adapter path` |
| F-19 | Unlisted posts indexed in Pagefind | Gate `controls.py` asserts `data-pagefind-ignore=all` on unlisted/noindex HTML and excludes them from feeds/sitemap |
| F-21 / F-23 | Theme utility CSS missing in packed consumer builds | Gate `packed-positive.log` and related packed consumer builds completed `[build] Complete!` |
| F-11 | (partial) npm 12.2.2 pack JSON shape | Local `npm pack --dry-run --json` returned array form with `files[]`; npm 12.2.2 envelope not run |

## Unverifiable

| ID | Reason |
| --- | --- |
| F-11 | npm 12.2.2 package-keyed JSON not available in this environment |
| F-20 | Windows nested-route injection claim; Linux-only worker |
| F-32 / F-33 | schema-image / bundled-cover behavior not re-run in packed consumer build (read-only constraint) |

## Full finding table

| ID | Path | Verdict | Blocking | Introduced by PR | Contract |
| --- | --- | --- | --- | --- | --- |
| F-01 | bin/cli.mjs | NON_SUBSTANTIVE | | yes | |
| F-02 | bin/cli.mjs | CONFIRMED_NONBLOCKING | | yes | |
| F-03 | bin/cli.mjs | CONFIRMED_NONBLOCKING | | yes | |
| F-04 | package.json | NON_SUBSTANTIVE | | yes | |
| F-05 | package.json | CONFIRMED_NONBLOCKING | | yes | |
| F-06 | package.json | CONFIRMED_NONBLOCKING | | yes | |
| F-07 | scripts/build-theme-package.mjs | CONFIRMED_NONBLOCKING | | yes | |
| F-08 | scripts/check-package-boundary.mjs | CONFIRMED_NONBLOCKING | | yes | |
| F-09 | scripts/package-boundary.test.mjs | CONFIRMED_NONBLOCKING | | yes | |
| F-10 | scripts/package-boundary.test.mjs | REFUTED | | yes | |
| F-11 | scripts/package-boundary.test.mjs | UNVERIFIABLE | | yes | |
| F-12 | src/collections.ts | CONFIRMED_NONBLOCKING | | yes | |
| F-13 | src/collections.ts | CONFIRMED_NONBLOCKING | | yes | |
| F-14 | src/collections.ts | CONFIRMED_NONBLOCKING | | yes | |
| F-15 | src/components/layout/Footer.astro | CONFIRMED_NONBLOCKING | | yes | |
| F-16 | src/integration/consumer-integrations.ts | CONFIRMED_NONBLOCKING | | yes | |
| F-17 | src/integration/consumer-integrations.ts | CONFIRMED_NONBLOCKING | | yes | |
| F-18 | src/integration/index.ts | CONFIRMED_NONBLOCKING | | yes | |
| F-19 | src/integration/index.ts | REFUTED | | yes | |
| F-20 | src/integration/index.ts | UNVERIFIABLE | | yes | |
| F-21 | src/integration/theme-consumer.ts | REFUTED | | yes | |
| F-22 | src/integration/theme-consumer.ts | CONFIRMED_NONBLOCKING | | yes | |
| F-23 | src/integration/theme-consumer.ts | REFUTED | | yes | |
| F-24 | src/integration/theme-consumer.ts | CONFIRMED_NONBLOCKING | | yes | |
| F-25 | src/integration/theme-markdown.mjs | CONFIRMED_NONBLOCKING | | yes | |
| F-26 | src/integration/theme-markdown.mjs | CONFIRMED_NONBLOCKING | | yes | |
| F-27 | src/integration/theme-sitemap.mjs | CONFIRMED_NONBLOCKING | | yes | |
| F-28 | src/integration/theme-sitemap.mjs | CONFIRMED_NONBLOCKING | | yes | E3 (edge) |
| F-29 | src/lib/attachment-containment.ts | **CONFIRMED_BLOCKING** | **yes** | **no** | **E5** |
| F-30 | src/lib/attachment-containment.ts | **CONFIRMED_BLOCKING** | **yes** | **no** | **E5** |
| F-31 | src/plugins/remark-wiki-link.js | CONFIRMED_NONBLOCKING | | yes | |
| F-32 | src/utils/schema-image.ts | UNVERIFIABLE | | yes | |
| F-33 | src/utils/schema-image.ts | UNVERIFIABLE | | yes | |
| F-34 | starter/README.md | CONFIRMED_NONBLOCKING | | yes | |
| F-35 | starter/src/content.config.ts | CONFIRMED_NONBLOCKING | | yes | |

Structured machine-readable detail: `wp-l5-pkg-independent-review-verification-2026-12-12.json` (same directory).