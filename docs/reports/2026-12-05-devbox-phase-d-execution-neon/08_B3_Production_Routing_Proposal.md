# B3 proposed production daemon routing

Status: REVIEW · Created/Updated: 2026-12-05 · Project: Suntory #28 · Exact source: `49e38a0be816eccb2da9fe466aeda74e791cc410`

**ROUTING_LOCKED**. PID 14089 is a foreground daemon in the shared Tern service cgroup, presently reparented to the user manager. The Tern main process is separate. The original launch caller or respawn arrangement was not recovered from process data or the launch-window journal. No dedicated Multica unit was listed. Preserve the shared unit and resolve any second launcher before the future window.

| Control | Exact proposed change |
|---|---|
| Scope | Dedicated user unit `multica-devbox-routing.service`, same UID, pinned executable and default profile. `Type=simple`, `Restart=no` through canary. Preserve the observed executable, working directory and PATH from the private unit. HOME, SSH_AUTH_SOCK and XDG_RUNTIME_DIR matched user manager values and the SSH agent socket existed. Recheck parity at cutover. |
| Daemon/Warm temp | Unit-only `Environment=TMPDIR=%h/.mc/d`. |
| Task temp | Unit-only `Environment=MULTICA_AGENT_TEMP_BASE=%h/.mc/t`. |
| Managed workspace | Append `--workspaces-root %h/.mc/w` to the pinned `daemon start --foreground` command. Flag wins over `MULTICA_WORKSPACES_ROOT`, profile `workspaces_root`, and default. The existing default `$HOME/multica_workspaces` is already on ext4 with eight top-level directories. Preserve it and verify existing managed-root reuse. |
| Metadata and profile | Leave the profile JSON byte-identical and `MULTICA_TASK_WORKSPACES_ROOT` daemon-injected. Keep retained evidence at a distinct private location outside both GC roots. |

Proposed `$HOME/.mc` was absent at inspection. Future roots must be distinct, absolute, mode 0700, owned by the daemon UID and mounted on verified ext4, with parent identity and links audited. Each proposed root is 15 bytes with the observed home path. Check the longest actual AF_UNIX path in the canary. Verify effective dependency and checkout devices, permissions and linked worktrees. Preserve 12 GiB production ext4 reserve after reservations, and measure representative concurrent peak bytes and inodes for old and new roots before admission.

Private unit SHA-256 `ac2887929b50e7108d19a5f206d1c8816bb30ced89ad617c63a483dbb03bf477`. `systemd-analyze --user verify` exited 0 with an unrelated Spice unit parser warning. Unit installation and start were outside this execution. Original command-line SHA-256 `ed2d369b9a7cf44143ef04a021382c6bfd75ed1461128e32041cd36b90faf5f1`. Shared Tern unit SHA-256 `c58d7237679f5b96cfec40b8595c6c545ce90bd7f1d410393041209692c47fe2`. Pinned binary and config hashes are in the [baseline](01_D0_Baseline_and_Resource_Ledger.md).

1. After ST-01–08 pass and independent approval, agree the separate window and freeze the binary, default profile, scoped launcher, Git links and SSH/runtime parity. Use the approved Owner control to hold new assignments, drain and verify both the control-plane queue and local active and terminal-report counts.
2. Back up launch/profile bytes and launch context privately. Verify roots and reserve. Request graceful shutdown through the identity-verified default daemon's loopback shutdown endpoint. Abort on any failure or unreleased profile lock or health port. The v0.14.1 stop/restart wrappers can force-kill when a graceful request fails. Start only the dedicated unit. Boot enablement waits for canary acceptance. Keep the shared unit running.
3. Canary an existing managed worktree, a new managed checkout and an in-place or linked local resource. Verify existing Git links and SSH/runtime access, two distinct concurrent scratch paths, Warm reuse and overlay writes, mount IDs and modes, bounded writes and sustained tmpfs quota headroom under representative workloads. Abort on heartbeat, path, Git, lock, capacity or launcher drift.
4. On rollback, drain the canary, gracefully stop only its verified process and prevent the new unit from starting. Restore the previous launch bytes and environment using the pinned binary, original default profile and `daemon start --foreground` arguments. Verify baseline roots, old registrations and daemon health. Retain both roots and all receipts.

[Exact launcher and shutdown code](https://github.com/multica-ai/multica/blob/49e38a0be816eccb2da9fe466aeda74e791cc410/server/cmd/multica/cmd_daemon.go) · [Exact workspace default](https://github.com/multica-ai/multica/blob/49e38a0be816eccb2da9fe466aeda74e791cc410/server/internal/daemon/config.go)
