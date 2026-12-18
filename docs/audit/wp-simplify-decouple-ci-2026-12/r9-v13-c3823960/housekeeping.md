# Git object and worktree diagnosis

Recorded by Codex GC on 2026-12-18 after the reported `git count-objects`
worktree-ref garbage warning.

## Read-only result

`git count-objects -v` reported:

- `count: 1607`
- `size: 15868`
- `in-pack: 53290`
- `packs: 1`
- `size-pack: 168379`
- `prune-packable: 0`
- `garbage: 0`
- `size-garbage: 0`

The warning condition is absent. No object garbage remains.

`git worktree list --porcelain` reported three registered entries whose gitdir
points to a path that no longer exists:

- `/tmp/s154-p15-invocation-removed`, HEAD
  `cd24a205e3698abe8eec7b687e09e95b41cfa5d2`
- `/tmp/s154-p15-neg-controls`, HEAD
  `e7728b15136bcf7190d6448c948f446f04078aaf`
- `/tmp/suntory-audit-154.am6yLw0n`, HEAD
  `f1f62c5addc2cab4745e139c440df9b3b1df7c32`

These are prunable administrative entries. Their refs and commits were not
deleted.

## Boundary

No aggressive GC, prune, ref deletion or worktree metadata removal was
performed. Delivery, audit, negative-control and historical evidence refs remain
protected. This is a diagnosis record only.
