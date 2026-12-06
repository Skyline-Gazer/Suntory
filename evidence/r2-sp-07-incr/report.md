# R2 Wave 5 — SP-07-INCR Incremental Build Evidence Report (`poc.7`)

- **Work Package**: `B2-W5-SP07-INCR`
- **Target Branch**: `r2/sp-07-incr` (allowlist: `evidence/r2-sp-07-incr/**`)
- **Executed At (UTC)**: `2026-12-06T14:52:31Z`
- **Runtime**: Node `v24.22.3`, `astro@7.4.13`
- **Frozen Package**: `suntory-theme-0.0.0-poc.7.tgz` (`361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4`, `49050` bytes) from `origin/qualification/r2-qpkg-poc7@45aa07481ea0df21d04dd5ea98ef17d13d396f09`
- **Accepted W4 Baseline Reference**: `B2-W4-SP07-BASE` (`origin/r2/sp-07-base-poc@7def0058649c60c23dfeb89c0d790a8943ffff93`)
- **Pinned Build Instant**: `SUNTORY_BUILD_INSTANT=2026-01-01T00:00:00Z`
- **GATE_ACCEPTANCE**: `PASS` (all 4 incremental build scenarios, surface propagation checks, and cold-vs-warm byte-for-byte parity assertions passed with `0` stale cache bugs)
- **ICR-OD-08 Status**: Empirical inputs delivered for `OUT-0425` / `OUT-0426`; formal adjudication deferred to Owner Decision Brief `B2-W6-OD08-BRIEF` (`r2/brief-od08`)

## 1. Scale-300 Multilingual Fixture & Cache Discipline

An isolated `/tmp` consumer site was generated with `suntory-theme-0.0.0-poc.7.tgz` + `astro@7.4.13` matching the `OUT-0498` scale-300 multilingual shape and E-R2-002 explicit `id:` frontmatter contract:

- **Posts**: `300` total (`200` `en` default locale + `100` `ja` localized posts, `100` `translationKey` pairs, descending `published` dates from `2025-12-31T00:00:00Z`, CJK prose, lists, fenced code blocks)
- **Pages**: `1` (`about.md` with explicit `id: about`)
- **Pagination & Feeds**: `archive.pageSize: 10`, `feeds.limit: 20`
- **Output Footprint**: `652` files (`339` `.html`, `300` `.md`, `6` `.xml`, `4` `.txt`, `3` `.json`), `1,290,637` bytes baseline
- **Astro 7 Cache Location Discovery**: In `astro@7.4.13`, the Content Layer data store is persisted at `node_modules/.astro/data-store.json` (`540,285`–`540,480` B for 300 posts), while `.astro/` stores generated TypeScript definitions and Vite sync metadata (`7,986` B across `6` files).
  - **Cold builds** deleted `.astro/`, `node_modules/.astro/`, and `dist/` prior to execution (`data-store.json = 0 B` before build).
  - **Warm builds** preserved both `.astro/` and `node_modules/.astro/` (`data-store.json ≈ 540 KB` before build).

## 2. Empirical Timing & Parity Matrix

| Scenario | Cache State | Wall-Clock | Speedup vs Paired Cold | Files | Total Bytes | Combined Manifest SHA-256 | Diffs vs Cold Equivalent |
|---|---|---:|---:|---:|---:|---|---:|
| **1. Cold base (`cold_base`)** | Clean (`.astro/`, `node_modules/.astro/`, `dist/` removed) | `8370 ms` | `1.00x` (baseline) | `652` | `1,290,637 B` | `9b666c274b95...` | baseline |
| **2. Warm no-op (`warm_noop`)** | Warm (`540,285 B` data-store preserved, 0 edits) | `6998 ms` | **`1.20x`** (`-1372 ms`, `-16.4%`) | `652` | `1,290,637 B` | `9b666c274b95...` | **`0 / 652`** (byte-identical) |
| **3a. Warm body edit (`warm_body_edit`)** | Warm (`post-001.md` body edited) | `7123 ms` | **`1.06x`** (`-408 ms`, `-5.4%` vs `cold_body_edit`; `-14.9%` vs `cold_base`) | `652` | `1,290,832 B` | `d503eae495aa...` | **`0 / 652`** (byte-identical to `cold_body_edit`) |
| **3b. Cold body edit (`cold_body_edit`)** | Clean (mutated `post-001.md` tree) | `7531 ms` | `1.00x` | `652` | `1,290,832 B` | `d503eae495aa...` | parity reference |
| **4a. Warm meta+tag edit (`warm_meta_edit`)** | Warm (`post-002.md` title + tag `cjk` added) | `7132 ms` | **`1.08x`** (`-555 ms`, `-7.2%` vs `cold_meta_edit`; `-14.8%` vs `cold_base`) | `652` | `1,293,910 B` | `b8cf83d3470a...` | **`0 / 652`** (byte-identical to `cold_meta_edit`) |
| **4b. Cold meta+tag edit (`cold_meta_edit`)** | Clean (mutated `post-002.md` tree) | `7687 ms` | `1.00x` | `652` | `1,293,910 B` | `b8cf83d3470a...` | parity reference |

> **Note on Absolute Wall-Clock vs W4 `SP-07-BASE`**: W4 `SP-07-BASE` (`7def0058`) measured `112.7 s` / `111.5 s` under heavy parallel Wave 4 CPU contention on a `657`-file / `1.75 MB` fixture; this isolated W5 run measured `7.5–8.4 s` uncontended on a `652`-file / `1.29 MB` fixture. In both regimes, Astro's static route emission dominates build time rather than Markdown parsing, explaining why warm `data-store.json` reuse yields a modest `1.06x–1.20x` speedup (`5.4%–16.4%`) rather than an order-of-magnitude reduction.

## 3. Surface Propagation & Fan-Out Verification

### Scenario 3 — Body Edit (`content/posts/post-001.md`)

- **Mutation**: Appended paragraph containing sentinel `INCR-BODY-EDIT-SENTINEL-2026-001`.
- **Changed Outputs vs `cold_base`**: Exactly **`3` / `652` files** (`0.46%` of site):
  - `posts/post-001/index.html` — sentinel present (`PASS`)
  - `posts/post-001.md` — sentinel present (`PASS`)
  - `llms-full.txt` — sentinel present (`PASS`)
- **Warm vs Cold Parity**: `0 / 652` differing files (`manifestSha256 = d503eae495aa7c94def3f0d8bc4679ac4bd3fe2eb9444a69c800ee0afa258602`).

### Scenario 4 — Title + Tag Edit (`content/posts/post-002.md`)

- **Mutation**: Changed `title` to `"Scale Post 002 — Updated Title Sentinel"` and `tags` from `["ai"]` to `["ai", "cjk"]`.
- **Changed Outputs vs `cold_body_edit`**: **`109` / `652` files** (`16.7%` of site):
  - **Direct & Index Surfaces (`10` files)**: `posts/post-002/index.html`, `index.html`, `archive/index.html`, `tags/ai/index.html`, `tags/cjk/index.html`, `rss.xml`, `atom.xml`, `llms.txt`, `llms-full.txt`, `index-export.json`
  - **Related-Posts Fan-Out (`99` files)**: `posts/post-003/index.html`, `posts/post-005/index.html`, …, `posts/post-199/index.html` (sibling posts whose `Related` section recalculated when `post-002` gained tag `cjk` and changed title)
- **Surface Checks**:
  - `posts/post-002/index.html` updated `<title>`, `og:title`, JSON-LD `headline`, `<h1>`, and `Related` links (`PASS`)
  - `index.html` & `archive/index.html` updated title (`PASS`)
  - `tags/cjk/index.html` includes updated title and `/posts/post-002` link (`PASS`)
  - `rss.xml` and `atom.xml` updated title (`PASS`)
  - `sitemap.xml` / `ja/sitemap.xml` include `/posts/post-002` and `/tags/cjk` (`PASS`)
  - `index-export.json` updated `post-002` entry title (`PASS`)
- **Warm vs Cold Parity**: `0 / 652` differing files (`manifestSha256 = b8cf83d3470a019d6b797a8e4d7caed362f6c6b75c76f3317c769edac083a3c0`).

## 4. Key Takeaways for ICR-OD-08 (`OUT-0425` / `OUT-0426`)

1. **Zero Stale Cache Bugs**: Astro 7's native Content Layer store (`node_modules/.astro/data-store.json`) is 100% sound and L3-deterministic across no-op, body-only, and metadata+taxonomy mutations (`0 / 652` diffs against clean cold builds in every scenario).
2. **CI Cache Path Requirement**: Caching only `.astro/` misses the `~540 KB` Content Layer store in Astro 7; CI caching **must** include `node_modules/.astro/` alongside `.astro/`.
3. **High Metadata Fan-Out Warns Against Custom HTML Diffing**: A single frontmatter `title` + `tags` edit legitimately cascades to `109 / 652` files (`16.7%` of the site) due to `Related` sections, taxonomies, feeds, `llms*.txt`, and `index-export.json`. Custom selective-route HTML invalidation (Option B) carries severe stale-output risk for minimal wall-clock upside.
