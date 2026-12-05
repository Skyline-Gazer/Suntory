# Cleanup batch manifests

Status: REVIEW · Created/Updated: 2026-12-05 · [Baselines and task](00_Project.md)

**Zero execution-eligible manifests.** The only current Dry Run result is a protected observation and the first review queue entry. At 04:43:30 UTC the qualified `devbox-clean tmp-clean --dry-run` returned exit 0 and `EVIDENCE_ONLY_EXECUTION_DISABLED`. Private plan `plan-f9391949d25e` SHA-256 `f52ebae47f89163f2751a8615e92b7dc059a16ff826d35c4fb23e117377182b6`. Its reported 1,310,208 B is different from allocated-block accounting.

| Queue | Candidate observation | Gross estimate | Authorized or verified recovery |
|---|---|---:|---:|
| A1 | Node compile-cache root on /tmp, current UID, no symlinks or non-directory hard links observed, no visible open handle at sample | 1,937,408 allocated B, 2,663 objects (2,660 regular files + 3 directories) | 0 B, 0 inodes |
| A2 | High-volume historical evidence, fixture trees, and dependency store | Triage using [inventory](03_Historical_Tmp_Classification.md) | 0 B, 0 inodes |

A1 detailed private observation SHA-256 `ebe0c55243d9138bc06b38ef47cf5279584da4e776a166125cddba95d6cd8714`, device 36/root inode 5054938 at sample. It has per-object inode, owner, mode, links, size, mtime, ctime and allocated blocks. No registered Suntory worktree under the root. A full Git/task/session association, writer exclusion and evidence retention status are unresolved. Even if cleared, A1 restores only about 0.014% of the block limit. A2 has no proposed execution manifest and no approved archive target. Follow the [Package A gates](07_Capacity_Recovery_Execution_Plan.md) to promote an individually proven batch. Proposed archive destination class is private disk-backed evidence storage with a separate restoration directory, subject to approval and fresh capacity checks.
