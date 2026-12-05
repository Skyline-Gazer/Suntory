# Historical /tmp classification

Status: REVIEW · Created/Updated: 2026-12-05 · [Baselines and task](00_Project.md)

04:45 UTC sampled 4,326 top-level objects from lstat and cross-checked current registered Suntory worktrees. Retain all rows. Private metadata inventory SHA-256 `402ba8b278f44abec779dadd73942dfbdacea3cc329e6fab5302d13d5cdb7abd`. It contains names, device/inode, UID, mode, link count and mtime. Only the aggregate and digest are published.

| Class | Inventory and treatment |
|---|---|
| ACTIVE_PROTECTED | Any cwd, descriptor, mapped file, namespace alias or environment-bound writer, including transient owners. No stable named root identified in second sample. |
| PRODUCT_WORKTREE_PROTECTED | Seven top-level ancestors of registered Suntory paths, including one containing two worktrees. Protect nested and other repositories by default. |
| MULTICA_RUNTIME_PROTECTED | Treat runtime workdirs, session overlays, and task-associated paths as protected. Historical Warm error paths lack complete current session association. |
| EVIDENCE_RETAIN_REQUIRED | Track B evidence root, observed at 2,450,821,120 allocated B, conservatively held pending retention review. |
| ARCHIVE_CANDIDATE | Zero verified. Evidence provenance, Git and task/session relationships, and permitted destination require readback. |
| CLEANUP_CANDIDATE | Zero verified. Qualified dry-run found one pattern match; see [manifest](04_Cleanup_Batch_Manifests.md). |
| UNKNOWN_PROTECTED | 4,318 roots including the compile cache match. |

At 04:44 UTC one cross-device-excluding du walk measured ~12.54 GiB allocated. The largest roots after the evidence tree included a pnpm store (~1.37 GiB) and several development-labelled checkouts or fixture directories (~1.20 GiB, 879 MiB, 767 MiB, 564 MiB and 498 MiB). Allocation and naming help prioritize provenance checks. They do not determine quota owner, completeness of Git refs, existence of sole-copy files or recoverability. The Phase C reference to 3,276 historical objects uses different scope. No path-by-path equivalence was established. The current Clean policy selects configured filename patterns, excludes dot-prefixed entries and does not enumerate all historical content.

04:50 UTC metadata readback found three of the highest-volume development trees with top-level Git markers, package.json and node_modules. All seven inspected high-volume roots had the same UID as the quota subject. The tmpfs pnpm store contained two version directories. Together these observations show heavy development and dependency material on tmpfs. Registered Git identity, package-manager overrides, owner decisions and A2 evidence provenance remain necessary before any recovery claim.
