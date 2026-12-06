# L5 Draft Product SPEC — Suntory (`suntory-theme`)

> **Status**: `DRAFT_FOR_L5_FREEZE` (Workstream I · `OD-45`) — **Level L5 remains LOCKED** (`SPEC Freeze`, `Gate B`, `PLAN Freeze`, `AUTH-07`, `dev`/`main` implementation & release require separate Owner sign-off on GH `#15` after Round 2 W4–W7/W6B Shared PoC Acceptance).
> **Target Code Baseline**: `Skyline-Gazer/Suntory` `origin/dev` @ `4b9519372c18311b7a09ed38feff980aeff5d714` (Firefly `master` `5de25c40` + `968208c` + `1f57a0d` + `dev` maintenance/security PRs through `#65`).
> **Authority Inputs**: `audit-and-analysis` @ `2d3be761df75c10dbc72c2dbb0c8573941d47c70`; Round 2 closeout DAG @ `84e06ad5`; GH `#15` Owner rulings (`OD-A..OD-E`, `C64`/`7331400326`, `C66`/`7332868258`, `OD-30..47`/`7456489450`); GH `#3` (`7273847004`), `#4`, `#5`, `#6`, `#7`, `#8`, `#9`, `#16`–`#24`, `#53`.

---

## (a) Approved Requirements

### a.1 Product Scope Matrix (82 Frozen Rows: `58 KEEP / 15 OPTIONAL / 8 REMOVE / 1 DOC_ONLY`)

All 82 baseline features from `final-feature-scope.tsv` are adjudicated (`0 DEFER / 0 UNDECIDED` at feature scope), incorporating all 20 Owner Deltas (`D-01..D-20`). Features marked `KEEP` or `OPTIONAL` retain full product obligations unless explicitly scoped as configurable defaults below.

#### Summary Counts & 20 Owner Deltas (`D-01..D-20`)

| Disposition | Count | Feature IDs | Owner Deltas Reconciled (`Proposal -> Owner Final`) |
| --- | ---: | --- | --- |
| **`KEEP`** | **58** | `F-01..F-04, F-07..F-16, F-18, F-21..F-23, F-27..F-33, F-35, F-36, F-38, F-39, F-41..F-47, F-49, F-51, F-53, F-54, F-56..F-58, F-64, F-65, F-67..F-69, F-72, F-74..F-82` | `F-22` (`REMOVE->KEEP` configurable), `F-23` (`OPTIONAL->KEEP`), `F-39` (`OPTIONAL->KEEP`), `F-41` (`OPTIONAL->KEEP`), `F-44` (`OPTIONAL->KEEP`, provider default `"none"`), `F-49` (`OPTIONAL->KEEP`), `F-51` (`OPTIONAL->KEEP`), `F-53` (`REMOVE->KEEP`), `F-54` (`REMOVE->KEEP`), `F-56` (`REMOVE->KEEP`), `F-57` (`REMOVE->KEEP`), `F-65` (`OPTIONAL->KEEP`, article lightbox protected), `F-82` (`DEFER->KEEP`, derived public index view) |
| **`OPTIONAL`** | **15** | `F-05, F-06, F-17, F-19, F-20, F-24..F-26, F-37, F-40, F-52, F-55, F-59, F-66, F-71` | `F-40` (`REMOVE->OPTIONAL`, local-only renderer; external service **FORBIDDEN**), `F-55` (`REMOVE->OPTIONAL`, default OFF, `SEC-R11-02` gate, config vs content shape `OPEN`) |
| **`REMOVE`** | **8** | `F-34, F-48, F-50, F-60, F-61, F-62, F-63, F-70` | `F-34` (`KEEP->REMOVE`, fail-closed legacy), `F-60` (`OPTIONAL->REMOVE`, sakura-exclusive only), `F-61` (`OPTIONAL->REMOVE`), `F-62` (`OPTIONAL->REMOVE`), `F-63` (`OPTIONAL->REMOVE`) |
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
| `F-22` | Advertisement widget | `KEEP` | Retained capability (`D-02`), default `enable: false` with empty non-upstream asset/link fields |
| `F-23` | Wallpaper modes & sources | `KEEP` | Retained capability (`D-03`); image/banner provenance gated (`#6`) |
| `F-24` | Wallpaper carousel & transitions | `OPTIONAL` | `SITE_CONFIG`, default `enable: false`, depends on `F-23`, honors `prefers-reduced-motion` (`NEG-OPT-F-24`) |
| `F-25` | Wave/gradient/banner variants | `OPTIONAL` | `SITE_CONFIG`, sub-effects default `enable: false`, preserves core banner & `prefers-reduced-motion` (`TRIM-TODO-04`) |
| `F-26` | Fullscreen & layout switch | `OPTIONAL` | `SITE_CONFIG`, default `enable: false`, depends on `F-05` (`NEG-OPT-F-26`) |
| `F-27` | Footer | `KEEP` | Structural footer & MIT/upstream attribution (`F-80`) |
| `F-28` | 404 page | `KEEP` | Canonical `/404/` page + true 404 for disabled optional/removed routes (`#17` base-aware) |
| `F-29` | Page transitions & router lifecycle | `KEEP` | Capability required; exact navigation engine `[PROVISIONAL]` pending `ICR-OD-10` |
| `F-30` | Post list layout & metadata | `KEEP` | List/grid cards, dates, tags/category chips, excerpt controls |
| `F-31` | Pagination | `KEEP` | Configurable `postsPerPage`, zero bogus toggle state (`#741`) |
| `F-32` | Reading time / related / prev-next | `KEEP` | Determinism required (`related` set tracked in build cache keys, `SP-07`) |
| `F-33` | Cover images & random cover | `KEEP` | Leaf-bundle relative & remote covers + OG input; strict asset diagnostics (`#16`) |
| `F-34` | Article encryption | **`REMOVE`** | Remove `password`/`passwordHint` encryption & decrypt UI; fail closed on legacy inputs (`P2-NEW-OD-01`, `SEC-R11-01/03/14b/14c`) |
| `F-35` | Share & SharePoster | `KEEP` | Core share retained; poster sub-feature configurable/lazy (`no external leak`) |
| `F-36` | OG image generation | `KEEP` | Local Takumi/Sharp PNG generation; path-contained local font/image reads (`SEC-R11-10a`), never emit for `draft`/`private` |
| `F-37` | Immersive reading | `OPTIONAL` | `PAGE_CONFIG`, default `enable: false`; zero JS/CSS classes when disabled (`NEG-OPT-F-37`) |
| `F-38` | Code block enhancement | `KEEP` | `astro-expressive-code` + code groups + a11y (`CodeGroupManager.spec.ts`) |
| `F-39` | Mermaid diagrams | `KEEP` | Retained capability (`D-05`), self-contained hast/build rendering without unguarded raw HTML (`SEC-R11-T2`) |
| `F-40` | PlantUML diagrams | `OPTIONAL` | `CONTENT_DRIVEN`, default `enable: false`; **LOCAL renderer only; external rendering service FORBIDDEN** (`TRIM-TODO-01`) |
| `F-41` | KaTeX math rendering | `KEEP` | Retained capability (`D-07`), on-demand loading |
| `F-42` | Markdown extensions | `KEEP` | Admonitions, tabs, steps, cards, image grids, directives, wiki-links; manifest-governed |
| `F-43` | Article license block | `KEEP` | Per-post and default license attribution |
| `F-44` | Comment system | `KEEP` | Retained (`D-08`); provider default `"none"` produces **0 network requests, 0 DOM, 0 scripts** |
| `F-45` | Post routing & permalink rules | `KEEP` | `ICR-OD-17` identity + `ICR-OD-02` locale prefixing; URL stability & redirects (`#20`) |
| `F-46` | Archive page | `KEEP` | Static time-ordered archive; query-param tag/category filtering retired (`ICR-OD-06`, `TRIM-TODO-07`) |
| `F-47` | Categories / Tags / Series routes | `KEEP` | Static `/categories/`, `/tags/`, `/series/` routes + optional `data/taxonomies.yaml` (`ICR-OD-06`) |
| `F-48` | Dynamics / Memos | **`REMOVE`** | Remove `/dynamic/**`, `Dynamic*` widgets/pages, `dynamic` collection, `memos-adapter.ts`, `marked` (`SD-01`, `SEC-R11-06`) |
| `F-49` | Friends page | `KEEP` | Retained (`D-09`); static links data, zero upstream personal links in clean starter |
| `F-50` | Standalone / encrypted gallery | **`REMOVE`** | Remove `/gallery/**`, `galleryConfig`, `public/gallery/**`, `AlbumCard`/`PhotoCard` (`SEC-R11-13/15`, `P2-NEW-OD-02`); protect `F-65` & `sharp` (`SD-03/05`) |
| `F-51` | Projects page | `KEEP` | Retained (`D-10`); collection/data-driven static project showcase |
| `F-52` | Bookmark navigation | `OPTIONAL` | `PAGE_CONFIG`, default `enable: false`; zero routes/assets when disabled (`TRIM-TODO-05`, `NEG-OPT-F-52`) |
| `F-53` | Bilibili collection | `KEEP` | Retained (`D-11`); scrub demo `uid`, fail closed on remote error (`#744`, `TRIM-TODO-02`) |
| `F-54` | Bangumi collection | `KEEP` | Retained (`D-12`); scrub demo `userId`, harden remote adapter (`#744`, `TRIM-TODO-02`) |
| `F-55` | VNDB collection | `OPTIONAL` | `OPEN_UNAPPROVED_SHAPE` (`P2-NEW-OD-04`), default OFF; **`SEC-R11-02` workspace path containment mandatory before enable** |
| `F-56` | MyAnimeList collection | `KEEP` | Retained (`D-14`); remove hardcoded `clientId` (`SEC-R11-08d`), secrets via env only (`OD-01`) |
| `F-57` | Guestbook page | `KEEP` | Retained (`D-15`); honors `F-44` comment provider default `"none"` |
| `F-58` | About page | `KEEP` | Static author bio page driven by `content/` spec/page with escaped JSON-LD (`SEC-R11-05a`) |
| `F-59` | Sponsor page | `OPTIONAL` | `PAGE_CONFIG`, default `enable: false`; zero upstream payment handles/QR codes (`TRIM-TODO-06`, `NEG-OPT-F-59`) |
| `F-60` | Sakura effect | **`REMOVE`** | Delete sakura-exclusive component/worker/types/`sakura.png`/`sakuraSwitchable` (`D-16`); keep `F-25`, `F-66`, `prefers-reduced-motion` |
| `F-61` | Live2D widget | **`REMOVE`** | Delete `Live2DWidget`, `l2d-widget` dep (`SD-04`), `pioConfig` live2d keys (`D-17`), retain MIT attribution |
| `F-62` | Spine widget | **`REMOVE`** | Delete `SpineModel`, `PioMessageBox`, `pioConfig`, `scripts/prune-pio-assets.ts` (`D-18`), retain provenance record |
| `F-63` | Music player | **`REMOVE`** | Delete `MusicManager`/`MusicPlayer*`/`FloatingLyrics`/`musicConfig`/Meting integration (`D-19`); `SEC-R11-07` remains on `F-71` |
| `F-64` | Image optimization & no-referrer | `KEEP` | Sharp/Astro asset pipeline (`SD-03`) + explicit `noReferrerDomains` |
| `F-65` | Image lightbox (Fancybox) | `KEEP` | Retained (`D-20`, `SD-05`) for article/project images; protected from `F-50` gallery trim |
| `F-66` | Entrance / interaction animations | `OPTIONAL` | `SITE_CONFIG`, default `enable: false`; honors `prefers-reduced-motion` when enabled (`NEG-OPT-F-66`) |
| `F-67` | Multilingual RSS / Atom feeds | `KEEP` | Full/summary modes, `sanitize-html` (`SD-02`), locale-scoped feeds, **Option B** Feed URN (`ICR-OD-09` + `BLK-02=A`) |
| `F-68` | Sitemap & `robots.txt` | `KEEP` | Predicate-based exclusion (`OD-03`/`ICR-OD-16`); stop blocking `/_astro/` (`OD-08`), base-aware URLs (`#17`) |
| `F-69` | `llms.txt` / LLM exports | `KEEP` | Full-corpus locale-scoped `llms.txt`, `llms-full.txt`, and per-page `/posts/...md` mirrors (R7) |
| `F-70` | `/api/dynamic.json` API | **`REMOVE`** | Remove endpoint coupled to `F-48` (`SEC-R11-06`); protect `F-82` `/api/allPostMeta.json` |
| `F-71` | Third-party analytics | `OPTIONAL` | `PROVIDER_CONFIG` (GA/Clarity/Umami/51LA), default OFF (empty IDs = 0 requests/scripts); SRI/pinning (`SEC-R11-07`) required when external |
| `F-72` | Deployment & platform adaptation | `KEEP` | Static default + optional platform adapters; base-path parametrization (`#17`) |
| `F-73` | Upgrade & migration guide | `DOC_ONLY` | Consumer contract (`#9`, `#19`, `#20`, `DOCS-06`) — excluded from 81 product count |
| `F-74` | Build toolchain & scripts | `KEEP` | Static build pipeline; determinism baseline mandatory; `--force`/incremental policy `[PROVISIONAL]` (`ICR-OD-08`) |
| `F-75` | CI workflows | `KEEP` | Biome + Astro check + type-check + build + security + links + Playwright E2E (`#53`) + manifest checks |
| `F-76` | Component & E2E tests | `KEEP` | Preserve `CodeGroupManager.spec.ts`; migrate `EncryptedSurfaces.spec.ts` to non-encrypt/fail-closed suite; expand `#53` coverage |
| `F-77` | Config types & public projection | `KEEP` | `suntory.config.yaml` schema + Node load + default-deny `suntory-theme:public` (`OD-01`, `ICR-OD-01`) |
| `F-78` | Icon system | `KEEP` | Build-time tree-shaken SVG icon sets via `@iconify-json/*`; zero client Iconify fetches |
| `F-79` | First-paint flash guard | `KEEP` | Inline pre-paint theme/hue initialization + reduced-motion safety |
| `F-80` | License & upstream attribution | `KEEP` | MIT license + Fuwari/Firefly upstream notice + `#6` `asset-provenance.md` distribution gate |
| `F-81` | Doc-link check (`check:links`) | `KEEP` | Read-only repository link/anchor verifier + test fixtures |
| `F-82` | `/api/allPostMeta.json` | `KEEP` | Retained (`D-01`) as derived public projection of canonical content index (`ICR-OD-07`), never leaks `draft`/`private`/`password` |

### a.2 Mandatory Zero-Burden, Security & Shared Dependency Contracts

1. **Zero-Extra-Burden Optional Contract (`P2-NEW-OD-04`, `NEG-OPT-F-*`)**: All 15 `OPTIONAL` features MUST default OFF (`enable: false` / `pages.<k>: false` / blank IDs). In disabled state, production builds MUST emit **0 external HTTP requests**, **0 incremental third-party DOM/scripts**, **0 `localStorage` keys** (`F-06`/`F-26`), and **0 reachable static HTML routes** (returning 404, not `<meta refresh>` redirects). Both disabled and enabled states require explicit tests.
2. **Legacy Fail-Closed Removal Security (`P2-NEW-OD-01/02/03/05`, `SEC-R11-*`)**: Feature removal NEVER closes security findings by omission. `SEC-R11-01/03/06/13/14b/14c/15` close ONLY after code/route deletion AND passing negative regression fixtures proving legacy `password`/`encrypted` posts and `public/gallery/**` albums **fail closed** (build-error reject or quarantine — zero auto-decrypt, zero auto-public, zero silent field drop, zero tarball inclusion).
3. **Shared Resource Protections (`SD-01..SD-05`)**:
   - `SD-01` (`marked`): Retire with `F-48` Memos removal (verify zero remaining importers).
   - `SD-02` (`sanitize-html`): Retain strictly for `src/utils/feed-utils.ts` HTML sanitization.
   - `SD-03` (`sharp` / `astro:assets`): Retain for article/cover/avatar/logo optimization (`F-64`, `F-33`, `F-36`).
   - `SD-04` (`l2d-widget`): Retire with `F-61` Live2D removal.
   - `SD-05` (`@fancyapps/ui` / `FancyboxManager.astro`): Retain for article/project lightbox (`F-65 KEEP`).

### a.3 Approved Architecture Contracts (`OD-A..OD-E`, `C64`/`C66`, `#16`–`#24`, `#53`, `#6`, `#9`)

- **Content Root, Schemas & Identity (`OD-A`: `ICR-OD-12/13/17/04`)**: Site-owned top-level `content/` root (configurable; missing root errors unless `allowEmptyContent`, empty root warns). Leaf Page Bundles (`<dir>/index.md`) and single-file `.md`/`.mdx` supported without depth limit. Config validated via TS -> JSON Schema (`ICR-OD-01` YAML 1.2); content validated via strict Zod schemas (unknown keys and duplicate IDs/routes FAIL; deprecated aliases WARN). Six-tuple identity: `storageId = <locale>:<contentKey>`, optional `declaredId`, URL-only `slug`, `translationId`, `guid`, `cacheKey`.
- **Attachments (`ICR-OD-05` Option A ACCEPTED in `7331400326`)**: Eligible Leaf Page Bundle attachments build-copied to `/posts/<id>/<file>` with lexical + `realpath` containment, collision detection, stale output cleanup, 0 bytes copied for `draft`/`private`/legacy protected posts, and fail-closed rejection of traversal/absolute/percent-encoded/symlink escapes.
- **Multilingual & Taxonomies (`OD-B`: `ICR-OD-02/06`)**: Per-locale content directories; configured `defaultLocale` unprefixed, non-default `/<locale>/` (starter fallback `en`, zero hard-coded `en`/`zh` routes, zero cross-locale body/fallback substitution [`C-07`]). Optional `data/taxonomies.yaml` registry + implicit fallback with shared cross-locale term slugs and static `/categories/` & `/tags/` routes (retiring archive query filtering).
- **Visibility, Feeds, Discovery & Determinism (`OD-C`: `OD-03/07/08`, `ICR-OD-03/07/09/16`, `BLK-02=A`)**: Single eligibility predicate separates `draft`, `private` (never built in prod, never dev-previewed unless explicit `devPrivatePreview: true`), `noindex` (excluded from sitemap, RSS/Atom, `llms*`, `allPostMeta`, Pagefind), and `unlisted`. `timeZone` defaults `"UTC"` with bare-date end-of-day semantics (`ICR-OD-03`). Feeds emit locale-qualified URNs `urn:post:<declaredId>:<locale>` (`isPermaLink="false"`, BCP-47 lowercase, RFC 8141 unambiguous encoding, fail on missing `declaredId` without silent fallback, `BLK-02=A`). Full-corpus `llms.txt`, `llms-full.txt`, and per-page `.md` mirrors (`R7`). `robots.txt` MUST NOT disallow `/_astro/` and MUST be `BASE_URL`-aware (`OD-08`).
- **Config Secret Boundary & Qualified Scanner (`OD-E`: `OD-01`, `ICR-OD-11`, `#22`)**: Remove any importable server-config virtual module; read `suntory.config.yaml` in Node integration; expose ONLY default-deny `suntory-theme:public` projection to templates/client; enforce `scripts/lib/env-boundary.ts` (`PUBLIC_*` + builtins only) and `config-module-boundary.ts` fail-closed scanners; user secrets strictly via environment/`astro:env`; retain qualified `Q-SP` security regression gate (`SEC-R11-16`). Retained escaping/containment defects (`SEC-R11-04`, `05a`, `05b`, `05c`, `08d`, `08e`, `10a`, `10b`) MUST be resolved and regression-tested.
- **Single Package & Consumer Contracts (`#5`, `#16`–`#24`)**: Clean single `suntory-theme` package boundaries (zero theme reads via `process.cwd()`, strict npm `files` whitelist, package runtime/peer-dependency manifest check); `#16` clear content diagnostics; `#17` full subpath `BASE_URL` parametrization; `#18` `npm` and `pnpm` parity (drop `only-allow pnpm` lock-in); `#19`/`#20` non-destructive upgrades preserving site `content/`/`suntory.config.yaml`/`public/` + `OUT-0488` removed-key diagnostics + Firefly/Hugo field/redirect migration docs; `#21` compatibility matrix (`Node >=22.23.4`, Node 22/24 CI, Astro 7); `#23` thin starter + optional `npx suntory-theme init`; `#24` clean-consumer §A–§J acceptance.
- **CI/E2E, Asset Licensing & Paired Docs (`#53`, `#6`, `#9`)**: Single build reused for Playwright E2E keeping `CodeGroupManager.spec.ts`, replacing legacy `EncryptedSurfaces.spec.ts` with fail-closed `PublicationSurfaces.spec.ts` + core journeys + a11y + disabled-zero-burden specs (`#53`); resolve/replace all unverified demo assets in `docs/asset-provenance.md` before packaging/distribution (`#6`); maintain paired PRs in `Skyline-Gazer/Firefly-Docs` across all supported locales (`DOCS-01..08`, `B1`–`B4`, `E7`–`E9`, `#9`).

---

## (b) Candidate-Dependent Provisional Requirements `[PROVISIONAL]`

> These requirements depend on Round 2 execution (`W2` `B2-W2-CANDIDATE-INTEGRATE`, `W3` `B2-W3-QPKG-QUAL`, `W4` `B2-W4-SP01..12` + `B2-W4-C3-ROUTERS`, `W5`, `W6`, optional `W6B poc.9`, `W7`) and CANNOT be finalized on `dev` until the corresponding Round 2 gate and GH `#15` Owner ruling pass.

| Provisional ID | Upstream Dependency | Dependent Spec Area | Provisional Constraint Until Ruled |
| --- | --- | --- | --- |
| **`PROV-01`** | `W4 B2-W4-C3-ROUTERS` -> `W5 B2-W5-OD10-BRIEF` -> `GATE-OWNER-ICR-OD-10-RULING` -> conditional `W6B poc.9` | Runtime Navigation & Client Lifecycle (`ICR-OD-10`, `F-29`) | Exact choice among **(a) Swup + guards**, **(b) Astro `ClientRouter` + adapter**, **(c) pure MPA**, or **(d) MPA + cross-doc ViewTransitions** is open. All lifecycle scripts, `Layout.astro`, `layout-init.ts`, and E2E navigation assertions (`CodeGroupManager.spec.ts` `window.swup` check) remain `PROVISIONAL`; invariants (no listener leaks, scroll/theme replay, `prefers-reduced-motion`) hold under every option. |
| **`PROV-02`** | `W4 B2-W4-SP07-BASE` `PASS` -> `W5 B2-W5-SP07-INCR` (`E060`) -> `W6 B2-W6-OD08-BRIEF` -> `GATE-OWNER-ICR-OD-08-RULING` | Incremental Build Default & `--force` Removal (`ICR-OD-08`, `F-74`) | `origin/dev` runs `astro build --force`. Whether `--force` is removed for `dev`/default builds and whether incremental cache ships default-off or opt-in stays `PROVISIONAL`. Build determinism (`SP-07-BASE`) is mandatory regardless. |
| **`PROV-03`** | `W0 PERF-BASE` + `W4 SP-11` + `W4 C3-ROUTERS` -> `W5 B2-W5-PERF-PROPOSAL` -> `GATE-OWNER-PERF-BUDGET-FREEZE` -> `W6 B2-W6-SP11-BUDGET-GATE` | Numerical Performance & Payload Budgets (`Performance_Budget`, `SP-11`) | Exact numeric ceilings (cold/warm build time, peak RSS, total `dist` bytes, JS/CSS/HTML payload, headless lab CWV) are `NOT_FROZEN`. CI measurement without hard numeric rejection is ready; hard fail thresholds stay `PROVISIONAL`. |
| **`PROV-04`** | `W1 PRs #55/#56/#58/#59/#60` -> `W2 B2-W2-CANDIDATE-INTEGRATE` (`poc.7`/`poc.8`) -> `W3 B2-W3-QPKG-QUAL` -> `W7 B2-W7-FINAL-ACCEPT` | `suntory-theme` Integration Internals (`#5`, `BLK-01`, `W1–W3`) | Exact `suntory-theme` module/export layout and CLI mechanics in `dev` MUST port the W3/W7-qualified candidate pattern (never unverified `poc.5`/`poc.6`). |

---

## (c) Outstanding Owner Decisions

1. **`ICR-OD-10` (Runtime Navigation Engine)**: Select Swup vs `ClientRouter` vs pure MPA vs MPA+VT after `B2-W5-OD10-BRIEF`.
2. **`ICR-OD-08` (Incremental Build & `--force`)**: Approve default-off vs opt-in incremental build and removal of `astro build --force` after `B2-W6-OD08-BRIEF`.
3. **Numerical `Performance_Budget`**: Freeze numeric thresholds (or issue explicit measure-only ruling) after `B2-W5-PERF-PROPOSAL`.
4. **Optional Activation Shape & Research Follow-ups (`P2-NEW-OD-04`, `TRIM-TODO-01..07`)**:
   - `F-55` VNDB activation morphology (`SITE_CONFIG` vs `CONTENT_DRIVEN`; default OFF & `SEC-R11-02` gate already locked);
   - `TRIM-TODO-01` (`F-40` PlantUML local renderer cost vs deferred delivery; external service stays forbidden);
   - `TRIM-TODO-02` (`F-53/54/55/56` unified Media Collection adapter & cache contract);
   - `TRIM-TODO-03..07` (`F-19` Footer stats migration, `F-25` banner sub-effect pruning, `F-52` Booknav layout, `F-59` Sponsor layout, `F-46` Archive style) + fine policies (`F-35` SharePoster default, `F-47` `series` optionality, `F-58` `about` content migration).
5. **Asset Provenance Disposition (`#6` & `P2-NEW-OD-03`)**: Approve replacement assets or verified licenses for `src/assets/images/DesktopWallpaper/d1..d6.avif`, `MobileWallpaper/m1..m6.avif`, and `avatar.avif` prior to packaging/public release.
6. **Legacy Fail-Closed Diagnostic UX (`P2-NEW-OD-01/02`)**: Confirm hard build error vs non-public `_quarantine` move for author-retained legacy `password:` markdown files and legacy `public/gallery/` directories during consumer upgrade.
7. **L4 Acceptance & Level L5 Release (`GATE-OWNER-OVERALL-POC-ACCEPTANCE` -> `GATE-AUTH-L5`)**: Separate GH `#15` Owner sign-offs unlocking L5 SPEC Freeze (`Gate B`), PLAN Freeze, `dev` implementation PRs, and `#8` Release.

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
1. Client-side encryption, password gates, ciphertext rendering, `sessionStorage` password caching, or auto-decrypt/auto-public downgrades of legacy encrypted posts/albums (`F-34`, `F-50`).
2. Memos / dynamic microblogging pages, `/api/dynamic.json`, `marked` Memos runtime HTML injection (`F-48`, `F-70`), Sakura particle workers (`F-60`), Live2D (`F-61`), Spine mascots (`F-62`), and Music Player / Meting (`F-63`).
3. External PlantUML server rendering (`https://www.plantuml.com/plantuml` or third-party PlantUML APIs) (`F-40`), default external font/analytics/CDN network calls (`F-08`, `F-71`), and silent `zh_CN` cross-locale fallback substitution (`C-07`).
4. Any custom CMS, database, ORM, mandatory SSR server runtime for core reading, arbitrary Astro/Svelte component-file shadow override APIs, or custom virtual filesystem (`suntory-theme` single package uses YAML config + `content/` + `public/` + clean slots/layouts).
5. Any importable server-config virtual module exposing secrets to Vite client graphs (`OD-01`), or mandatory wrapper CLI required for everyday `astro dev`/`build`/`preview` (`ICR-OD-14`).
6. Direct grafting of PoC/candidate commits (`poc/shared-poc/*`) onto `dev`/`main` (`BLK-01`), direct mutation of `research/` reference trees, or premature `npm publish` / Pages deployment prior to `#6`, `#9`, `#24`, and `#53` sign-off (`#8`).
