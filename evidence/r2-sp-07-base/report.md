# R2 Wave 4 — SP-07-BASE Evidence Report (`poc.7`)

- **Work Package**: `B2-W4-SP07-BASE`
- **Target Branch**: `r2/sp-07-base-poc` (allowlist: `evidence/r2-sp-07-base/**`)
- **Executed At (UTC)**: `2026-12-06T14:30:49.764Z`
- **Runtime**: Node `v24.22.3`, `astro@7.4.13`, `pagefind@1.6.0` (installed; disabled for pure MPA determinism runs)
- **Frozen Package**: `suntory-theme-0.0.0-poc.7.tgz` (`361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4`, `49050` bytes) from `origin/qualification/r2-qpkg-poc7@45aa07481ea0df21d04dd5ea98ef17d13d396f09`
- **Pinned Build Instant**: `SUNTORY_BUILD_INSTANT=2026-01-01T00:00:00Z`
- **GATE_ACCEPTANCE**: `PASS` (all SP-07-BASE binding rows verified)
- **Incremental / ICR-OD-08 Status**: `OUT-0425 = CANDIDATE`, `OUT-0426 = CANDIDATE` (no premature ICR-OD-08 adjudication; `SP-07-INCR` follows in W5)

## 1. Scale-300 Multilingual Fixture (`OUT-0498`)

A deterministic 300-post multilingual consumer fixture was generated in an isolated `/tmp` consumer directory with `suntory-theme-0.0.0-poc.7.tgz` + `astro@7.4.13` + `pagefind@1.6.0` installed and reconciled to E-R2-002 explicit `id:` frontmatter:

- **Posts**: `300` total (`200` `en` default locale + `100` `ja` localized posts, with `100` `translationKey` pairs, CJK body content, headings, lists, and fenced code blocks)
- **Pages**: `1` (`about.md` with explicit `id: about`)
- **Pagination**: `archive.pageSize: 10`, `feeds.limit: 20`
- **Clean Build Discipline**: `.astro/` and `dist/` removed before each clean build; identical `SUNTORY_BUILD_INSTANT=2026-01-01T00:00:00Z` injected via environment.

## 2. Clean Build & L1/L2/L3 Determinism Results

| Metric | Clean Build Run 1 | Clean Build Run 2 | Verdict |
|---|---:|---:|---|
| Wall-clock build time | `112721 ms` (`112.72 s`) | `111529 ms` (`111.53 s`) | Measured (`Δ = -1192 ms`) |
| Emitted file count | `657` | `657` | **PASS** (exact parity) |
| Total output bytes | `1,753,625 B` | `1,753,625 B` | **PASS** (exact parity) |
| Combined tree manifest SHA-256 | `8e942de478f54f2b4f588553783778d741c25c017821c448e6b50dc0f17158cf` | `8e942de478f54f2b4f588553783778d741c25c017821c448e6b50dc0f17158cf` | **PASS** (identical) |
| L1 Determinism (path-set parity) | `657` sorted relative paths | `657` sorted relative paths | **PASS** (`0` path diffs) |
| L2 Determinism (semantic/clock isolation) | `0` wall-clock date leaks | `0` wall-clock date leaks | **PASS** (`SUNTORY_BUILD_INSTANT` respected) |
| L3 Determinism (byte-for-byte SHA-256) | `657 / 657` identical | `657 / 657` identical | **PASS** (`0` differing files) |

### Output Surface Breakdown (Scale-300 Pure MPA)

| Extension | File Count | Total Bytes |
|---|---:|---:|
| `.html` | `343` | `1,151,514 B` |
| `.md` | `300` | `144,117 B` |
| `.txt` | `5` | `232,244 B` |
| `.xml` | `6` | `142,014 B` |
| `.json` | `3` | `83,736 B` |
| **Total** | **`657`** | **`1,753,625 B`** |

## 3. Binding Gate & Deferred Items

- **`GATE_ACCEPTANCE = PASS`**: Frozen `poc.7.tgz` verified (`361ea113b984089f810def63c69e30d498d5f793d1212a28bfc9c7684d18aef4`, `49050` B), `OUT-0498` scale-300 multilingual build succeeded cleanly twice under `SUNTORY_BUILD_INSTANT=2026-01-01T00:00:00Z`, and L1/L2/L3 determinism achieved `0 / 657` byte differences across runs.
- **`OUT-0425 = CANDIDATE`** and **`OUT-0426 = CANDIDATE`**: Incremental rebuild behavior and ICR-OD-08 adjudication are intentionally **not** adjudicated here; they remain `CANDIDATE` pending Wave 5 `SP-07-INCR` (`r2/sp-07-incr`) and `r2/brief-od08`.
- **Observation for W5 Performance Analysis**: At 300 posts (`657` output files), pure MPA clean build wall-clock time is ~`112 s` (~`180–200 ms` per static route), driven by repeated `loadPosts()` collection loading per route in the disposable PoC. This observation feeds W5 `B2-W5-PERF-PROPOSAL` without altering SP-07-BASE determinism acceptance.
