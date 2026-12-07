# L5 Draft Product SPEC — Suntory (`suntory-theme`)

> **Status**: **`FROZEN (SPEC_FREEZE / Gate B) — WAVE 1A CODING RELEASED`** (Owner Forward Release Authorization `2026-12-07`, approving `OD-REM-01..07` per §(c) and conditionally releasing `GATE-OWNER-OVERALL-POC-ACCEPTANCE` & `OD-REM-08` / `GATE-AUTH-L5` upon quality-gate completion). Product PR merges on `dev` still follow existing authorization rules; V3 is NOT a prerequisite for product coding; `AUTH-07`, `main` release, `npm publish`, production deployment, unauthorized deletion, and incremental paid escalation remain **LOCKED**.
> **Target Code Baseline**: `Skyline-Gazer/Suntory` `origin/dev` @ `4b9519372c18311b7a09ed38feff980aeff5d714` (Firefly `master` `5de25c40` + `968208c` + `1f57a0d` + `dev` maintenance/security PRs through `#65`).
> **Pinned Final Shared PoC Candidate (`BLK-01=A` off `921d3ec18709e9ecc53c74bd5ee7469ee08a3baa`, zero graft)**:
> - Candidate Source: `683cbbcf3e72bf9db7cbfbae3e6c0006c1219c0e`
> - `poc.9.tgz`: SHA-256 `896ed2d009e50f25c33ca9bdc7b755914387d0804d1331c17ac9912d93fd8410` (`49,225 B`)
> - `poc.10.tgz`: SHA-256 `ae88f8e804b39ca39f93473d1bfc8d49623f26ce7f7fbaeaf54da92d66c1288e` (`49,383 B`)
> **Gate State (All Pre-Coding Gates Satisfied)**:
> 1. **W7 Execution Complete**: `PR #95` merged at `b1fc9b1e6e83f200249837110aee4c56c1c839f1` (head `9354b3b0b9d83b8e89b621b4e7fe7f76aed87d4d`).
> 2. **Track A `poc.10` Security Evidence & Review Closure (`PR #96`)**: **COMPLETE & MERGED** at `d7e71698342ea4754492f0ed736bb3b939f478ea` (head `2c934741763597f0fc0740f625fe16befd42d4df`; 6/6 direct `poc.10` security checks PASS, Cloud CI `47735427590` SUCCESS, Sourcery SUCCESS with 4/4 PR #96 & 2/2 PR #95 threads resolved, Devin Review SUCCESS, Independent QA `6e901d0f` PASS).
> 3. **Owner Overall Shared PoC Acceptance, `SPEC_FREEZE` / Gate B, `PLAN_FREEZE`, & Wave 1A Release (`GATE-AUTH-L5`)**: **APPROVED & EXECUTED** (`OD-REM-01..07` approved per §(c); `L5-WP-01, 02, 03, 04, 06` released immediately; `L5-WP-05` held for Issue `#6` compliant replacement assets).
> **Authority Inputs**: `audit-and-analysis` @ `2d3be761df75c10dbc72c2dbb0c8573941d47c70`; frozen planning baseline @ `84e06ad5cce7da3546ef87e1f64fccbf1e654ebe`; `E-R2-002 v1.1` (`cf174c97ae0db7abcedd78614b83e21db93fe8da`); GH `#15` Owner rulings (`OD-A..OD-E`, `C64`/`7331400326`, `C66`/`7332868258`, `OD-30..47`/`7456489450`, **L4 Ruling `D/B/C` @ `7468573713`**, **L5 Forward Dispatch @ `7469491946`**); PR `#83` (`fa471637`), PR `#86`, PR `#89`–`#95` (`b1fc9b1e`); GH `#3` (`7273847004`), `#4`, `#5`, `#6`, `#7`, `#8`, `#9`, `#16`–`#24`, `#53`.

---

## (a) Approved Requirements

### a.1 Product Scope Matrix (82 Frozen Rows: `58 KEEP / 15 OPTIONAL / 8 REMOVE / 1 DOC_ONLY`)

All 82 baseline features from `final-feature-scope.tsv` are adjudicated (`0 DEFER / 0 UNDECIDED` at feature scope), incorporating all 20 Owner Deltas (`D-01..D-20`) aligned 1:1 with `docs/evidence/2026-11-30-scope-closeout-p4-a/final-owner-delta.tsv`. Features marked `KEEP` or `OPTIONAL` retain full product obligations unless explicitly scoped as configurable defaults below.

#### Summary Counts & 20 Owner Deltas (`D-01..D-20`)

| Disposition | Count | Feature IDs | Owner Deltas Reconciled (`final-owner-delta.tsv`: `Delta: Feature (Proposal -> Owner Final)`) |
| --- | ---: | --- | --- |
| **`KEEP`** | **58** | `F-01..F-04, F-07..F-16, F-18, F-21..F-23, F-27..F-33, F-35, F-36, F-38, F-39, F-41..F-47, F-49, F-51, F-53, F-54, F-56..F-58, F-64, F-65, F-67..F-69, F-72, F-74..F-82` | `D-01`: `F-22` (`REMOVE->KEEP` configurable), `D-02`: `F-23` (`OPTIONAL->KEEP`), `D-04`: `F-39` (`OPTIONAL->KEEP`), `D-06`: `F-41` (`OPTIONAL->KEEP`), `D-07`: `F-44` (`OPTIONAL->KEEP`, provider default `"none"`), `D-08`: `F-49` (`OPTIONAL->KEEP`), `D-09`: `F-51` (`OPTIONAL->KEEP`), `D-10`: `F-53` (`REMOVE->KEEP`), `D-11`: `F-54` (`REMOVE->KEEP`), `D-13`: `F-56` (`REMOVE->KEEP`), `D-14`: `F-57` (`REMOVE->KEEP`), `D-19`: `F-65` (`OPTIONAL->KEEP`, article lightbox protected), `D-20`: `F-82` (`DEFER->KEEP`, derived public index view) |
| **`OPTIONAL`** | **15** | `F-05, F-06, F-17, F-19, F-20, F-24..F-26, F-37, F-40, F-52, F-55, F-59, F-66, F-71` | `D-05`: `F-40` (`REMOVE->OPTIONAL`, local-only renderer; external service **FORBIDDEN**), `D-12`: `F-55` (`REMOVE->OPTIONAL`, default OFF, `SEC-R11-02` gate, config vs content shape `OPEN`) |
| **`REMOVE`** | **8** | `F-34, F-48, F-50, F-60, F-61, F-62, F-63, F-70` | `D-03`: `F-34` (`KEEP->REMOVE`, fail-closed legacy), `D-15`: `F-60` (`OPTIONAL->REMOVE`, sakura-exclusive only), `D-16`: `F-61` (`OPTIONAL->REMOVE`), `D-17`: `F-62` (`OPTIONAL->REMOVE`), `D-18`: `F-63` (`OPTIONAL->REMOVE`) |
| **`DOC_ONLY`** | **1** | `F-73` | Excluded from the 81 testable product rows; retained as mandatory consumer upgrade/migration docs contract |

#### Complete 82-Row Feature Specification Disposition

| ID | Feature | Disposition | Binding L5 Spec Obligation & Default Posture |
| --- | --- | --- | --- |
| `F-01` | Site identity & meta | `KEEP` | Configured in `suntory.config.yaml` (no Firefly demo values in released starter/package) |
| `F-02` | Theme hue & light/dark mode | `KEEP` | Token-driven (`hue` + `light/dark/system`), zero network requests, deterministic pre-paint replay |
| `F-03` | Page width & card border | `KEEP` | Base layout tokens (`pageWidth`, `card.border`, `card.followTheme`), docs parity (`B3`) |
| `F-04` | Site start date & timezone | `KEEP` | Configurable IANA `timeZone`, default `"UTC"` (`ICR-OD-03`) |
| `F-05` | View settings panel | `OPTIONAL` | `SITE_CONFIG`, default `enable: false`; zero DOM/JS/storage when disabled (`NEG-OPT-F-05`) |
| `F-06` | Runtime settings persistence | `OPTIONAL` | `SITE_CONFIG`, depends on `F-05`; zero `localStorage` reads/writes when disabled (`NEG-OPT-F-06`) |
| `F-07` | UI multilingual i18n | `KEEP` | Strict explicit locale dictionaries; forbid silent `zh_CN` cross-locale fallback (`ICR-OD-02`) |
| `F-08` | Typography & font config | `KEEP` | System font stack default (0 external network requests); custom local/external fonts opt-in |
| `F-09` | Favicon & navbar logo | `KEEP` | Configurable local/public/URL brand assets; base-aware URLs (`#17`) |
| `F-10` | Content collections & schemas | `KEEP` | Author-owned `content/` root (`ICR-OD-12`), strict Zod validation, error on unknown keys (`ICR-OD-04`) |
| `F-11` | Navbar mode & appearance | `KEEP` | `dynamic`/`fixed`/`static`, title/align/blur; remove Firefly demo defaults |
| `F-12` | Navbar links & presets | `KEEP` | Configured navigation items; exclude disabled optional or removed routes |
| `F-13` | Static search (Pagefind) | `KEEP` | Multilingual/CJK Pagefind indexing, per-locale index isolation, exclude `draft`/`private`/`noindex`/`unlisted` |
| `F-14` | Sidebar layout & visibility | `KEEP` | Configurable `left`/`right`/`both`/hide-on-post; responsive parity (`#736`) |
| `F-15` | Sidebar widget orchestration | `KEEP` | Ordered widget registry rendering only `KEEP` + explicitly enabled `OPTIONAL` widgets |
| `F-16` | Profile widget | `KEEP` | Zero-runtime static profile card (`avatar` provenance gated under `#6`) |
| `F-17` | Announcement widget | `OPTIONAL` | `SITE_CONFIG`, default `enable: false`; zero DOM/CSS when disabled (`NEG-OPT-F-17`) |
| `F-18` | Category / Tag sidebar widgets | `KEEP` | Link to canonical static taxonomy routes (`/categories/`, `/tags/`, `ICR-OD-06`) |
| `F-19` | Site info / stats widget | `OPTIONAL` | `SITE_CONFIG`, default `enable: false`; isolate from post HTML/cache key (`TRIM-TODO-03`, `NEG-OPT-F-19`) |
| `F-20` | Calendar heatmap widget | `OPTIONAL` | `SITE_CONFIG`, default `enable: false`; consumes public `F-82` projection only when enabled (`NEG-OPT-F-20`) |
| `F-21` | Article TOC widget | `KEEP` | Build-time + dynamic heading sync with strict HTML escaping (`SEC-R11-05c`) |
| `F-22` | Advertisement widget | `KEEP` | Retained capability (`D-01`), default `enable: false` with empty non-upstream asset/link fields |
| `F-23` | Wallpaper modes & sources | `KEEP` | Retained capability (`D-02`); image/banner provenance gated (`#6`) |
| `F-24` | Wallpaper carousel & transitions | `OPTIONAL` | `SITE_CONFIG`, default `enable: false`, depends on `F-23`, honors `prefers-reduced-motion` (`NEG-OPT-F-24`) |
| `F-25` | Wave/gradient/banner variants | `OPTIONAL` | `SITE_CONFIG`, sub-effects default `enable: false`, preserves core banner & `prefers-reduced-motion` (`TRIM-TODO-04`) |
| `F-26` | Fullscreen & layout switch | `OPTIONAL` | `SITE_CONFIG`, default `enable: false`, depends on `F-05` (`NEG-OPT-F-26`) |
| `F-27` | Footer | `KEEP` | Structural footer & MIT/upstream attribution (`F-80`); required `<footer>` landmark (`RH-28`) |
| `F-28` | 404 page | `KEEP` | Canonical `/404/` page + true 404 for disabled optional/removed routes (`#17` base-aware) |
| `F-29` | Page transitions & router lifecycle | `KEEP` | **Hybrid MPA + CSS `@view-transition`** (`ICR-OD-10 = D`, `7468573713`): **0 B router JS**, `<= 1.0 KB` gz router CSS delta, no client router deps, Pure MPA progressive fallback, `prefers-reduced-motion` opt-out, no persistent DOM/JS shell requirement |
| `F-30` | Post list layout & metadata | `KEEP` | List/grid cards, dates, tags/category chips, excerpt controls; exclude `draft`/`private`/`unlisted` |
| `F-31` | Pagination | `KEEP` | Configurable `postsPerPage`, zero bogus toggle state (`#741`) |
| `F-32` | Reading time / related / prev-next | `KEEP` | Determinism required (`related` set tracked in build cache keys, `SP-07`) |
| `F-33` | Cover images & random cover | `KEEP` | Leaf-bundle relative & remote covers + OG input; strict asset diagnostics (`#16`) |
| `F-34` | Article encryption | **`REMOVE`** | Remove `password`/`passwordHint` encryption & decrypt UI (`D-03`); fail closed on legacy inputs (`P2-NEW-OD-01`, `SEC-R11-01/03/14b/14c`) |
| `F-35` | Share & SharePoster | `KEEP` | Core share retained; poster sub-feature configurable/lazy (`no external leak`) |
| `F-36` | OG image generation | `KEEP` | Local Takumi/Sharp PNG generation; path-contained local font/image reads (`SEC-R11-10a`), never emit for `draft`/`private` |
| `F-37` | Immersive reading | `OPTIONAL` | `PAGE_CONFIG`, default `enable: false`; zero JS/CSS classes when disabled (`NEG-OPT-F-37`) |
| `F-38` | Code block enhancement | `KEEP` | `astro-expressive-code` + code groups + a11y (`CodeGroupManager.spec.ts`) |
| `F-39` | Mermaid diagrams | `KEEP` | Retained capability (`D-04`), self-contained hast/build rendering without unguarded raw HTML (`SEC-R11-T2`) |
| `F-40` | PlantUML diagrams | `OPTIONAL` | `CONTENT_DRIVEN` (`D-05`), default `enable: false`; **LOCAL renderer only; external rendering service FORBIDDEN** (`TRIM-TODO-01`) |
| `F-41` | KaTeX math rendering | `KEEP` | Retained capability (`D-06`), on-demand loading |
| `F-42` | Markdown extensions | `KEEP` | Admonitions, tabs, steps, cards, image grids, directives, wiki-links; manifest-governed |
| `F-43` | Article license block | `KEEP` | Per-post and default license attribution |
| `F-44` | Comment system | `KEEP` | Retained (`D-07`); provider default `"none"` produces **0 network requests, 0 DOM, 0 scripts** |
| `F-45` | Post routing & permalink rules | `KEEP` | `ICR-OD-17` identity + `ICR-OD-02` locale prefixing; URL stability & redirects (`#20`) |
| `F-46` | Archive page | `KEEP` | Static time-ordered archive; query-param tag/category filtering retired (`ICR-OD-06`, `TRIM-TODO-07`); exclude `draft`/`private`/`unlisted` |
| `F-47` | Categories / Tags / Series routes | `KEEP` | Static `/categories/`, `/tags/`, `/series/` routes + optional `data/taxonomies.yaml` (`ICR-OD-06`); exclude `draft`/`private`/`unlisted` |
| `F-48` | Dynamics / Memos | **`REMOVE`** | Remove `/dynamic/**`, `Dynamic*` widgets/pages, `dynamic` collection, `memos-adapter.ts`, `marked` (`SD-01`, `SEC-R11-06`) |
| `F-49` | Friends page | `KEEP` | Retained (`D-08`); static links data, zero upstream personal links in clean starter |
| `F-50` | Standalone / encrypted gallery | **`REMOVE`** | Remove `/gallery/**`, `galleryConfig`, `public/gallery/**`, `AlbumCard`/`PhotoCard` (`SEC-R11-13/15`, `P2-NEW-OD-02`); **enforce fail-closed build-time guard preventing consumer `public/gallery/**` copy to `dist/`**; protect `F-65` & `sharp` (`SD-03/05`) |
| `F-51` | Projects page | `KEEP` | Retained (`D-09`); collection/data-driven static project showcase |
| `F-52` | Bookmark navigation | `OPTIONAL` | `PAGE_CONFIG`, default `enable: false`; zero routes/assets when disabled, returning true 404 (`TRIM-TODO-05`, `NEG-OPT-F-52`) |
| `F-53` | Bilibili collection | `KEEP` | Retained (`D-10`); scrub demo `uid`, fail closed on remote error (`#744`, `TRIM-TODO-02`) |
| `F-54` | Bangumi collection | `KEEP` | Retained (`D-11`); scrub demo `userId`, harden remote adapter (`#744`, `TRIM-TODO-02`) |
| `F-55` | VNDB collection | `OPTIONAL` | `OPEN_UNAPPROVED_SHAPE` (`D-12`, `P2-NEW-OD-04`), default OFF (true 404 when disabled); **`SEC-R11-02` workspace path containment mandatory before enable** |
| `F-56` | MyAnimeList collection | `KEEP` | Retained (`D-13`); remove hardcoded `clientId` (`SEC-R11-08d`), secrets via env only (`OD-01`) |
| `F-57` | Guestbook page | `KEEP` | Retained (`D-14`); honors `F-44` comment provider default `"none"` |
| `F-58` | About page | `KEEP` | Static author bio page driven by `content/` spec/page with escaped JSON-LD (`SEC-R11-05a`) |
| `F-59` | Sponsor page | `OPTIONAL` | `PAGE_CONFIG`, default `enable: false`; true 404 when disabled, zero upstream payment handles/QR codes (`TRIM-TODO-06`, `NEG-OPT-F-59`) |
| `F-60` | Sakura effect | **`REMOVE`** | Delete sakura-exclusive component/worker/types/`sakura.png`/`sakuraSwitchable` (`D-15`); keep `F-25`, `F-66`, `prefers-reduced-motion` |
| `F-61` | Live2D widget | **`REMOVE`** | Delete `Live2DWidget`, `l2d-widget` dep (`SD-04`), `pioConfig` live2d keys (`D-16`), retain MIT attribution |
| `F-62` | Spine widget | **`REMOVE`** | Delete `SpineModel`, `PioMessageBox`, `pioConfig`, `scripts/prune-pio-assets.ts` (`D-17`), retain provenance record |
| `F-63` | Music player | **`REMOVE`** | Delete `MusicManager`/`MusicPlayer*`/`FloatingLyrics`/`musicConfig`/Meting integration (`D-18`); `SEC-R11-07` remains on `F-71` |
| `F-64` | Image optimization & no-referrer | `KEEP` | Sharp/Astro asset pipeline (`SD-03`) + explicit `noReferrerDomains` |
| `F-65` | Image lightbox (Fancybox) | `KEEP` | Retained (`D-19`, `SD-05`) for article/project images; protected from `F-50` gallery trim |
| `F-66` | Entrance / interaction animations | `OPTIONAL` | `SITE_CONFIG`, default `enable: false`; honors `prefers-reduced-motion` when enabled (`NEG-OPT-F-66`) |
| `F-67` | Multilingual RSS / Atom feeds | `KEEP` | Full/summary modes, `sanitize-html` (`SD-02`), locale-scoped feeds, base-aware URLs (`#17`), **Option B** Feed URN `urn:post:<declaredId>:<locale>` (`ICR-OD-09` + `BLK-02=A` + `E-R2-002 v1.1`) |
| `F-68` | Sitemap & `robots.txt` | `KEEP` | Predicate-based exclusion (`OD-03`/`ICR-OD-16`, excluding `draft`/`private`/`noindex`/`unlisted`); stop blocking `/_astro/` (`OD-08`), base-aware URLs (`#17`) |
| `F-69` | `llms.txt` / LLM exports | `KEEP` | Full-corpus locale-scoped `llms.txt`, `llms-full.txt`, and per-page `/posts/...md` mirrors (R7); exclude `draft`/`private`/`noindex`/`unlisted` |
| `F-70` | `/api/dynamic.json` API | **`REMOVE`** | Remove endpoint coupled to `F-48` (`SEC-R11-06`); protect `F-82` `/api/allPostMeta.json` |
| `F-71` | Third-party analytics | `OPTIONAL` | `PROVIDER_CONFIG` (GA/Clarity/Umami/51LA), default OFF (empty IDs = 0 requests/scripts); SRI/pinning (`SEC-R11-07`) required when external |
| `F-72` | Deployment & platform adaptation | `KEEP` | Static default + optional platform adapters; base-path parametrization (`#17`) |
| `F-73` | Upgrade & migration guide | `DOC_ONLY` | Consumer contract (`#9`, `#19`, `#20`, `DOCS-06`) — excluded from 81 product count |
| `F-74` | Build toolchain & scripts | `KEEP` | **Option C Hybrid Build & Cache** (`ICR-OD-08 = C`, `7468573713`, `OUT-0425`/`0426`): complete-input content-hash pre-check + CI caching of `node_modules/.astro/` & `.astro/` + native full static build on input changes; reject custom selective route graph; determinism baseline mandatory |
| `F-75` | CI workflows | `KEEP` | Biome + Astro check + type-check + build + security + links + candidate-tree asset provenance audit + Playwright E2E (`#53`) + `Performance_Budget` (`B`) + manifest checks |
| `F-76` | Component & E2E tests | `KEEP` | Preserve `CodeGroupManager.spec.ts`; migrate `EncryptedSurfaces.spec.ts` to fail-closed `PublicationSurfaces.spec.ts`; expand `#53` coverage; SPA-only router assertions `N/A_BY_DESIGN` once `ICR-OD-10 = D` lands |
| `F-77` | Config types & public projection | `KEEP` | `suntory.config.yaml` schema + Node load + default-deny `suntory-theme:public` (`OD-01`, `ICR-OD-01`) |
| `F-78` | Icon system | `KEEP` | Build-time tree-shaken SVG icon sets via `@iconify-json/*`; zero client Iconify fetches |
| `F-79` | First-paint flash guard | `KEEP` | Inline pre-paint theme/hue initialization + reduced-motion safety |
| `F-80` | License & upstream attribution | `KEEP` | MIT license + Fuwari/Firefly upstream notice + `#6` `asset-provenance.md` distribution gate |
| `F-81` | Doc-link check (`check:links`) | `KEEP` | Read-only repository link/anchor verifier + test fixtures |
| `F-82` | `/api/allPostMeta.json` | `KEEP` | Retained (`D-20`) as derived public projection of canonical content index (`ICR-OD-07`), never leaks `draft`/`private`/`noindex`/`unlisted`/`password` |

### a.2 Mandatory Zero-Burden, Security & Shared Dependency Contracts

1. **Zero-Extra-Burden Optional Contract (`P2-NEW-OD-04`, `NEG-OPT-F-*`)**: All 15 `OPTIONAL` features MUST default OFF (`enable: false` / `pages.<k>: false` / blank IDs). In disabled state, production builds MUST emit **0 external HTTP requests**, **0 incremental third-party DOM/scripts**, **0 `localStorage` keys** (`F-06`/`F-26`), and **0 reachable static HTML routes** (returning true HTTP 404 with zero emitted HTML files, never `<meta refresh>` redirects). Both disabled and enabled states require explicit tests.
2. **Legacy Fail-Closed Removal Security (`P2-NEW-OD-01/02/03/05`, `SEC-R11-*`)**: Feature removal NEVER closes security findings by omission. `SEC-R11-01/03/06/13/14b/14c/15` close ONLY after code/route deletion AND passing negative regression fixtures proving:
   - Legacy `password:` / `encrypted:` posts **fail closed** (build-error reject or non-public `_quarantine` move — zero auto-decrypt, zero auto-public, zero silent field drop, zero tarball inclusion), and any quarantine scanner MUST reject symlinked directories/files and enforce `realpath` containment inside the configured content root before inspecting or moving any file;
   - Consumer `public/gallery/**` directories/files **fail closed** via a build-time precheck/integration guard executed **before** Astro copies `public/` to `dist/`, guaranteeing 0 bytes of `public/gallery/**` ever enter `dist/gallery/**` or npm tarballs.
3. **Shared Resource Protections (`SD-01..SD-05`)**:
   - `SD-01` (`marked`): Retire with `F-48` Memos removal (verify zero remaining importers).
   - `SD-02` (`sanitize-html`): Retain strictly for `src/utils/feed-utils.ts` HTML sanitization.
   - `SD-03` (`sharp` / `astro:assets`): Retain for article/cover/avatar/logo optimization (`F-64`, `F-33`, `F-36`).
   - `SD-04` (`l2d-widget`): Retire with `F-61` Live2D removal.
   - `SD-05` (`@fancyapps/ui` / `FancyboxManager.astro`): Retain for article/project lightbox (`F-65 KEEP`).

### a.3 Approved Architecture & Finalized L4 Contracts (`OD-A..OD-E`, `C64`/`C66`, `7468573713`, `#16`–`#24`, `#53`, `#6`, `#9`)

- **Content Root, Schemas & Identity (`OD-A`: `ICR-OD-12/13/17/04`, `E-R2-002 v1.1`)**: Site-owned top-level `content/` root (configurable; missing root errors unless `allowEmptyContent`, empty root warns). Leaf Page Bundles (`<dir>/index.md`) and single-file `.md`/`.mdx` supported without depth limit. Config validated via TS -> JSON Schema (`ICR-OD-01` YAML 1.2); content validated via strict Zod schemas (unknown keys and duplicate IDs/routes FAIL; deprecated aliases WARN). Six-tuple identity: `storageId = <locale>:<contentKey>`, explicit frontmatter `id` (`declaredId`), URL-only `slug`, `translationId`, `guid`, `cacheKey`.
  - **Strict `E-R2-002 v1.1` Feed Identity Contract (`BLK-02=A`)**: Explicit frontmatter `id` (`declaredId`) is **REQUIRED for all feed-eligible posts** (posts eligible for RSS/Atom feeds); omitting `declaredId` on a feed-eligible post fails closed during content validation (`OUT-0342` family, exit 2) with an actionable migration diagnostic — NEVER silently falling back to `contentKey`, `slug`, URL, or path. Non-feed surfaces (standalone pages, `draft`/`private`/`noindex`/`unlisted` entries, diagnostic fixtures) have no feed URN obligation.
  - **Per-Locale Decoded Uniqueness (`E-R2-002 v1.1` §2.5 & §5)**: Content validation MUST reject any two entries in the same canonical lowercase BCP-47 locale whose **percent-decoded** `(declaredId, locale)` keys collide (including pct-encoding variants such as `a%3Ab` vs `a%3ab` or `hello` vs `%68ello`; `OUT-0342`/`OUT-0414` family, exit 5, naming both source paths). Sharing `declaredId` across *different* locales is legal.
- **Attachments (`ICR-OD-05` Option A ACCEPTED in `7331400326`)**: Eligible Leaf Page Bundle attachments are build-copied to a **locale-qualified stable destination** keyed by canonical `(locale, stableId)` (e.g., `/posts/<locale>/<id>/<file>`, or locale-prefixed `/<locale>/posts/<id>/<file>` for non-default locales and `/posts/<id>/<file>` for `defaultLocale`) so distinct localized bundles sharing an `id` and attachment filename NEVER collide, while same-locale collisions fail closed. Enforces lexical + `realpath` containment, stale output cleanup, 0 bytes copied for `draft`/`private`/legacy protected posts, and fail-closed rejection of traversal/absolute/percent-encoded/symlink escapes.
- **Multilingual & Taxonomies (`OD-B`: `ICR-OD-02/06`)**: Per-locale content directories; configured `defaultLocale` unprefixed, non-default `/<locale>/` (starter fallback `en`, zero hard-coded `en`/`zh` routes, zero cross-locale body/fallback substitution [`C-07`]). Optional `data/taxonomies.yaml` registry + implicit fallback with shared cross-locale term slugs and static `/categories/` & `/tags/` routes (retiring archive query filtering).
- **Visibility, Feeds, Discovery & Determinism (`OD-C`: `OD-03/07/08`, `ICR-OD-03/07/09/16`, `BLK-02=A`, `E-R2-002 v1.1`)**: Single canonical visibility predicate separates:
  - `draft: true` / `private: true`: **0 built HTML routes** in prod (never dev-previewed unless explicit `devPrivatePreview: true`), **0** entries in listings, `allPostMeta.json`, RSS/Atom feeds, sitemap, `llms*`, Pagefind, or OG;
  - `noindex: true`: HTML route built with `<meta name="robots" content="noindex, noarchive">`, **excluded** from sitemap, RSS/Atom feeds, `llms*`, `allPostMeta.json`, and Pagefind (`data-pagefind-ignore`);
  - `unlisted: true`: Direct HTML route `/posts/<slug>/` built so direct links work, **excluded from ALL public discovery & listing surfaces** — post lists/pagination, `/archive/`, `/categories/`, `/tags/`, `/series/`, `/api/allPostMeta.json` (`F-82`), RSS/Atom feeds (`F-67`), sitemap (`F-68`), `llms.txt`/`llms-full.txt` (`F-69`), and Pagefind (`F-13`, `data-pagefind-ignore`).
  - `timeZone` defaults `"UTC"` with bare-date end-of-day semantics (`ICR-OD-03`). Feeds emit uniform locale-qualified URNs `urn:post:<declaredId>:<locale>` (`isPermaLink="false"`, BCP-47 lowercase, RFC 8141 canonical uppercase pct-encoding, no default-locale exception). Full-corpus `llms.txt`, `llms-full.txt`, and per-page `.md` mirrors (`R7`). `robots.txt` MUST NOT disallow `/_astro/` and MUST be `BASE_URL`-aware (`OD-08`), alongside base-aware `rss.xml`, `atom.xml`, and `Layout.astro` `<link rel="alternate">` discovery URLs (`#17`).
- **Finalized L4 Runtime Navigation (`ICR-OD-10 = D`, `7468573713`)**: **Hybrid MPA + CSS cross-document `@view-transition`** (`navigation: auto`): **0 B router JS**, router CSS delta `<= 1.0 KB` gzip, zero client router dependencies (retiring Swup in Stage 2), progressive Pure MPA fallback on unsupported browsers, `prefers-reduced-motion` opt-out, and no persistent DOM/JS shell requirement. All navigation invariants (history, scroll, focus, theme replay, metadata, a11y) remain binding; SPA-only assertions (e.g. `window.swup`) become `N/A_BY_DESIGN` with evidence upon Stage-2 router cutover.
- **Finalized L4 Performance & Accessibility Budgets (`Performance_Budget = B`, `7468573713` + PR `#83` @ `fa471637`)**:
  - **Router & Client Payload Invariants**: **0 B router JS** (hard invariant; does not prohibit unrelated approved product JS), **router CSS delta `<= 1.0 KB` gzip**, L5 product critical CSS **`<= 35 KB` gzip**.
  - **Build & Bundle Ceilings (W6 PoC Gate vs L5 Product Target)**:
    - Standard consumer (W6): pure MPA `<= 8.0 s`, with Pagefind `<= 9.0 s`, isolated `runPagefind <= 400 ms`, HTML median `<= 2.50 KB` / max `<= 4.00 KB`, Pagefind bundle `<= 850 KB`.
    - Scale-300 consumer (W6): pure MPA `<= 165 s`, with Pagefind `<= 170 s`, isolated `runPagefind <= 1,000 ms`, HTML median `<= 6.00 KB` / p95 `<= 7.50 KB` / max `<= 32.00 KB`, Pagefind bundle `<= 1,250 KB`, marginal `<= 1.5 KB/page`, `0 / 657` L1/L2/L3 determinism diffs, `0` clock leaks.
    - L5 Product targets: scale-300 clean build **`<= 30 s`**, post HTML median `<= 50 KB` / max `<= 150 KB`, critical CSS `<= 35 KB` gzip.
  - **Accessibility (`RH-28`)**: Zero automated violations across all impact levels; no measure-only waiver; the three documented PoC gaps (skip-to-main link, `<nav aria-label>`, `<footer>` landmark) are **hard L5 blockers**; manual WCAG 2.1/2.2 AA verification mandatory before GA. Pin runner class, fixture, toolchain, cold/warm methodology, and report contention.
- **Finalized L4 Build & Caching Policy (`ICR-OD-08 = C`, `7468573713` + PR `#86`)**: **Content-hash pre-check + both Astro native cache paths (`node_modules/.astro/` and `.astro/`) + native full static build on input changes** (`OUT-0425`/`OUT-0426`); custom selective route graph is **rejected**. Fingerprint MUST cover all output-affecting inputs (content, assets, theme package digest/source, templates/config, lockfiles/toolchain, build flags, relevant env, and time-dependent publishing) with zero secrets in evidence. Skip build ONLY on verified complete fingerprint + matching prior artifact/deployment manifest; otherwise fall back to Option A full native build. Optional deploy-layer diff must remove stale files and preserve visibility/security.
- **Config Secret Boundary & Qualified Scanner (`OD-E`: `OD-01`, `ICR-OD-11`, `#22`)**: Remove any importable server-config virtual module; read `suntory.config.yaml` in Node integration; expose ONLY default-deny `suntory-theme:public` projection to templates/client; enforce `scripts/lib/env-boundary.ts` (`PUBLIC_*` + builtins only) and `config-module-boundary.ts` fail-closed scanners; user secrets strictly via environment/`astro:env`; retain qualified `Q-SP` security regression gate (`SEC-R11-16`). Retained escaping/containment defects (`SEC-R11-04`, `05a`, `05b`, `05c`, `08d`, `08e`, `10a`, `10b`) MUST be resolved and regression-tested.
- **Single Package & Consumer Contracts (`#5`, `#16`–`#24`)**: Clean single `suntory-theme` package boundaries (zero theme reads via `process.cwd()`, strict npm `files` whitelist, package runtime/peer-dependency manifest check); `#16` clear content diagnostics; `#17` full subpath `BASE_URL` parametrization; `#18` `npm` and `pnpm` parity (drop `only-allow pnpm` lock-in); `#19`/`#20` non-destructive upgrades preserving site `content/`/`suntory.config.yaml`/`public/` + `OUT-0488` removed-key diagnostics + Firefly/Hugo field/redirect migration docs; `#21` compatibility matrix (`Node >=22.23.4`, Node 22/24 CI, Astro 7); `#23` thin starter + optional `npx suntory-theme init`; `#24` clean-consumer §A–§J acceptance.
- **CI/E2E, Asset Licensing & Paired Docs (`#53`, `#6`, `#9`)**: Single build reused for Playwright E2E keeping `CodeGroupManager.spec.ts`, replacing legacy `EncryptedSurfaces.spec.ts` with fail-closed `PublicationSurfaces.spec.ts` + core journeys + a11y + disabled-zero-burden specs (`#53`); resolve/replace all unverified demo assets in `docs/asset-provenance.md` and enforce checked-out candidate-tree provenance audit in CI before packaging/distribution (`#6`); maintain paired PRs in `Skyline-Gazer/Firefly-Docs` across all supported locales (`DOCS-01..08`, `B1`–`B4`, `E7`–`E9`, `#9`).

---

## (b) Candidate-Dependent Provisional Requirements `[PROVISIONAL]`

> `ICR-OD-10 = D`, `Performance_Budget = B`, and `ICR-OD-08 = C` are **Owner-finalized** (`7468573713`), and **W7 execution is complete** (`PR #95` @ `b1fc9b1e6e83f200249837110aee4c56c1c839f1`) on pinned candidate source `683cbbcf3e72bf9db7cbfbae3e6c0006c1219c0e` (`poc.9.tgz` `896ed2d0...` / `poc.10.tgz` `ae88f8e8...`). However, **Track A `poc.10` security evidence & review closure (`PR #96`) is PENDING** and **Owner Overall Shared PoC Acceptance + `SPEC_FREEZE` (`Gate B`) + `GATE-AUTH-L5` remain LOCKED**. Therefore, this SPEC remains **`PROVISIONAL — NOT FROZEN / NOT RELEASED`**.

| Provisional ID | Upstream Gate Dependency | Dependent Spec Area & Stage-2 WP | Provisional Constraint Until Track A `PR #96` Closure & `GATE-AUTH-L5` |
| --- | --- | --- | --- |
| **`PROV-01`** | Track A `PR #96` closure + `GATE-OWNER-OVERALL-POC-ACCEPTANCE` + `GATE-AUTH-L5` | `ICR-OD-10 = D` Hybrid MPA + CSS `@view-transition` (`F-29`, `L5-WP-11B`) | Decision is FINAL (`D`: `0 B` router JS, `<= 1.0 KB` gz router CSS delta) and W7 verified on `poc.9/poc.10`; clean port into `dev` (`Layout.astro`, Swup retirement, `RH-28` landmarks, Stage-2 `Accessibility.spec.ts`) waits on `GATE-AUTH-L5` and `L5-WP-10`. |
| **`PROV-02`** | Track A `PR #96` closure + `GATE-AUTH-L5` | `ICR-OD-08 = C` Fingerprint & Dual Astro Cache Harness (`F-74`, `L5-WP-11C`) | Policy is FINAL (`C`: complete-input content-hash pre-check + `node_modules/.astro/` & `.astro/` cache + native full static build); `dev` CI/build script wiring (`L5-WP-11C`) waits on `L5-WP-11A`/`11B` & `GATE-AUTH-L5`. |
| **`PROV-03`** | Track A `PR #96` closure + `GATE-AUTH-L5` | `Performance_Budget = B` Enforcement Harness (`SP-11`, `L5-WP-11C`) | Option B ceilings (`<= 30 s` L5 scale-300, `<= 35 KB` gz critical CSS, `0 B` router JS, `<= 1.0 KB` gz router CSS delta, 3 PoC a11y gaps as hard L5 blockers, manual WCAG AA pre-GA) are FROZEN; product baseline & test methodology establish in `L5-WP-11C` (no extra pre-dev PoC). |
| **`PROV-04`** | Track A `PR #96` `poc.10` security closure + `GATE-OWNER-OVERALL-POC-ACCEPTANCE` + `GATE-AUTH-L5` | `suntory-theme` Integration & Identity/Attachment Internals (`#5`, `BLK-01=A`, `L5-WP-11A`) | Exact `suntory-theme` identity (`E-R2-002 v1.1`), locale-qualified attachments (`ICR-OD-05=A`), and module/export layout in `dev` MUST cleanly port the qualified `683cbbcf...` / `poc.10.tgz` pattern (never grafting `poc/*` commits onto `dev`/`main`). |

---

## (c) Single Consolidated Remaining Owner Decisions Table

### Already Adjudicated — Not Re-Asked

The following decisions are **FINAL** under prior Owner rulings and are **NOT re-asked** here:
- **82-Row Feature Scope & 20 Owner Deltas (`D-01..D-20`)**: `58 KEEP / 15 OPTIONAL / 8 REMOVE / 1 DOC_ONLY` (`final-feature-scope.tsv`, `final-owner-delta.tsv`, GH `#3` @ `7273847004`).
- **L4 Technical Rulings (`7468573713`)**: `ICR-OD-10 = D` (Hybrid MPA + CSS `@view-transition`, `0 B` router JS, `<= 1.0 KB` gz router CSS delta), `Performance_Budget = B` (`<= 30 s` L5 scale-300, `<= 35 KB` gz critical CSS, 3 PoC a11y gaps as hard L5 blockers + manual WCAG AA pre-GA), `ICR-OD-08 = C` (complete-input content-hash pre-check + `node_modules/.astro/` & `.astro/` cache + native full static build; custom selective route graph rejected).
- **Architecture & Security Invariants**: `BLK-01=A` off `921d3ec1` (zero commit graft), `BLK-02=A` + `E-R2-002 v1.1` (required `declaredId` on feed-eligible posts, per-locale decoded uniqueness, `urn:post:<declaredId>:<locale>`), `ICR-OD-05 = A` (`7331400326`, locale-qualified Leaf Page Bundle attachments), `OD-01..08`, `OD-A..E`, `C64`/`C66`, `OD-30..47` (`7456489450`), default-OFF zero-burden optional contract (`P2-NEW-OD-04`), `F-40` external PlantUML server ban (`D-05`), `F-55` default-OFF & `SEC-R11-02` workspace path containment (`D-12`).

### Consolidated Remaining Decisions (Single Decision Packet)

| Decision ID | Scope & Blocking Class | Options | Recommended Option | Concise Rationale | Exact Impact |
| --- | --- | --- | --- | --- | --- |
| **`OD-REM-01`** (`F-55` / `P2-NEW-OD-04`) | VNDB activation morphology (`D-12`; default OFF & `SEC-R11-02` containment already locked). **Deferrable past Wave 1A** (blocks only `F-55` enablement & `L5-WP-11A` config schema freeze). | **(A)** `SITE_CONFIG` (`pages.vndb: false`, `downloadCovers: false`) vs **(B)** `CONTENT_DRIVEN` (activated only when user creates VNDB content file) | **Option A: `SITE_CONFIG` (default OFF)** | Matches existing `F-52`/`F-59` (`pages.booknav`/`pages.sponsor`) page-toggle architecture and `L5-WP-09` true-404 gating without inventing a bespoke content-driven page activator. | Keeps `pages.vndb: false` + `downloadCovers: false` in `siteConfig.ts`/`suntory.config.yaml`; emits 0 HTML routes (HTTP 404) & 0 network calls when OFF; `SEC-R11-02` containment enforced before any enable. |
| **`OD-REM-02`** (`#6` / `P2-NEW-OD-03`) | Asset provenance replacement boundary for `DesktopWallpaper/d1..d6.avif`, `MobileWallpaper/m1..m6.avif`, `avatar.avif`. **Non-blocking for private `dev` Wave 1A (`WP-01..04, 06`); HARD GATE for `L5-WP-05` & any public distribution (`#8`).** | **(A)** Preserve original `#6` rule verbatim: private dev/tests non-blocking; require Owner-approved CC0/MIT/self-authored neutral assets in `L5-WP-05` + `scripts/check-asset-provenance.mjs` checked-out candidate-tree CI audit before any affected public distribution (npm tarball, public release, public Pages/demo deploy), zero unlicensed new exposure, zero git history rewrite, no silent weakening of current L5 gate vs **(B)** Block even private `dev` Wave 1A coding on `#6` asset selection | **Option A: Precise `#6` boundary (private dev non-blocking; public distribution HARD GATE)** | Faithfully preserves original `#6` ruling and avoids stalling dependency-free private `dev` Wave 1A (`WP-01..04, 06`) while guaranteeing zero unlicensed assets ever ship in any public artifact or release. | `WP-01..04, 06` can proceed on private `dev` once `GATE-AUTH-L5` opens; `L5-WP-05` stays gated on Owner asset sign-off and MUST merge (with `check-asset-provenance.mjs` green) before `L5-WP-07` (`lqips.json`/`asset-provenance.md`) and before any public distribution. |
| **`OD-REM-03`** (`P2-NEW-OD-01`) | Legacy `F-34` `password:` / `encrypted:` post fail-closed diagnostic UX. **Blocks `L5-WP-10` (`F-34` trim); non-blocking for Wave 1A.** | **(A)** Hard build error (non-zero exit with exact file path & migration hint) + optional manual symlink-safe `scripts/quarantine-bad-posts.mjs` helper vs **(B)** Automatic build-time move into non-public `_quarantine/` | **Option A: Hard build error by default + opt-in manual quarantine helper** | Never silently mutates author content trees during `astro build`; guarantees 0 auto-decrypt, 0 auto-public, 0 silent field drop, and explicit `realpath`-contained symlink-rejecting quarantine when author opts in. | `L5-WP-10` fails closed on any legacy `password:`/`encrypted:` frontmatter key with actionable file path diagnostic; `quarantine-bad-posts.mjs` remains an explicit manual script with `lstatSync`/`realpath` containment. |
| **`OD-REM-04`** (`P2-NEW-OD-02`) | Legacy `F-50` consumer `public/gallery/**` fail-closed diagnostic UX. **Blocks `L5-WP-07` (`F-50` trim); non-blocking for Wave 1A.** | **(A)** Hard pre-build error in `legacyGalleryGuard()` before Astro copies `public/` to `dist/` vs **(B)** Automatic move of `public/gallery/**` to non-public quarantine | **Option A: Hard pre-build error in `legacyGalleryGuard()`** | Prevents silent mutation of consumer `public/` while executing before Astro's static copy step, proving 0 bytes of `public/gallery/**` ever enter `dist/gallery/**` or tarballs. | `L5-WP-07` wires `legacyGalleryGuard()` in `astro.config.mjs` (`astro:build:start` / `astro:config:setup`), rejecting consumer `public/gallery/**` (including symlinks) with explicit path diagnostic before build copy. |
| **`OD-REM-05`** (`TRIM-TODO-01`) | `F-40` PlantUML local renderer delivery timing (default OFF & external server ban already locked). **Deferrable (non-blocking for L5).** | **(A)** Ship default-OFF + external-service ban in `L5-WP-02`; defer local PlantUML binary/WASM renderer to post-L5 vs **(B)** Bundle a local Java/Graphviz/WASM PlantUML renderer inside L5 | **Option A: Defer local renderer to post-L5** | Avoids heavy supply-chain, runtime binary, and build-time bloat in L5 while immediately enforcing `D-05` (zero external `plantuml.com` calls) and keeping Expressive Code highlighting intact. | `L5-WP-02` disables `plantumlConfig.enable = false` and throws `PLANTUML_EXTERNAL_SERVICE_FORBIDDEN` on any remote URL; zero new runtime deps added in L5. |
| **`OD-REM-06`** (`TRIM-TODO-02`) | `F-53/54/55/56` unified Media Collection adapter & cache contract. **Deferrable past Wave 1A/1B.** | **(A)** Scrub demo IDs & hardcoded `mal.clientId` in `L5-WP-09` keeping existing fail-closed adapters (`#744`); defer unified adapter refactor to Wave U2/post-trim vs **(B)** Block Wave 1B on full adapter unification | **Option A: Scrub/harden in `L5-WP-09`, defer unified adapter to Wave U2** | Delivers immediate security closure (`SEC-R11-08d`, demo scrub) without bloating Wave 1B trim PRs or delaying `L5-WP-10`. | `L5-WP-09` scrubs `bilibili.uid`, `bangumi.userId`, `vndb.userId`, `mal.username`, `mal.clientId`; unified adapter tracked cleanly in Wave U2 (`#4` `#744`). |
| **`OD-REM-07`** (`TRIM-TODO-03..07` & fine policies) | `F-19` stats isolation, `F-25` banner sub-effects, `F-52` Booknav layout, `F-59` Sponsor layout, `F-46` Archive style, `F-35` SharePoster default, `F-47` `series` optionality, `F-58` `about` content migration. **Deferrable (non-blocking for Wave 1A).** | **(A)** Keep default-OFF / existing kept layouts in Wave 1A–1B (`WP-03/09`), retire Archive query-param filtering in `L5-WP-11A`, keep `F-35` SharePoster lazy/opt-in, `F-47` `series` optional, `F-58` `about` under `content/<locale>/pages/about.md` vs **(B)** Redesign optional page layouts prior to Wave 1A | **Option A: Preserve default-OFF & existing kept layouts; no new feature scope** | Zero scope creep; keeps Wave 1A–1B focused on trim, zero-burden defaults, and security hardening while locking clean Stage-2 boundaries (`F-19` stats isolated from post HTML/cache keys before enabling). | Zero Wave 1A impact; `WP-03`/`WP-09` enforce default-OFF; `L5-WP-11A` retires `/archive/?tag=` query filtering in favor of static `/categories/` & `/tags/`. |
| **`OD-REM-08`** (`GATE-AUTH-L5`) | Final Gate Release: `GATE-OWNER-OVERALL-POC-ACCEPTANCE` -> `SPEC_FREEZE` (`Gate B`) + `PLAN_FREEZE` + `GATE-AUTH-L5` coding release. **HARD BLOCKER for ALL `dev` coding dispatch.** | **(A)** Hold ALL `dev` coding agents until Track A `PR #96` closes and Owner posts explicit GH `#15` sign-off vs **(B)** Speculative early dispatch | **Option A: Hold until Track A `PR #96` closure + explicit Owner GH `#15` sign-off** | Strictly honors `7469491946`: Owner reserved `SPEC_FREEZE`/`Gate B`, `PLAN` acceptance, and product coding release as explicit Owner decisions. | Zero coding agents launched and zero Multica tasks created until Owner signs off; once signed off, Wave 1A (`WP-01..04, 06`, plus `WP-05` upon `#6` pick) dispatches immediately from `04-wave1a-dispatch-payloads.md`. |

---

## (d) Deferred Items

| Item | Current State | Disposition & Rationale |
| --- | --- | --- |
| **GH `#41`** Reusable Agent Orchestration Reliability | `DEFERRED_TODO` | Engineering/agent orchestration reliability track; zero dependency for Suntory product behavior |
| **GH `#42`** Workflow V3 Lane Delivery & `pstack` Role Skill Injection | `FROZEN_DISCUSSION` | Deferred to next governance/workflow iteration; not required for L5 product implementation |
| **GH `#31`** Role-based Agent Qualification Benchmark | `OBSERVING / DEFERRED_TODO` | Offline calibration benchmark only; outside product release path |
| **GH `#32`** MC-21 External Control Plane Integration (Multica Remote MCP) | `CORE_MOCK_PASS` (Independent Track) | Control-plane tooling track; does not block Suntory theme product execution |
| **GH `#47`** Multica Native Git Worktree Reuse, Retention & Cleanup | `TODO` | DevBox host workspace maintenance track; decoupled from product deliverables |
| **`AUTH-07`** Automated Legacy Encryption / Bulk Content Migration Tooling | `DEFERRED` | Full automated decrypt/migration CLI deferred (`C64`); basic fail-closed rejection/quarantine & docs (`#19`, `#20`) stay mandatory in L5 |
| **`ICR-OD-15`** Non-Mandatory SEO / Discovery Enhancements | `DEFERRED_NOT_APPROVED` | Extra domain JSON-LD beyond core, term/series feeds, per-locale sitemap splitting, HTTP `Link` headers, `llms` 10k segmentation, year/month archive routes deferred; core R7/R8 stay mandatory |

---

## (e) Explicit Exclusions

The following are **explicitly out of scope** for L5 and MUST NOT be built, bundled, or re-introduced:
1. Client-side encryption, password gates, ciphertext rendering, `sessionStorage` password caching, or auto-decrypt/auto-public downgrades of legacy encrypted posts/albums (`F-34`, `F-50`), or unguarded copying of consumer `public/gallery/**` files into `dist/`.
2. Memos / dynamic microblogging pages, `/api/dynamic.json`, `marked` Memos runtime HTML injection (`F-48`, `F-70`), Sakura particle workers (`F-60`), Live2D (`F-61`), Spine mascots (`F-62`), and Music Player / Meting (`F-63`).
3. External PlantUML server rendering (`https://www.plantuml.com/plantuml` or third-party PlantUML APIs) (`F-40`), default external font/analytics/CDN network calls (`F-08`, `F-71`), and silent `zh_CN` cross-locale fallback substitution (`C-07`).
4. Any client-side JS router / persistent SPA shell dependency (`ICR-OD-10 = D` mandates **0 B router JS**), or any custom selective-route incremental build graph (`ICR-OD-08 = C` rejects Option B).
5. Any custom CMS, database, ORM, mandatory SSR server runtime for core reading, arbitrary Astro/Svelte component-file shadow override APIs, or custom virtual filesystem (`suntory-theme` single package uses YAML config + `content/` + `public/` + clean slots/layouts).
6. Any importable server-config virtual module exposing secrets to Vite client graphs (`OD-01`), or mandatory wrapper CLI required for everyday `astro dev`/`build`/`preview` (`ICR-OD-14`).
7. Direct grafting of PoC/candidate commits (`poc/shared-poc/*`, `poc.9/poc.10`) onto `dev`/`main` (`BLK-01=A`), direct mutation of `research/` reference trees, or premature `npm publish` / Pages deployment prior to `#6`, `#9`, `#24`, and `#53` sign-off (`#8`).
