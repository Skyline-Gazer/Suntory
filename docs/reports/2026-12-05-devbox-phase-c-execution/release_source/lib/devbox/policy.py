"""Shared policy, project detection and filesystem helpers for DevBox tools.

No third-party dependencies: Python stdlib only, so the tools keep working even
when every package manager store on the box is in a broken state.
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tomllib
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path

HOME = Path(os.environ.get("HOME", str(Path.home())))
CONFIG_DIR = Path(os.environ.get("DEVBOX_ENV_CONFIG_DIR", HOME / ".config" / "devbox-env"))
CONFIG_PATH = CONFIG_DIR / "config.toml"
STATE_DIR = Path(os.environ.get("DEVBOX_ENV_STATE_DIR", HOME / ".local" / "state" / "devbox"))
REPORT_DIR = STATE_DIR / "reports"
LOG_DIR = STATE_DIR / "logs"
BACKUP_DIR = STATE_DIR / "backups"
BUNFIG_DIR = CONFIG_DIR / "bunfig"

# Lockfile -> native backend.  Order matters only for the ambiguous case.
LOCKFILES: dict[str, str] = {
    "bun.lock": "bun",
    "bun.lockb": "bun",
    "pnpm-lock.yaml": "pnpm",
    "yarn.lock": "yarn",
    "npm-shrinkwrap.json": "npm",
    "package-lock.json": "npm",
}

# backend -> the marker file that proves node_modules was produced by it.
NODE_MODULES_MARKERS = {
    "npm": ".package-lock.json",
    "pnpm": ".modules.yaml",
    "yarn": ".yarn-integrity",
    "bun": ".bun",
}


class PolicyError(RuntimeError):
    """Configuration or policy is wrong; the tool must not guess."""


def ensure_dirs() -> None:
    for path in (STATE_DIR, REPORT_DIR, LOG_DIR, BACKUP_DIR, BUNFIG_DIR):
        path.mkdir(parents=True, exist_ok=True)


def load_config(path: Path | None = None) -> dict:
    cfg_path = Path(path) if path else CONFIG_PATH
    if not cfg_path.exists():
        raise PolicyError(
            f"missing policy file {cfg_path}\n"
            f"run: devbox-install doctor --init   (writes a documented default config)"
        )
    with cfg_path.open("rb") as handle:
        data = tomllib.load(handle)
    # Machine-written acceptance record, kept out of the human-authored policy so
    # a verification run can never rewrite a comment or an operator's setting.
    verification = cfg_path.with_name("verification.toml")
    if verification.exists():
        with verification.open("rb") as handle:
            data["_verification"] = tomllib.load(handle)
    else:
        data["_verification"] = {}
    return data


def sha256_of(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1 << 20), b""):
            digest.update(chunk)
    return digest.hexdigest()


def run(cmd: list[str], cwd: Path | None = None, timeout: float = 120,
        check: bool = False, env: dict | None = None) -> subprocess.CompletedProcess:
    proc = subprocess.run(
        cmd,
        cwd=str(cwd) if cwd else None,
        capture_output=True,
        text=True,
        timeout=timeout,
        env=env,
    )
    if check and proc.returncode != 0:
        raise PolicyError(f"{' '.join(cmd)} failed ({proc.returncode}): {proc.stderr.strip()}")
    return proc


def human_bytes(value: float) -> str:
    for unit in ("B", "KiB", "MiB", "GiB", "TiB"):
        if abs(value) < 1024 or unit == "TiB":
            return f"{value:.1f} {unit}" if unit != "B" else f"{int(value)} B"
        value /= 1024
    return f"{value:.1f} TiB"


def du_bytes(path: Path) -> int:
    """Apparent disk usage without crossing filesystems, ignoring errors.

    Uses `du -sx` because it accounts for hardlinks the same way `df` does and
    is an order of magnitude faster than walking large node_modules trees in
    Python.  Symlinks are not followed (du never follows them for -s unless -L).
    """
    proc = run(["du", "-sxb", "--", str(path)], timeout=300)
    if proc.returncode != 0:
        return 0
    try:
        return int(proc.stdout.split("\t", 1)[0].strip())
    except (ValueError, IndexError):
        return 0



def df_for(path: Path) -> dict:
    proc = run(["df", "-B1", "--output=target,size,used,avail,pcent", "--", str(path)])
    lines = proc.stdout.strip().splitlines()
    if len(lines) < 2:
        return {}
    target, size, used, avail, pcent = lines[1].split()
    return {
        "target": target,
        "size": int(size),
        "used": int(used),
        "avail": int(avail),
        "pcent": int(pcent.rstrip("%")),
    }


# ---------------------------------------------------------------- git helpers


@dataclass
class GitInfo:
    path: Path
    is_repo: bool = False
    is_worktree: bool = False
    common_dir: Path | None = None
    main_worktree: Path | None = None
    head: str = ""
    branch: str = ""
    detached: bool = False
    upstream: str = ""
    ahead: int = 0
    behind: int = 0
    dirty: list[str] = field(default_factory=list)
    ignored: list[str] = field(default_factory=list)
    error: str = ""


def git(path: Path, *args: str, timeout: float = 60) -> subprocess.CompletedProcess:
    return run(["git", "-C", str(path), *args], timeout=timeout)


def _rev_parse(path: Path, ref: str) -> str:
    proc = git(path, "rev-parse", "--verify", "--quiet", ref)
    return proc.stdout.strip() if proc.returncode == 0 else ""


def _git_out(path: Path, *args: str) -> str:
    """Plain `git rev-parse` output; --absolute-git-dir rejects --verify/--quiet."""
    proc = git(path, "rev-parse", *args)
    return proc.stdout.strip() if proc.returncode == 0 else ""


def git_info(path: Path, include_ignored: bool = True) -> GitInfo:
    info = GitInfo(path=path)
    dotgit = path / ".git"
    if not dotgit.exists():
        return info
    info.is_repo = True
    info.is_worktree = dotgit.is_file()
    gitdir = _git_out(path, "--absolute-git-dir")
    if not gitdir:
        info.error = "not a git repository"
        return info
    common = _git_out(path, "--git-common-dir")
    if common:
        common_path = Path(common)
        if not common_path.is_absolute():
            common_path = (path / common_path).resolve()
        info.common_dir = common_path
        info.main_worktree = common_path.parent if common_path.name == ".git" else common_path
    head = _rev_parse(path, "HEAD")
    info.head = head
    symbolic = git(path, "symbolic-ref", "--quiet", "HEAD")
    if symbolic.returncode == 0:
        info.branch = symbolic.stdout.strip().removeprefix("refs/heads/")
        upstream = git(path, "rev-parse", "--abbrev-ref", "--symbolic-full-name", "@{upstream}")
        if upstream.returncode == 0:
            info.upstream = upstream.stdout.strip()
            counts = git(path, "rev-list", "--left-right", "--count", f"{info.upstream}...HEAD")
            if counts.returncode == 0:
                behind, ahead = counts.stdout.split()
                info.ahead, info.behind = int(ahead), int(behind)
    else:
        info.detached = True
    status = git(path, "status", "--porcelain", "--untracked-files=normal",
                 "--ignored=no" if not include_ignored else "--ignored=matching")
    if status.returncode == 0:
        for line in status.stdout.splitlines():
            if not line.strip():
                continue
            code, _, name = line[:2], line[2], line[3:]
            if code == "!!":
                info.ignored.append(name)
            else:
                info.dirty.append(line)
    return info


def registered_worktrees(repo: Path) -> list[dict]:
    proc = git(repo, "worktree", "list", "--porcelain")
    if proc.returncode != 0:
        return []
    entries: list[dict] = []
    current: dict = {}
    for line in proc.stdout.splitlines():
        if line.startswith("worktree "):
            if current:
                entries.append(current)
            current = {"path": Path(line[len("worktree "):])}
        elif line.startswith("HEAD "):
            current["head"] = line[len("HEAD "):]
        elif line.startswith("branch "):
            current["branch"] = line[len("branch "):].removeprefix("refs/heads/")
        elif line == "detached":
            current["detached"] = True
        elif line == "bare":
            current["bare"] = True
        elif line == "locked" or line.startswith("locked "):
            current["locked"] = True
            current["lock_reason"] = line[len("locked"):].strip()
    if current:
        entries.append(current)
    return entries


def find_repo_root(path: Path) -> Path | None:
    proc = run(["git", "-C", str(path), "rev-parse", "--show-toplevel"])
    if proc.returncode != 0:
        return None
    return Path(proc.stdout.strip())


def remote_slug(repo: Path) -> str:
    proc = run(["git", "-C", str(repo), "remote", "get-url", "origin"])
    if proc.returncode != 0:
        return ""
    url = proc.stdout.strip()
    match = re.search(r"[:/]([^/:]+/[^/:]+?)(?:\.git)?$", url)
    return match.group(1) if match else ""


# ------------------------------------------------------- project / dependency


@dataclass
class Project:
    path: Path
    name: str
    key: str                 # policy key: remote slug, else directory name
    package_manager_field: str = ""
    lockfiles: dict[str, str] = field(default_factory=dict)  # name -> sha256
    backend: str = ""
    backend_source: str = ""
    node_modules_backend: str = ""
    git: GitInfo | None = None


def read_package_json(path: Path) -> dict:
    pkg = path / "package.json"
    if not pkg.exists():
        return {}
    try:
        return json.loads(pkg.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}


def detect_node_modules_backend(path: Path) -> str:
    nm = path / "node_modules"
    if not nm.exists():
        return ""
    for backend, marker in NODE_MODULES_MARKERS.items():
        if (nm / marker).exists():
            return backend
    return "unknown"


@lru_cache(maxsize=64)
def _bun_version() -> str:
    proc = run(["bash", "-lc", "bun --version"], timeout=30)
    return proc.stdout.strip() if proc.returncode == 0 else ""


def bun_version() -> str:
    return _bun_version()


@lru_cache(maxsize=8)
def bun_cache_dir() -> Path:
    proc = run(["bash", "-lc", "bun pm cache"], timeout=30)
    if proc.returncode == 0 and proc.stdout.strip():
        return Path(proc.stdout.strip().splitlines()[-1].strip())
    if "BUN_INSTALL_CACHE_DIR" in os.environ:
        return Path(os.environ["BUN_INSTALL_CACHE_DIR"]).expanduser()
    bun_home = Path(os.environ.get("BUN_INSTALL", str(HOME / ".bun"))).expanduser()
    return bun_home / "install" / "cache"


@lru_cache(maxsize=8)
def pnpm_store_dir() -> Path:
    proc = run(["bash", "-lc", "pnpm store path"], timeout=30)
    if proc.returncode == 0 and proc.stdout.strip():
        return Path(proc.stdout.strip().splitlines()[-1].strip())
    return HOME / ".local" / "share" / "pnpm" / "store" / "v10"


def detect_project(path: Path) -> Project:
    path = path.resolve()
    pkg = read_package_json(path)
    git = git_info(path, include_ignored=False) if (path / ".git").exists() else None
    slug = remote_slug(path) if git and git.is_repo else ""
    project = Project(
        path=path,
        name=pkg.get("name", path.name),
        key=slug or path.name,
        package_manager_field=str(pkg.get("packageManager", "") or ""),
        node_modules_backend=detect_node_modules_backend(path),
        git=git,
    )
    for lockfile, backend in LOCKFILES.items():
        candidate = path / lockfile
        if candidate.is_file():
            project.lockfiles[lockfile] = sha256_of(candidate)

    declared = project.package_manager_field.split("@")[0].strip() if project.package_manager_field else ""
    if declared in {"npm", "pnpm", "yarn", "bun"}:
        project.backend = declared
        project.backend_source = "package.json#packageManager"
        return project

    distinct = {LOCKFILES[name] for name in project.lockfiles}
    if len(distinct) == 1:
        project.backend = distinct.pop()
        project.backend_source = "lockfile"
    elif len(distinct) > 1:
        project.backend = ""
        project.backend_source = "ambiguous-lockfiles"
    else:
        project.backend = "npm"
        project.backend_source = "default"
    return project


def policy_project_entry(policy: dict, project: Project, section: str = "install") -> dict:
    if section == "install":
        projects = policy.get("install", {}).get("projects", {}) or {}
    else:
        projects = policy.get(section, {}).get("projects", {}) or {}
    if project.key in projects:
        return projects[project.key]
    if project.path.name in projects:
        return projects[project.path.name]
    return {}


class Verdict:
    def __init__(self, backend: str, reason: str, command: list[str] | None = None,
                 notes: list[str] | None = None, gvs: bool = False):
        self.backend = backend
        self.reason = reason
        self.command = command or []
        self.notes = notes or []
        self.gvs = gvs


def plan_install(project: Project, policy: dict) -> Verdict:
    """Decide the backend for one project. Never raises; returns a Verdict."""
    notes: list[str] = []
    entry = policy_project_entry(policy, project)
    verif = policy_project_entry(policy, project, section="_verification")
    gvs_policy = str(entry.get("gvs", "disabled")).lower()

    if project.backend_source == "ambiguous-lockfiles":
        return Verdict("", "multiple lockfiles with different package managers and no "
                            "package.json#packageManager; refusing to guess", notes=notes)

    native = project.backend
    if gvs_policy != "enabled":
        return Verdict(native, f"policy: gvs={gvs_policy}; native backend respected", notes=notes)

    # --- GVS eligibility gates -------------------------------------------------
    if native != "npm":
        notes.append(f"native backend is {native}; bun cannot read {', '.join(project.lockfiles)}")
        return Verdict(native, "policy:GVS requires an npm lockfile (bun reads package-lock.json)", notes=notes)

    lockfile = verif.get("lockfile") or entry.get("lockfile", "package-lock.json")
    if lockfile not in project.lockfiles:
        notes.append(f"project has no {lockfile}")
        return Verdict(native, "policy:GVS needs the verified lockfile present", notes=notes)

    expected = verif.get("lockfile_sha256", "")
    actual = project.lockfiles[lockfile]
    if not expected:
        return Verdict(native, "policy:GVS enabled but no verified lockfile fingerprint recorded "
                               "(run: devbox-install verify)", notes=notes)
    if expected != actual:
        notes.append(f"lockfile changed: verified sha256 {expected[:12]}, found {actual[:12]}")
        return Verdict(native, "policy:lockfile changed since verification; re-verify before "
                               "using GVS (devbox-install verify)", notes=notes)

    verified_bun = verif.get("bun", "")
    current_bun = bun_version()
    if verified_bun and current_bun and verified_bun != current_bun:
        notes.append(f"bun changed: verified on {verified_bun}, now {current_bun}")

    if verif.get("playwright") not in (None, "pass", "not-run"):
        notes.append(f"recorded playwright status: {verif.get('playwright')}")

    if project.node_modules_backend not in ("", "bun"):
        notes.append(f"existing node_modules was built by {project.node_modules_backend}; "
                     f"run with --reinstall to replace it")

    bunfig = BUNFIG_DIR / f"{project.key.replace('/', '__')}.bunfig.toml"
    command = [
        "bun", f"--config={bunfig}", "install",
        "--frozen-lockfile", "--linker=isolated",
    ]
    notes.append(f"repo left untouched: bunfig comes from {bunfig}")
    return Verdict("bun-gvs", "policy:GVS enabled and lockfile fingerprint matches",
                   command=command, notes=notes, gvs=True)


def store_lock(policy: dict) -> Path:
    """Serialises every bun install; guarantees the parent exists."""
    raw = policy.get("install", {}).get(
        "store_lock", str(bun_cache_dir() / ".devbox-install.lock"))
    path = Path(os.path.expandvars(os.path.expanduser(str(raw))))
    path.parent.mkdir(parents=True, exist_ok=True)
    return path


def native_command(backend: str) -> list[str]:
    return {
        "npm": ["npm", "ci"],
        "pnpm": ["pnpm", "install", "--frozen-lockfile"],
        "yarn": ["yarn", "install", "--immutable"],
        "bun": ["bun", "install", "--frozen-lockfile"],
    }.get(backend, [])


def write_bunfig(project: Project, policy: dict) -> Path:
    entry = policy_project_entry(policy, project)
    ensure_dirs()
    bunfig = BUNFIG_DIR / f"{project.key.replace('/', '__')}.bunfig.toml"
    hoist = entry.get("public_hoist_pattern", [])
    lines = ["# generated by devbox-install from ~/.config/devbox-env/config.toml",
             "[install]", 'linker = "isolated"', "globalStore = true"]
    if hoist:
        rendered = ", ".join(json.dumps(item) for item in hoist)
        lines.append(f"publicHoistPattern = [{rendered}]")
    bunfig.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return bunfig


def which(name: str) -> str:
    return shutil.which(name) or ""


def eprint(*args: object) -> None:
    print(*args, file=sys.stderr)
