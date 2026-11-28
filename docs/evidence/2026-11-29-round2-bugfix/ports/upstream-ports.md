# Upstream ports — Suntory baseline audit → LyraVoid/Shirone

Base: `shirone/main` = `2a91f325`. Head repo: `markd3ng/Shirone` (remote `shirone-fork`).
Source groups: Suntory PRs #25,#26,#27,#28,#29,#30,#31,#34 (branches `origin/r2/<group>`).
Dedupe: open upstream PRs at port time were **#193–#200 only** (verified with
`gh pr list --repo LyraVoid/Shirone --state open --json number,title` on 2026-11-29).
Note: **#201–#207 are this task's own PRs**, listed below — upstream has no
`fix(npm): keep local preset in published files`, `fix(docs): align docs with shipped
behavior` or `fix(skills): document desktop control` PRs (the addendum naming #201/#202/#203
as other people's PRs was checked against GitHub and is not real, so no extra dedupe was needed).
Suntory #32 (CI) / #33 (e2e) are test-infra only — nothing to port.

| group | upstream PR | branch | findings ported | findings skipped + reason |
|---|---|---|---|---|
| url / sitemap (Suntory #27 + #34 follow-up) | [#201](https://github.com/LyraVoid/Shirone/pull/201) | `upstream-fix/url-sitemap` | F-48, F-8, F-10, F-121, F-123, F-124, F-9, F-50, F-125 (llms `corePages` half only) | F-125 second half (`removeDisabledRedirectStubs` wiring) — lives in Suntory's rebuilt `src/integration` page-stub machinery, not present upstream; the ported regression test asserts only the `dropDisabledCorePages` path. |
| markdown / feed (Suntory #28) | [#202](https://github.com/LyraVoid/Shirone/pull/202) | `upstream-fix/markdown-feed` | F-3, F-4, F-18, F-49, F-107, F-108, F-109, F-111, F-113, F-120, F-122 | none. `markdown-it` was deliberately left in `package.json` (its removal collides with #195/#198 which rewrite the dependency/lock surface). |
| config / integration (Suntory #29) | [#203](https://github.com/LyraVoid/Shirone/pull/203) | `upstream-fix/config-integration` | F-22, F-25, F-24, F-100, F-65, F-28, F-47, F-105 | F-54 (peer-range verification) plus the `scripts/verify-peers.ts` / peer-ranges hunks of the same commits — that file set is the overlap zone of open #195 (cli init preflight), #197 (schemas) and #198 (pnpm flow-style); porting would conflict, and #193 owns the CI entry points that call it. Stated in the PR body. |
| client state (Suntory #31) | [#204](https://github.com/LyraVoid/Shirone/pull/204) | `upstream-fix/client-state` | F-12, F-84, F-85, F-86, F-34, F-17, F-30, F-70, F-110 | F-35 (component slots → Astro snippets) — idiom modernisation of Suntory-authored components, not a defect reachable in upstream's markup; recorded in the PR body. |
| runtime / swup (Suntory #34) | [#205](https://github.com/LyraVoid/Shirone/pull/205) | `upstream-fix/runtime-swup` | F-5, F-112, F-29, F-45, F-11, F-26, F-27, F-46 | none. |
| taxonomy / i18n (Suntory #25) | [#206](https://github.com/LyraVoid/Shirone/pull/206) | `upstream-fix/taxonomy-i18n` | F-6, F-51, F-52, F-126, F-16, F-68 | none (the new pure helper `src/utils/taxonomy-utils.ts` and its test were ported as part of F-6/F-51/F-52). |
| cli (Suntory #26) | [#207](https://github.com/LyraVoid/Shirone/pull/207) | `upstream-fix/cli-robustness` | F-19 (post-list `pageSize` normalisation + `perf:measure` spawn error), F-13, F-2, F-59, F-62 | F-57, F-58, F-60, F-61 — all four edit `src/integration/cli.mjs` + `tests/cli-package-init.test.mjs`, the exact files open PRs #195/#198/#200 rewrite. Also left out: 522877ad's startup-diagnostic capture in `scripts/perf/measure.mjs`, which rides that same cli.mjs commit. |
| docs (Suntory #30) | — not ported — | — | — | F-20, F-66, F-87, F-88, F-89, F-92, F-93, F-94, F-101, F-102, F-103, F-106: documentation-accuracy edits against Suntory's own docs tree; several target files owned by open PRs (`scripts/content/generate-config-schemas.mjs` = #197, `scripts/new-post.js` = #194) or describe Suntory-only machinery (content-separation overlays, `src/user/`), and F-92/F-93 are Suntory branding. The one docs fix that is a real upstream defect was folded into #206 (F-68, `siteConfig.lang` + README supported lang list). |

## cli re-check (contract item: "port a cli fix only if clearly a different bug")

Verified against `shirone/main` in the port worktree, 2026-11-29:

Confirmed **ported in [#207](https://github.com/LyraVoid/Shirone/pull/207)** after Main authorised a
7th PR for the five cli findings no open PR touches (verified with `gh pr view <n> --json files` for
#193–#200):

* **F-19 (post-list page size)** — `src/pages/[...page].astro` passed `postListConfig.pageSize`
  straight to `paginate()` while `normalizePageSize()` in `src/utils/pagination.ts` was only called
  from tests, so `0` / `1.5` / `"10"` / `undefined` reached Astro unnormalised. Ported with the
  contract test.
* **F-19 (perf script)** and **F-2 (bangumi provider)** — source files exist upstream; their
  regression tests (`tests/perf-measure-error.test.mjs`, `tests/anime-bangumi-partial.test.mjs`) are
  Suntory-new and were ported as added files.
* **F-13 (`allowRemoteText` default)** — `src/config/fontConfig.ts` shipped `true`; both consumers
  already gate with `?? false`, so only the published default was wrong. Ported as its own commit.
* **F-59, F-62** — `src/integration/version-range.mjs` (OR ranges) and
  `scripts/check-package-manifest.mjs` (cwd anchoring + JSONC tsconfig) appear in no open PR's file
  list; `jsonc-parser@^3.3.1` is already an upstream devDependency, so `package.json` is untouched.

Still **skipped**:

* **F-57, F-58, F-60, F-61** — overlap with #195/#198/#200 on `src/integration/cli.mjs` and
  `tests/cli-package-init.test.mjs`.

## Checks run per PR (all in the port worktree, deps via `pnpm install --offline --ignore-scripts`)

| PR | `node --test` (full) | `astro sync && node scripts/type-check.mjs` | `biome check ./src` | Playwright (`tests/site/*.spec.ts`) | `pnpm build` / `astro check` |
|---|---|---|---|---|---|
| #201 | 860 pass / 0 fail | clean | baseline | not run | not run |
| #202 | 891 pass / 0 fail | clean | baseline | not run | not run |
| #203 | 850 pass / 0 fail | clean | baseline | not run | not run |
| #204 | 852 pass / 0 fail | clean | baseline | specs added, not run | not run |
| #205 | 847 pass / 0 fail | clean | 3 warnings (= base) | specs added, not run | not run |
| #206 | 843 pass / 0 fail | clean | 3 warnings (= base) | n/a | not run |
| #207 | 848 pass / 0 fail | clean | 3 warnings (= base) | n/a | not run |

"clean" = `[type-check] ✓ no errors beyond the documented exception` (only the two known
`src/content.config.ts` TS9013 isolatedDeclarations errors). Baseline biome = 3 warnings.
Checks that could **not** be run in this environment for any PR: Playwright specs
(`pnpm test:e2e` needs a browser + build), `pnpm check` (`astro check`), `svelte-check`,
`pnpm build`, and the content-sync/CLI flows that require network.

## Cross-PR rebase notes (published in the PR bodies)

`src/integration/index.ts` (touched by #201, #203), `src/layouts/Layout.astro` (#203, #204, #205)
and `src/utils/layout-mode.ts` (#204, #205) are edited in different regions by different branches —
whichever merges second needs a trivial rebase, no semantic conflict.
