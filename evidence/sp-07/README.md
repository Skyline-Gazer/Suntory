# SP-07-BASE — build, cache and determinism (shared PoC gate)

Task: THEB-11 / SP-07-BASE · baseline `dev` @ `f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2` · branch `sp-07-poc`.

This directory is the reproducible evidence set for the SP-07-BASE gate. It
records what the frozen inputs and candidate C1 actually do. **It does not
accept the gate.** Acceptance belongs to the reviewer; this file only states the
observed verdict and its causes.

**Gate verdict: FAIL** — 50 binding outcomes: 12 PASS / 2 FAIL / 36 NOT_VERIFIED
/ 0 PARTIAL. 2 candidate probes remain CANDIDATE (ICR-OD-08 open).

## 1. Scope and contract

In scope (register / gate-coverage `SP-07-BASE` row):

- cold/full and warm/full builds of the frozen fixtures under C1;
- L1 semantic, L2 byte and L3 manifest determinism;
- corrupt content-layer cache handling and stale-artifact cleanup;
- FX-SCALE-300 build;
- FX-TRANS-V1/V2/V3 snapshot builds and deploy-cache pruning;
- state-surface absence on the fixtures bound to this gate.

Out of scope: SP-07-INCR (`AUTH-05`, EXE-013…EXE-018, nine-class incremental
invalidation), the ICR-OD-08 decision, every other gate, SPEC, Gate B, release,
PR merge and any product-code change. `task-contract.tsv` records the same
boundary in machine-readable form; `fixture-consumption.tsv` records that
EXE-013…EXE-018 were **not run** here.

The register records `security_acceptance_binding = NONE` for this gate. The
Q-SP scanner was digested and recorded (`logs/05-qsp-scanner.log`) but not
consumed.

## 2. Frozen inputs and integrity

All frozen inputs were extracted read-only and verified before use. No file was
repacked, rewritten or normalised.

| Input | Revision / artifact | Verification |
| --- | --- | --- |
| Q-FIXTURE | `research/shared-poc-q-fixture@0e108359228e834b7d15c85ad58161da1c86f6dd` | `sha256sum -c SHA256SUMS` all 671 entries OK; `SHA256SUMS` sha256 `cc7b6dcf…61b2`; tree digest `3caa8c1e…6af5` (642 files, 5 symlinks) |
| Q-PKG | `research/shared-poc-candidates@921d3ec18709e9ecc53c74bd5ee7469ee08a3baa` | `sha256sum -c SHA256SUMS` all 271 entries OK |
| C1 candidate | `suntory-theme-0.0.0-poc.5.tgz` | sha256 `6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2`, 17 827 bytes |
| Q-SP scanner | `research/shared-poc-q-sp@8559fc22cf8ec11a7b1b998a280b37d9c8e5ee68` | sha256 `8a0c9a07…2984` recorded; not consumed |
| Frozen rows | `gate-outcome-coverage` SP-07-BASE | header + 52 rows copied verbatim: 50 `BINDING_ACCEPTANCE`, 2 `CANDIDATE_PROBE` |

The product tree was not modified: HEAD stayed at `f3f1c085` and the frozen
`main` (`9df2a1a2…`) was never touched. No integrity anomaly was observed; the
gate is not `blocked` on input integrity.

## 3. Method

C1 is consumed as a real packed npm dependency, not as a source checkout. For
each fixture site the harness:

1. packs C1 from the frozen tarball and installs it with
   `file:` into a disposable consumer (`npm`, lockfile-free, `--no-audit`);
2. adapts the frozen fixture dialect to the C1 SPEC with `map-fixture.mjs`
   (`mapping/*.tsv` records every `MAPPED` / `IMPLICIT` / `CREATED` /
   `DROPPED` / `PASSTHROUGH` / `UNMAPPED` decision);
3. runs `astro build` and records the exact command, exit code and log
   (`commands.tsv`, `logs/`);
4. emits a per-file sha256 manifest plus L1 route set and L3 digest
   (`dist-manifest.mjs`), then evaluates the bound outcomes with
   `check-outcomes.mjs`.

Seven consumer sites were built: `multi-en-ja`, `scale-300`, `trans-v1`,
`trans-v2`, `trans-v3`, `single-en`, `state-combos`.

Adapter decisions that matter for reading the results:

- Fixture field spellings are placeholders and are mapped to the C1 SPEC.
- Unregistered free tags are **left verbatim**. ICR-OD-06(a) forbids inventing
  a taxonomy mapping; the fixture dialect has no registration mechanism. C1
  therefore sees them as unknown terms.
- Legacy keys (`encrypted`, `password`, `passwordHint`, `cipher`, `legacyGuid`)
  pass through so C1's fail-closed path can observe them.
- An absolute `public/` `cover` path has no C1 representation (C1 `image()` is
  content-relative). It is recorded `UNMAPPED` and the public asset is copied
  as-is; this is a mapping limitation, not a product observation.
- Every derived probe (below) is a **non-binding** variant: the same fixture
  with the offending free tag removed, used only to show whether the build,
  cache and determinism machinery works when the taxonomy defect is removed.

## 4. Results

### 4.1 Build matrix

| Site | Install | Build | Cause when it fails |
| --- | --- | --- | --- |
| `trans-v1` | PASS (0.0.0-poc.5) | PASS exit 0, 5 HTML routes | — |
| `trans-v2` | PASS | PASS exit 0, 5 HTML routes | — |
| `trans-v3` | PASS | PASS exit 0, 4 HTML routes | — |
| `multi-en-ja` | PASS | NOT_VERIFIED exit 1 | `[TAXONOMY_UNKNOWN_TERM]` term `unregistered-tag` |
| `scale-300` | PASS | NOT_VERIFIED exit 1 | `[TAXONOMY_UNKNOWN_TERM]` term `scale-9` |
| `single-en` | PASS | NOT_VERIFIED exit 1 | `[TAXONOMY_UNKNOWN_TERM]` term `POC_SENTINEL_POS_SITEMAP` |
| `state-combos` | PASS | NOT_VERIFIED exit 1 | `[LEGACY_ENCRYPTED_FAIL_CLOSED]` `metadata:password` |

C1 installs and resolves correctly at every site. Every non-transition build
aborts during `astro:config:setup`, before any surface is emitted.

### 4.2 Determinism (FX-DETERMINISM)

- Binding fixture `multi-en-ja`: build aborts (`TAXONOMY_UNKNOWN_TERM`), so
  **OUT-0423 is FAIL** — L2 byte determinism cannot be established on the
  fixture the gate binds.
- Derived probe (free tag removed, non-binding): three builds (cold, cold,
  warm) over 38 files are **L1, L2 and L3 identical**; L3
  `0bc46aa6e28da225abe1222a0bd4e29e58536aca8216d592dd575b1fee928797`
  (`determinism/multi-en-ja-derived.json`).

The mechanics are deterministic; the binding fixture is unbuildable. A derived
probe cannot substitute for the binding row.

### 4.3 Cache (FX-CACHE-CORRUPT)

- Binding fixture: build aborts, so corrupt-cache handling cannot be isolated
  from the baseline failure — **OUT-0424 is NOT_VERIFIED**.
- Derived probe (non-binding): corrupting `node_modules/.astro/data-store.json`
  and the `vite-sync` deps both rebuild to exit 0 and to output byte-identical
  with the clean build; deleting content with a corrupt cache leaves no stale
  artifact or mirror page (`cache/multi-en-ja-derived.json`).

### 4.4 Scale (FX-SCALE-300)

- Binding fixture: build aborts on `scale-9` — **OUT-0498 is FAIL**.
- Derived probe (non-binding): 300 EN + 50 JA sources → 321 post pages,
  697 files; cold 8.49 s, warm 7.88 s; cold and warm byte-identical
  (`scale/scale-300-derived.json`). The 321 vs 350 source count is explained
  by 25 EN sources scheduled after the frozen build instant.

### 4.5 Transitions (FX-TRANS-V1/V2/V3)

All transition rows pass on their own fixtures:

- V1 → 5 routes including `/posts/alpha/`, `/posts/beta/`, `/posts/gamma/`;
  V2 → 5 routes including `/posts/alpha-renamed/`, `/posts/beta/`,
  `/posts/delta/`; V3 → 4 routes including `/posts/beta/`,
  `/posts/epsilon/` (OUT-0415/0417/0419).
- In-place rebuilds prune every prior-snapshot artifact: 2 stale files per
  transition, 0 survivors (OUT-0416/0418/0420).
- V3 sitemap excludes `gamma`, `delta` and the `noindex` `beta` page while the
  beta HTML is present (OUT-0422).

### 4.6 Candidate probes (non-binding)

OUT-0425 / OUT-0426 stay **CANDIDATE** because ICR-OD-08 is open. Observed:
C1 exposes no incremental/cacheDir option; `astro build --force` is a
framework-level full rebuild; the cache directory is `node_modules/.astro`
(content-layer `data-store.json` + `vite-sync` deps). Option A (default off)
and option B (enable now) are recorded as candidates only.

### 4.7 Binding outcomes (50)

| Fixture | Outcome | Surface | Verdict |
| --- | --- | --- | --- |
| FX-DETERMINISM | OUT-0423 | build | **FAIL** |
| FX-CACHE-CORRUPT | OUT-0424 | build | NOT_VERIFIED |
| FX-INCREMENTAL-DEFAULT | OUT-0425, OUT-0426 | build | CANDIDATE (not binding) |
| FX-SCALE-300 | OUT-0498 | build | **FAIL** |
| FX-STATE-EXPIRED | OUT-0126…0142 | build, html, dev, list, taxonomy, related, sitemap, rss, atom, pagefind, llms_txt, llms_full, mirror, og, jsonld, index_exports, assets | NOT_VERIFIED (build aborts) |
| FX-STATE-EXPIRED | OUT-0143, OUT-0144 | logs_cache, npm_tarball | PASS |
| FX-STATE-EXPIRED | OUT-0145 | deploy_cache | NOT_VERIFIED |
| FX-STATE-EXPIRED-PROTECTED | OUT-0266 | build | PASS (fail-closed on legacy encrypted metadata) |
| FX-STATE-EXPIRED-PROTECTED | OUT-0267…0282 | html, dev, list, taxonomy, related, sitemap, rss, atom, pagefind, llms_txt, llms_full, mirror, og, jsonld, index_exports, assets | NOT_VERIFIED (build aborts) |
| FX-STATE-EXPIRED-PROTECTED | OUT-0283, OUT-0284 | logs_cache, npm_tarball | PASS |
| FX-STATE-EXPIRED-PROTECTED | OUT-0285 | deploy_cache | NOT_VERIFIED |
| FX-TRANS-V1 | OUT-0415, OUT-0416 | build, deploy_cache | PASS |
| FX-TRANS-V2 | OUT-0417, OUT-0418 | build, deploy_cache | PASS |
| FX-TRANS-V3 | OUT-0419, OUT-0420, OUT-0422 | build, deploy_cache, sitemap | PASS |

Passing binding rows: OUT-0143, OUT-0144, OUT-0266, OUT-0283, OUT-0284,
OUT-0415, OUT-0416, OUT-0417, OUT-0418, OUT-0419, OUT-0420, OUT-0422.

### 4.8 Negative controls

Six controls confirm the observers are sensitive; all were **DETECTED**
(`controls.tsv`):

| Control | Injection | Result |
| --- | --- | --- |
| NC1 | one byte changed in a C1 copy | digest mismatch detected |
| NC2 | one byte appended to a fixture file | `SHA256SUMS` reports FAILED |
| NC3 | one byte changed in a built HTML file | L2 comparator flips to differ |
| NC4 | ghost artifact injected into a dist tree | stale inventory lists it |
| NC5 | expired page injected | OUT-0127 flips to FAIL |
| NC6 | successful build fed to the build-error observer | OUT-0266 flips to FAIL |

## 5. Root-cause attribution

Two independent causes explain every non-PASS binding row:

1. **Unregistered free tags (dominant).** The frozen fixture dialect leaves
   free tags verbatim; C1 has no implicit taxonomy fallback and aborts with
   `[TAXONOMY_UNKNOWN_TERM]`. This blocks `multi-en-ja` (cache, determinism,
   incremental candidate), `scale-300`, and `single-en` (18 state-surface
   rows). The same defect is already recorded by the accepted SP-01 and SP-04
   evidence; SP-07 does not re-open that research.
2. **Legacy encrypted metadata.** `state-combos` carries
   `metadata:password`, and C1 fails closed with
   `[LEGACY_ENCRYPTED_FAIL_CLOSED]`. That behaviour is the expected one for
   OUT-0266 (PASS), but it prevents the remaining 16 surfaces on that fixture
   from being observed.

Neither cause is a build/cache/determinism defect. The derived probes show the
mechanics working once the taxonomy defect is removed — but they are
explicitly non-binding and do not convert any NOT_VERIFIED row to PASS.

## 6. What is not verified, and why it is not PASS

36 binding rows are NOT_VERIFIED. In every case the fixture build exited 1
before the surface existed, so absence of an artifact cannot be attributed to
the build/cache logic. Absence by omission is not evidence of correctness, so
these rows are not scored PASS.

The two FAIL rows are stronger than NOT_VERIFIED: the gate binds a property
(L2 determinism on FX-DETERMINISM; a 300-post build on FX-SCALE-300) that the
candidate cannot deliver on the frozen fixture at all.

## 7. Verdict

`SP-07-GATE = FAIL` (group verdicts: frozen-integrity PASS, build-matrix
PARTIAL, determinism FAIL, cache PARTIAL, scale FAIL, transitions PASS,
candidate-probes PASS, negative-controls PASS).

This evidence set is delivered for review. It does not declare the gate
accepted, does not start SP-07-INCR, and does not modify any frozen input,
protected branch or product source.

## 8. Reproduction

```sh
FIXTURE_DIR=<extracted Q-FIXTURE> \
QPKG_DIR=<extracted Q-PKG> \
SP07_WORK=<disk-backed scratch dir> \
TMPDIR=<disk-backed tmp> \
bash evidence/sp-07/harness/run.sh all
```

Phases can be run individually (`frozen rows sites determinism cache scale
transitions candidate outcomes controls meta aggregate`). `run.sh all` rewrites
`assertions.tsv`, `commands.tsv`, `outcome-coverage.tsv`, `gate-verdicts.tsv`,
`summary.json` and `SHA256SUMS`; `README.md` and `task-contract.tsv` are
narrative and contract files, not generated output.

Environment: Node v24.22.3, npm 11.19.1, pnpm 12.23.0, Python 3.14.4,
Linux 7.0.0-44-generic (`environment.json`).

## 9. Evidence index

| Path | Contents |
| --- | --- |
| `task-contract.tsv` | scope in/out, authorities, frozen revisions |
| `environment.json` | runtime and input identities |
| `assertions.tsv` | 105 assertions (58 PASS / 41 NOT_VERIFIED / 4 FAIL / 2 CANDIDATE) |
| `commands.tsv` | every executed command with exit code and log |
| `outcome-coverage.tsv` | 52 outcome rows (50 binding + 2 candidate) |
| `gate-verdicts.tsv`, `summary.json` | aggregated verdicts |
| `controls.tsv` | NC1–NC6 |
| `fixture-consumption.tsv` | per-fixture build exit and diagnostic |
| `frozen-rows/` | frozen register/coverage/outcome rows copied verbatim |
| `mapping/` | fixture→SPEC mapping decisions |
| `inventories/` | dist file inventories per site |
| `outcomes/` | one TSV per bound outcome |
| `determinism/`, `cache/`, `scale/`, `transitions/`, `probes/` | probe payloads |
| `logs/` | full command logs |
| `harness/` | the harness itself |
| `SHA256SUMS` | digest of every generated file in this directory |
