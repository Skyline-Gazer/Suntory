# R7 Evidence Index — 2026-11-30 LLM Content Export（Closeout Correction D1–D6）

Owner gate: #3 Owner Acceptance comment [`7267208979`](https://github.com/Skyline-Gazer/Suntory/issues/3#issuecomment-7267208979) **explicitly lifted Gate A** for #15 (Matrix v2 + C1–C5 `a1732e98` accepted as frozen research input only). Canonical product baseline = `Skyline-Gazer/Suntory@9df2a1a`. `923da07e` evidence below is a **historical reuse candidate source**, NOT current product capability. Controlled spec: Brief @ `a1732e98` §R7. All PoC content is synthetic.

## grading

- `VERIFIED_STATIC` — source/spec bytes read, no execution.
- `VERIFIED_RUNTIME` — command + exit code + output captured (fresh-directory `npm ci`, builds, validator).
- `INFERRED` — reasoned from evidence but not directly exercised.
- `NOT_VERIFIED` — cannot claim; listed in report §10 and preserved from first round.

## directory map

### `spec/`
llmstxt.org v2.1 index/changes HTML+TXT, parser demo page, `fetch-manifest.txt` (URLs/date/sha256). v1→v2→v2.1 clause history; `llms-full.txt` is a platform convention, not spec text.

### `audit/`
- `frozen-9df2a1a-src-pages-llms.txt.ts` — **canonical product baseline** F-69 basis.
- `firefly-5de25c40-*.ts` + `firefly-diff.txt` — upstream diff (one line: password-description suppression).
- `reuse-candidate-923da07e-*` — **historical reuse candidate only** (llms endpoints, llms-utils, config, types, post-encryption). Their `llms-full`/filter/cleanup capabilities are NOT product-owned.
- `site-doc-266.txt` — Firefly-Docs anchor (MATCH basis).
- `astro-version.txt` — Astro 7.4.13 dist-tag/release verification.

### `product-builds/`
- `baseline-9df2a1a-llms.txt` + `baseline-build.log` — real canonical baseline build: BOM, 23 links, encrypted demo title+URL listed, no full/mirrors.
- `reuse-candidate-923da07e-*` — real isolated build of the later branch, for implementation-pattern reference only.

### `poc/` — self-contained snapshot (D2/D3)
Single reproduction entry: `npm run reproduce` (→ `scripts/reproduce.mjs`). Snapshot contains `package.json` with **exact direct dep** `astro: "7.4.13"`, full `package-lock.json` (npmjs.org resolved + integrity), `astro.config.mjs`, `src/` (incl. `src/utils/eligibility.mjs` three predicates, `src/utils/ctx.mjs`, `src/utils/llms-export.ts`, endpoints, pages, 9 hand fixtures + generator), `scripts/gen-scale.mjs`, `scripts/reproduce.mjs`, `tests/verify.mjs`, `results/`. No zero-byte files, no duplicate scripts, no hardcoded `/tmp` paths: every path derives from `import.meta.url`.

Reproduce from a **fresh directory with snapshot only**:
```bash
cp -r docs/evidence/2026-11-30-r07/poc <fresh-dir>
cd <fresh-dir>
npm run reproduce
```
`reproduce.mjs` runs `npm ci` itself, then every scenario; writes `results/results.json` (per-step exit codes, assertion counts, artifact SHA-256, overall PASS/FAIL) and `results/*.log` (stdout/stderr), `results/artifacts-*.sha256`, plus representative `out-*.txt/.md`.

**Harness gate semantics** (closeout hard-gating round): every spawn records `exit_code` and `expected` (`0` or `nonzero`); a step passes only with the matching exit code AND (negative steps) the expected error signature. Scenario-level assertions are hard (`assert()` collects into `scenario_checks`); any unexpected failure flips `overall` to `FAIL` and the process exits 1. A gate self-check (step 99) corrupts `dist/llms.txt`, REQUIRES the validator to exit nonzero, then restores the artifact byte-identically — proving `npm run reproduce` itself regresses to nonzero on artifact corruption.

Recorded results (fresh-directory run, `overall=PASS`, exit 0):
- 19 steps / 22 scenario checks / **0 unexpected failures**; 2 expected failures (`43_fail_closed`, `99_gate_selfcheck`).
- root `1228/1228` exit 0; base `/blog` `1228/1228` exit 0; D6 prefixed `1242/1242` exit 0; validator totals `6153/6154` (the single `6154`th miss is the gate self-check's expected validator failure).
- determinism: root/rebuild artifact SHA-256 maps identical (222 files, exit 0).
- disabled: zero llms artifacts emitted; public HTML incl. `ja` still published (D4); no discovery links in any HTML.
- 404-mode control: stub llms artifacts exist (G5 documented limitation).
- fail-closed encryption: expected exit **1** with "Encrypted posts require a non-empty password".
- stale rename/delete (hard path assertions): old html/mirror gone, new html/mirror exist, index drops old path and lists the new one; `llms-full.txt` drops the old canonical/mirror doc lines and lists the new canonical path; after delete, zero renamed residue anywhere and the restored guide doc block is back.
- D4 negative test: `excluded-tag`, `unlisted-post`, `encrypted-post` keep public HTML pages while LLM artifacts fully exclude them and their HTML carries no discovery links; encrypted HTML has no plaintext body.
- D6: prefixed root `/llms.txt` is discovery-only (`## Locales`, no articles), default export at `/en/`, no root `llms-full.txt`, no language mixing.
- gate self-check: validator `1227/1228` exit 1 on corrupted artifact; artifact restored byte-identical (`ad49b74dce42…`).

### D1–D6 checkpoints
- D1: all `923da07e` artifacts named `reuse-candidate-*`; report §2/§3/§4.8/§5/§6.5 relabeled; Native Capability Matrix splits baseline vs candidate.
- D2: full `package-lock.json` + exact direct version; fresh-dir `npm ci` exit 0.
- D3: three zero-byte scripts replaced, duplicates/old logs removed, single entry, all scenarios re-run with exit codes/assertion counts/SHA-256.
- D4: `src/utils/eligibility.mjs` three predicates; validator D4 negative test; report §4.2/§9/R11 boundary.
- D5: Gate A comment `7267208979` in report §0 and this index.
- D6: `POIC_PREFIX=1` mode + validator `--prefix`; report §4.1/§5/§10.

## preserved NOT_VERIFIED (not expanded this round)

Real agent/crawler consumption; `llms-full.txt` consumer parsing; MDX export fidelity; production MIME/`Link:` header; ten-thousand-post split threshold; product lifecycle contract (R1); final locale URL strategy (R2).
