# Wave 1A Dispatch Payloads, Ready/Blocked Matrix & Multica / Project #19 Mapping

> **Status**: **`FROZEN (SPEC_FREEZE / Gate B & PLAN_FREEZE) — WAVE 1A CODING RELEASED`** (Owner Forward Release Authorization `2026-12-07` — **`L5-WP-01, 02, 03, 04, 06` RELEASED FOR IMMEDIATE DISPATCH**; **`L5-WP-05` HELD** for Issue `#6` compliant replacement assets).
> **Exact Product Baseline**: `Skyline-Gazer/Suntory` `origin/dev` @ `4b9519372c18311b7a09ed38feff980aeff5d714`.
> **Pinned Final Shared PoC Candidate (`BLK-01=A` off `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`, zero graft)**: Source `683cbbcf3e72bf9db7cbfbae3e6c0006c1219c0e`; `poc.9.tgz` (`896ed2d009e50f25c33ca9bdc7b755914387d0804d1331c17ac9912d93fd8410`, `49,225 B`); `poc.10.tgz` (`ae88f8e804b39ca39f93473d1bfc8d49623f26ce7f7fbaeaf54da92d66c1288e`, `49,383 B`).
> **Gate State**:
> 1. **W7 Execution Complete**: `PR #95` merged at `b1fc9b1e6e83f200249837110aee4c56c1c839f1`.
> 2. **Track A `poc.10` Security Evidence & Review Closure (`PR #96`)**: **COMPLETE & MERGED** at `d7e71698342ea4754492f0ed736bb3b939f478ea` (6/6 direct `poc.10` checks PASS, Cloud CI `47735427590`, Sourcery SUCCESS, Devin SUCCESS, Independent QA `6e901d0f` PASS).
> 3. **Owner Overall Shared PoC Acceptance, `SPEC_FREEZE` / Gate B, `PLAN_FREEZE`, & Wave 1A Release (`GATE-AUTH-L5`)**: **APPROVED & EXECUTED** (`OD-REM-01..07` approved per SPEC §(c); `L5-WP-01, 02, 03, 04, 06` released immediately; `L5-WP-05` held for Issue `#6` assets; product PR merges follow existing authorization rules; V3 not a prerequisite; `AUTH-07`, `main` release, `npm publish`, production deployment, unauthorized deletion, and paid escalation remain **LOCKED**).

---

## 1. Wave 1A Ready / Blocked Matrix

All 6 Wave 1A packages have **0 code dependencies** and **100% pairwise disjoint write scopes** (`0` overlaps across all 15 Wave 1A pairs, verified against `origin/dev@4b9519372c18311b7a09ed38feff980aeff5d714`).

| Stable WP ID | Scope Readiness | Code DAG Deps | Policy / Asset Blockers | Release Gate Status | Immediate Action Once `GATE-AUTH-L5` Opens |
| --- | --- | --- | --- | --- | --- |
| **`L5-WP-01`** | **APPROVED_SCOPE_READY** | None (`origin/dev`) | None (all `SEC-R11-*` fixes already mandated) | `HOLD_FOR_GATE_AUTH_L5` | **Dispatch immediately in Wave 1A** |
| **`L5-WP-02`** | **APPROVED_SCOPE_READY** | None (`origin/dev`) | None (`D-05` default-OFF & external service ban already locked; `TRIM-TODO-01` local renderer deferrable) | `HOLD_FOR_GATE_AUTH_L5` | **Dispatch immediately in Wave 1A** |
| **`L5-WP-03`** | **APPROVED_SCOPE_READY** | None (`origin/dev`) | None (`P2-NEW-OD-04` default-OFF zero-burden already locked) | `HOLD_FOR_GATE_AUTH_L5` | **Dispatch immediately in Wave 1A** |
| **`L5-WP-04`** | **APPROVED_SCOPE_READY** | None (`origin/dev`) | None (`#17` base parametrization & `OD-08` `/_astro/` fix already locked) | `HOLD_FOR_GATE_AUTH_L5` | **Dispatch immediately in Wave 1A** |
| **`L5-WP-05`** | **GATED_ON_ISSUE_6_PICK** | None (`origin/dev`) | **Gated on Owner `#6` (`OD-REM-02`) approved CC0/MIT/self-authored neutral assets** for `d1..d6.avif`, `m1..m6.avif`, `avatar.avif` (private dev/tests in `WP-01..04/06` are non-blocking per original `#6` rule; `WP-05` + `check-asset-provenance.mjs` are HARD GATE before `WP-07` & any public distribution) | `HOLD_FOR_ISSUE6_AND_GATE_AUTH_L5` | **Dispatch upon Owner `#6` asset pick + `GATE-AUTH-L5`** |
| **`L5-WP-06`** | **APPROVED_SCOPE_READY** | None (`origin/dev`) | None (`#53` single-build Playwright E2E harness scoped strictly to `origin/dev`-supported behaviors) | `HOLD_FOR_GATE_AUTH_L5` | **Dispatch immediately in Wave 1A** |

---

## 2. Multica / GitHub Project #19 Stable WP ID Mapping (All 13 Packages)

Per Owner Dispatch `7469491946` §C:
- Align GitHub Issues, Project `#19` / TODO, and Multica strictly by **Stable WP ID** (`L5-WP-01`..`L5-WP-10`, `L5-WP-11A/B/C`).
- Use **approved existing roles/workflow and qualified available models** — do **NOT** introduce unapproved Multica v3 design, paid fallback, duplicate issues/tasks/runs, or revival of terminal THEB tasks.
- **No speculative status changes, task creations, or agent wakeups** before explicit Owner `GATE-AUTH-L5` sign-off.

| Stable WP ID | Wave | Proposed Branch Name | PR Target | GH Issue / Project #19 Alignment | Multica Role / Workflow Lane | Pre-Release State |
| --- | --- | --- | --- | --- | --- | --- |
| `L5-WP-01` | Wave 1A | `feat/l5-wp-01-security-hardening` | `dev` | `#15`, `#22` (`SEC-R11-04/05/08e/10`) | Approved Coding Lane + Independent QA | `HOLD_FOR_GATE_AUTH_L5` |
| `L5-WP-02` | Wave 1A | `feat/l5-wp-02-plantuml-default-off` | `dev` | `#3`, `#9`, `#15` (`F-40`, `D-05`) | Approved Coding Lane + Independent QA | `HOLD_FOR_GATE_AUTH_L5` |
| `L5-WP-03` | Wave 1A | `feat/l5-wp-03-optional-config-defaults` | `dev` | `#3`, `#9`, `#15` (`P2-NEW-OD-04`) | Approved Coding Lane + Independent QA | `HOLD_FOR_GATE_AUTH_L5` |
| `L5-WP-04` | Wave 1A | `feat/l5-wp-04-base-path-and-robots` | `dev` | `#9`, `#15`, `#17` (`OD-08`, `F-67`, `F-68`) | Approved Coding Lane + Independent QA | `HOLD_FOR_GATE_AUTH_L5` |
| `L5-WP-05` | Wave 1A | `feat/l5-wp-05-asset-provenance-gate` | `dev` | `#6`, `#9`, `#15` (`OD-REM-02`) | Approved Coding Lane + Independent QA | `HOLD_FOR_ISSUE6_AND_GATE_AUTH_L5` |
| `L5-WP-06` | Wave 1A | `feat/l5-wp-06-playwright-e2e-harness` | `dev` | `#15`, `#53` (`F-76`) | Approved Coding Lane + Independent QA | `HOLD_FOR_GATE_AUTH_L5` |
| `L5-WP-07` | Wave 1B Step 1 | `feat/l5-wp-07-trim-gallery-guard` | `dev` | `#3`, `#6`, `#9`, `#15` (`F-50`, `OD-REM-04`) | Approved Coding Lane + Independent QA | `BLOCKED_ON_WP04_WP05` |
| `L5-WP-08` | Wave 1B Step 2 | `feat/l5-wp-08-trim-dynamic-memos` | `dev` | `#3`, `#9`, `#15` (`F-48`, `F-70`) | Approved Coding Lane + Independent QA | `BLOCKED_ON_WP07` |
| `L5-WP-09` | Wave 1B Step 3 | `feat/l5-wp-09-trim-decorative-defaults` | `dev` | `#3`, `#9`, `#15`, `#53` (`F-60..63`, `OD-REM-01/06/07`) | Approved Coding Lane + Independent QA | `BLOCKED_ON_WP01_02_03_06_08` |
| `L5-WP-10` | Wave 1B Step 4 | `feat/l5-wp-10-trim-encryption-visibility` | `dev` | `#3`, `#9`, `#15`, `#53` (`F-34`, `OD-REM-03`) | Approved Coding Lane + Independent QA | `BLOCKED_ON_WP09` |
| `L5-WP-11A` | Wave 2A | `feat/l5-wp-11a-identity-attachments-exports` | `dev` | `#5`, `#9`, `#15`, `#16`, `#20` (`E-R2-002 v1.1`, `ICR-OD-05=A`) | Approved Coding Lane + Independent QA | `BLOCKED_ON_WP10_AND_PR96` |
| `L5-WP-11B` | Wave 2A | `feat/l5-wp-11b-view-transition-a11y` | `dev` | `#5`, `#9`, `#15`, `#18`, `#53` (`ICR-OD-10=D`, `RH-28`) | Approved Coding Lane + Independent QA | `BLOCKED_ON_WP10_AND_PR96` |
| `L5-WP-11C` | Wave 2B | `feat/l5-wp-11c-perf-budget-and-cache` | `dev` | `#9`, `#15`, `#53` (`Performance_Budget=B`, `ICR-OD-08=C`) | Approved Coding Lane + Independent QA | `BLOCKED_ON_WP11A_WP11B` |

---

## 3. Shared Wave 1A Dispatch Guardrails (Inherited by Every Payload Below)

1. **Baseline & Branching**: Branch cleanly from `origin/dev@4b9519372c18311b7a09ed38feff980aeff5d714` and open PR targeting **`dev`** (never `main` and never `audit-and-analysis`).
2. **Strict Single-Writer Isolation**: Modify **ONLY** the paths listed in the payload's **Write Scope**. If any task requires modifying a path outside its Write Scope, **STOP and escalate** to the coordinator immediately.
3. **Cloud CI & Substantive Review Closure**: Every PR MUST pass cloud CI on the exact latest PR head (`pnpm astro check`, `pnpm type-check`, `pnpm exec biome ci ./src ./scripts`, `pnpm build`, plus payload-specific test commands) AND achieve **substantive independent non-author QA + bot review closure** (CodeRabbit / Sourcery / Devin as applicable — never equate green checks or closed threads with substantive acceptance).
4. **Stop Criteria**: Stop immediately and escalate if: (a) a baseline test fails unexpectedly before edits, (b) an out-of-scope file edit is needed, (c) a security/containment/zero-burden invariant cannot be met without narrowing acceptance, or (d) any lockfile/dependency mutation occurs outside an explicitly authorized package.

---

## 4. Directly Dispatchable Wave 1A Draft Task Payloads

### Payload 1 — `L5-WP-01`: Security Escaping, YAML Quoting, `.env.*` Ignore & Path Containment

- **Stable WP ID**: `L5-WP-01`
- **Dispatch Gate**: `GATE-AUTH-L5` (0 code/policy blockers)
- **Exact Baseline**: `origin/dev@4b9519372c18311b7a09ed38feff980aeff5d714`
- **Branch & PR Target**: `feat/l5-wp-01-security-hardening` -> `dev`
- **Explicit Write Scope**:
  - `scripts/new-post.js`
  - `.gitignore`
  - `src/utils/toc-shared.ts`
  - `src/components/widget/Calendar.astro`
  - `src/utils/schema-utils.ts`
  - `src/pages/about.astro`
  - `src/pages/og/[...slug].ts`
  - `scripts/subset-fonts.ts`
  - `scripts/security-regressions.test.mjs`
- **Explicit Exclusions**: Do NOT touch `astro.config.mjs`, `package.json`, `pnpm-lock.yaml`, `src/layouts/Layout.astro`, `src/pages/posts/[...slug].astro`, `src/config/*`, or any `F-34/48/50/60..63` feature files.
- **TDD Cloud `RED -> GREEN` Steps**:
  1. Add failing tests in `scripts/security-regressions.test.mjs` proving baseline failures for `SEC-R11-04` (unquoted YAML title injection in `new-post.js`), `SEC-R11-05a` (`</script>` JSON-LD breakout), `SEC-R11-05b` (unescaped `post.title` in `Calendar.astro`), `SEC-R11-05c` (unescaped text/attrs in `renderTocItemHTML`), `SEC-R11-08e` (`.env.local`/`.env.staging` not ignored in `.gitignore`), and `SEC-R11-10a/10b` (`og/[...slug].ts` & `subset-fonts.ts` traversal/symlink escape).
  2. Implement `serializeJsonLd()` in `src/utils/schema-utils.ts`, wire `src/pages/about.astro`, harden `new-post.js`, `toc-shared.ts`, `Calendar.astro`, `.gitignore` (`.env.*` + `!.env.example`), `og/[...slug].ts`, and `subset-fonts.ts` (using `scripts/lib/safe-path.ts`), then verify all tests flip `RED -> GREEN`.
- **Named Acceptance Tests & Commands**:
  - `pnpm test:security`
  - `pnpm astro check`
  - `pnpm type-check`
  - `pnpm exec biome ci ./src ./scripts`
  - `pnpm build`
  - `pnpm check:links`
- **Negative Controls**: Symlink outside `src/`/`public/` rejected; URL-encoded `..%2f` in `new-post.js` blocked; `javascript:` in TOC hrefs rejected; `!.env.example` stays tracked; existing non-public `import.meta.env` regression test stays strict PASS.
- **Paired `Firefly-Docs` (`#9`) Requirements**: None required for internal security hardening (note in PR body: `Paired Docs: N/A — internal security escaping/containment hardening, no user-facing config/route change`).
- **Independent Review Criteria**: Non-author reviewer runs `pnpm test:security` on clean checkout, verifies `dist/about/index.html` JSON-LD escaping, and confirms OG fallback logs reject traversal paths.
- **Stop Criteria**: Shared guardrails §3 + stop if `Layout.astro` or `posts/[...slug].astro` requires edits (those adopt `serializeJsonLd()` in `L5-WP-09`/`L5-WP-10`).

---

### Payload 2 — `L5-WP-02`: `F-40` PlantUML Default-OFF & External Service Ban

- **Stable WP ID**: `L5-WP-02`
- **Dispatch Gate**: `GATE-AUTH-L5` (0 code/policy blockers)
- **Exact Baseline**: `origin/dev@4b9519372c18311b7a09ed38feff980aeff5d714`
- **Branch & PR Target**: `feat/l5-wp-02-plantuml-default-off` -> `dev`
- **Explicit Write Scope**:
  - `src/config/plantumlConfig.ts`
  - `src/types/plantumlConfig.ts`
  - `src/plugins/remark-plantuml.js`
  - `src/plugins/rehype-plantuml.mjs`
  - `src/plugins/plantuml-encoder.js`
  - `src/plugins/plantuml-render-script.js`
  - `src/plugins/plantuml-theme-switch.js`
  - `src/content/posts/markdown-plantuml.md`
  - *(new)* `scripts/plantuml-boundary.test.mjs`
- **Explicit Exclusions**: Do NOT touch `astro.config.mjs`, `src/config/index.ts`, `package.json`, or `rehype-mermaid.mjs`.
- **TDD Cloud `RED -> GREEN` Steps**:
  1. Write `scripts/plantuml-boundary.test.mjs` asserting: (a) default `plantumlConfig.enable === false` and `server === ""`, (b) calling `remarkPlantuml` with `{ enable: true, server: "https://www.plantuml.com/plantuml" }` (any `http(s):` remote URL) throws `PLANTUML_EXTERNAL_SERVICE_FORBIDDEN`, and (c) built `dist/` contains zero `plantuml.com` URLs and zero `.plantuml-container` DOM on `/posts/markdown-plantuml/`. Confirm **RED** on baseline.
  2. Flip `plantumlConfig.enable = false`, clear `server: ""`, enforce fail-closed `PLANTUML_EXTERNAL_SERVICE_FORBIDDEN` check in `remark-plantuml.js`, ensure zero inline `plantuml-theme-switch.js` emission when disabled, and verify **GREEN**.
- **Named Acceptance Tests & Commands**:
  - `node --import tsx --test scripts/plantuml-boundary.test.mjs`
  - `pnpm astro check`
  - `pnpm type-check`
  - `pnpm exec biome ci ./src ./scripts`
  - `pnpm build`
  - `grep -R "plantuml.com" dist/ && exit 1 || true`
- **Negative Controls**: Mermaid (`F-39`) and KaTeX (`F-41`) posts render unaffected; ```plantuml``` fenced blocks render cleanly via Expressive Code when `enable: false`; zero `plantuml-theme-switch.js` `<script>` in disabled build.
- **Paired `Firefly-Docs` (`#9`) Requirements**: Open paired docs PR on `Skyline-Gazer/Firefly-Docs` (`DOCS-01`) updating PlantUML guide across all supported locales to document default-OFF posture and external service ban (citing exact product PR & commit SHA).
- **Independent Review Criteria**: Non-author reviewer confirms `dist/` has 0 `plantuml.com` matches, `PLANTUML_EXTERNAL_SERVICE_FORBIDDEN` fires on any remote URL, and `/posts/markdown-plantuml/` displays highlighted source cleanly.
- **Stop Criteria**: Shared guardrails §3 + stop if `astro.config.mjs` signature breaks.

---

### Payload 3 — `L5-WP-03`: Standalone Optional Config Zero-Burden & Demo Scrub

- **Stable WP ID**: `L5-WP-03`
- **Dispatch Gate**: `GATE-AUTH-L5` (0 code/policy blockers)
- **Exact Baseline**: `origin/dev@4b9519372c18311b7a09ed38feff980aeff5d714`
- **Branch & PR Target**: `feat/l5-wp-03-optional-config-defaults` -> `dev`
- **Explicit Write Scope**:
  - `src/config/announcementConfig.ts`
  - `src/config/backgroundWallpaper.ts`
  - `src/config/booknavConfig.ts`
  - `src/config/sponsorConfig.ts`
  - `src/config/commentConfig.ts`
  - `src/config/analyticsConfig.ts`
  - `src/config/friendsConfig.ts`
  - `src/config/coverImageConfig.ts`
  - *(new)* `scripts/config-defaults.test.mjs`
- **Explicit Exclusions**: Do NOT touch `src/config/siteConfig.ts`, `src/config/sidebarConfig.ts`, `src/config/dynamicConfig.ts`, `src/config/galleryConfig.ts`, `src/config/musicConfig.ts`, `src/config/pioConfig.ts`, `src/config/effectsConfig.ts`, `src/layouts/*.astro`, or `src/pages/**`.
- **TDD Cloud `RED -> GREEN` Steps**:
  1. Write `scripts/config-defaults.test.mjs` asserting default-OFF flags (`playerEnable: false`, `waves.enable.{desktop,mobile}: false`, `gradient.enable.{desktop,mobile}: false`, `carousel.enable: false`, `homeText.typewriter.enable: false`, `sponsorConfig.showButtonInPost: false`, `showSponsorsList: false`, `sponsors: []`, `booknavPageConfig.favicon.enabled: false`, empty analytics IDs, `commentConfig.type === "none"`) and zero upstream personal demo URLs (`bed.twoleaf.cn`, `weavatar.com`). Confirm **RED** on baseline.
  2. Update the 8 standalone config modules preserving all exported TypeScript types, and verify **GREEN**.
- **Named Acceptance Tests & Commands**:
  - `node --import tsx --test scripts/config-defaults.test.mjs`
  - `pnpm astro check`
  - `pnpm type-check`
  - `pnpm exec biome ci ./src ./scripts`
  - `pnpm build`
- **Negative Controls**: Static `F-23` wallpaper (`banner`/`fullscreen`/`overlay`/`none`) still resolves valid local config; `commentConfig.type: "none"` produces 0 DOM/network output; zero TypeScript export signature breaks.
- **Paired `Firefly-Docs` (`#9`) Requirements**: Open paired docs PR on `Skyline-Gazer/Firefly-Docs` (`B3`, `DOCS-01`) syncing updated optional default-OFF config values across all supported locales.
- **Independent Review Criteria**: Non-author reviewer inspects `dist/index.html` confirming 0 `bed.twoleaf.cn`, 0 `weavatar.com`, 0 analytics `<script>` tags, and 0 wave canvas markup in default build.
- **Stop Criteria**: Shared guardrails §3 + stop if any edit touches `siteConfig.ts` or `sidebarConfig.ts` (owned by Wave 1B `L5-WP-09`).

---

### Payload 4 — `L5-WP-04`: `#17` Base-Path Parametrization, Subpath Feeds & `OD-08` `robots.txt`

- **Stable WP ID**: `L5-WP-04`
- **Dispatch Gate**: `GATE-AUTH-L5` (0 code/policy blockers)
- **Exact Baseline**: `origin/dev@4b9519372c18311b7a09ed38feff980aeff5d714`
- **Branch & PR Target**: `feat/l5-wp-04-base-path-and-robots` -> `dev`
- **Explicit Write Scope**:
  - `astro.config.mjs` *(only `base: process.env.BASE_URL || "/"` parametrization)*
  - `src/layouts/Layout.astro` *(only RSS/Atom `<link rel="alternate">` discovery hrefs)*
  - `src/pages/robots.txt.ts`
  - `src/utils/url-utils.ts`
  - `src/pages/rss.astro`
  - `src/pages/atom.astro`
  - `src/pages/rss.xml.ts`
  - `src/pages/atom.xml.ts`
  - `src/utils/feed-utils.ts`
  - `scripts/run-pagefind.ts`
  - `scripts/site-root.ts`
  - *(new)* `scripts/base-path.test.mjs`
- **Explicit Exclusions**: Do NOT remove `F-34/48/50/60..63` features in `astro.config.mjs` or `Layout.astro`; do NOT touch `src/pages/llms.txt.ts` or `src/config/*`.
- **TDD Cloud `RED -> GREEN` Steps**:
  1. Write `scripts/base-path.test.mjs` testing `url()`/`joinUrl`, `site-root.ts`, and verifying built `dist/robots.txt`, `dist/rss.xml`, `dist/atom.xml`, and `dist/index.html` under both `BASE_URL="/"` and `BASE_URL="/blog/"`: **RED** baseline hardcodes `base: "/"`, emits `Disallow: /_astro/`, and omits `/blog/` in `Sitemap:`, feed item/self URLs, and `<link rel="alternate">`.
  2. Parameterize `base: process.env.BASE_URL || "/"` in `astro.config.mjs`, remove `Disallow: /_astro/` in `robots.txt.ts`, route all feed/discovery/Pagefind URLs through `BASE_URL` / `url()`, and verify **GREEN** on both root and `/blog/` builds.
- **Named Acceptance Tests & Commands**:
  - `node --import tsx --test scripts/base-path.test.mjs`
  - `pnpm astro check`
  - `pnpm type-check`
  - `pnpm exec biome ci ./src ./scripts`
  - `pnpm build`
  - `BASE_URL=/blog/ pnpm build`
- **Negative Controls**: Canonical URLs for `/archive/` & `/search/` still strip `?tag=`/`?category=`/`?q=`; `isArticleDetailPage("/sub/projects/") === false` while `isArticleDetailPage("/sub/projects/demo/") === true`; external `http(s)://` URLs pass through `url()` untouched; `sanitize-html` (`SD-02`) in `feed-utils.ts` remains intact.
- **Paired `Firefly-Docs` (`#9`) Requirements**: Open paired docs PR on `Skyline-Gazer/Firefly-Docs` (`DOCS-04`) documenting `BASE_URL` subpath deployment and `robots.txt` `/_astro/` allowance.
- **Independent Review Criteria**: Non-author reviewer inspects `dist/robots.txt`, `dist/rss.xml`, `dist/atom.xml`, and `dist/index.html` from `BASE_URL=/blog/ pnpm build` confirming zero `/_astro/` disallow and 100% `/blog/`-prefixed discovery & feed URLs.
- **Stop Criteria**: Shared guardrails §3 + stop if any feature-trim edits leak into `astro.config.mjs` or `Layout.astro`.

---

### Payload 5 — `L5-WP-05`: `#6` Unresolved Asset Replacement & Candidate-Tree Provenance Audit

- **Stable WP ID**: `L5-WP-05`
- **Dispatch Gate**: **Owner `#6` (`OD-REM-02`) approved CC0/MIT/self-authored neutral asset selection + `GATE-AUTH-L5`** *(non-blocking for private `dev` Wave 1A `WP-01..04/06`; HARD GATE before `L5-WP-07` & any public distribution)*
- **Exact Baseline**: `origin/dev@4b9519372c18311b7a09ed38feff980aeff5d714`
- **Branch & PR Target**: `feat/l5-wp-05-asset-provenance-gate` -> `dev`
- **Explicit Write Scope**:
  - `src/assets/images/DesktopWallpaper/d1.avif`..`d6.avif`
  - `src/assets/images/MobileWallpaper/m1.avif`..`m6.avif`
  - `src/assets/images/avatar.avif`
  - `docs/asset-provenance.md`
  - `src/constants/lqips.json` *(regenerated via `pnpm lqips`)*
  - *(new)* `scripts/check-asset-provenance.mjs`
  - *(new)* `.github/workflows/asset-provenance.yml`
- **Explicit Exclusions**: Do NOT touch `public/assets/images/effects/sakura.png` (`L5-WP-09`) or `public/gallery/**` (`L5-WP-07`); do NOT rewrite git history; do NOT introduce unlicensed assets.
- **TDD Cloud `RED -> GREEN` Steps**:
  1. Write `scripts/check-asset-provenance.mjs` walking the **checked-out candidate tree** (`public/` and `src/assets/` — NEVER `git ls-tree origin/HEAD`) and validating every binary asset against `docs/asset-provenance.md`. Confirm **RED** while `d1..d6.avif`, `m1..m6.avif`, or `avatar.avif` remain unverified (`保留但许可未核实`).
  2. Replace those 13 assets with Owner-approved CC0/MIT/self-authored neutral assets, update SHA-256 + license provenance in `docs/asset-provenance.md`, regenerate `src/constants/lqips.json` via `pnpm lqips`, and verify **GREEN**.
- **Named Acceptance Tests & Commands**:
  - `pnpm lqips`
  - `node scripts/check-asset-provenance.mjs`
  - `pnpm astro check`
  - `pnpm check:links`
  - `pnpm build`
- **Negative Controls**: Dropping a synthetic unrecorded `.png` in `public/` or `src/assets/` MUST cause `node scripts/check-asset-provenance.mjs` to exit non-zero; `src/assets/images/logo/*` and `public/favicon/*` stay valid; zero broken `ImageMetadata` imports.
- **Paired `Firefly-Docs` (`#9`) Requirements**: Open paired docs PR (`DOCS-02`) updating default wallpaper/avatar screenshot references if affected.
- **Independent Review Criteria**: Non-author reviewer runs `node scripts/check-asset-provenance.mjs` on checked-out PR tree, verifies SHA-256 & license records in `docs/asset-provenance.md`, and confirms dummy-binary negative control fails closed.
- **Stop Criteria**: Shared guardrails §3 + **DO NOT start until Owner supplies/approves the replacement neutral assets for `#6`**.

---

### Payload 6 — `L5-WP-06`: `#53` Core Product E2E, A11y & Baseline Disabled-Burden Harness

- **Stable WP ID**: `L5-WP-06`
- **Dispatch Gate**: `GATE-AUTH-L5` (0 code/policy blockers)
- **Exact Baseline**: `origin/dev@4b9519372c18311b7a09ed38feff980aeff5d714`
- **Branch & PR Target**: `feat/l5-wp-06-playwright-e2e-harness` -> `dev`
- **Explicit Write Scope**:
  - `playwright.config.ts`
  - `src/components/features/CodeGroupManager.spec.ts`
  - `.github/workflows/build.yml`
  - *(new)* `src/components/features/CoreJourneys.spec.ts`
  - *(new)* `src/components/features/Accessibility.spec.ts`
  - *(new)* `src/components/features/DisabledBurden.spec.ts`
- **Explicit Exclusions**: Do NOT modify `src/components/features/EncryptedSurfaces.spec.ts` (`L5-WP-10`), `.github/workflows/deploy.yml`, or any product `src/` components; do NOT assert Wave 1B trims/default-OFF switches (activated in `L5-WP-09`) or Stage-2 `skip-to-main`/`<nav aria-label>` landmarks not yet present on `origin/dev` (activated in `L5-WP-11B`).
- **TDD Cloud `RED -> GREEN` Steps**:
  1. Add `CoreJourneys.spec.ts` (extracting reusable `navigateInApp(page, href)` helper for clean Stage-2 `L5-WP-11B` cutover), `Accessibility.spec.ts` (desktop + `390x844` mobile, light/dark, keyboard focus, contrast, `prefers-reduced-motion`, existing `<footer>` landmark, awaiting `--hue`/`--primary` & `onload-animation` stability), and `DisabledBurden.spec.ts` (baseline-supported `F-44` `type: "none"` & `F-71` empty analytics IDs -> 0 third-party comment/analytics HTTP requests).
  2. Verify negative detector: temporarily injecting a mock external analytics request causes `DisabledBurden.spec.ts` to fail **RED** (`count > 0`); clean baseline build passes **GREEN** (`count === 0`) reusing a single `pnpm build` -> `pnpm preview` server in `.github/workflows/build.yml`.
- **Named Acceptance Tests & Commands**:
  - `pnpm exec biome ci ./src ./scripts`
  - `pnpm astro check`
  - `pnpm build`
  - `pnpm exec playwright test`
- **Negative Controls**: All 8 existing `CodeGroupManager.spec.ts` assertions remain green with zero relaxed timeouts; zero mocked Pagefind hits; `pnpm exec biome ci ./src ./scripts` reports 0 warnings.
- **Paired `Firefly-Docs` (`#9`) Requirements**: None required (`Paired Docs: N/A — internal CI/Playwright test harness`).
- **Independent Review Criteria**: Non-author reviewer inspects cloud CI logs proving a single production build executed `CodeGroupManager.spec.ts`, `CoreJourneys.spec.ts`, `Accessibility.spec.ts`, and `DisabledBurden.spec.ts` with 0 skips and 0 flakes.
- **Stop Criteria**: Shared guardrails §3 + stop if any Wave 1A test depends on Wave 1B trims or Stage-2 DOM landmarks not yet on `origin/dev`.
