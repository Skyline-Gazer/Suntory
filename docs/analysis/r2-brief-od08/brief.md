# Owner Decision Brief — ICR-OD-08 (`OUT-0425` / `OUT-0426` Incremental Build & Caching Strategy)

- **Work Package**: `B2-W6-OD08-BRIEF`
- **Target Branch**: `r2/brief-od08` (allowlist: `docs/analysis/r2-brief-od08/**`)
- **Decision ID**: `ICR-OD-08` (adjudicates `OUT-0425` incremental rebuild contract & `OUT-0426` incremental determinism / cache invalidation contract)
- **Evidence Inputs**:
  - **W4 `B2-W4-SP07-BASE`** (accepted, `origin/r2/sp-07-base-poc@7def0058649c60c23dfeb89c0d790a8943ffff93`): Scale-300 multilingual clean-build determinism baseline (`112,721 ms` / `111,529 ms`, `657` files, `1,753,625 B`, `0 / 657` L1/L2/L3 diffs).
  - **W5 `B2-W5-SP07-INCR`** (`r2/sp-07-incr`, `attempt/b2-w5-sp07-incr/e1-poc7`): Scale-300 multilingual incremental rebuild & parity study (`652` files, `1,290,637 B`, `0 / 652` stale cache diffs across all 3 warm scenarios).
- **Frozen Package Under Test**: `suntory-theme-0.0.0-poc.7.tgz` (`361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4`, `49050` B) + `astro@7.4.13` + Node `v24.22.3`, pinned at `SUNTORY_BUILD_INSTANT=2026-01-01T00:00:00Z`.
- **Recommended Decision**: **Option C — Hybrid Content-Hash Pre-Check + CI Cache (`node_modules/.astro/` & `.astro/`) + Astro Native Full Static Build**.

---

## 1. Executive Summary

Empirical evidence from `SP-07-BASE` (`7def0058`) and `SP-07-INCR` establishes three facts that directly resolve `ICR-OD-08`:

1. **Astro 7's native Content Layer cache is 100% sound and L3-deterministic**: Preserving `.astro/` and `node_modules/.astro/data-store.json` (`~540 KB` for 300 posts) produced **`0 / 652` byte differences** against clean cold builds across no-op, single-post body edit, and single-post title+tag edit scenarios (**`0` stale cache bugs**).
2. **Native cache speedup is modest (`1.06x–1.20x`) because static route emission dominates build time**: Astro 7 caches Markdown parsing in `node_modules/.astro/data-store.json`, but `astro build` still executes `getStaticPaths` and emits all static routes on every build. In uncontended runs, cold builds take `7.53–8.37 s` vs `7.00–7.13 s` warm (`5.4%–16.4%` faster). Even under heavy CPU contention (`SP-07-BASE` `112.7 s` / `111.5 s`), per-route collection loading and HTML emission dominate over Markdown parsing.
3. **A single frontmatter edit fans out to `16.7%` of the entire site (`109 / 652` files)**: Editing `title` + adding `1` tag (`cjk`) on `post-002.md` legitimately mutated `10` direct/index surfaces (`post-002`, home, archive, `tags/ai`, `tags/cjk`, `rss.xml`, `atom.xml`, `llms.txt`, `llms-full.txt`, `index-export.json`) **plus `99` sibling post HTML pages** whose `Related` section updated. Building a custom incremental HTML dependency graph (Option B) would be fragile, costly to maintain, and a high risk for silent `OUT-0426` staleness bugs.

**Recommendation**: Adopt **Option C** (content-hash pre-check to skip redundant CI builds/deploys on zero-change runs + CI cache of `node_modules/.astro/` and `.astro/` + Astro's native full static build). Keep **Option A** as the zero-code baseline fallback. **Reject Option B**.

---

## 2. Empirical Evidence Synthesis

### 2.1 W4 Clean Determinism Baseline (`SP-07-BASE`, `7def0058`)

| Metric | Run 1 (Clean) | Run 2 (Clean) | Verdict |
|---|---:|---:|---|
| Wall-clock time (contended W4 host) | `112,721 ms` (`112.72 s`) | `111,529 ms` (`111.53 s`) | Measured (`Δ = -1,192 ms`) |
| Emitted files / total bytes | `657` / `1,753,625 B` | `657` / `1,753,625 B` | Exact parity |
| L1 / L2 / L3 determinism | `0` path diffs / `0` clock leaks / `0` byte diffs | `657 / 657` byte-identical | **PASS** |

### 2.2 W5 Incremental Rebuild & Staleness Study (`SP-07-INCR`)

| Scenario | Cache State (`node_modules/.astro/data-store.json`) | Wall-Clock | Speedup vs Paired Cold | Changed Files vs Prior State | Byte Diffs vs Fresh Cold Build | Stale Bugs |
|---|---|---:|---:|---:|---:|---:|
| **1. Cold base** (`cold_base`) | Clean (`0 B -> 540,285 B`) | `8,370 ms` | `1.00x` | baseline (`652` files) | baseline | `0` |
| **2. Warm no-op** (`warm_noop`) | Warm (`540,285 B`, 0 edits) | `6,998 ms` | **`1.20x`** (`-16.4%`) | `0 / 652` (`0.0%`) | **`0 / 652`** | **`0`** |
| **3. Warm body edit** (`post-001.md`) | Warm (`540,285 B -> 540,430 B`) | `7,123 ms` | **`1.06x`** (`-5.4%` vs `7,531 ms` cold) | **`3 / 652`** (`0.46%`) | **`0 / 652`** | **`0`** |
| **4. Warm title + tag edit** (`post-002.md`) | Warm (`540,430 B -> 540,480 B`) | `7,132 ms` | **`1.08x`** (`-7.2%` vs `7,687 ms` cold) | **`109 / 652`** (`16.7%`) | **`0 / 652`** | **`0`** |

### 2.3 Critical Technical Findings

1. **Astro 7 Cache Path Pitfall**: In `astro@7.4.13`, `data-store.json` (`~540 KB`) is written to **`node_modules/.astro/data-store.json`**, not `.astro/data-store.json` (`.astro/` only holds `~8 KB` of generated `.d.ts` and Vite sync files). Any CI workflow that caches only `.astro/` silently gets `0%` Content Layer cache hits.
2. **Surface Propagation Completeness**:
   - **Body edit (`post-001.md`)**: Propagated to `posts/post-001/index.html`, `posts/post-001.md`, and `llms-full.txt` (`3` files).
   - **Title + tag edit (`post-002.md`)**: Propagated to `posts/post-002/index.html`, `index.html`, `archive/index.html`, `tags/ai/index.html`, `tags/cjk/index.html`, `rss.xml`, `atom.xml`, `llms.txt`, `llms-full.txt`, `index-export.json`, `sitemap.xml` (verified present), and `99` related sibling post pages (`109` files total).
3. **Why Full Build Cost Is Already Manageable**: Uncontended scale-300 clean builds complete in `~7.5–8.4 s`. Furthermore, W4's observation about repeated per-route `loadPosts()` work means future build-time optimization belongs in **in-memory per-build memoization** inside the theme data layer — not in custom on-disk partial HTML invalidation.

---

## 3. Options Analysis (`ICR-OD-08`)

| Criterion | Option A: Astro Native `.astro/` + `node_modules/.astro/` + Full Build | Option B: Custom Incremental HTML/Asset Diffing & Selective Rebuild | Option C (Recommended): Hybrid Content-Hash Pre-Check + CI Cache + Native Full Build |
|---|---|---|---|
| **Correctness & `OUT-0426` Parity** | **Verified (`0 / 652` diffs)** — guaranteed identical to cold build | **High risk** — must track `RelatedPosts`, pagination, taxonomies, feeds, `llms*.txt`, `index-export.json`, translations (`109`-file fan-out on 1 edit) | **Verified (`0 / 652` diffs)** — full Astro build on any input hash change; exact L3 determinism |
| **No-Op / Non-Content Commit Speedup** | `1.20x` (`8.37 s -> 7.00 s`) | High (if dependency graph is right) | **Near-instant skip** (`<0.5 s` hash check skips build & deploy when input hash is unchanged) |
| **Content-Edit Speedup** | `1.06x–1.08x` (`5.4%–7.2%` vs paired cold; `14.8%–14.9%` vs cold base) | Moderate for body-only edits (`3` files), poor for metadata edits (`109` files) | `1.06x–1.08x` via CI cache of `node_modules/.astro/` + `.astro/`, plus downstream deploy-diff skip via L3 hashes |
| **Implementation & Maintenance Cost** | **Zero** (pure Astro 7 + CI cache config) | **Very high** (bespoke invalidation graph coupled to every Astro route and theme component) | **Low** (~30–50 lines of CI/CLI hash check + standard CI cache key covering `node_modules/.astro/` & `.astro/`) |
| **Package-Mode (`shirones`) Compatibility** | Native | Brittle across consumer overrides/layouts | Native; works identically in repo mode and npm package mode |
| **Zero-Extra-Burden Compliance** | Full | Violates simplicity & adds runtime/build complexity | Full (opt-in CI/build wrapper; zero site runtime footprint) |

---

## 4. Concrete Recommendation & Implementation Contract

**Recommend approving Option C** for `ICR-OD-08` (`OUT-0425` / `OUT-0426`):

1. **Content-Hash Pre-Check (Skip Redundant Builds)**:
   - Compute a deterministic SHA-256 input fingerprint over content directories, `suntory.config.yaml`, `package-lock.json` / `pnpm-lock.yaml`, and theme package version.
   - If the fingerprint matches the last deployed build manifest (and `SUNTORY_FORCE_BUILD` is unset), short-circuit the build/deploy step.
2. **CI Cache of Both Astro 7 Cache Paths**:
   - Persist **both** `node_modules/.astro/` (contains `data-store.json`) and `.astro/` across CI runs keyed by lockfile + content/branch prefix with restore-keys fallback.
3. **Always Run Astro Native Full Static Build on Input Change**:
   - Never attempt selective HTML route omission inside Astro; rely on Astro 7's Content Layer cache (`0` stale bugs verified) + full static emission so all cross-cutting surfaces (`RelatedPosts`, archives, taxonomies, RSS/Atom, sitemaps, `llms*.txt`, `index-export.json`) remain 100% L3-identical to a clean cold build.
4. **Optional Deploy-Layer Optimization**:
   - Because `SP-07-BASE` and `SP-07-INCR` proved L3 byte-for-byte determinism, static hosts / uploaders can diff emitted `dist/` file SHA-256s and upload only changed files (`3` files on a body edit; `109` files on a title+tag edit) without risking stale build output.

---

## 5. Explicit Owner Decision Options

Please select one option to adjudicate **ICR-OD-08** (`OUT-0425` / `OUT-0426`):

- **[ ] Approve Option C (Recommended)**: Adopt Hybrid Content-Hash Pre-Check + CI Cache (`node_modules/.astro/` + `.astro/`) + Astro Native Full Static Build. Marks `OUT-0425 = ACCEPTED (Option C)` and `OUT-0426 = ACCEPTED (L3 parity via full static emission)`.
- **[ ] Approve Option A (Minimal Baseline)**: Adopt Astro Native `.astro/` + `node_modules/.astro/` CI cache + Full Static Build without a content-hash pre-check wrapper. Marks `OUT-0425 = ACCEPTED (Option A)` and `OUT-0426 = ACCEPTED`.
- **[ ] Approve Option B (Not Recommended)**: Commission a custom incremental HTML/route invalidation graph. *(Requires explicit Owner risk acceptance for `109`-file metadata fan-out complexity and dedicated regression harness.)*
- **[ ] Defer / Request Follow-Up**: Specify additional scale threshold (e.g. 1,000+ posts) or in-memory `loadPosts()` memoization benchmark before closing `ICR-OD-08`.
