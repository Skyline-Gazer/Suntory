# Shared PoC Candidate Closeout Correction — Evidence

Status: **CANDIDATE_ARTIFACTS_CLOSEOUT_REVIEW_READY**

Authority: Issue #15 Owner decisions OD-A `7297642050`/`7297679354`, OD-B `7297747807`,
OD-C `7298057393`, OD-D `7298373514`, OD-E `7298788701`; authorization delta `7298974845`;
independent review `7301838135`; Q-FIXTURE acceptance `7301794181`; frozen research
`2d3be761df75c10dbc72c2dbb0c8573941d47c70`; product baseline `9df2a1a2`.

Q-FIXTURE is **ACCEPTED/FROZEN** at `0e108359228e834b7d15c85ad58161da1c86f6dd` (tree
`3caa8c1e…`, SHA256SUMS `cc7b6dcf…`). Q-PKG, Q-SP and AUTH-08 remain independent.

## Artifact preservation and Q-PKG successors

| Artifact | SHA-256 | Bytes | Role |
|---|---|---:|---|
| `suntory-theme-0.0.0-poc.1.tgz` | `b4389b4f6968dce41160699435dca31b02cf2d76215a09a9a12b57a727afcc22` | 11062 | historical C1 |
| `suntory-theme-0.0.0-poc.2.tgz` | `8fbe7bf879bc16739b35a109186803029a483fab3284d5435ea81269a3d26484` | 11084 | historical C2 |
| `suntory-theme-0.0.0-poc.3.tgz` | `6f43d3e9702f72bf3871b6930ad14a2d68edc6cddf8b7a0d4a2da39927e24445` | 16914 | historical successor, retained |
| `suntory-theme-0.0.0-poc.4.tgz` | `fe601eeaa9c3b38a5e0fa46eaff64a531c6a6bf750ae99b63cfc06edb450147d` | 18130 | historical successor, retained |
| `suntory-theme-0.0.0-poc.5.tgz` | `6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2` | 17827 | **Q-PKG C1 successor** |
| `suntory-theme-0.0.0-poc.6.tgz` | `8ad22bc68619eb711fdd3243d5391d3ada1857dcf7b29423b998ba6b3470ad38` | 17970 | **Q-PKG C2 successor** |

Historical `poc.1`–`poc.4` bytes are unchanged. Q-PKG C1/C2 are `poc.5`/`poc.6`; the `poc.N`
suffix is a package version, not the AUTH-06 C3 experiment.

## Verification

- `Q-PKG C1_GATE: PASS (176 checks)` — `verification/qpkg-c1-assertions.tsv`.
- `Q-PKG C2_GATE: PASS (62 checks)` — `verification/qpkg-c2-assertions.tsv`.
- Harness self-tests (14): failure→1, missing/unreadable/grep error→3, missing/empty/omitted lock→1,
  extra installed entry→1, extraction failure→1, both inventories missing→1, missing vs empty→1,
  injected inventory failure→1, injected hash failure→1, installed hash producer failure→1.
- npm and pnpm packed consumers: exact tarball, no source substitution, exact installed inventory
  and byte parity, path and content parity.
- Packed CLI `--version`/`validate` for both successors.
- Q-PKG C2 packed inventory is identical to C1; the changed set is exactly
  `package.json`, `src/config.d.ts`, `src/config.js`, `src/respond.js`.
- Upgrade and rollback preserve all user content/config/assets.

## Closeout tables

- `closeout/qpkg-final-corrections.tsv` — D2/D3/D6/D7/D8 corrections.
- `closeout/d1-d9-resolution.tsv` — D1–D9 resolution.
- `closeout/owner-decision-conformance.tsv` — 25 original ODs + 8 derived records.
- `closeout/artifact-preservation.tsv` — historical preservation and Q-PKG provenance.
- `closeout/readiness.tsv` — corrected readiness, including Q-FIXTURE freeze.
- `closeout/security-evidence.tsv` — candidate security presence/absence.
- `closeout/overlay-diff-qpkg-c2.tsv` — exact C1→C2 packed diff.
- `closeout/packed-inventory-poc5.tsv`, `packed-inventory-poc6.tsv` — packed inventories.
- `closeout/installed-inventory-qpkg-c1.tsv`, `installed-inventory-qpkg-c2.tsv` — installed inventories.
- `closeout/harness-selftest.tsv`, `installed-cli.tsv`, `environment.json`.
- `closeout/changed-paths.tsv` — full changed-path inventory.

## Boundaries

No formal SP gate, AUTH-05/06/07 execution, SEC closure, product merge, publish, SPEC freeze or
Gate B. Q-SP and AUTH-08 remain independent. Historical candidates are retained history, not
qualified for downstream.
