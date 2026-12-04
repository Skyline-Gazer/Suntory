"""Complete D3/D4/F1 Fail-Closed Cleanup Safety Engine (T-CLN-01..18 + Reviewer P0 Fixes)."""
from __future__ import annotations

import contextlib
import fcntl
import hashlib
import json
import os
import re
import shutil
import subprocess
import tarfile
import tempfile
import time
import uuid
from pathlib import Path
from typing import Callable

PLAN_ID_RE = re.compile(r"^plan-[0-9a-f]{12}$")

SENSITIVE_EXACT = {".env", ".npmrc", ".pypirc", ".netrc", ".git-credentials"}
SENSITIVE_PREFIXES = (".env.",)
SENSITIVE_SUBSTRINGS = ("id_rsa", "id_ed25519", "credentials", ".p12", ".keystore", ".jks")
ENV_TEMPLATES = {
    ".env.example",
    ".env.sample",
    ".env.template",
    ".env.dist",
    ".env.test.example",
    ".env.local.example",
}

DEFAULT_PROTECTED_DIRS = [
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
    "~/.multica",
]

# Explicit narrow exemption strictly for secondary worktree children under antigravity-cli/worktrees/*
ANTIGRAVITY_WORKTREES_SUBROOT = "~/.gemini/antigravity-cli/worktrees"


class SafetyViolation(RuntimeError):
    """Raised when a fail-closed safety invariant is violated."""


def validate_plan_id_format(plan_id: str | None) -> bool:
    return bool(plan_id and PLAN_ID_RE.fullmatch(plan_id))


def parse_mountinfo(raw: str) -> list[dict]:
    entries = []
    for line in raw.splitlines():
        if " - " not in line:
            continue
        left, right = line.split(" - ", 1)
        lparts = left.split(" ")
        rparts = right.split(" ")
        if len(lparts) >= 5 and len(rparts) >= 1:
            entries.append({
                "dev": lparts[2],
                "root": lparts[3],
                "mount_point": lparts[4].replace("\\040", " "),
                "fstype": rparts[0],
            })
    return entries


def live_mountinfo() -> list[dict] | None:
    override = os.environ.get("DEVBOX_TEST_MOUNTINFO")
    if override:
        try:
            return parse_mountinfo(Path(override).read_text(encoding="utf-8", errors="replace"))
        except OSError:
            return None
    try:
        return parse_mountinfo(Path("/proc/self/mountinfo").read_text(encoding="utf-8", errors="replace"))
    except OSError:
        return None


def contains_nested_mount(target_dir: Path, mounts: list[dict] | None = None) -> bool:
    """Detect any mount point (including same-device bind mounts) at or inside target_dir.
    Fail-closed: returns True if mountinfo cannot be read."""
    if mounts is None:
        mounts = live_mountinfo()
    if not mounts:
        return True
    t_str = os.path.normpath(str(target_dir))
    prefix = t_str.rstrip("/") + "/"
    for m in mounts:
        mp = os.path.normpath(m["mount_point"])
        if mp == t_str or mp.startswith(prefix):
            return True
    return False


def check_cross_device(target_dir: Path, expected_parent_dev: int) -> bool:
    """Return True if target_dir or any child crosses filesystem device boundary."""
    try:
        st = os.lstat(target_dir)
    except OSError:
        return True
    if st.st_dev != expected_parent_dev:
        return True
    for dirpath, dirnames, filenames in os.walk(target_dir, followlinks=False):
        for name in dirnames:
            try:
                if os.lstat(Path(dirpath) / name).st_dev != expected_parent_dev:
                    return True
            except OSError:
                return True
    return False


def is_protected_path(target: Path, extra_protected: list[Path] | None = None) -> bool:
    """Return True if target is inside or an ancestor of any protected cache/config dir.
    Explicitly allows children strictly inside ~/.gemini/antigravity-cli/worktrees/<child>
    while continuing to protect ~/.gemini/antigravity-cli and all sibling dirs (bin, brain, config)."""
    protected = [Path(p).expanduser().resolve() for p in DEFAULT_PROTECTED_DIRS]
    if extra_protected:
        protected.extend(p.expanduser().resolve() for p in extra_protected)
    try:
        t_res = target.expanduser().resolve()
    except OSError:
        return True
    t_s = str(t_res)

    ag_wt_root = str(Path(ANTIGRAVITY_WORKTREES_SUBROOT).expanduser().resolve())
    ag_root = str(Path("~/.gemini/antigravity-cli").expanduser().resolve())
    in_ag_worktrees_child = t_s.startswith(ag_wt_root.rstrip("/") + "/") and t_s != ag_wt_root

    for prot in protected:
        p_s = str(prot)
        if p_s == ag_root and in_ag_worktrees_child:
            continue
        if t_s == p_s or t_s.startswith(p_s.rstrip("/") + "/") or p_s.startswith(t_s.rstrip("/") + "/"):
            return True
    return False


def validate_path_scope(
    raw_target: str | Path,
    allowed_roots: list[Path],
    extra_protected: list[Path] | None = None,
) -> dict:
    """Enforce T-CLN-02 (illegal path), T-CLN-03 (symlink/traversal), T-CLN-18 (protected cache)."""
    s_raw = str(raw_target).strip()
    if not s_raw or s_raw in ("/", ".", "..", "~"):
        return {"allowed": False, "reason": "ILLEGAL_PATH"}
    parts = Path(s_raw).parts
    if ".." in parts:
        return {"allowed": False, "reason": "PATH_TRAVERSAL_FORBIDDEN"}

    p = Path(s_raw).expanduser()
    if p.is_symlink():
        return {"allowed": False, "reason": "SYMLINK_TARGET_FORBIDDEN"}
    try:
        resolved = p.resolve(strict=False)
    except OSError:
        return {"allowed": False, "reason": "UNRESOLVABLE_PATH"}
    if str(resolved) in ("/", str(Path.home().resolve())):
        return {"allowed": False, "reason": "ILLEGAL_ROOT_OR_HOME"}

    if is_protected_path(resolved, extra_protected=extra_protected):
        return {"allowed": False, "reason": "PROTECTED_CACHE_OR_CONFIG"}

    norm_roots = [r.expanduser().resolve() for r in allowed_roots]
    in_root = None
    for r in norm_roots:
        r_s = str(r).rstrip("/") + "/"
        if str(resolved).startswith(r_s) and resolved != r:
            in_root = r
            break
    if in_root is None:
        return {"allowed": False, "reason": "OUTSIDE_ALLOWLIST"}

    if os.path.normpath(str(p)) != str(resolved):
        return {"allowed": False, "reason": "SYMLINK_ESCAPE_DETECTED"}

    return {"allowed": True, "reason": "OK", "resolved": resolved, "matched_root": in_root}


def verify_dir_identity_nofollow(target_dir: Path, expected_dev: int, expected_ino: int) -> None:
    """Open directory with O_NOFOLLOW | O_DIRECTORY and verify (st_dev, st_ino) against TOCTOU swap."""
    flags = os.O_RDONLY | os.O_DIRECTORY | getattr(os, "O_NOFOLLOW", 0)
    try:
        fd = os.open(str(target_dir), flags)
    except OSError as exc:
        raise SafetyViolation(f"O_NOFOLLOW open failed for {target_dir}: {exc}") from exc
    try:
        st = os.fstat(fd)
        if st.st_dev != expected_dev or st.st_ino != expected_ino:
            raise SafetyViolation(
                f"TOCTOU directory replacement detected on {target_dir}: "
                f"expected ({expected_dev},{expected_ino}), got ({st.st_dev},{st.st_ino})"
            )
    finally:
        os.close(fd)


def _git(repo: Path, *args: str, timeout: float = 15.0) -> subprocess.CompletedProcess:
    return subprocess.run(
        ["git", "-C", str(repo), *args],
        capture_output=True,
        text=True,
        timeout=timeout,
    )


def resolve_worktree_main_repo(wt_path: Path) -> Path | None:
    """Authoritatively derive the main repository root from Git metadata (never trust caller CLI flag)."""
    p = _git(wt_path, "rev-parse", "--git-common-dir")
    if p.returncode != 0 or not p.stdout.strip():
        return None
    common = Path(p.stdout.strip())
    if not common.is_absolute():
        common = (wt_path / common).resolve()
    else:
        common = common.resolve()
    if common.name == ".git":
        return common.parent
    return common


def check_registered_secondary_worktree(wt_path: Path) -> dict:
    """Ensure target is a registered, unlocked secondary Git worktree (NEVER a main repo)."""
    dot_git = wt_path / ".git"
    if not dot_git.exists():
        return {"ok": False, "reason": "NOT_A_GIT_WORKTREE", "main_repo": None}
    if dot_git.is_dir():
        return {"ok": False, "reason": "MAIN_GIT_REPOSITORY_FORBIDDEN", "main_repo": wt_path.resolve()}

    main_repo = resolve_worktree_main_repo(wt_path)
    if main_repo is None:
        return {"ok": False, "reason": "UNRESOLVABLE_MAIN_REPO", "main_repo": None}
    if main_repo.resolve() == wt_path.resolve():
        return {"ok": False, "reason": "MAIN_GIT_REPOSITORY_FORBIDDEN", "main_repo": main_repo}

    wl = _git(main_repo, "worktree", "list", "--porcelain")
    if wl.returncode != 0:
        return {"ok": False, "reason": "GIT_WORKTREE_LIST_FAILED", "main_repo": main_repo}

    entries: list[dict] = []
    cur: dict | None = None
    for line in wl.stdout.splitlines():
        if line.startswith("worktree "):
            if cur is not None:
                entries.append(cur)
            cur = {"path": Path(line[9:].strip()).resolve(), "locked": False}
        elif line.startswith("locked") and cur is not None:
            cur["locked"] = True
    if cur is not None:
        entries.append(cur)

    t_res = wt_path.resolve()
    for idx, ent in enumerate(entries):
        if ent["path"] == t_res:
            if idx == 0:
                return {"ok": False, "reason": "MAIN_GIT_REPOSITORY_FORBIDDEN", "main_repo": main_repo}
            if ent["locked"]:
                return {"ok": False, "reason": "WORKTREE_LOCKED", "main_repo": main_repo}
            return {"ok": True, "reason": "OK", "main_repo": main_repo}

    return {"ok": False, "reason": "UNREGISTERED_WORKTREE", "main_repo": main_repo}


def _is_sensitive_name(rel_path: str) -> bool:
    base = os.path.basename(rel_path.rstrip("/")).lower()
    if not base:
        return False
    if base in ENV_TEMPLATES or base.endswith((".example", ".sample", ".template")):
        return False
    if base in SENSITIVE_EXACT or base.startswith(SENSITIVE_PREFIXES):
        return True
    return any(sub in base for sub in SENSITIVE_SUBSTRINGS)


def _scan_ignored_path(wt_path: Path, rel: str, ignored_warn_bytes: int, reasons: list[str]) -> None:
    fp = wt_path / rel.rstrip("/")
    if fp.is_symlink():
        if _is_sensitive_name(rel):
            reasons.append("SENSITIVE_OR_IGNORED_FILE")
        return
    if fp.is_file():
        if _is_sensitive_name(rel):
            reasons.append("SENSITIVE_OR_IGNORED_FILE")
        try:
            if fp.stat().st_size >= ignored_warn_bytes:
                reasons.append("LARGE_IGNORED_ARTIFACT")
        except OSError:
            pass
    elif fp.is_dir():
        for dp, dns, fns in os.walk(fp, followlinks=False):
            dns[:] = [d for d in dns if d != "node_modules"]
            for fn in fns:
                child = Path(dp) / fn
                if _is_sensitive_name(fn):
                    reasons.append("SENSITIVE_OR_IGNORED_FILE")
                try:
                    if child.is_file() and not child.is_symlink() and child.stat().st_size >= ignored_warn_bytes:
                        reasons.append("LARGE_IGNORED_ARTIFACT")
                except OSError:
                    pass


def check_git_safety(
    wt_path: Path,
    check_remote_online: bool = True,
    ignored_warn_bytes: int = 52428800,
) -> dict:
    """Full D4/T-CLN-05/07 Git safety gate: secondary worktree check, status, deep ignored-dir scan,
    stash, nested .git, submodules, online ls-remote ancestry, and unique local commits."""
    reasons: list[str] = []
    wt_check = check_registered_secondary_worktree(wt_path)
    if not wt_check["ok"]:
        return {
            "safe": False,
            "reasons": [wt_check["reason"]],
            "head_sha": "",
            "main_repo": str(wt_check["main_repo"]) if wt_check["main_repo"] else "",
        }

    st = _git(wt_path, "status", "--porcelain=v1", "-uall")
    if st.returncode != 0:
        reasons.append("GIT_STATUS_FAILED")
    elif st.stdout.strip():
        reasons.append("DIRTY_OR_UNTRACKED")

    ign = _git(wt_path, "status", "--porcelain=v1", "--ignored=matching", "-uall")
    if ign.returncode == 0:
        for line in ign.stdout.splitlines():
            if line.startswith(("!! ", "?? ")):
                rel = line[3:].strip()
                _scan_ignored_path(wt_path, rel, ignored_warn_bytes, reasons)

    stash = _git(wt_path, "stash", "list")
    if stash.returncode == 0 and stash.stdout.strip():
        reasons.append("GIT_STASH_PRESENT")

    if (wt_path / ".gitmodules").exists():
        reasons.append("SUBMODULE_PRESENT")

    for dirpath, dirnames, filenames in os.walk(wt_path, followlinks=False):
        p = Path(dirpath)
        dirnames[:] = [d for d in dirnames if d != "node_modules"]
        if p == wt_path:
            dirnames[:] = [d for d in dirnames if d != ".git"]
            continue
        if ".git" in dirnames or ".git" in filenames:
            reasons.append("NESTED_GIT_REPO")
            break

    head_p = _git(wt_path, "rev-parse", "HEAD")
    head_sha = head_p.stdout.strip() if head_p.returncode == 0 else ""
    if not head_sha:
        reasons.append("UNRESOLVED_HEAD")
    elif check_remote_online:
        ls_p = _git(wt_path, "ls-remote", "origin", timeout=20.0)
        if ls_p.returncode != 0:
            reasons.append("REMOTE_LS_REMOTE_FAILED")
        else:
            remote_shas = set()
            for line in ls_p.stdout.splitlines():
                parts = line.split("\t", 1)
                if parts and len(parts[0]) >= 40:
                    remote_shas.add(parts[0].strip())
            matched = head_sha in remote_shas
            if not matched:
                for rsha in remote_shas:
                    anc = _git(wt_path, "merge-base", "--is-ancestor", head_sha, rsha)
                    if anc.returncode == 0:
                        matched = True
                        break
            if not matched:
                reasons.append("UNPUSHED_OR_UNREACHABLE_HEAD")

    uniq = _git(wt_path, "rev-list", "HEAD", "--not", "--remotes")
    if uniq.returncode == 0 and uniq.stdout.strip():
        reasons.append("UNIQUE_LOCAL_GIT_OBJECTS")

    return {
        "safe": len(reasons) == 0,
        "reasons": sorted(set(reasons)),
        "head_sha": head_sha,
        "main_repo": str(wt_check["main_repo"]),
    }


def find_live_processes(target_dir: Path) -> list[dict]:
    """Scan /proc/<pid>/cwd and /proc/<pid>/fd/* for any process using target_dir (T-CLN-06)."""
    hits: list[dict] = []
    t_str = str(target_dir.resolve())
    prefix = t_str.rstrip("/") + "/"
    my_pid = os.getpid()
    proc_root = Path("/proc")
    if not proc_root.is_dir():
        return hits
    for entry in proc_root.iterdir():
        if not entry.name.isdigit():
            continue
        pid = int(entry.name)
        if pid == my_pid:
            continue
        matched_via = None
        try:
            cwd = os.readlink(entry / "cwd")
            if cwd == t_str or cwd.startswith(prefix):
                matched_via = f"cwd:{cwd}"
        except OSError:
            pass
        if matched_via is None:
            fd_dir = entry / "fd"
            try:
                for fd_entry in fd_dir.iterdir():
                    try:
                        link = os.readlink(fd_entry)
                        if link == t_str or link.startswith(prefix):
                            matched_via = f"fd:{link}"
                            break
                    except OSError:
                        continue
            except OSError:
                pass
        if matched_via:
            hits.append({"pid": pid, "via": matched_via})
    return hits


def _is_in_multica_roots(target_dir: Path, multica_managed_roots: list[Path] | None = None) -> bool:
    roots = multica_managed_roots or [Path.home() / "multica_workspaces"]
    t_resolved = target_dir.resolve()
    return any(
        t_resolved == r.resolve() or str(t_resolved).startswith(str(r.resolve()).rstrip("/") + "/")
        for r in roots
    )


def is_multica_daemon_stopped(multica_bin: str | None = None) -> bool:
    """Verify whether Multica daemon is actually stopped (never blindly trust CLI flag)."""
    pid_file = Path.home() / ".multica" / "daemon.pid"
    if pid_file.is_file():
        try:
            pid = int(pid_file.read_text(encoding="utf-8").strip())
            if pid > 0 and Path(f"/proc/{pid}").exists():
                return False
        except (OSError, ValueError):
            return False
    cli = multica_bin or os.environ.get("DEVBOX_MULTICA_BIN") or shutil.which("multica")
    if cli:
        try:
            proc = subprocess.run([cli, "daemon", "status"], capture_output=True, text=True, timeout=5.0)
            if proc.returncode == 0 and "running" in proc.stdout.lower():
                return False
        except (OSError, subprocess.TimeoutExpired):
            return False
    return True


def check_multica_state(
    target_dir: Path,
    multica_bin: str | None = None,
    timeout: float = 15.0,
    multica_managed_roots: list[Path] | None = None,
) -> dict:
    """Query Multica active/queued runs fail-closed (T-CLN-06, T-CLN-08).
    For targets under multica_managed_roots, auto-discovers multica and inspects real disk-usage JSON;
    fails closed if CLI fails or task status is non-terminal/unknown."""
    in_multica = _is_in_multica_roots(target_dir, multica_managed_roots)
    explicit_cli = multica_bin or os.environ.get("DEVBOX_MULTICA_BIN")
    if not explicit_cli and not in_multica:
        return {"ok": True, "active": False, "reason": "NOT_MULTICA_MANAGED"}

    cli = explicit_cli or shutil.which("multica")
    if not cli:
        return {"ok": False, "active": True, "reason": "MULTICA_STATE_UNKNOWN: cli not found"}

    # If explicit test stub is configured, support its daemon status output
    if explicit_cli:
        try:
            proc = subprocess.run([cli, "daemon", "status"], capture_output=True, text=True, timeout=timeout)
        except (OSError, subprocess.TimeoutExpired) as exc:
            return {"ok": False, "active": True, "reason": f"MULTICA_STATE_UNKNOWN: {exc}"}
        if proc.returncode != 0:
            return {"ok": False, "active": True, "reason": f"MULTICA_STATE_UNKNOWN: exit {proc.returncode}"}
        out = proc.stdout.strip()
        if target_dir.name in out and ("running" in out.lower() or "queued" in out.lower()):
            return {"ok": True, "active": True, "reason": "BLOCKED_ACTIVE_RUN"}
        return {"ok": True, "active": False, "reason": "OK"}

    # Real Multica 0.14.1: query `daemon disk-usage --output json` for per-task parent_status
    try:
        du_p = subprocess.run(
            [cli, "daemon", "disk-usage", "--output", "json"],
            capture_output=True,
            text=True,
            timeout=timeout,
        )
    except (OSError, subprocess.TimeoutExpired) as exc:
        return {"ok": False, "active": True, "reason": f"MULTICA_STATE_UNKNOWN: {exc}"}
    if du_p.returncode != 0:
        return {"ok": False, "active": True, "reason": f"MULTICA_STATE_UNKNOWN: exit {du_p.returncode}"}
    try:
        payload = json.loads(du_p.stdout)
    except json.JSONDecodeError:
        return {"ok": False, "active": True, "reason": "MULTICA_STATE_UNKNOWN: invalid json"}

    t_res = str(target_dir.resolve())
    for task in payload.get("tasks") or []:
        tp = os.path.normpath(str(task.get("path", "")))
        if t_res == tp or t_res.startswith(tp.rstrip("/") + "/"):
            pstat = str(task.get("parent_status", "")).lower()
            if pstat in ("done", "cancelled", "canceled"):
                return {"ok": True, "active": False, "reason": f"TERMINAL_STATUS:{pstat}"}
            return {"ok": True, "active": True, "reason": f"BLOCKED_ACTIVE_RUN:{pstat or 'unknown'}"}
    return {"ok": True, "active": False, "reason": "OK"}


def _proc_starttime(pid: int) -> str | None:
    try:
        raw = Path(f"/proc/{pid}/stat").read_text(encoding="utf-8", errors="replace")
        rparen = raw.rfind(")")
        if rparen == -1:
            return None
        fields = raw[rparen + 2:].split()
        return fields[19] if len(fields) > 19 else None
    except OSError:
        return None


@contextlib.contextmanager
def acquire_lease_lock(lock_path: Path, timeout_sec: float = 0.5):
    """Persistent flock + PID/starttime lease lock with dead-PID stale recovery (T-CLN-09, T-CLN-12)."""
    lock_path.parent.mkdir(parents=True, exist_ok=True)
    recovered_stale = False
    if lock_path.is_file():
        try:
            meta = json.loads(lock_path.read_text(encoding="utf-8") or "{}")
            old_pid = int(meta.get("pid", 0))
            old_start = meta.get("starttime")
            cur_start = _proc_starttime(old_pid) if old_pid > 0 else None
            if old_pid > 0 and (cur_start is None or (old_start and cur_start != old_start)):
                recovered_stale = True
        except (OSError, ValueError, json.JSONDecodeError):
            pass

    fd = os.open(str(lock_path), os.O_CREAT | os.O_RDWR, 0o644)
    deadline = time.monotonic() + timeout_sec
    acquired = False
    try:
        while True:
            try:
                fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
                acquired = True
                break
            except BlockingIOError:
                if time.monotonic() >= deadline:
                    raise SafetyViolation(f"LOCK_BUSY: {lock_path}")
                time.sleep(0.05)
        lease = {
            "pid": os.getpid(),
            "starttime": _proc_starttime(os.getpid()),
            "acquired_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
            "recovered_stale": recovered_stale,
        }
        os.ftruncate(fd, 0)
        os.lseek(fd, 0, os.SEEK_SET)
        os.write(fd, json.dumps(lease).encode("utf-8"))
        os.fsync(fd)
        yield lease
    finally:
        if acquired:
            try:
                os.ftruncate(fd, 0)
                fcntl.flock(fd, fcntl.LOCK_UN)
            except OSError:
                pass
        os.close(fd)


def _sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def create_and_verify_private_archive(
    src_dir: Path,
    archive_dir: Path,
    exclude_dirs: set[str] | None = None,
) -> dict:
    """Create private tar.gz archive + SHA-256 manifest, then perform real restore verification."""
    excludes = exclude_dirs or set()
    archive_dir.mkdir(parents=True, exist_ok=True)
    ts = time.strftime("%Y%m%dT%H%M%SZ", time.gmtime())
    archive_path = archive_dir / f"{src_dir.name}-{ts}.tar.gz"
    manifest_path = archive_dir / f"{src_dir.name}-{ts}.manifest.json"

    file_hashes: dict[str, str] = {}
    with tarfile.open(archive_path, "w:gz") as tf:
        for dirpath, dirnames, filenames in os.walk(src_dir, followlinks=False):
            dirnames[:] = sorted(d for d in dirnames if d not in excludes)
            for fn in sorted(filenames):
                full = Path(dirpath) / fn
                if full.is_symlink() or not full.is_file():
                    continue
                rel = full.relative_to(src_dir).as_posix()
                file_hashes[rel] = _sha256_file(full)
                tf.add(full, arcname=rel, recursive=False)

    manifest = {
        "source": str(src_dir),
        "archive": str(archive_path),
        "archive_sha256": _sha256_file(archive_path),
        "excluded_dirs": sorted(excludes),
        "files": file_hashes,
    }
    manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    restored_files: list[str] = []
    with tempfile.TemporaryDirectory(dir=archive_dir, prefix="restore_verify_") as vdir:
        vroot = Path(vdir)
        with tarfile.open(archive_path, "r:gz") as tf:
            tf.extractall(vroot, filter="data")
        for rel, expected_sha in file_hashes.items():
            restored = vroot / rel
            if not restored.is_file() or _sha256_file(restored) != expected_sha:
                raise SafetyViolation(f"Archive restore verification failed for {rel}")
            restored_files.append(rel)

    return {
        "verified": True,
        "archive_path": str(archive_path),
        "manifest_path": str(manifest_path),
        "restored_files": sorted(restored_files),
    }


def check_multica_interlock(
    target_dir: Path,
    multica_managed_roots: list[Path] | None = None,
    auto_delete: bool = True,
    maintenance_window: bool = False,
    daemon_stopped: bool = False,
    verify_live_daemon: bool = True,
) -> dict:
    """D3/F5 Interlock: refuse automatic whole-dir deletion on live Multica-managed dirs without proven mutex.
    Only permit batch reclamation inside an explicit maintenance window where Multica Daemon is VERIFIED stopped."""
    if not _is_in_multica_roots(target_dir, multica_managed_roots):
        return {"allowed": True, "reason": "OK"}
    if maintenance_window and daemon_stopped and not auto_delete:
        if verify_live_daemon and not is_multica_daemon_stopped():
            return {
                "allowed": False,
                "reason": "MULTICA_DAEMON_STILL_RUNNING: maintenance window refused while daemon is active",
            }
        return {"allowed": True, "reason": "MAINTENANCE_WINDOW_DAEMON_STOPPED"}
    return {
        "allowed": False,
        "reason": "MULTICA_NATIVE_GC_MUTEX_UNPROVEN: automatic whole-dir deletion forbidden on live Multica-managed dirs",
    }


def _append_audit(state_dir: Path, record: dict) -> None:
    state_dir.mkdir(parents=True, exist_ok=True)
    with (state_dir / "audit-trail.jsonl").open("a", encoding="utf-8") as f:
        f.write(json.dumps(record, ensure_ascii=False) + "\n")


def _load_ledger(state_dir: Path) -> dict:
    p = state_dir / "cleaned_ledger.json"
    if p.is_file():
        try:
            return json.loads(p.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            return {"issues": {}, "paths": {}}
    return {"issues": {}, "paths": {}}


def _save_ledger(state_dir: Path, ledger: dict) -> None:
    state_dir.mkdir(parents=True, exist_ok=True)
    tmp = state_dir / "cleaned_ledger.json.tmp"
    tmp.write_text(json.dumps(ledger, indent=2), encoding="utf-8")
    os.replace(tmp, state_dir / "cleaned_ledger.json")


def create_execution_plan(
    state_dir: Path,
    targets: list[dict],
    allowed_roots: list[Path],
    repo_filter: Path | None = None,
    issue_id: str | None = None,
    extra_protected: list[Path] | None = None,
    check_remote_online: bool = True,
    ignored_warn_bytes: int = 52428800,
    min_idle_seconds: int = 0,
    multica_managed_roots: list[Path] | None = None,
    auto_delete: bool = False,
    maintenance_window: bool = False,
    daemon_stopped: bool = False,
    plan_type: str = "worktree",
) -> dict:
    """Evaluate every candidate target against all D3/D4/T-CLN gates and persist a signed plan_id."""
    evaluated = []
    safe_entries = []
    now = time.time()

    for item in targets:
        raw_p = item["path"]
        scope = validate_path_scope(raw_p, allowed_roots, extra_protected=extra_protected)
        if not scope["allowed"]:
            evaluated.append({"path": str(raw_p), "verdict": "BLOCKED", "reasons": [scope["reason"]]})
            continue

        resolved: Path = scope["resolved"]
        matched_root: Path = scope["matched_root"]
        reasons: list[str] = []
        gg = {"safe": False, "reasons": [], "head_sha": "", "main_repo": ""}
        root_dev = -1

        if not resolved.exists():
            reasons.append("TARGET_MISSING")
        else:
            try:
                st_cur = os.lstat(resolved)
                if min_idle_seconds > 0 and (now - st_cur.st_mtime) < min_idle_seconds:
                    reasons.append("WORKTREE_TOO_RECENT_IDLE_GUARD")
            except OSError:
                reasons.append("STAT_FAILED")

            if contains_nested_mount(resolved):
                reasons.append("BIND_OR_NESTED_MOUNT_DETECTED")
            try:
                root_dev = os.lstat(matched_root).st_dev
                if check_cross_device(resolved, root_dev):
                    reasons.append("CROSS_DEVICE_BOUNDARY")
            except OSError:
                reasons.append("STAT_FAILED")

            interlock = check_multica_interlock(
                resolved,
                multica_managed_roots=multica_managed_roots,
                auto_delete=auto_delete,
                maintenance_window=maintenance_window,
                daemon_stopped=daemon_stopped,
            )
            if not interlock["allowed"]:
                reasons.append(interlock["reason"])

            mstate = check_multica_state(resolved, multica_managed_roots=multica_managed_roots)
            if not mstate["ok"] or mstate["active"]:
                reasons.append(mstate["reason"])

            if find_live_processes(resolved):
                reasons.append("BLOCKED_LIVE_PROCESS")

            gg = check_git_safety(
                resolved,
                check_remote_online=check_remote_online,
                ignored_warn_bytes=ignored_warn_bytes,
            )
            if not gg["safe"]:
                reasons.extend(gg["reasons"])

            # Authoritative cross-project check (never trust caller-supplied --main-repo)
            derived_main = Path(gg["main_repo"]).resolve() if gg.get("main_repo") else None
            if repo_filter:
                if derived_main is None or derived_main != repo_filter.resolve():
                    reasons.append("CROSS_PROJECT_REJECTED")

        if reasons:
            evaluated.append({"path": str(resolved), "verdict": "BLOCKED", "reasons": sorted(set(reasons))})
        else:
            st = os.lstat(resolved)
            entry = {
                "path": str(resolved),
                "main_repo": gg["main_repo"],
                "matched_root_dev": root_dev,
                "dev": st.st_dev,
                "ino": st.st_ino,
                "head_sha": gg["head_sha"],
                "verdict": "SAFE",
                "reasons": [],
            }
            evaluated.append(entry)
            safe_entries.append(entry)

    plan_id = f"plan-{uuid.uuid4().hex[:12]}"
    plan = {
        "plan_id": plan_id,
        "plan_type": plan_type,
        "created_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "repo_filter": str(repo_filter.resolve()) if repo_filter else "",
        "issue_id": issue_id or "",
        "ignored_warn_bytes": ignored_warn_bytes,
        "min_idle_seconds": min_idle_seconds,
        "maintenance_window": maintenance_window,
        "daemon_stopped": daemon_stopped,
        "allowed_roots": [str(r.expanduser().resolve()) for r in allowed_roots],
        "consumed": False,
        "safe_targets": safe_entries,
        "all_evaluated": evaluated,
    }
    plans_dir = state_dir / "plans"
    plans_dir.mkdir(parents=True, exist_ok=True)
    (plans_dir / f"{plan_id}.json").write_text(json.dumps(plan, indent=2), encoding="utf-8")
    return plan


def execute_safe_plan(
    state_dir: Path,
    plan_id: str,
    only_paths: list[Path] | None = None,
    repo_filter: Path | None = None,
    issue_id: str | None = None,
    extra_protected: list[Path] | None = None,
    check_remote_online: bool = True,
    pre_delete_hook: Callable[[Path], None] | None = None,
    lock_timeout_sec: float = 0.5,
    expected_plan_type: str | None = "worktree",
) -> dict:
    """Execute a persisted plan_id with lease locking, TOCTOU guard, idempotency, and partial-failure isolation."""
    if not validate_plan_id_format(plan_id):
        return {"status": "INVALID_PLAN_ID", "exit_code": 2, "reasons": ["INVALID_PLAN_ID_FORMAT"]}

    lock_path = state_dir / "clean.lock"
    with acquire_lease_lock(lock_path, timeout_sec=lock_timeout_sec) as lease:
        ledger = _load_ledger(state_dir)
        if issue_id and issue_id in ledger.get("issues", {}):
            res = {"status": "ALREADY_CLEANED", "exit_code": 0, "issue_id": issue_id, "lease": lease}
            _append_audit(state_dir, {"event": "idempotent_skip", **res})
            return res

        plan_file = state_dir / "plans" / f"{plan_id}.json"
        if not plan_file.is_file():
            return {"status": "INVALID_PLAN_ID", "exit_code": 2, "reasons": ["INVALID_PLAN_ID"]}
        plan = json.loads(plan_file.read_text(encoding="utf-8"))
        if expected_plan_type and plan.get("plan_type", "worktree") != expected_plan_type:
            return {"status": "REJECTED", "exit_code": 2, "reasons": ["PLAN_TYPE_MISMATCH"]}
        if issue_id and plan.get("issue_id") and plan["issue_id"] != issue_id:
            return {"status": "REJECTED", "exit_code": 2, "reasons": ["PLAN_ISSUE_MISMATCH"]}
        effective_issue = issue_id or plan.get("issue_id") or None
        if effective_issue and effective_issue in ledger.get("issues", {}):
            res = {"status": "ALREADY_CLEANED", "exit_code": 0, "issue_id": effective_issue, "lease": lease}
            _append_audit(state_dir, {"event": "idempotent_skip", **res})
            return res
        if plan.get("consumed"):
            return {"status": "ALREADY_CLEANED", "exit_code": 0, "plan_id": plan_id, "reasons": ["PLAN_ALREADY_CONSUMED"]}

        planned_by_path = {e["path"]: e for e in plan.get("safe_targets", [])}
        if only_paths:
            for op in only_paths:
                if str(op.expanduser().resolve()) not in planned_by_path:
                    return {
                        "status": "REJECTED",
                        "exit_code": 2,
                        "reasons": ["UNAUTHORIZED_SCOPE_OUTSIDE_PLAN"],
                        "path": str(op),
                    }
            selected = [planned_by_path[str(op.expanduser().resolve())] for op in only_paths]
        else:
            selected = list(plan.get("safe_targets", []))

        allowed_roots = [Path(r) for r in plan.get("allowed_roots", [])]
        ignored_warn_bytes = int(plan.get("ignored_warn_bytes", 52428800))
        maintenance_window = bool(plan.get("maintenance_window", False))
        daemon_stopped = bool(plan.get("daemon_stopped", False))

        succeeded = []
        failed = []
        already_gone = []

        for entry in selected:
            target = Path(entry["path"])
            main_repo = Path(entry["main_repo"]) if entry.get("main_repo") else None
            if repo_filter and (main_repo is None or main_repo.resolve() != repo_filter.resolve()):
                failed.append({"path": str(target), "reason": "CROSS_PROJECT_REJECTED"})
                continue

            if not target.exists() and not target.is_symlink():
                already_gone.append({"path": str(target), "reason": "ALREADY_CLEANED_EXTERNALLY"})
                if main_repo and main_repo.is_dir():
                    _git(main_repo, "worktree", "prune")
                continue

            scope = validate_path_scope(target, allowed_roots, extra_protected=extra_protected)
            if not scope["allowed"]:
                failed.append({"path": str(target), "reason": scope["reason"]})
                continue

            if contains_nested_mount(target):
                failed.append({"path": str(target), "reason": "BIND_OR_NESTED_MOUNT_DETECTED"})
                continue

            expected_root_dev = entry.get("matched_root_dev", -1)
            if expected_root_dev != -1 and check_cross_device(target, expected_root_dev):
                failed.append({"path": str(target), "reason": "CROSS_DEVICE_BOUNDARY"})
                continue

            interlock = check_multica_interlock(
                target,
                auto_delete=False,
                maintenance_window=maintenance_window,
                daemon_stopped=daemon_stopped,
            )
            if not interlock["allowed"]:
                failed.append({"path": str(target), "reason": interlock["reason"]})
                continue

            mstate = check_multica_state(target)
            if not mstate["ok"] or mstate["active"]:
                failed.append({"path": str(target), "reason": mstate["reason"]})
                continue

            if find_live_processes(target):
                failed.append({"path": str(target), "reason": "BLOCKED_LIVE_PROCESS"})
                continue

            gg = check_git_safety(
                target,
                check_remote_online=check_remote_online,
                ignored_warn_bytes=ignored_warn_bytes,
            )
            if not gg["safe"]:
                failed.append({"path": str(target), "reason": ",".join(gg["reasons"])})
                continue
            if gg["head_sha"] != entry["head_sha"]:
                failed.append({"path": str(target), "reason": "PLAN_STALE_REJECTED:HEAD_CHANGED"})
                continue

            if pre_delete_hook is not None:
                pre_delete_hook(target)

            try:
                verify_dir_identity_nofollow(target, entry["dev"], entry["ino"])
            except SafetyViolation as exc:
                failed.append({"path": str(target), "reason": f"PLAN_STALE_REJECTED:{exc}"})
                continue

            try:
                shutil.rmtree(target)
                if main_repo and main_repo.is_dir():
                    _git(main_repo, "worktree", "prune")
                succeeded.append(str(target))
                ledger.setdefault("paths", {})[str(target)] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
            except OSError as exc:
                failed.append({"path": str(target), "reason": f"IO_ERROR:{exc}"})

        if not failed:
            plan["consumed"] = True
            plan_file.write_text(json.dumps(plan, indent=2), encoding="utf-8")
            if effective_issue:
                ledger.setdefault("issues", {})[effective_issue] = {
                    "plan_id": plan_id,
                    "cleaned_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                }
        _save_ledger(state_dir, ledger)

        exit_code = 0
        status = "OK"
        if failed and succeeded:
            exit_code = 3
            status = "PARTIAL_FAILURE"
        elif failed:
            exit_code = 2
            status = "REJECTED"
        elif already_gone and not succeeded:
            exit_code = 0
            status = "ALREADY_CLEANED"

        summary = {
            "event": "execute_safe_plan",
            "plan_id": plan_id,
            "status": status,
            "exit_code": exit_code,
            "succeeded": succeeded,
            "failed": failed,
            "already_gone": already_gone,
            "recovered_stale_lock": lease["recovered_stale"],
        }
        _append_audit(state_dir, summary)
        return summary
