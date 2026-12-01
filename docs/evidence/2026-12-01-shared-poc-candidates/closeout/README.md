# Shared PoC Candidate Closeout Correction — Evidence

Status: **CANDIDATE_ARTIFACTS_CLOSEOUT_REVIEW_READY**

Authority: Issue #15 Owner decisions OD-A `7297642050`/`7297679354`, OD-B `7297747807`,
OD-C `7298057393`, OD-D `7298373514`, OD-E `7298788701`; authorization delta `7298974845`;
frozen research `2d3be761df75c10dbc72c2dbb0c8573941d47c70`; product baseline `9df2a1a2`.

This directory is the closeout correction of the first candidate delivery. Historical
`0.0.0-poc.1`/`0.0.0-poc.2` bytes are preserved; corrected successors are `0.0.0-poc.3`/`0.0.0-poc.4`.

## Historical artifact preservation

| Artifact | SHA-256 | Bytes | Preserved |
|---|---|---:|---|
| `suntory-theme-0.0.0-poc.1.tgz` | `b4389b4f6968dce41160699435dca31b02cf2d76215a09a9a12b57a727afcc22` | 11062 | YES |
| `suntory-theme-0.0.0-poc.2.tgz` | `8fbe7bf879bc16739b35a109186803029a483fab3284d5435ea81269a3d26484` | 11084 | YES |

## Successor provenance

| Artifact | SHA-256 | Bytes | Source SHA | Role |
|---|---|---:|---|---|
| `suntory-theme-0.0.0-poc.3.tgz` | `6f43d3e9702f72bf3871b6930ad14a2d68edc6cddf8b7a0d4a2da39927e24445` | 16914 | `c2d8bc364dd672e5ae963d91b9f67443c7506a15` | C1 successor |
| `suntory-theme-0.0.0-poc.4.tgz` | `fe601eeaa9c3b38a5e0fa46eaff64a531c6a6bf750ae99b63cfc06edb450147d` | 18130 | `c2d8bc364dd672e5ae963d91b9f67443c7506a15` | C2 successor (C1 successor + overlay) |

Full provenance: `provenance/provenance-c3.json`, `provenance/provenance-c4.json`.
Hash lock: `../poc/shared-poc/scripts/artifacts.lock`.

## Verification

- `C3_GATE: PASS (131 checks)` — `verification/c3-assertions.tsv`.
- `C4_GATE: PASS (36 checks)` — `verification/c4-assertions.tsv`.
- Harness self-tests prove a failed assertion exits 1 and missing/unreadable inputs exit 3.
- Packed npm and pnpm consumers: exact tarball, no source substitution, installed contents match the tarball,
  path and content parity.
- Packed CLI `suntory-theme --version` and `validate` run from the installed package.
- Upgrade C1 successor→C2 successor and rollback change no user content/config/assets.
- Legacy password/encrypt fail closed; secret-bearing YAML is rejected without echoing the value.

## Closeout tables

- `closeout/d1-d9-resolution.tsv` — D1–D9 corrections.
- `closeout/owner-decision-conformance.tsv` — 25 original ODs + 8 derived records.
- `closeout/artifact-preservation.tsv` — historical preservation and successor provenance.
- `closeout/readiness.tsv` — corrected dependency/readiness records.
- `closeout/security-evidence.tsv` — candidate-specific security presence/absence.
- `closeout/changed-paths.tsv` — full changed-path inventory.

## Boundaries

No product implementation, product branch change, research archive change, Issue/Project mutation,
C3 execution, formal SP gate, Gate B, SPEC freeze, release, publish or merge.
Q-PKG readiness is candidate-artifact readiness only; Q-FIXTURE and Q-SP remain pending/independent.
