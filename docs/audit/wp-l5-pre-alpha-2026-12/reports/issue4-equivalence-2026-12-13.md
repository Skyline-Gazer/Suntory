# Issue #4 — bounded equivalence disposition register (D-4)

**Date:** 2026-12-13  
**Revision:** 2026-12-13 — product baseline moved from `d90c0e97` to current `dev` (`2b0b1cb5…`, includes merged R7 `4e81cbe…` and R8 `2b0b1cb5…`); dispositions unchanged after re-grep.  
**Analyst task:** D-4 (analysis only; no product changes)  
**Upstream repository:** [CuteLeaf/Firefly](https://github.com/CuteLeaf/Firefly) (baseline pin `5de25c40` per Issue #4)  
**Product repository:** [Skyline-Gazer/Suntory](https://github.com/Skyline-Gazer/Suntory)

## Analysis baseline (product)

| Layer | SHA / ref | Role |
| --- | --- | --- |
| **Current `dev` head (primary)** | `2b0b1cb5ef57f4674e6e33af32365376d4452fca` | `origin/dev` after PR #131 merge (R8 integrated); read-only worktree verified 2026-12-13 |
| Prior pre-integration baseline | `d90c0e97a4c726f32178412b46ec7a6ca41f4295` | Superseded for equivalence; first D-4 pass used this SHA |
| R7 on `dev` (merge commit) | `4e81cbe099a9f6d96dffdde23d5a61324807e565` | PR #130 — llms/mirror export predicates (`llms-exports.ts`); **does not** close Firefly #741/#745/#744 hunks |
| R8 on `dev` | via `2b0b1cb5…` | Locale feeds, sitemap, hreflang, `feedTimestamp`; **does not** include upstream #745 `email-utils` TextDecoder or #744 bilibili error UI |
| R9 (not on `dev` at analysis time) | `3c0d011fb9f47c5ff45827e26a7f2a259a96fe58` | PR #132 still open/unmerged; package consumer scope orthogonal to table below |

Equivalence claims below cite **`2b0b1cb5`** (`origin/dev`) paths unless noted. Coordinator directive: use current `dev` head, not `d90c0e97`. R7/R8 merged code was present at re-verification; no disposition flipped.

---

## 0. Authoritative candidate sets and the “twelve” assumption

### Provenance (authority order)

1. **Issue #4** comment P4-E delivery (`5127e456d8f11fb781fdac20a5ed6a0c7c90298b`, 2026-11-30): 184 Issues / 557 PRs reconciled; **38 provisional adoption candidates** (34 `GAP_FIX_CANDIDATE` + 4 `PARTIAL_MISSING_PART`); **12 targeted upstream verifications** `NOT_VERIFIED`; 557 runtime equivalences not verified.
2. **Frozen registers (P4-E index)** at `docs/evidence/2026-11-30-scope-closeout-p4-e/final-authoritative-index.tsv` @ `5127e456…`:
   - `ADOPTION_CANDIDATES` → `docs/evidence/2026-11-30-scope-closeout-p4-c/adoption-candidates-p4.tsv` (38 rows).
   - `TARGETED_VERIFICATION` → `docs/evidence/2026-11-30-scope-closeout-p4-d/upstream-targeted-verification.tsv` (12 rows).
3. **GC consolidated report** (`reports/consolidated-pre-alpha-2026-12-13.md`): states “**12** candidate verifications remain `NOT_VERIFIED`” — aligns with the **12-row targeted verification register**, not a separate list of 12 adoption PRs. **No traceable 12-row adoption-candidate register exists.**

### Count statement

| Register | Authoritative count | GC “twelve” |
| --- | ---: | --- |
| Provisional **adoption candidates** (open for equivalence vs product) | **38** | Not the same register |
| **Targeted verifications** (closed Issues/PRs needing mechanism proof) | **12** | **Matches** |
| **Combined** distinct upstream items in scope for D-4 | **50** | “12” understates full adoption work; “38” overstates the targeted-verification slice |

**Correction:** The directive’s “twelve remaining NOT_VERIFIED upstream candidates” is **accurate for targeted verifications only**. Full upstream adoption equivalence for Issue #4 P4-E is **38 + 12 = 50** items unless Owner narrows to one register.

---

## 1. Adoption candidates (38) — disposition table

Candidate IDs: `AC-PR-<n>` · Upstream: CuteLeaf/Firefly PR #n · Confidence: **high** / **medium** / **low**.

| ID | Upstream ref | Disposition | Evidence (product @ `2b0b1cb5` / `dev` unless noted) | Conf. |
| --- | --- | --- | --- | --- |
| AC-PR-747 | PR #747 (open) | **APPLICABLE** | Upstream hardens `scripts/generate-lqips.ts` (incremental map + per-file snapshot). Product regenerates all keys every run (`scripts/generate-lqips.ts:61-88` full loop, no `existing` merge). | med |
| AC-PR-746 | PR #746 (open) | **APPLICABLE** | Large i18n copy migration + devDependency trim (`-499` lines). Product still ships strings in components (e.g. hard-coded nav labels in `src/config/navBarConfig.ts:20-37`) and full devDependency set (`package.json:89-114`). Partial overlap not equivalent. | med |
| AC-PR-745 | PR #745 (open) | **APPLICABLE** | Upstream `MAILTO_ONCLICK_SCRIPT` uses `TextDecoder` after base64 decode. Product retains `atob` only (`src/utils/email-utils.ts:15-16` on `dev`). R8 feed/markdown hardening on `dev` does not touch email onclick; gap remains. | high |
| AC-PR-744 | PR #744 (open) | **APPLICABLE** | Upstream adds build-time fetch failure UI + i18n keys (`bilibiliFetchError*`) and stricter throws. Product `bilibili-utils.ts:60-81` logs success only; no `bilibiliFetchError` keys in `src/i18n/*`; `pages/bilibili.astro` has no error panel (grep). | high |
| AC-PR-743 | PR #743 (open) | **APPLICABLE** | Upstream: `TabNav.svelte` `aria-current`, dropdown `focusout` / `:focus-within` trap fixes. Product `TabNav.svelte:49-57` buttons lack `aria-current`; `DropdownMenu.astro:34` icon-only pattern unchanged vs upstream diff. | high |
| AC-PR-742 | PR #742 (open) | **APPLICABLE** | Upstream: `AdvancedSearch.svelte` listens for `pagefindloaderror`; `search.astro` defers to `__loadPagefind`; `diagram-panzoom-script.js` uses `_pzAbort`. Product: `AdvancedSearch.svelte:99-102` only `pagefindready`; no `_pzAbort` in `src/plugins/diagram-panzoom-script.js` (grep). `Search.svelte` already handles `pagefindloaderror` — partial only. | med |
| AC-PR-741 | PR #741 (open) | **APPLICABLE** | Category sentinel collision: product still uses `__archive__` / `__categories__` (`CategoryBar.astro:37-38,66-67,102-103`). Tag trim schema absent (`src/collections.ts:98-99` plain `z.array`). Pagination fake switch `responsiveEnabled = true` (`pages/[...page].astro:47-48`). | high |
| AC-PR-740 | PR #740 (open) | **OUT_OF_SCOPE** | GitHub Actions CI / workflow only; retained product excludes upstream CI matrix (Issue #4 open-PR matrix `SKIP_OUT_OF_SCOPE`). | high |
| AC-PR-739 | PR #739 (open) | **APPLICABLE** | Upstream adds `@mermanjs/*` to `minimumReleaseAgeExclude`. Product `pnpm-workspace.yaml:6-8` lists only `rehype-code-group@2.0.1`. | med |
| AC-PR-736 | PR #736 (open) | **APPLICABLE** | Upstream `tabletBottomComponents` / `TABLET_BOTTOM_TYPES` when both sidebars collapse. Product lacks symbols (grep `tabletBottom` / `TABLET_BOTTOM` under `src/`). | med |
| AC-PR-734 | PR #734 (closed) | **BLOCKED** | Dependabot minor batch (`pnpm-lock.yaml`); adoption tied to Owner dependency freeze / Stage-3 policy (#4 matrix: re-evaluate with freeze). | med |
| AC-PR-732 | PR #732 (open) | **EQUIVALENT_IMPLEMENTED** | Upstream adds dedicated Playwright fixture route. Product runs `pnpm test:code-groups` via `playwright.config.ts:9` → `CodeGroupManager.spec.ts`; docs in `docs/code-groups.md:59`. Different fixture layout, same behavioral gate. | med |
| AC-PR-705 | PR #705 (open) | **OUT_OF_SCOPE** | New 友链朋友圈 feature (+1865 LOC); not retained defect fix. | high |
| AC-PR-659 | PR #659 (open) | **OUT_OF_SCOPE** | Friend-link screenshot feature; cosmetic feature. | high |
| AC-PR-652 | PR #652 (open) | **OUT_OF_SCOPE** | Profile link style feature; not baseline parity. | high |
| AC-PR-650 | PR #650 (closed) | **APPLICABLE** | iOS Safari link color: product `main.css:408-418` still `@apply … text-black/75 dark:text-white/75` on `.btn-plain`; upstream moves to explicit `color:` rules for WebKit. | med |
| AC-PR-641 | PR #641 (open) | **OBSOLETE_AFTER_TRIM** | WebGL dynamic wallpaper; `TRIM_RELATED` in register; decorative wallpaper trimmed per P4-A removal set (Issue #3 / feature scope). | high |
| AC-PR-640 | PR #640 (closed) | **OUT_OF_SCOPE** | Meta review / split umbrella for archive+WebGL; not a single product fix. | high |
| AC-PR-626 | PR #626 (open) | **OUT_OF_SCOPE** | Sponsor payment markdown enhancement; sponsor page exists but method format is config-driven, not parity bug. | med |
| AC-PR-527 | PR #527 (closed) | **OUT_OF_SCOPE** | P3R water intro animation; decorative. | high |
| AC-PR-498 | PR #498 (closed) | **APPLICABLE** | Register `PARTIAL_MISSING_PART`: theme settings slider fusion + mobile scroll. Product uses separate panels (`DisplaySettingsIntegrated.svelte`); no upstream fused slider behavior verified — missing UX parity. | low |
| AC-PR-473 | PR #473 (open) | **EQUIVALENT_IMPLEMENTED** | Progressive image toggle. Product pipeline uses LQIP (`scripts/generate-lqips.ts`, `CoverImage.astro`, `getLqipProps`) — different mechanism, same user-visible progressive cover behavior. | med |
| AC-PR-460 | PR #460 (closed) | **OUT_OF_SCOPE** | Circle-expand dark-mode animation; decorative beyond `transition.css` view-transition baseline. | med |
| AC-PR-435 | PR #435 (open) | **OUT_OF_SCOPE** | Extra 51LA sidebar widget; product already has `La51Analytics` + `analyticsConfig` (Issue #4 matrix). | high |
| AC-PR-423 | PR #423 (closed) | **APPLICABLE** | Navbar URL icons: `getIconInfo` / `img` for `http` icons in upstream `DropdownMenu.astro`. Product `DropdownMenu.astro:34` Icon component only; `NavBarLink` lacks `iconurl` (`types/navBarConfig.ts:1-8`). | med |
| AC-PR-390 | PR #390 (closed) | **APPLICABLE** | Register `PARTIAL`: passes `updated` to list cards. Product `PostCard.astro:137-145` passes `published` only and `hideUpdateDate={true}` despite `updated?` in props (`:18`). | high |
| AC-PR-384 | PR #384 (closed) | **BLOCKED** | Upstream adds Vite `ssr.external` / `rollupOptions.external` for `@napi-rs/wasm-runtime`. Product has different `rollupOptions` (`astro.config.mjs:145-155`) without that externalization; need reproducible build failure on product before porting. | low |
| AC-PR-380 | PR #380 (closed) | **APPLICABLE** | Filters `data.published > new Date()` in collection predicates. Product uses `isPubliclyListed` / draft only (`content-utils.ts:19-24`, `lib/post-visibility.ts:4-12`); no future-date filter (grep). | high |
| AC-PR-379 | PR #379 (closed) | **EQUIVALENT_IMPLEMENTED** | Upstream `pubDate` field support. Product schema requires `published: z.date()` (`collections.ts:98-99`) — same scheduling semantics, different field name (content guide baseline). | high |
| AC-PR-362 | PR #362 (closed) | **BLOCKED** | Mobile home banner gap fix; no matching hunk verified in `banner-home.css` without repro on target viewport. | low |
| AC-PR-360 | PR #360 (closed) | **BLOCKED** | Duplicate title/scope vs #362; same unverified repro. | low |
| AC-PR-348 | PR #348 (closed) | **OUT_OF_SCOPE** | Twikoo comment background styling; no `COMMENT_BG` surface in product config. | med |
| AC-PR-347 | PR #347 (closed) | **OUT_OF_SCOPE** | Same family as #348. | med |
| AC-PR-346 | PR #346 (closed) | **OUT_OF_SCOPE** | Same family as #348. | med |
| AC-PR-345 | PR #345 (closed) | **OUT_OF_SCOPE** | Same family as #348. | med |
| AC-PR-343 | PR #343 (closed) | **APPLICABLE** | Icon `material-symbols:chevron-right-rounded` render fix merged upstream. Product uses symbol in `pages/series/index.astro:75`; equivalence to upstream font-loader fix not proven without targeted render test. Treated as **APPLICABLE** pending repro (if bug absent → reclassify EQUIVALENT). | low |
| AC-PR-166 | PR #166 (closed) | **OUT_OF_SCOPE** | Typst support; no typst dependency in `package.json`. | high |
| AC-PR-32 | PR #32 (closed) | **OBSOLETE_AFTER_TRIM** | Register `RETAINED_SUBSET` / `PARTIAL`: waifu message-box half is trim-related (`pioConfig` optional); mobile TOC portion not verified — **Owner** must confirm whether TOC-only port is still wanted post-trim. | med |

### Disposition counts (38 adoption candidates)

| Disposition | Count |
| --- | ---: |
| APPLICABLE | 15 |
| EQUIVALENT_IMPLEMENTED | 3 |
| OUT_OF_SCOPE | 14 |
| OBSOLETE_AFTER_TRIM | 2 |
| BLOCKED | 4 |
| ALREADY_ADOPTED | 0 |

---

## 1b. Targeted verifications (12) — supplementary register

IDs: `TV-<ISS|PR>-<n>` from `upstream-targeted-verification.tsv`. These are the **12** items behind GC’s “NOT_VERIFIED” wording.

| ID | Upstream ref | Disposition | Evidence | Conf. |
| --- | --- | --- | --- | --- |
| TV-ISS-654 | Issue #654 | **BLOCKED** | Local multi-weight font import bug; no font-weight import path verified in `fontConfig.ts` / Astro font API usage without repro. | low |
| TV-ISS-649 | Issue #649 | **BLOCKED** | Media-key / player UI sync; music player optional; needs runtime repro + scope (#3 KEEP/OPTIONAL). | low |
| TV-ISS-615 | Issue #615 | **BLOCKED** | Soft-router font blur; no static code path identified. | low |
| TV-ISS-581 | Issue #581 | **BLOCKED** | Sidebar component load logic; needs traced load order vs `sidebar-effective-utils.ts`. | low |
| TV-ISS-471 | Issue #471 | **BLOCKED** | “pnpm build loses CSS”; no deterministic repro on product build graph. | low |
| TV-ISS-378 | Issue #378 | **OUT_OF_SCOPE** | Cloudflare image optimization deployment; platform-specific (matrix: deploy targets out of package). | med |
| TV-ISS-208 | Issue #208 | **BLOCKED** | Sidebar jitter on post navigation; scroll-linked code in `scroll-utils.ts` / Swup — needs runtime repro. | low |
| TV-ISS-131 | Issue #131 | **OUT_OF_SCOPE** | Empty title bug; `OPTIONAL_GATED` in register; optional surface. | med |
| TV-ISS-91 | Issue #91 | **EQUIVALENT_IMPLEMENTED** | RSS copy button: `src/pages/rss.astro:53,117-149` `navigator.clipboard.writeText` + feedback UI. | med |
| TV-ISS-77 | Issue #77 | **BLOCKED** | Banner wallpaper zoom; no matching fix in `WallpaperSection` / banner CSS grep. | low |
| TV-PR-393 | PR #393 (closed unmerged) | **BLOCKED** | Empty PR body; `siteConfig.ts` delta not recovered; P4-D notes no artifact. | low |
| TV-PR-25 | PR #25 (merged) | **OUT_OF_SCOPE** | Vercel build lockfile-only (`pnpm-lock.yaml` + `.gitignore`); deployment-specific, not product source parity. | high |

### Disposition counts (12 targeted verifications)

| Disposition | Count |
| --- | ---: |
| BLOCKED | 8 |
| OUT_OF_SCOPE | 3 |
| EQUIVALENT_IMPLEMENTED | 1 |
| APPLICABLE | 0 |

---

## 2. Implementable subset (bounded WPs from **APPLICABLE** adoption candidates)

Each row is one WP / Gate / Review under existing CBE conventions (not authorized here).

| WP ID | Upstream | Scope (files / predicates) | Tests / acceptance |
| --- | --- | --- | --- |
| **WP-I4-741** | #741 | `CategoryBar.astro` (`data-special-pill`), `content.config`/`collections.ts` tag+category trim, `pages/[...page].astro` wire `siteConfig.pagination.responsive` | Playwright or manual: colliding category names vs archive/more pills; empty tag dropped; pagination class tracks config |
| **WP-I4-745-EMAIL** | #745 | `src/utils/email-utils.ts` `MAILTO_ONCLICK_SCRIPT` UTF-8 decode path | Unit: non-ASCII mailbox round-trip in onclick handler |
| **WP-I4-744-BILI** | #744 | `bilibili-utils.ts`, `pages/bilibili.astro`, i18n keys | Build with mocked fetch failure → error UI string visible, build exits non-zero or degrades per contract |
| **WP-I4-743-A11Y** | #743 | `TabNav.svelte`, `DropdownMenu.astro`, `DropdownItem.*`, `main.css` focus rules | axe/Playwright: focus not trapped; `aria-current` on active tab |
| **WP-I4-742-CLIENT** | #742 | `AdvancedSearch.svelte`, `search.astro`, `diagram-panzoom-script.js` | Prod build: pagefind failure still initializes search; panzoom reinit does not multiply listeners |
| **WP-I4-380-SCHED** | #380 | `content-utils.ts` (+ any collection filters using raw `getCollection`) | Fixture post dated +1d hidden in prod lists/feeds/tags |
| **WP-I4-390-UPD** | #390 | `PostCard.astro` + `siteConfig.postListLayout.meta` for updated date | List shows updated when `updated > published` per config |
| **WP-I4-739-MERMAID** | #739 | `pnpm-workspace.yaml` `minimumReleaseAgeExclude` | `pnpm install` respects pinned `@mermanjs` per lockfile policy |
| **WP-I4-736-TABLET** | #736 | `SideBar.astro`, sidebar utils | Viewport 769–1279 both-sidebars: categories/tags not lost |
| **WP-I4-650-IOS** | #650 | `src/styles/main.css` button link colors | iOS Safari dark mode manual: links stay theme-colored |
| **WP-I4-423-NAVICON** | #423 | `DropdownMenu.astro`, `NavBarLink` type optional `iconUrl` | Nav entry with HTTPS icon renders `<img>` |
| **WP-I4-747-LQIP** | #747 | `scripts/generate-lqips.ts` incremental merge | Second run unchanged images: stable JSON; removed asset key deleted |
| **WP-I4-746-I18N** | #746 | Split: (A) devDependency trim `package.json` with CI check; (B) i18n string moves only if in scope | `pnpm build` + `pnpm check`; no hard-coded user strings in touched components |

**Deferred (APPLICABLE but need Owner / repro first):** #746 full i18n surface, #498 slider UX, #343 icon, #362/#360 banner, #747+746 batching vs separate gates.

**Not offered as WPs:** all `OUT_OF_SCOPE`, `OBSOLETE_AFTER_TRIM`, `BLOCKED` without dependency decision (#734), targeted items (§1b) until repro artifacts exist.

---

## 3. Provenance index (upstream attribution)

| Register file | Frozen SHA | Rows |
| --- | --- | ---: |
| `docs/evidence/2026-11-30-scope-closeout-p4-c/adoption-candidates-p4.tsv` | `d9bb681d2eed125996055dd0db5d056a397333c5` | 38 |
| `docs/evidence/2026-11-30-scope-closeout-p4-d/upstream-targeted-verification.tsv` | `18bd94cc23f01e2025222b5317090c4f465dd92c` | 12 |
| P4-E delivery commit | `5127e456d8f11fb781fdac20a5ed6a0c7c90298b` | index + errata |

All upstream change units reference **CuteLeaf/Firefly** PR or Issue numbers as in the registers; adoption WPs must cite `AC-PR-*` / `TV-*` in contract traceability.

---

## 4. Owner authority required

| Topic | Why Owner |
| --- | --- |
| **Which register to execute** (38 vs 12 vs 50) | Scope decision; GC “12” ≠ full candidate set |
| **#734 / dependency batches** | Stage-3 freeze and minimum-release-age policy |
| **#32 / #641 trim interaction** | Retained subset vs OBSOLETE after P4-A removals |
| **#649 / optional music** | OPTIONAL feature verification |
| **#746 i18n bulk port** | Large copy move vs retained English/ZH parity rules |
| **Merge R7/R8/R9 before adoption** | Integration D-1 affects baseline SHA for implementation |
| **Any `BLOCKED` targeted issue** | Need repro acceptance before WP opening |

---

## 5. Method notes

- Upstream diffs read via `gh pr diff <n> -R CuteLeaf/Firefly` (2026-12-13).
- Product evidence: first pass `d90c0e97`; **revision** read-only worktree at `origin/dev` → `2b0b1cb5ef57f4674e6e33af32365376d4452fca` (includes R7 merge `4e81cbe09` and R8).
- No product files modified; no PRs opened.