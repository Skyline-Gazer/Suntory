# Shared PoC Candidates — Evidence (2026-12-01)

Status: **CANDIDATE_ARTIFACTS_REVIEW_READY**. Disposable candidate evidence only; not product
security acceptance, not SP-01 acceptance, not Gate B, not a release.

Authority: Issue #15 comment `7298974845` (AUTH-02/03/04); frozen research
`2d3be761df75c10dbc72c2dbb0c8573941d47c70`; product baseline
`9df2a1a2ebe895c277ea267434476acff7758fd6`.

> **Historical first-delivery evidence.** The corrected successors `0.0.0-poc.3`/`0.0.0-poc.4`,
> the closeout tables and the new verification results are in `closeout/`. Historical
> `0.0.0-poc.1`/`0.0.0-poc.2` bytes remain preserved.

## Artifacts

| Candidate | Tarball | SHA-256 | Bytes | Source SHA |
|---|---|---|---:|---|
| C1 | `suntory-theme-0.0.0-poc.1.tgz` | `b4389b4f6968dce41160699435dca31b02cf2d76215a09a9a12b57a727afcc22` | 11062 | `a4cabba1bdbd84672bfb83279ec074281f176e78` |
| C2 | `suntory-theme-0.0.0-poc.2.tgz` | `8fbe7bf879bc16739b35a109186803029a483fab3284d5435ea81269a3d26484` | 11084 | `a4cabba1bdbd84672bfb83279ec074281f176e78` |

Canonical copies live in `poc/shared-poc/artifacts/`; identical copies are in `artifacts/` here.
A shared mirror for subsequent worktrees is `/home/ian/workspace/Suntory-shared-poc-artifacts/`.

## Contents

- `provenance/` — generated C1/C2 provenance, `npm pack --json`, extracted package manifests, tarball listings.
- `lockfiles/` — npm and pnpm consumer lockfiles plus their SHA-256.
- `security/security-fix-presence.tsv` — SEC-R11-02/04/12/16 and legacy fail-closed presence per candidate.
- `security/auth08-boundary.md` — why AUTH-08 product fixes are not in these bytes.
- `verification/c1-assertions.tsv` — 89 PASS checks.
- `verification/c2-assertions.tsv` — 26 PASS checks.
- `logs/` — install, build, check, determinism, base-path, negative and upgrade/rollback logs.
- `environment.json` — observed toolchain and protocol-pin mismatches.

## Verify

```sh
cd poc/shared-poc
bash scripts/build-c1.sh      # requires a clean committed C0
bash scripts/verify-c1.sh     # writes verification/ and logs/
bash scripts/build-c2.sh
bash scripts/verify-c2.sh
```

`SPOC_WORKDIR=/path` overrides the temporary work directory. `/tmp` on this host is a small tmpfs;
use a workspace path for full runs.

## Results

- C1: `C1_GATE: PASS (89 checks)` — npm and pnpm packed installs, root and `/blog/` base,
  build + `astro check`, byte determinism, lifecycle exclusions, protected-body absence,
  legacy/duplicate/reserved/bad-config/missing-site fail-closed, CLI exit codes 0/2/64.
- C2: `C2_GATE: PASS (26 checks)` — packed install/build/check, `feedLimit`, removed `pageSize`
  migration diagnostic, upgrade C1→C2 with unchanged user files, rollback C2→C1 with unchanged
  user files.
- Security acceptance is **not** claimed. Q-SP is not run; SEC-R11-02/04/16 are absent; SEC-R11-12
  and the basic legacy fail-closed policy are present as candidate behavior.

## Checksums

Run `sha256sum -c SHA256SUMS` from this directory. `SHA256SUMS` covers every evidence file and both
tarballs.
