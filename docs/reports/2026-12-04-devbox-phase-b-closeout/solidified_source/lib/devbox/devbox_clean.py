#!/usr/bin/env python3
"""devbox-clean - safe Git worktree governance for this DevBox.

Every candidate is classified from Git metadata, filesystem contents and live
processes. Nothing is removed unless it is a registered worktree of an expected
repository, idle, free of local-only work, and reproducible from Git.

Usage:
  devbox-clean scan                 inventory repos, worktrees and shared caches
  devbox-clean report               full classification table
  devbox-clean dry-run              the exact commands apply would run
  devbox-clean apply                remove SAFE worktrees (one at a time)
  devbox-clean verify               post-clean consistency check

Exit codes: 0 ok, 1 usage, 2 refused, 3 partial, 4 verification problem.
"""

from __future__ import annotations

import argparse
import json
import os
import shlex
import subprocess
import sys
import time
from dataclasses import dataclass, field
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from devbox import clean_safety as CS  # noqa: E402
from devbox import policy as P  # noqa: E402

TOOL = "devbox-clean"

SAFE = "SAFE"
BLOCKED = "BLOCKED"
PROTECTED = "PROTECTED"

# Removing any of these would break the toolchain or lose unrecoverable data.
PROTECTED_DIRS = [
    "~/.bun",
    "~/.cache/.bun",
    "~/.local/share/pnpm/store",
    "~/.cache/pnpm",
    "~/.npm",
    "~/.cache/ms-playwright",
    "~/.gemini/antigravity-cli",
    "~/.local/share/mise",
    "~/.local/bin",
    "~/.omp",
    "~/.config",
]

SENSITIVE_PATTERNS = (".npmrc", ".pypirc", "id_rsa", "id_ed25519",
                      "credentials", ".netrc", ".git-credentials", ".p12",
                      ".keystore", ".jks")
# Templates hold no secrets and are commonly committed on purpose.
ENV_TEMPLATES = {".env.example", ".env.sample", ".env.template", ".env.dist",
                 ".env.test.example", ".env.local.example"}


def is_sensitive(name: str) -> bool:
    base = os.path.basename(name).lower().rstrip("/")
    if base in ENV_TEMPLATES or base.endswith((".example", ".sample", ".template")):
        return False
    if base == ".env" or base.startswith(".env."):
        return True
    return any(pattern in base for pattern in SENSITIVE_PATTERNS)


@dataclass
class Candidate:
    path: Path
    kind: str = "worktree"          # worktree | stale | foreign
    repo: Path | None = None
    main_worktree: Path | None = None
    head: str = ""
    branch: str = ""
    detached: bool = False
    upstream: str = ""
    ahead: int = 0
    behind: int = 0
    dirty: list[str] = field(default_factory=list)
    untracked: list[str] = field(default_factory=list)
    ignored: list[str] = field(default_factory=list)
    ignored_large: list[tuple[str, int]] = field(default_factory=list)
    sensitive: list[str] = field(default_factory=list)
    contained_in: str = ""
    size: int = 0
    users: list[str] = field(default_factory=list)
    verdict: str = BLOCKED
    reasons: list[str] = field(default_factory=list)
    registered: bool = False
    locked: bool = False
    lock_reason: str = ""
    mtime: float = 0.0
    pr: str = ""


def expand(raw: str) -> Path:
    return Path(os.path.expandvars(os.path.expanduser(raw)))


def self_and_ancestors() -> set[int]:
    pids: set[int] = set()
    pid = os.getpid()
    while pid > 1:
        pids.add(pid)
        try:
            stat = Path(f"/proc/{pid}/stat").read_text()
            pid = int(stat.rsplit(")", 1)[1].split()[1])
        except (OSError, IndexError, ValueError):
            break
    return pids


def process_users(path: Path) -> list[str]:
    """Processes whose cwd, argv or memory map lives inside `path`."""
    target = str(path.resolve())
    mine = self_and_ancestors()
    users: list[str] = []
    for entry in os.scandir("/proc"):
        if not entry.name.isdigit():
            continue
        pid = int(entry.name)
        if pid in mine:
            continue
        base = Path("/proc") / entry.name
        try:
            cwd = os.readlink(base / "cwd")
        except OSError:
            cwd = ""
        if cwd == target or cwd.startswith(target + os.sep):
            users.append(f"{pid} cwd={cwd}")
            continue
        try:
            argv = (base / "cmdline").read_bytes().split(b"\0")
        except OSError:
            argv = []
        hit = next((a.decode("utf-8", "replace") for a in argv if a.startswith(target.encode())), "")
        if hit:
            users.append(f"{pid} argv={hit}")
            continue
        try:
            with (base / "maps").open("r", errors="replace") as maps:
                for line in maps:
                    if target in line:
                        users.append(f"{pid} maps")
                        break
        except OSError:
            continue
    return users


def discover_repos(policy: dict) -> tuple[dict[Path, Path], list[Path]]:
    """Return {common_dir: main_worktree} plus every directory that looks like a repo."""
    clean_cfg = policy.get("clean", {})
    roots = [expand(r) for r in clean_cfg.get("roots", [])]
    agent_roots = [expand(r) for r in clean_cfg.get("agent_worktree_roots", [])]
    repos: dict[Path, Path] = {}
    scanned: list[Path] = []
    for root in roots:
        if not root.is_dir():
            continue
        for child in sorted(root.iterdir()):
            if not (child / ".git").exists():
                continue
            info = P.git_info(child, include_ignored=False)
            if info.common_dir:
                scanned.append(child)
                repos.setdefault(info.common_dir, info.main_worktree or child)
    for root in agent_roots:
        if not root.is_dir():
            continue
        for candidate in sorted(root.rglob(".git")):
            workdir = candidate.parent
            found = P.find_repo_root(workdir)
            if not found:
                continue
            info = P.git_info(found, include_ignored=False)
            if info.common_dir:
                scanned.append(found)
                repos.setdefault(info.common_dir, info.main_worktree or found)
    return repos, scanned


def classification(candidate: Candidate, policy: dict, scan_root: Path) -> Candidate:
    clean_cfg = policy.get("clean", {})
    min_idle = float(clean_cfg.get("min_idle_seconds", 600))
    warn_bytes = int(clean_cfg.get("ignored_artifact_warn_bytes", 50 * 1024 * 1024))

    try:
        candidate.mtime = candidate.path.stat().st_mtime
    except OSError:
        candidate.mtime = 0.0

    if candidate.kind == "stale":
        candidate.verdict = SAFE
        candidate.reasons.append("registered in Git but the directory is gone")
        return candidate

    if candidate.kind == "foreign":
        candidate.verdict = BLOCKED
        candidate.reasons.append("no Git metadata: ownership unknown")
        return candidate

    if candidate.main_worktree and candidate.path.resolve() == candidate.main_worktree.resolve():
        candidate.verdict = PROTECTED
        candidate.reasons.append("main worktree of its repository")
        return candidate

    if not candidate.registered:
        candidate.verdict = BLOCKED
        candidate.reasons.append("directory is not a registered Git worktree")
        return candidate

    info = P.git_info(candidate.path)
    candidate.head = info.head
    candidate.branch = info.branch
    candidate.detached = info.detached
    candidate.upstream = info.upstream
    candidate.ahead, candidate.behind = info.ahead, info.behind
    candidate.dirty = info.dirty
    candidate.untracked = [row[3:] for row in info.dirty if row.startswith("??")]
    candidate.ignored = info.ignored
    # Size is filled by one batched du in collect(): hardlinked node_modules are
    # shared between worktrees, so per-directory totals would count them twice.
    candidate.users = process_users(candidate.path)

    for name in candidate.ignored:
        joined = candidate.path / name.rstrip("/")
        size = P.du_bytes(joined)
        if size >= warn_bytes:
            candidate.ignored_large.append((name, size))

    # Credentials are usually *ignored*, not untracked, so scanning only the
    # untracked list would call a worktree clean while it still holds a live .env.
    sensitive: list[str] = []
    for name in candidate.untracked + candidate.ignored:
        if is_sensitive(name):
            sensitive.append(name)
    for root, dirs, files in os.walk(candidate.path):
        depth = root[len(str(candidate.path)):].count(os.sep)
        if depth >= 3:
            dirs[:] = []
        dirs[:] = [d for d in dirs if d not in (".git", "node_modules", "dist",
                                                ".astro", "test-results",
                                                "playwright-report", ".wrangler")]
        for name in files:
            if is_sensitive(name):
                sensitive.append(os.path.join(root, name)[len(str(candidate.path)) + 1:])
    candidate.sensitive = sorted(set(sensitive))

    if candidate.detached:
        # `git branch --contains` prints the literal "(no branch)" for a detached
        # HEAD: truthy, but not a reference. for-each-ref never does that.
        proc = P.git(candidate.path, "for-each-ref", "--contains", candidate.head,
                     "--format=%(refname)")
        refs = [line.strip() for line in proc.stdout.splitlines() if line.strip()]
        remotes = [ref for ref in refs if ref.startswith("refs/remotes/")]
        locals_ = [ref for ref in refs if ref.startswith("refs/heads/")]
        chosen_ref = remotes or locals_
        candidate.contained_in = (
            chosen_ref[0].removeprefix("refs/remotes/").removeprefix("refs/heads/")
            if chosen_ref else ""
        )

    # git refuses `worktree remove` only when the *worktree's own* gitdir holds a
    # populated modules/ directory, i.e. a submodule was initialised here. The
    # gitlink in the index alone is fine; every worktree of folixel has one.
    gitdir = P.run(["git", "-C", str(candidate.path), "rev-parse", "--absolute-git-dir"])
    if gitdir.returncode == 0 and (Path(gitdir.stdout.strip()) / "modules").is_dir():
        candidate.verdict = BLOCKED
        candidate.reasons.append(
            "an initialised submodule lives in this worktree's gitdir; git refuses "
            "to remove it without --force, which this tool never passes")


    if candidate.locked:
        candidate.verdict = BLOCKED
        detail = f" ({candidate.lock_reason})" if candidate.lock_reason else ""
        candidate.reasons.append(f"worktree is locked{detail}")
    if candidate.users:
        candidate.verdict = BLOCKED
        candidate.reasons.append(f"in use by {len(candidate.users)} process(es)")
    if candidate.untracked:
        candidate.verdict = BLOCKED
        candidate.reasons.append(f"{len(candidate.untracked)} untracked file(s)")
    elif candidate.dirty:
        candidate.verdict = BLOCKED
        candidate.reasons.append(f"{len(candidate.dirty)} modified tracked file(s)")
    if candidate.sensitive:
        candidate.verdict = BLOCKED
        candidate.reasons.append(f"sensitive file(s): {', '.join(candidate.sensitive[:3])}")
    if candidate.detached and not candidate.contained_in:
        candidate.verdict = BLOCKED
        candidate.reasons.append("detached HEAD not contained in any other ref")
    if not candidate.detached and candidate.ahead > 0:
        candidate.verdict = BLOCKED
        candidate.reasons.append(f"{candidate.ahead} commit(s) not on {candidate.upstream or 'a remote'}")
    if not candidate.detached and not candidate.upstream and candidate.head:
        proc = P.git(candidate.path, "branch", "-r", "--contains", candidate.head,
                     "--format=%(refname:short)")
        remotes = [line.strip() for line in proc.stdout.splitlines() if line.strip()]
        candidate.contained_in = remotes[0] if remotes else ""
        if not remotes:
            candidate.verdict = BLOCKED
            candidate.reasons.append("branch has no upstream and no remote contains HEAD")
    if candidate.mtime and (time.time() - candidate.mtime) < min_idle:
        candidate.verdict = BLOCKED
        candidate.reasons.append(f"modified less than {int(min_idle)}s ago")

    # Every blocked branch above appends a reason; a worktree that reached this
    # point without one is idle, registered, clean and fully pushed.
    if candidate.reasons:
        candidate.verdict = BLOCKED
    else:
        candidate.verdict = SAFE
        candidate.reasons.append("clean, pushed, idle")
    return candidate


def collect(policy: dict, root_override: Path | None = None) -> list[Candidate]:
    if root_override:
        policy = json.loads(json.dumps(policy))
        policy.setdefault("clean", {})["roots"] = [str(root_override)]
    repos, scanned = discover_repos(policy)
    seen: dict[Path, Candidate] = {}
    for common_dir, main in repos.items():
        for entry in P.registered_worktrees(main):
            path = entry["path"]
            candidate = Candidate(
                path=path,
                kind="worktree",
                repo=main,
                main_worktree=main,
                registered=True,
                locked=bool(entry.get("locked")),
                lock_reason=str(entry.get("lock_reason", "")),
            )
            if not path.exists():
                candidate.kind = "stale"
            seen[path] = candidate
    for directory in scanned:
        resolved = directory.resolve()
        if any(c.path.resolve() == resolved for c in seen.values()):
            continue
        seen[resolved] = Candidate(path=resolved, kind="foreign")
    candidates = [classification(c, policy, c.path) for c in seen.values()]
    sizes = batch_sizes([c.path for c in candidates if c.kind == "worktree"])
    for candidate in candidates:
        candidate.size = sizes.get(candidate.path, 0)
    return sorted(candidates, key=lambda c: (str(c.repo or ""), str(c.path)))


def batch_sizes(paths: list[Path]) -> dict[Path, int]:
    """Allocated bytes per worktree, de-duplicated across the whole set.

    Worktrees on this box share hardlinked node_modules, so measuring each one
    separately overstates the reclaimable total by an order of magnitude. One
    `du` invocation with every path as an operand counts each inode once; the
    first path that owns it gets the bytes, later ones get zero, and the sum is
    the number `df` will actually show.
    """
    if not paths:
        return {}
    proc = P.run(["du", "-sx", "--block-size=1", "--"] + [str(p) for p in paths],
                 timeout=1800)
    sizes: dict[Path, int] = {}
    for line in proc.stdout.splitlines():
        size_text, _, path = line.partition("\t")
        if not path:
            continue
        try:
            sizes[Path(path)] = int(size_text)
        except ValueError:
            continue
    return sizes


def cache_inventory() -> list[tuple[str, int, str]]:
    rows = []
    for raw in PROTECTED_DIRS:
        path = expand(raw)
        if path.exists():
            rows.append((raw, P.du_bytes(path), "protected"))
    for raw, note in (
        ("~/.bun/install/cache/links", "shared GVS store"),
        ("~/.cache/.bun/install/cache/links", "legacy GVS store"),
        ("~/.local/share/pnpm/store/v10", "shared pnpm v10 CAS store"),
        ("~/.cache/ms-playwright", "browser binaries"),
        ("~/.npm/_cacache", "npm content cache"),
        ("~/.cache/pnpm", "pnpm metadata cache"),
    ):
        path = expand(raw)
        if path.exists() and not any(row[0] == raw for row in rows):
            rows.append((raw, P.du_bytes(path), note))
    return sorted(rows, key=lambda row: -row[1])


def format_row(candidate: Candidate) -> str:
    state = candidate.branch or ("detached" if candidate.detached else "-")
    extra = f" in:{candidate.contained_in}" if candidate.contained_in else ""
    pr = f"  pr:{candidate.pr}" if candidate.pr else ""
    used = "  IN-USE" if candidate.users else ""
    return (f"{candidate.verdict:<9} {P.human_bytes(candidate.size):>10}  "
            f"{state[:40]:<40}{extra}{pr}{used}  {candidate.path}")


def cmd_scan(args) -> int:
    policy = load(args)
    repos, scanned = discover_repos(policy)
    candidates = collect(policy)
    if args.json:
        print(json.dumps({"repos": {str(k): str(v) for k, v in repos.items()},
                          "scanned": [str(p) for p in scanned],
                          "caches": cache_inventory()}, indent=2))
        return 0
    print(f"repos        {len(repos)}")
    for common, main in repos.items():
        print(f"  {main}  ({common})")
    print(f"worktrees    {len(candidates)}")
    print(f"scanned      {len(scanned)} git directories")
    print()
    print("shared caches and toolchain stores")
    for raw, size, note in cache_inventory():
        print(f"  {P.human_bytes(size):>10}  {raw}  [{note}]")
    return 0

_PR_CACHE: dict | None = None


def pr_index(repos: set[Path]) -> dict[tuple[str, str], str]:
    """Best-effort (repo, branch) -> PR summary, one query per repository.

    Safety does not depend on a PR being merged: a worktree is removable while
    its commits live on a remote. PR state is recorded for the ledger and for
    humans, so an unavailable network is reported, not fatal.
    """
    global _PR_CACHE
    if _PR_CACHE is not None:
        return _PR_CACHE
    _PR_CACHE = {}
    if not P.which("gh"):
        return _PR_CACHE
    for repo in sorted(repos):
        slug = P.remote_slug(repo)
        if not slug:
            continue
        proc = P.run(["gh", "pr", "list", "-R", slug, "--limit", "200",
                      "--state", "all", "--json", "number,headRefName,state"],
                     timeout=25)
        if proc.returncode != 0:
            first = (proc.stderr.strip().splitlines() or ["unknown error"])[0]
            P.eprint(f"{TOOL}: PR status unavailable for {slug} ({first})")
            continue
        try:
            for item in json.loads(proc.stdout):
                _PR_CACHE[(str(repo), item["headRefName"])] = \
                    f"#{item['number']} {item['state']}"
        except (ValueError, KeyError):
            continue
    return _PR_CACHE

def cmd_report(args) -> int:
    policy = load(args)
    candidates = collect(policy, Path(args.root).expanduser() if args.root else None)
    prs = pr_index({c.main_worktree for c in candidates if c.main_worktree})
    for candidate in candidates:
        if candidate.branch and candidate.main_worktree:
            candidate.pr = prs.get((str(candidate.main_worktree), candidate.branch), "")
    if args.json:
        print(json.dumps([candidate.__dict__ | {"path": str(candidate.path),
                                                "size_bytes": candidate.size,
                                                "repo": str(candidate.repo or ""),
                                                "main_worktree": str(candidate.main_worktree or "")}
                          for candidate in candidates], indent=2, default=str))
        return 0
    counts = {SAFE: 0, BLOCKED: 0, PROTECTED: 0}
    total_safe = 0
    print(f"{'verdict':<9} {'size':>10}  {'branch':<42}     path")
    for candidate in candidates:
        counts[candidate.verdict] = counts.get(candidate.verdict, 0) + 1
        if candidate.verdict == SAFE:
            total_safe += candidate.size
        print(format_row(candidate))
        for reason in candidate.reasons:
            print(f"{'':<9} {'':>10}  -> {reason}")
        for name, size in candidate.ignored_large:
            print(f"{'':<9} {'':>10}  -> ignored {name} {P.human_bytes(size)}")
    print()
    print(f"safe {counts.get(SAFE, 0)}  blocked {counts.get(BLOCKED, 0)}  "
          f"protected {counts.get(PROTECTED, 0)}  reclaimable {P.human_bytes(total_safe)}")
    return 0


def plan_action(candidate: Candidate) -> list[str]:
    if candidate.kind == "stale":
        return ["git", "-C", str(candidate.main_worktree), "worktree", "prune", "--verbose"]
    return ["git", "-C", str(candidate.main_worktree), "worktree", "remove", str(candidate.path)]


def select(candidates: list[Candidate], args) -> list[Candidate]:
    if args.only:
        wanted = {Path(item).expanduser().resolve() for item in args.only}
        chosen = [c for c in candidates if c.path.resolve() in wanted]
        missing = wanted - {c.path.resolve() for c in chosen}
        if missing:
            P.eprint(f"{TOOL}: not a scanned candidate: {', '.join(map(str, missing))}")
        candidates = chosen
    if getattr(args, "repo", None):
        repo = Path(args.repo).expanduser().resolve()
        candidates = [c for c in candidates if c.repo and c.repo.resolve() == repo]
    if not args.include_blocked:
        return [c for c in candidates if c.verdict == SAFE]
    return [c for c in candidates if c.verdict in (SAFE, BLOCKED)]


def cmd_dry_run(args) -> int:
    policy = load(args)
    candidates = collect(policy, Path(args.root).expanduser() if args.root else None)
    chosen = select(candidates, args)
    prs = pr_index({c.main_worktree for c in candidates if c.main_worktree})
    for candidate in candidates:
        if candidate.branch and candidate.main_worktree:
            candidate.pr = prs.get((str(candidate.main_worktree), candidate.branch), "")
    if not chosen:
        print("nothing would be removed")
        return 0
    for candidate in chosen:
        where = candidate.branch or "detached"
        if candidate.detached:
            where += f" @ {candidate.head[:12]} in {candidate.contained_in or 'NO REF'}"
        print(f"# {candidate.verdict} {candidate.path} "
              f"({P.human_bytes(candidate.size)}, {where}, pr={candidate.pr or '-'})")
        for reason in candidate.reasons:
            print(f"#   {reason}")
        print("  " + shlex.join(plan_action(candidate)))
    return 0


def append_ledger(record: dict) -> None:
    P.ensure_dirs()
    path = P.STATE_DIR / "worktree-ledger.jsonl"
    with path.open("a", encoding="utf-8") as handle:
        handle.write(json.dumps(record, sort_keys=True) + "\n")


def backup_untracked(candidate: Candidate) -> Path | None:
    if not candidate.untracked:
        return None
    P.ensure_dirs()
    stamp = time.strftime("%Y%m%d-%H%M%S")
    target = P.BACKUP_DIR / f"{stamp}-{candidate.path.name}"
    target.mkdir(parents=True, exist_ok=True)
    for name in candidate.untracked:
        source = candidate.path / name
        if not source.exists() or source.is_dir():
            continue
        destination = target / name
        destination.parent.mkdir(parents=True, exist_ok=True)
        destination.write_bytes(source.read_bytes())
    print(f"backup       {target}")
    return target


def cmd_verify(args) -> int:
    policy = load(args)
    candidates = collect(policy, Path(args.root).expanduser() if args.root else None)
    problems = 0
    repos = {c.main_worktree for c in candidates if c.main_worktree}
    for repo in sorted(repos):
        proc = P.git(repo, "worktree", "list", "--porcelain")
        entries = P.registered_worktrees(repo)
        stale = [e["path"] for e in entries if not e["path"].exists()]
        print(f"{repo}: {len(entries)} registered, {len(stale)} stale")
        if stale:
            problems += len(stale)
            for path in stale:
                print(f"  stale registration: {path}")
        if proc.returncode != 0:
            problems += 1
            print(f"  git worktree list failed: {proc.stderr.strip()}")
    for candidate in candidates:
        if candidate.verdict == SAFE and candidate.kind == "worktree":
            print(f"still present and removable: {candidate.path}")
    disk = P.df_for(P.HOME)
    print(f"root filesystem {disk.get('pcent')}% used, "
          f"{P.human_bytes(disk.get('avail', 0))} available")
    ledger = P.STATE_DIR / "worktree-ledger.jsonl"
    if ledger.exists():
        removals = [json.loads(line) for line in ledger.read_text().splitlines() if line.strip()]
        ok = [r for r in removals if r.get("exit") == 0]
        print(f"ledger: {len(ok)}/{len(removals)} recorded removals succeeded")
    return 0 if problems == 0 else 4


DEFAULT_TMP_PATTERNS = [
    "playwright_chromiumdev_profile-*",
    "*wrangler-config-*",
    "alnilam-*",
    "node-compile-cache",
]


def tmp_live_paths() -> set[str]:
    """Every /tmp path still referenced by a live process (cwd, argv, fd)."""
    live: set[str] = set()
    for entry in os.scandir("/proc"):
        if not entry.name.isdigit():
            continue
        base = Path("/proc") / entry.name
        try:
            target = os.readlink(base / "cwd")
            if target.startswith("/tmp/"):
                live.add(target.removesuffix(" (deleted)"))
        except OSError:
            pass
        try:
            for arg in (base / "cmdline").read_bytes().split(b"\0"):
                text = arg.decode("utf-8", "replace")
                if text.startswith("/tmp/"):
                    live.add(text)
        except OSError:
            pass
        try:
            for fd in os.scandir(base / "fd"):
                try:
                    target = os.readlink(fd.path)
                except OSError:
                    continue
                if target.startswith("/tmp/"):
                    live.add(target.removesuffix(" (deleted)"))
        except OSError:
            pass
    return live


def tmp_rows(policy: dict) -> list[dict]:
    import fnmatch

    cfg = policy.get("clean", {}).get("tmp", {}) or {}
    patterns = cfg.get("patterns", DEFAULT_TMP_PATTERNS)
    root = expand(cfg.get("root", "/tmp"))
    live = tmp_live_paths()
    rows = []
    for entry in sorted(root.iterdir()):
        if entry.name.startswith("."):
            continue
        if not any(fnmatch.fnmatch(entry.name, pattern) for pattern in patterns):
            continue
        live_refs = [path for path in live
                     if path == str(entry) or path.startswith(str(entry) + "/")]
        # A /tmp directory can itself be a registered Git worktree. Deleting it
        # destroys the working copy and leaves a stale admin entry behind, so it
        # is never a temp-file candidate no matter how old it looks.
        is_worktree = entry.is_dir() and (entry / ".git").exists()
        rows.append({
            "path": entry,
            "is_dir": entry.is_dir(),
            "in_use": bool(live_refs) or is_worktree,
            "worktree": is_worktree,
            "age_hours": (time.time() - entry.stat().st_mtime) / 3600,
            "bytes": P.du_bytes(entry) if entry.is_dir() else entry.stat().st_size,
            "files": (sum(len(files) for _, _, files in os.walk(entry))
                      if entry.is_dir() else 1),
        })
    return rows


def cmd_tmp_scan(args) -> int:
    policy = load(args)
    rows = tmp_rows(policy)
    before = P.df_for(Path("/tmp"))
    inodes = P.run(["df", "--output=ipcent", "/tmp"]).stdout.split()[-1]
    print(f"tmpfs {before.get('pcent')}% bytes used, "
          f"{P.human_bytes(before.get('avail', 0))} free, inodes {inodes} used")
    for row in rows:
        if row["worktree"]:
            flag = "WORKTREE"
        else:
            flag = "IN-USE" if row["in_use"] else "stale"
        print(f"  {flag:<9} {P.human_bytes(row['bytes']):>9}  "
              f"{row['age_hours']:6.1f}h  {row['path']}")
    print(f"\n{len(rows)} entries, "
          f"{P.human_bytes(sum(r['bytes'] for r in rows if not r['in_use']))} reclaimable")
    return 0


def cmd_tmp_clean(args) -> int:
    """Fail-closed tmp-clean: requires a valid unconsumed 'tmp-clean' plan, lease lock,
    mountinfo & O_NOFOLLOW/(dev,ino) identity verification, and non-zero exit on error."""
    policy = load(args)
    cfg = policy.get("clean", {}).get("tmp", {}) or {}
    min_age = float(args.min_age_hours if args.min_age_hours is not None
                    else cfg.get("min_age_hours", 24))
    rows = tmp_rows(policy)
    candidates = [row for row in rows if not row["in_use"] and row["age_hours"] >= min_age]
    if args.dry_run:
        plan_targets = []
        for row in candidates:
            p = Path(row["path"])
            try:
                st = os.lstat(p)
            except OSError:
                continue
            plan_targets.append({"path": str(p), "dev": st.st_dev, "ino": st.st_ino, "bytes": row["bytes"]})
        plan_id = f"plan-{CS.uuid.uuid4().hex[:12]}"
        plan = {
            "plan_id": plan_id,
            "plan_type": "tmp-clean",
            "created_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "consumed": False,
            "targets": plan_targets,
        }
        plans_dir = P.STATE_DIR / "plans"
        plans_dir.mkdir(parents=True, exist_ok=True)
        (plans_dir / f"{plan_id}.json").write_text(json.dumps(plan, indent=2), encoding="utf-8")
        print(json.dumps(plan, indent=2))
        return 0

    plan, plan_file = _require_plan_id(args, "tmp-clean", expected_type="tmp-clean")
    with CS.acquire_lease_lock(P.STATE_DIR / "clean.lock"):
        succeeded = []
        failed = []
        for ent in plan.get("targets", []):
            p = Path(ent["path"])
            if not p.exists() and not p.is_symlink():
                continue
            if p.is_symlink() or CS.contains_nested_mount(p) or CS.find_live_processes(p):
                failed.append({"path": str(p), "reason": "SAFETY_GATE_BLOCKED"})
                continue
            try:
                if p.is_dir():
                    CS.verify_dir_identity_nofollow(p, ent["dev"], ent["ino"])
                    CS.shutil.rmtree(p)
                else:
                    st = os.lstat(p)
                    if st.st_dev != ent["dev"] or st.st_ino != ent["ino"]:
                        raise CS.SafetyViolation("TOCTOU_INODE_MISMATCH")
                    os.unlink(p)
                succeeded.append(str(p))
            except (OSError, CS.SafetyViolation) as exc:
                failed.append({"path": str(p), "reason": str(exc)})
        if not failed:
            plan["consumed"] = True
            plan_file.write_text(json.dumps(plan, indent=2), encoding="utf-8")
        CS._append_audit(P.STATE_DIR, {"event": "tmp_clean", "plan_id": plan["plan_id"], "succeeded": succeeded, "failed": failed})
        print(json.dumps({"plan_id": plan["plan_id"], "succeeded": succeeded, "failed": failed}, indent=2))
        if failed and succeeded:
            return 3
        if failed:
            return 2
        return 0


def cmd_prune(args) -> int:
    """Drop stale worktree registrations under lease lock and bound prune plan."""
    policy = load(args)
    repos, _ = discover_repos(policy)
    if args.dry_run:
        stale_by_repo = []
        for common, main in repos.items():
            before = {entry["path"] for entry in P.registered_worktrees(main)}
            stale = sorted(str(path) for path in before if not path.exists())
            if stale:
                stale_by_repo.append({"repo": str(main), "stale": stale})
        plan_id = f"plan-{CS.uuid.uuid4().hex[:12]}"
        plan = {
            "plan_id": plan_id,
            "plan_type": "prune",
            "created_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "consumed": False,
            "repos": stale_by_repo,
        }
        plans_dir = P.STATE_DIR / "plans"
        plans_dir.mkdir(parents=True, exist_ok=True)
        (plans_dir / f"{plan_id}.json").write_text(json.dumps(plan, indent=2), encoding="utf-8")
        print(json.dumps(plan, indent=2))
        return 0

    plan, plan_file = _require_plan_id(args, "prune", expected_type="prune")
    with CS.acquire_lease_lock(P.STATE_DIR / "clean.lock"):
        removed = 0
        failures = 0
        for item in plan.get("repos", []):
            main = Path(item["repo"])
            if not main.is_dir():
                continue
            before = {entry["path"] for entry in P.registered_worktrees(main)}
            proc = P.git(main, "worktree", "prune", "--verbose")
            after = {entry["path"] for entry in P.registered_worktrees(main)}
            dropped = sorted(before - after)
            removed += len(dropped)
            if proc.returncode != 0:
                failures += 1
            CS._append_audit(P.STATE_DIR, {
                "event": "prune",
                "plan_id": plan["plan_id"],
                "repo": str(main),
                "dropped": [str(p) for p in dropped],
                "exit": proc.returncode,
            })
        if failures == 0:
            plan["consumed"] = True
            plan_file.write_text(json.dumps(plan, indent=2), encoding="utf-8")
            print(f"{removed} stale registration(s) pruned")
            return 0
        P.eprint(f"{TOOL}: prune encountered {failures} git error(s); plan not consumed")
        return 3


def load(args) -> dict:
    return P.load_config(Path(args.config).expanduser() if args.config else None)


def _require_plan_id(args, subcommand: str, expected_type: str = "worktree") -> tuple[dict, Path]:
    plan_id = getattr(args, "plan_id", None)
    if not plan_id:
        raise P.PolicyError(
            f"fail-closed: '{subcommand}' requires --plan-id generated from an unmutated dry-run/plan"
        )
    if not CS.validate_plan_id_format(plan_id):
        raise P.PolicyError(f"fail-closed: malformed --plan-id '{plan_id}'")
    plan_file = P.STATE_DIR / "plans" / f"{plan_id}.json"
    if not plan_file.is_file():
        raise P.PolicyError(f"fail-closed: invalid or expired --plan-id '{plan_id}'")
    try:
        plan = json.loads(plan_file.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise P.PolicyError(f"fail-closed: unreadable plan '{plan_id}': {exc}") from exc
    if plan.get("plan_type", "worktree") != expected_type:
        raise P.PolicyError(
            f"fail-closed: plan '{plan_id}' has type '{plan.get('plan_type')}', expected '{expected_type}'"
        )
    if plan.get("consumed") and subcommand in ("tmp-clean", "prune"):
        raise P.PolicyError(f"fail-closed: plan '{plan_id}' already consumed")
    return plan, plan_file


def cmd_finalize(args) -> int:
    if getattr(args, "dry_run", False):
        print(json.dumps({"command": "finalize", "dry_run": True, "issue": getattr(args, "issue", None)}, indent=2))
        return 0
    _require_plan_id(args, "finalize", expected_type="worktree")
    res = CS.execute_safe_plan(
        P.STATE_DIR,
        plan_id=args.plan_id,
        issue_id=getattr(args, "issue", None),
        check_remote_online=True,
        expected_plan_type="worktree",
    )
    print(json.dumps(res, indent=2))
    return int(res.get("exit_code", 2))


def cmd_plan_target(args) -> int:
    cfg = load(args)
    clean_cfg = cfg.get("clean", {}) or {}
    roots = [Path(r) for r in (clean_cfg.get("roots", []) + clean_cfg.get("agent_worktree_roots", []))]
    ignored_warn = int(clean_cfg.get("ignored_artifact_warn_bytes", 52428800))
    min_idle = int(clean_cfg.get("min_idle_seconds", 600))
    targets = [{"path": p} for p in args.targets]
    plan = CS.create_execution_plan(
        P.STATE_DIR,
        targets=targets,
        allowed_roots=roots,
        repo_filter=Path(args.repo) if args.repo else None,
        issue_id=args.issue,
        check_remote_online=True,
        ignored_warn_bytes=ignored_warn,
        min_idle_seconds=min_idle,
        auto_delete=args.auto_delete,
        maintenance_window=args.maintenance_window,
        daemon_stopped=args.daemon_stopped,
        plan_type="worktree",
    )
    print(json.dumps(plan, indent=2))
    return 0


def cmd_safe_apply(args) -> int:
    if getattr(args, "dry_run", False):
        print(json.dumps({"command": "apply", "dry_run": True, "note": "use `devbox-clean plan <targets...>` to emit a signed --plan-id"}, indent=2))
        return 0
    _require_plan_id(args, "apply", expected_type="worktree")
    only = [Path(p) for p in args.only] if getattr(args, "only", None) else None
    repo_f = Path(args.repo) if getattr(args, "repo", None) else None
    res = CS.execute_safe_plan(
        P.STATE_DIR,
        plan_id=args.plan_id,
        only_paths=only,
        repo_filter=repo_f,
        issue_id=getattr(args, "issue", None),
        check_remote_online=True,
        expected_plan_type="worktree",
    )
    print(json.dumps(res, indent=2))
    return int(res.get("exit_code", 2))


def cmd_archive(args) -> int:
    src = Path(args.source).expanduser().resolve()
    dest = Path(args.dest).expanduser().resolve()
    excludes = set(args.exclude or ["node_modules", ".next", ".turbo", ".astro", "dist"])
    res = CS.create_and_verify_private_archive(src, dest, exclude_dirs=excludes)
    print(json.dumps(res, indent=2))
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog=TOOL)
    parser.add_argument("--config", help="policy file (default ~/.config/devbox-env/config.toml)")
    sub = parser.add_subparsers(dest="command", required=True)

    scan = sub.add_parser("scan")
    scan.add_argument("--json", action="store_true")
    scan.set_defaults(func=cmd_scan)

    report = sub.add_parser("report")
    report.add_argument("--root")
    report.add_argument("--json", action="store_true")
    report.set_defaults(func=cmd_report)

    dry = sub.add_parser("dry-run")
    dry.add_argument("--root")
    dry.add_argument("--only", nargs="*")
    dry.add_argument("--repo", help="restrict to worktrees of this main repo")
    dry.add_argument("--include-blocked", action="store_true")
    dry.set_defaults(func=cmd_dry_run)

    apply = sub.add_parser("apply")
    apply.add_argument("--only", nargs="*")
    apply.add_argument("--repo", help="restrict to worktrees of this main repo")
    apply.add_argument("--issue", help="optional issue id for idempotent ledger")
    apply.add_argument("--dry-run", action="store_true")
    apply.add_argument("--plan-id", help="required execution plan token")
    apply.set_defaults(func=cmd_safe_apply)

    plan_cmd = sub.add_parser("plan", help="evaluate targets against D3/D4 gates and emit signed plan_id")
    plan_cmd.add_argument("targets", nargs="+")
    plan_cmd.add_argument("--main-repo", help="deprecated/ignored: derived authoritatively from git")
    plan_cmd.add_argument("--repo", help="restrict to worktrees of this main repo")
    plan_cmd.add_argument("--issue", help="associated issue id")
    plan_cmd.add_argument("--auto-delete", action="store_true")
    plan_cmd.add_argument("--maintenance-window", action="store_true")
    plan_cmd.add_argument("--daemon-stopped", action="store_true")
    plan_cmd.set_defaults(func=cmd_plan_target)

    archive = sub.add_parser("archive", help="create private tar.gz archive + SHA-256 manifest + restore verify")
    archive.add_argument("source", help="directory to archive")
    archive.add_argument("--dest", required=True, help="archive output directory")
    archive.add_argument("--exclude", nargs="*", help="directory names to exclude")
    archive.set_defaults(func=cmd_archive)

    verify = sub.add_parser("verify")
    verify.add_argument("--root")
    verify.set_defaults(func=cmd_verify)

    tmp_scan = sub.add_parser("tmp-scan", help="stale tmpfs entries (never root disk)")
    tmp_scan.set_defaults(func=cmd_tmp_scan)

    prune = sub.add_parser("prune", help="drop stale worktree registrations (metadata only)")
    prune.add_argument("--dry-run", action="store_true")
    prune.add_argument("--plan-id", help="required prune plan token")
    prune.set_defaults(func=cmd_prune)

    tmp_clean = sub.add_parser("tmp-clean", help="remove unused stale tmpfs entries")
    tmp_clean.add_argument("--dry-run", action="store_true")
    tmp_clean.add_argument("--min-age-hours", type=float)
    tmp_clean.add_argument("--plan-id", help="required tmp-clean plan token")
    tmp_clean.set_defaults(func=cmd_tmp_clean)

    finalize = sub.add_parser("finalize", help="finalize idle worktree with full D3/D4 gate")
    finalize.add_argument("--issue", help="issue identifier")
    finalize.add_argument("--dry-run", action="store_true")
    finalize.add_argument("--plan-id", help="required execution plan token")
    finalize.set_defaults(func=cmd_finalize)
    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)
    try:
        return args.func(args)
    except P.PolicyError as error:
        P.eprint(f"{TOOL}: {error}")
        return 2
    except KeyboardInterrupt:
        return 130


if __name__ == "__main__":
    sys.exit(main())
