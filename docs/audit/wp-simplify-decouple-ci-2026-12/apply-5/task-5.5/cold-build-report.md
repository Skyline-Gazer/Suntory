# WP #154 task 5.5 bounded cold-build diagnostic

## Scope and identity

- Assignment: WP `#154` / `WP-SIMPLIFY-DECOUPLE-CI`, group `free-deepseek`.
- Candidate commit: `300b08f147da1848eef3e969a14713360a092f17`.
- Candidate tree: `cbc117c6250d320cbdde3a002b1afd57be467c36`.
- Exact git archive SHA-256: `98cd68cd9ab1bbe6dd6ba64e12ab1bf205b317f861346e30d9f94fabc85f942d`.
- Toolchain: Node `v24.22.3`, pnpm `12.23.0`, Astro `7.4.14`.
- Build instant: `2026-12-16T00:00:00.000Z`. Base URL: `/`.
- Offline GitHub-card fixture SHA-256: `ac01afb322c1c5a7db0cd465ca286784e1f8a153ea87a92d3075ab2facde1363`.
- Offline card data SHA-256: `898e3eab902d7b280dd418cbfb07c49cb075e48cd120f8d3de51aa747d1d8dfc`.
- Source worktree remained read-only. Its status still contains only the three pre-existing dirty files: `scripts/lib/consumer-contract.mjs`, `scripts/lib/dep-compat-consumer.mjs`, and `scripts/wp-l5-dep-compat.test.mjs`.
- Both builds were local isolated diagnostics using the 16-post demo fixture. No hosted or scale-300 claim is made.

## Cold-build results

Both roots had `.astro`, `node_modules/.astro`, `node_modules/.vite`, and `dist` absent before their build. Both builds exited `0`. No additional build was run.

| Metric | Build A | Build B |
| --- | ---: | ---: |
| Exit status | 0 | 0 |
| Wall time | 53,256 ms | 45,602 ms |
| Start UTC | 2026-12-16T07:57:12Z | 2026-12-16T07:58:38Z |
| End UTC | 2026-12-16T07:58:05Z | 2026-12-16T07:59:23Z |
| `pnpm build` process time | 52,061 ms | 45,461 ms |
| Astro build process time | 29,004 ms | 27,747 ms |
| Astro build log time | 22.80 s | 21.90 s |
| Pagefind child process | 253 ms | 227 ms |
| Pack serialization wait | 0 s | 20 s |

Generator timings are direct Node process durations from the timing preload. Values are Build A / Build B.

| Generator | A / B (ms) |
| --- | ---: |
| `generate-github-card-data.ts` | 266 / 296 |
| `generate-lqips.ts` | 5,136 / 5,040 |
| `generate-vndb-covers.ts` | 472 / 541 |
| `prune-disabled-routes.ts` | 184 / 176 |
| `subset-fonts.ts` | 377 / 351 |
| `minify-inline-scripts.ts` | 3,479 / 2,452 |
| `run-pagefind.ts` | 500 / 472 |

The offline fixture intercepted outbound fetches. Build logs show `[GITHUB-CARD] Cached 2 repositories (2 refreshed)` and `DENIED telemetry.astro.build`. No outbound package download occurred.

## Output equality, feeds, and R8

- XML inventory: 6 files in both builds. Paths are identical and all bytes are identical.
- XML files: `atom.xml`, `rss.xml`, `sitemap-0.xml`, `sitemap-index.xml`, `zh-cn/atom.xml`, `zh-cn/rss.xml`.
- Root `rss.xml` and `zh-cn/rss.xml` SHA-256: `68a315b61568877f51e584855e8b67cecb1af413cc3ff031b1036772a72c4a5a`.
- Root `atom.xml` and `zh-cn/atom.xml` SHA-256: `46be0c5cabbb75b05ab69502761e5534c5c9382607948bcc9d8e7065b671f37c`.
- `sitemap-0.xml` SHA-256: `79c41f4036a9fa8151c75fab7555adfd68ae440be1cef9dec8185bbb69280f35`.
- `sitemap-index.xml` SHA-256: `29b3bdc93694a3e36e293aa8bd5e61448bf173426cc876cf1767e3dfe2c05d78`.
- HTML inventory: 38 files in both builds. Paths are identical. 3 files are byte-identical and 35 differ. `determinismDiffCount` is 35.
- The 3 identical HTML files are `bangumi/index.html`, `bilibili/index.html`, and `myanimelist/index.html`.
- The 35 differing HTML files differ only in four observed volatile classes: site-info build wall-clock timestamp from `new Date()` at build time, random banner subtitle, random code-collapse DOM IDs, and random GitHub-card IDs. Placeholdering only those four classes yields zero remaining differences across all 38 HTML files.
- `SUNTORY_BUILD_INSTANT` did not freeze the site-info widget build timestamp. XML feeds remained content-derived and byte-identical.
- R8 comparison exit status: `0`. Tests: 6 passed, 0 failed, 0 skipped, 0 cancelled. Passing cases: R8.1, R8.2, R8.3, R8.5, R8.6, and hidden-post exclusion.
- Exact workflow clock command returned `clockLeakCount=1` because it checks for the presence of `lastBuildDate` in `rss.xml`. Both builds contain `<lastBuildDate>Sat, 03 Jan 1970 23:59:59 GMT</lastBuildDate>`. Both builds contain `<updated>1970-01-03T23:59:59.999Z</updated>` in `atom.xml`. R8.5 passed the content-clock check.

## Budget and telemetry gate

Manifest values: `scale300BuildWallMs=53256`, `demoBuildWallMs=53256`, `determinismProbeWallMs=45602`, `fixtureScale=16`, `determinismDiffCount=35`, `clockLeakCount=1`, `runnerClass=local-isolated-cold-diagnostic`, toolchain Node `v24.22.3` and Astro `7.4.14`.

The existing `scripts/perf-budget-gate.mjs` was run unchanged with `--telemetry`. It exited `1` and reported `pass=false`.

- Failure: `scale300BuildWallMs: 53256 exceeds Performance_Budget=B ceiling 30000`.
- Registered debts reported by the gate: `criticalCssGzBytes=59150` over `35000`, `postHtmlMedianRawBytes=240230` over `50000`, and `postHtmlMaxRawBytes=1076475` over `150000`.
- Telemetry fields remained visible: `determinismDiffCount=35` and `clockLeakCount=1`.
- Other measurements: `routerJsBytes=0`, `routerCssDeltaGzBytes=903`, `postHtmlPostCount=19`, `criticalCssMeasured=true`, `routerCssDeltaMeasured=true`.
- `--telemetry` suppresses determinism and clock failures, but the scale-300 ceiling failure still exits `1`. Strict determinism mode would also be RED from the 35 HTML differences and `clockLeakCount=1`.

## Mandatory predicates

Met:

- Exact `300b08f1` archive identity and tree.
- Two cold root builds with identical `SUNTORY_BUILD_INSTANT`, Node 24 only, and no extra builds.
- Offline card fixture used with no outbound package download.
- No product, audit, commit, GitHub, activation, cutover, Stage-2, delegation, or historical-replay actions.
- Source worktree remained read-only. Shared source `node_modules` and metadata mtimes remained unchanged.
- Pack heavy-build serialization checked before each build. Build B waited 20 seconds.
- Generator timings, XML/HTML equality, clock, R8 comparison, and unchanged telemetry-gate failure were captured.

Unmet or qualified:

- Isolated frozen `node_modules` and no shared dependency side effects are not strictly met. pnpm 12 pre-run verification detected a store-location mismatch and recreated each copied `node_modules` tree from the shared local content store before scripts ran. Logs report `reused 789` and `downloaded 0`. During build A, the shared pnpm store `index.db` mtime changed. No package content files were downloaded or modified. Package and lockfile hashes stayed unchanged. Source worktree and shared `node_modules` mtimes stayed unchanged. All 2,390 symlinks per root resolved inside scratch. Build wall times include this verification and relink overhead.
- The 30,000 ms `scale300BuildWallMs` budget is unmet at 53,256 ms. The gate exited `1`.
- Strict determinism and clock ceilings are unmet in strict semantics, with `determinismDiffCount=35` and `clockLeakCount=1`. The existing telemetry invocation records them without failing.
- The run is local with the 16-post demo fixture. It does not establish hosted or scale-300 performance.

## Evidence paths and digests

Evidence root: `$HOME/workspace/tmp/s154-5-budget`.

- `report.md`
- `commands.md`
- `manifest.sha256` (per-file SHA-256 digests for report, commands, evidence, logs, and probes)
- `evidence/archive-hash.txt`
- `evidence/build-a-build.json`, `evidence/build-b-build.json`
- `evidence/build-a-process-timings.jsonl`, `evidence/build-b-process-timings.jsonl`
- `evidence/timings.json`
- `evidence/cold-state-and-isolation.json`
- `evidence/state-before.txt`, `evidence/state-after.txt`
- `evidence/input-hashes-before.txt`
- `evidence/pack-activity-before-build-a.json`, `evidence/pack-activity-before-build-b.json`
- `evidence/compare/xml-a.sha256`, `evidence/compare/xml-b.sha256`
- `evidence/compare/html-a.sha256`, `evidence/compare/html-b.sha256`, `evidence/compare/html.diff`
- `evidence/output-equality.json`
- `evidence/clock.json`, `evidence/clock-command.out`
- `evidence/r8/prior.sha256`, `evidence/r8/compare.out`, `evidence/r8/compare.exit`
- `evidence/budget-manifest.json`
- `evidence/perf-gate-telemetry.json`, `evidence/perf-gate-telemetry.err`, `evidence/perf-gate-telemetry.exit`
- `logs/build-a.log`, `logs/build-b.log`

Input digests:

- Candidate archive: `98cd68cd9ab1bbe6dd6ba64e12ab1bf205b317f861346e30d9f94fabc85f942d`.
- Offline fixture: `ac01afb322c1c5a7db0cd465ca286784e1f8a153ea87a92d3075ab2facde1363`.
- Offline card data: `898e3eab902d7b280dd418cbfb07c49cb075e48cd120f8d3de51aa747d1d8dfc`.
- Full evidence file digests are in `manifest.sha256`.
