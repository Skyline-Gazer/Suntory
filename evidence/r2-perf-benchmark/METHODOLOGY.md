# Benchmark methodology — B2-W0-PERF-BASE

- Work package: `B2-W0-PERF-BASE` (Wave W0, track `research`, type `EVIDENCE`, `TIER_1_ROUTINE`)
- Authority: GH #15 comment `7350373665` (`L1_W0_BOOTSTRAP_AUTHORIZED`), frozen planning baseline `84e06ad5cce7da3546ef87e1f64fccbf1e654ebe`, DAG `suntory.b2-p1a.execution-dag/v2`
- Product baseline: `f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2` (`dev`)
- Owner Decision: `Performance_Budget = A` — **research authorization only**. No benchmark beyond this baseline is started, and no numerical threshold is frozen or recommended.
- Attempt branch: `attempt/b2-w0-perf-base/e1796263390-933fa0cd` (canonical target `research/r2-perf-benchmark`)
- Owned path: `evidence/r2-perf-benchmark/**` (only path written by this work)

## 1. Question

Collect comparable order-of-magnitude baseline measurements for the product baseline and
three reference points, so that a later `B2-W5-PERF-PROPOSAL` can propose a budget with
evidence. This document does **not** decide that budget.

Measured per target, at two corpus scales (30 and 300 posts):

1. cold build wall clock
2. warm build wall clock
3. peak resident set size (RSS) during the build
4. total `dist` bytes and file count
5. HTML / JS / CSS bytes
6. headless-Chromium lab Core Web Vitals on the built site (LCP, CLS, FCP, TTFB, TBT)
7. external network request count at runtime (expanded OUT-0399 probe)

## 2. Targets and why they are only *comparative*

| ID | Exact identity | Build | Output dir |
| --- | --- | --- | --- |
| `firefly` | Suntory `dev@f3f1c085`, Astro 7.4.13, full Firefly-derived product | `pnpm build` | `dist/` |
| `hugo` | Hugo 0.140.2, hand-written minimal layout (home, single, list, taxonomy) | `hugo --minify` | `public/` |
| `astro-minimal` | Astro 7.4.13, hand-written minimal blog (home, post, tag) | `astro build` | `dist/` |
| `c1-poc5` | Immutable `suntory-theme@0.0.0-poc.5`, tarball sha256 `6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2`, extracted from frozen ref `921d3ec1` | `astro build` | `dist/` |

`hugo` and `astro-minimal` are purpose-built reference layouts, not upstream starter
themes. They exist to bracket "how cheap can a static build of this corpus be", not to
represent the best or worst of their ecosystems.

## 3. Matched synthetic corpus

`corpus/generate.mjs` emits, deterministically:

- N posts (`post-000.md` …), identical **body bytes** for every target;
- the same headings, lists, table, blockquote, inline code, link and one JS code fence;
- **no images** (see §6.4);
- a fixed tag set of 12 pre-declared ids (`ai, poc, cjk, ja-only, performance, astro,
  hugo, benchmark, markdown, design, engineering, research`), two tags per post.

Only the frontmatter envelope differs per target, because each generator has its own
content schema:

- Firefly: `title, published, description, tags, category, draft`
- Hugo: `title, date, description, tags, draft`
- Astro Minimal: `title, published, description, tags, draft`
- C1: `title, published, declaredId, description, tags`

The fixed tag set is deliberate: C1 `poc.5` validates taxonomies strictly and rejects
unknown term ids. Using only pre-declared terms makes the corpus **non-free-tag-compatible**,
so the same 300-post corpus can be rendered by all four targets. Free-form tag creation is
therefore *not* measured.

Corpus digests are in `corpus/scale-30/manifest.json` and `corpus/scale-300/manifest.json`
(per-post body sha256), so a reviewer can prove the bodies matched.

## 4. Isolation and preparation

Each target is materialised as an isolated copy under `scratch/targets/<id>/`:

- `firefly`: tracked source tree copied from `f3f1c085` (no `node_modules`, `.git`,
  `dist`, `evidence`), then `pnpm install --frozen-lockfile`.
- `hugo`, `astro-minimal`, `c1-poc5`: scaffold copied from `fixtures/`, then `npm install`.

Dependency installation is done once per target and is **excluded** from every measured
build. Nothing outside `evidence/r2-perf-benchmark/**` is written; the repository's own
worktree is never built in place.

For each scale, the target's post directory is replaced wholesale with that scale's
corpus. Firefly keeps its stock non-post collections (`dynamic`, `projects`, `spec`) and
its full configuration; only `src/content/posts` is replaced.

## 5. Build measurement

- **Cold**: remove the target's build outputs and caches (`dist`/`public`, `.astro`,
  `node_modules/.vite`, `node_modules/.cache`, Hugo `resources/_gen`), then build.
- **Warm**: build again immediately, with those artefacts present.
- **Wall clock**: monotonic `hrtime` around the process, cross-checked against
  `/usr/bin/time -v` elapsed time. Both are stored.
- **Peak RSS**: `/usr/bin/time -v` `Maximum resident set size (kbytes)`. This is the
  maximum RSS of any single process in the build tree, **not** the sum across concurrent
  workers. It is a lower bound on total memory pressure.
- **dist bytes**: recursive sum of regular-file sizes after a successful build, split by
  extension (`.html`, `.js`, `.css`, everything else).
- **Replication**: one cold and one warm run per target/scale (n=1 each). No repetitions,
  no interleaving. The warm/cold ratio is indicative only.

Firefly's `pnpm build` runs the full product pipeline: icon data, LQIP generation, VNDB
covers (disabled here), `astro build --force`, pio asset pruning, font subsetting, inline
script minification and Pagefind indexing. Hugo / Astro Minimal / C1 run only their
generator's build. This is a product-pipeline comparison, not a generator-only comparison.

## 6. Runtime measurement (OUT-0399 probe + lab CWV)

`harness/out0399-probe.mjs` serves the built output on an ephemeral loopback port and
loads, in headless Chromium (`--no-sandbox`, viewport 1280×800, device scale 1):

1. `/`
2. the first `/posts/<slug>/` link found on the home page

For each page it records LCP, CLS (layout-shift without recent input), FCP, TTFB, TBT
(sum of `max(0, longtask.duration − 50ms)`), long-task count, navigation timings,
resource count and encoded/transfer bytes, console errors, and **every request whose
origin is not the loopback server**.

External requests are aborted at the route layer so the probe is deterministic and never
depends on the public internet; the attempted URL is still counted and listed.

**Observed same-origin failure**: every Firefly page in this corpus issues one same-origin
404 for the stock site's music-cover asset (`/assets/music/cover/109951169585655912.webp`),
which is absent from the baseline `dist`. It is recorded in `results/SUMMARY.md` as a
pre-existing product-baseline artefact, not a benchmark failure, and it is not an external
request.

**OUT-0399 negative control**: the same probe run with `--inject-external` against a
throwaway copy of the dist that adds one external `<script>` and one external `@font-face`.
The control passes only if both injected URLs are reported.

## 7. Fail-closed aggregation

`scripts/aggregate.mjs` refuses to produce metrics unless every required run exists and
is valid:

- no missing target/scale/mode combination;
- `exit_code === 0`;
- `time_elapsed_sec > 0` and `max_rss_kb > 0` (unparsable timing is corruption);
- `dist.total_bytes > 0` and `dist.html_bytes > 0`.

Any violation writes `results/aggregate-ABORTED.json` and exits non-zero. Negative
controls prove this for a corrupted timing record, a failed build, and a missing run, and
also prove a clean matrix still succeeds.

## 8. Threshold policy

`results/metrics.json` carries `thresholds_status: NOT_FROZEN` and
`budget_adjudication: NONE`. No target is declared "passing" or "failing"; the numbers are
raw comparative evidence for the Owner's later Performance Budget decision.

## 9. Comparability disclosures (read before citing any number)

1. **Different products, not equivalent themes.** Firefly is a complete blog product with
   search (Pagefind), SPA transitions, i18n, comments and many optional features. The
   other three are minimal reference sites. Output-size and CWV gaps therefore reflect
   feature scope as much as generator efficiency.
2. **Different build pipelines.** Firefly adds asset generation, pruning, font subsetting
   and search indexing around `astro build`. Hugo/Astro Minimal/C1 do not. Build-time
   comparisons are whole-pipeline comparisons.
3. **Hugo minifies** (`--minify`); Astro-family targets minify by default; Hugo's default
   HTML is not minified. This choice favours Hugo in the size comparison.
4. **No images in the corpus.** Image optimisation (Firefly LQIP/VNDB, Astro image
   service) is not exercised. A corpus with images would change both build time and dist
   size, especially for Firefly.
5. **Hand-written reference layouts.** Hugo and Astro Minimal templates were written for
   this benchmark, so their CSS/JS/HTML footprint is close to the theoretical minimum and
   is not an ecosystem benchmark.
6. **Firefly keeps its stock site.** Its non-post collections and configuration are
   unchanged; the corpus replaces posts only. Its home page, sidebar, widgets and fonts
   are part of its measured output.
7. **Peak RSS is per-process**, from `/usr/bin/time -v`, not the sum of parallel workers.
   Firefly's real memory pressure may be higher than the reported number.
8. **Single host, sequential, unthrottled.** No CPU pinning, no repetition, no noise
   control beyond sequential execution. Warm/cold deltas of a few percent are noise;
   Hugo's ~100 ms builds make its warm/cold ratio meaningless.
9. **Lab CWV, not field data.** Loopback server, no network or CPU throttling, single
   viewport, 1.5 s settle after `load`. INP is not measured; TBT is a proxy. No user
   interaction, no mobile emulation.
10. **Caches excluded from cold.** Dependencies and committed generated constants
    (Firefly `src/constants/*.json`) are present in both modes; "cold" means build
    artefacts and bundler caches only.
11. **C1 is an immutable candidate**, not a product release; `poc.5` predates the W1–W3
    remediation work and is measured exactly as frozen.
12. **Runtime external-request count is a floor.** Requests are aborted at the route
    layer, so nothing loads transitively from a third-party origin.

## 10. Not verified / out of scope

- INP, real-user field CWV, multi-page navigation flows, mobile emulation.
- Incremental builds (deferred; ST-CS-09 explicitly forbids promising an incremental
  strategy early).
- Image-heavy corpora, i18n corpora (C1 configured `en` only), encrypted/draft content.
- Network-dependent build stages (GitHub card refresh, VNDB covers).
- Any budget threshold, pass/fail verdict, or candidate acceptance.

## 11. Reproduce

See `README.md` §Reproduce. Machine and tool versions are captured in
`machine/spec.json`; target identities in `machine/targets.json`; corpus digests in
`corpus/scale-*/manifest.json`; raw logs in `logs/` and `results/raw/`.
