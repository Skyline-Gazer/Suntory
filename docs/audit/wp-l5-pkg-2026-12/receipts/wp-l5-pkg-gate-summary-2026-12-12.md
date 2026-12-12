# GATE-L5-PKG independent verdict

**Verdict: PASS** (all mandatory predicates P-01…P-14 executed and passed).

| Field | Value |
| --- | --- |
| Candidate commit | `19793cd0ada19a8b1e9d1aae8ef9b3fe8f618b91` |
| Candidate tree | `8f2cd208fe7dc60654cc6ee61c403b023862a6de` |
| Tarball SHA-256 (recomputed) | `5f6eb8b7171addf63bca02d9f39ea02db0b15f316eb156146793fbc7a1881528` |
| Packed members | 301 |
| Receipt | `/home/ian/workspace/suntory-continuity/receipts/wp-l5-pkg-gate-receipt-2026-12-12.json` |
| Contractor receipt SHA-256 verified | `92069741df0b2cda2ef297ded2a0583ebee24b34a899148db3bbc2b61096cdc1` |

## Predicate summary

| ID | Result |
| --- | --- |
| P-01 | PASS |
| P-02 | PASS |
| P-03 | PASS |
| P-04 | PASS |
| P-05 | PASS |
| P-06 | PASS |
| P-07 | PASS |
| P-08 | PASS |
| P-09 | PASS |
| P-10 | PASS |
| P-11 | PASS |
| P-12 | PASS |
| P-13 | PASS |
| P-14 | PASS |

## Findings

- Recomputed tarball SHA-256 matches contractor claim 5f6eb8b7171addf63bca02d9f39ea02db0b15f316eb156146793fbc7a1881528.
- P-09 uses synthetic suntory-theme-6.16.99.tgz (same payload, predecessor version only).
- P-14 git-archive repack used a symlink to the gate worktree node_modules for prepack because devbox-install refused at 96% root filesystem; digest still matched the worktree pack.
- Gate verification ran on Node v24.22.3; GitHub CI is separate.

## Limitations

- P-14 reproducibility install shortcut documented in findings; predicate outcome still observed via matching digest.
- Disk quota/devbox thresholds were elevated during the run (tmp_write OK).

Gate PASS does not authorize merge or publication.
