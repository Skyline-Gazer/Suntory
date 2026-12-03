# B2-W0-PERF-BASE — comparative performance baseline evidence

Disposable research evidence for the frozen DAG node `B2-W0-PERF-BASE`
(planning baseline `84e06ad5`, product baseline `f3f1c085`). This directory is the
entire owned scope of the work package; nothing outside `evidence/r2-perf-benchmark/**`
is produced or modified.

**This is measurement evidence, not a performance budget.** Every numerical threshold
is `NOT_FROZEN`; no budget value is proposed or adjudicated here (Owner Decision
Performance Budget = A, Phase 1 research only).

## Contents

| Path | What it is |
| --- | --- |
| `METHODOLOGY.md` | Method, definitions, comparability disclosures, limitations |
| `corpus/generate.mjs` | Deterministic matched-corpus generator (scale 30 / 300) |
| `corpus/scale-30/`, `corpus/scale-300/` | Generated corpora, per-target frontmatter envelope |
| `fixtures/` | Hugo, Astro Minimal and C1 consumer scaffolds |
| `scripts/prepare.mjs` | Materialises isolated target copies under `scratch/` |
| `scripts/build.mjs` | One measured cold/warm build (wall clock, peak RSS, dist bytes) |
| `scripts/aggregate.mjs` | Fail-closed aggregation to `results/metrics.{json,tsv}` |
| `scripts/run-all.mjs` | Orchestrator (corpus → builds → probe → aggregate → negatives) |
| `harness/out0399-probe.mjs` | Expanded OUT-0399 runtime network probe + lab CWV |
| `harness/negative-tests.mjs` | Injected-external detection + aggregation fail-closed controls |
| `results/metrics.tsv` / `results/metrics.json` | Aggregated baseline metrics |
| `results/raw/` | Raw per-run records and `/usr/bin/time -v` output |
| `logs/` | Full build and orchestrator logs |
| `results/probe/` | OUT-0399 probe output per target/scale |
| `results/negative/` | Negative-control output |
| `checkpoints/` | `suntory.checkpoint/v2` record per target |
| `machine/` | Machine spec, CPU/memory capture, target manifest |
| `SHA256SUMS` | Digest of every committed evidence file |

## Targets

| ID | Identity | Build command |
| --- | --- | --- |
| `firefly` | Suntory `dev@f3f1c085` (Firefly-derived Astro 7 product) | `pnpm build` |
| `hugo` | Hugo `0.140.2`, minimal hand-written layout | `hugo --minify` |
| `astro-minimal` | Astro `7.4.13`, minimal hand-written blog | `astro build` |
| `c1-poc5` | Immutable `suntory-theme@0.0.0-poc.5` (sha256 `6d45af…c4d2`) | `astro build` |

## Reproduce

```sh
cd evidence/r2-perf-benchmark
export HUGO_BIN=<path-to-hugo-0.140.2>
node corpus/generate.mjs --scale 30  --out corpus/scale-30
node corpus/generate.mjs --scale 300 --out corpus/scale-300
node scripts/prepare.mjs init
node scripts/run-all.mjs --scales 30,300 --skip-init
node scripts/aggregate.mjs --scales 30,300
```

`scratch/` holds the isolated target copies and is git-ignored. Dependencies are
installed once per target; installation time is **not** part of any measurement.
The C1 tarball is extracted from frozen ref `921d3ec1` and its sha256 is verified
before use.
