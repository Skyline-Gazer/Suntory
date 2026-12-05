# Package B — permanent storage routing

Status: REVIEW · Created/Updated: 2026-12-05 · [Baselines and task](00_Project.md)

**Deployment blocked pending runtime qualification and a separate production decision.** Source-backed settings appear sufficient for the observed managed paths. Treat path values below as parameters. Verified ext4 workspace, pnpm store, Bun cache and npm cache share device 2050. Capacity reserves must be reconfirmed after staging and immediately before implementation.

| Class | Proposed placement |
|---|---|
| Lightweight scratch | Keep /tmp for bounded, short-lived OS scratch. Heavy processes should start with an explicit per-process disk-backed temp base. |
| Multica Runtime | Two short private ext4 directories, one for daemon TMPDIR/Warm sessions and one for `MULTICA_AGENT_TEMP_BASE`/locked per-task scratch. Account for Linux AF_UNIX 108-byte path limit. |
| Repositories and worktrees | Profile-managed ext4 root for new repo caches and task workdirs. Leave existing Git admin registration where it is until independently migrated. Enumerate in-place and local-directory resources individually. |
| Dependencies | Existing shared ext4 stores with project-native managers. Check resolved store and worktree device together. Avoid global shims. |
| Retained evidence | Separate private persistent ext4 tree outside task/GC roots; budget retention, ownership, inode use and restoration headroom. |

Proposed config delta after approvals, relative to observed absence:

```ini
# Scoped exclusively to the Multica daemon launcher
TMPDIR=<verified-short-daemon-scratch>
MULTICA_AGENT_TEMP_BASE=<verified-short-task-scratch>
# Profile configuration JSON, or launcher environment with known precedence:
# workspaces_root = <verified-managed-workspaces-root>
```

Leave `MULTICA_TASK_WORKSPACES_ROOT` daemon-injected. If any launcher flag overrides the profile root, remove the conflict within the approved change. Multica shares a service cgroup with other processes. Find the actual launcher and change the daemon scope only. A unit-wide drop-in could affect active Suntory work. No broad service restart is proposed.

Sequence: prove current launcher and effective profile; inventory active/queued work, existing paths and dependencies; reserve disk/inodes; create owner-only roots and verify mount, no path aliases, socket path budget and same-device cache linkage; qualify [staging](06_Isolated_Runtime_Qualification.md); approve a drain window and rollback; back up approved launch/config files, fingerprints and root registrations; update daemon-specific environment/profile; activate only the approved daemon in the window; canary new managed and local-resource tasks; observe Windows/other-harness behavior separately if in scope. Do not bulk move extant directories.

Accept only after the real task/checkout/overlay matrix passes, two concurrent jobs stay isolated, full staging filesystem yields a bounded failure with no /tmp fallback, fixture artifacts and session data survive as intended, existing worktrees remain accessible, and production canaries show sustained measurable tmpfs headroom under representative installs, checkout and Warm reuse. Roll back on unexplained /tmp writes, branch/registration changes, path collision, missed heartbeat, loss of access or disk pressure. Drain the canary, restore original launcher/profile bytes and modes, restart the scoped daemon only with authorization, verify old paths and leave new data available for reconciliation. No Native GC or lifecycle changes included.

At the 04:51 UTC readback the ext4 filesystem still had approximately 32 GiB and 5.44 million inodes free after dependency staging and archive rehearsal. This is evidence the location can host lightweight qualification. A workload budget and a pre-deployment reserve for concurrent writes remain prerequisites for a production root.
