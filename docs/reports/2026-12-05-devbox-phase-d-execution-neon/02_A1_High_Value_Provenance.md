# A1 priority root provenance

Status: REVIEW · Created/Updated: 2026-12-05 · Project: Suntory #28 · Baseline: [Frozen dispatch](https://github.com/Skyline-Gazer/Suntory/tree/5079d9a51510e7d4e6ac30c2c068afaad1725659/docs/reports/2026-12-05-devbox-phase-d-execution)

| Priority | Gross scope and observations | Protection blocker |
|---|---|---|
| Historical pnpm store | 1,467,920,384 allocated B, all UID 1000. 52,117 objects, v10 and v11 layout, zero external-link inodes, Git markers, sparse files or xattrs in the independent metadata walk. Root opened without following symlinks. | Exact generating sessions, historical package-manager overrides, all consumers and possible future writers remain unproved. Current prepared evidence places the normal v11 store on ext4. An alternate store setting or offline-only artifact can still make the old store necessary. |
| Development/fixture roots | Eight high-value roots inspected or read back. The three related PoC roots share substantial inode allocations and refer to missing Git administration. One separately checked clone had 7 local heads, 5 remote-tracking refs, no stash, no changed or untracked paths without ignore rules, and 7 ignored top-level entries. | Preserve old worktree relationships, ignored content and refs until recoverability and remote/sole-copy proof are complete. Registered-worktree screening and current provenance are incomplete for other nested projects. |
| Track B evidence | 2,450,821,120 B counted as the first root in the initial whole-mount scan. Contemporaneous per-root source snapshot reports 2,546,503,680 B gross and 96,083,968 B externally linked. | Retention, content identity and independent restore proof remain open. Excluded from every recovery packet. |
| Compile cache | 1,937,408 B in accepted preparation evidence. | Remains lower-priority and protected. No current live size claim. |

One live `du -c -x -s -B1` pass across all ten ranked roots exited 0 and counted 9,414,021,120 B across shared hard links once. Per-root gross figures above come from different traversal scopes and must not be added. Same-UID scan sampled 70 processes in one visible mount namespace. No candidate path matches in readable cwd, fd, maps or selected environment fields. Five permission errors and one disappearing fd were observed. Thirty deleted-open tmpfs inodes carried zero allocated bytes when counted. This scan cannot clear writer exclusion or cover other identities or hidden namespaces.

First batch A-01 has an exact protected manifest and independent live inventory digest in the [manifest index](03_A2_Batch_Manifest_Index.md). Four inherited archive byte digests are verified for follow-on review.
