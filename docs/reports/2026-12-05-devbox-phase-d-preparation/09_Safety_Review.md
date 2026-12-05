# Safety review

Status: REVIEW · Created/Updated: 2026-12-05 · [Baselines and task](00_Project.md)

Independent model review remains pending because no independently approved zero-paid model mechanism was available. Deterministic checks include comparing current release and backup bytes, source/daemon revision matching, direct quota query, Clean plan hash, bounded same-device tree inspection and same-UID process observations. An observation does not clear a target.

| Failure mode | Disposition |
|---|---|
| Active session, worktree or unknown owner | Retain. Cross-check Git common dir and all relevant registrations plus task/session association. Age/pattern and a one-time open-handle scan are insufficient. |
| Concurrent writer, symlink or path swap | Maintenance-window writer exclusion, no-follow traversal, identity and mount checks. Abort on race, path alias, special files or hard links with uncertain ownership. |
| Incorrect quota estimate | Attribute allocated blocks by UID, device and inode, check link count and live handles, verify actual delta with kernel quota. |
| Archive fills root or creates an unusable recovery | Reserve archive plus independent restore space/inodes with concurrent-write margin. Check metadata and restore before altering source. |
| Unsupported settings or Warm path conflation | Exact source confirms two independent path controls. Keep task CLI root daemon-injected; require runtime traces. |
| Staging credentials or paid calls | Never inherit production HOME/token, browser login, unrestricted network or container socket. Require local-only task source and deterministic protocol stub with egress blocked. |
| Rollback leaves sessions or Git links inaccessible | Retain both roots, capture actual launch state and test access before and after. |
