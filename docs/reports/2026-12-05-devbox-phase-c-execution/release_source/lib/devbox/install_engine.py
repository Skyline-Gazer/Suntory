"""Multi-version shared environment, ext4/tmpfs guard, flock, and D2 bypass audit."""
from __future__ import annotations

import contextlib
import fcntl
import os
import subprocess
import time
from pathlib import Path


def _read_mountinfo() -> list[tuple[str, str]]:
    """Return list of (mount_point, fstype) from /proc/self/mountinfo."""
    entries: list[tuple[str, str]] = []
    try:
        raw = Path("/proc/self/mountinfo").read_text(encoding="utf-8", errors="replace")
    except OSError:
        return entries
    for line in raw.splitlines():
        if " - " not in line:
            continue
        left, right = line.split(" - ", 1)
        lparts = left.split(" ")
        rparts = right.split(" ")
        if len(lparts) >= 5 and len(rparts) >= 1:
            mp = lparts[4].replace("\\040", " ")
            fstype = rparts[0]
            entries.append((mp, fstype))
    return entries


def check_install_target_fs(target: Path) -> dict:
    """Refuse tmpfs targets fail-closed; require non-tmpfs (e.g., ext4)."""
    resolved = target.resolve()
    mounts = _read_mountinfo()
    best_mp = "/"
    best_fs = "unknown"
    s_res = str(resolved)
    for mp, fs in mounts:
        if s_res == mp or (mp == "/" and s_res.startswith("/")) or s_res.startswith(mp.rstrip("/") + "/"):
            if len(mp) >= len(best_mp):
                best_mp = mp
                best_fs = fs
    allowed = best_fs not in ("tmpfs", "ramfs", "unknown")
    if allowed:
        reason = "OK"
    elif best_fs == "unknown":
        reason = "UNKNOWN_FS_FORBIDDEN"
    else:
        reason = "TMPFS_INSTALL_FORBIDDEN"
    return {
        "target": str(resolved),
        "mount_point": best_mp,
        "fstype": best_fs,
        "allowed": allowed,
        "reason": reason,
    }


def _cmd_out(cmd: list[str]) -> str:
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=5)
        return p.stdout.strip() if p.returncode == 0 else ""
    except (OSError, subprocess.TimeoutExpired):
        return ""


def collect_toolchain_telemetry() -> dict:
    """Dynamically observe installed Node ABI, pnpm/npm/bun versions, and store dirs."""
    node_ver = _cmd_out(["node", "-v"])
    node_abi = _cmd_out(["node", "-p", "process.versions.modules"])
    pnpm_ver = _cmd_out(["pnpm", "--version"])
    npm_ver = _cmd_out(["npm", "--version"])
    bun_ver = _cmd_out(["bun", "--version"])

    home = Path.home()
    observed_pnpm = []
    for base in (home / ".local" / "share" / "pnpm" / "store", home / ".cache" / "pnpm"):
        if base.is_dir():
            for child in sorted(base.iterdir()):
                if child.is_dir():
                    observed_pnpm.append(str(child))

    return {
        "node": {"version": node_ver, "abi": node_abi},
        "pnpm": {"version": pnpm_ver},
        "npm": {"version": npm_ver},
        "bun": {"version": bun_ver},
        "observed_pnpm_store_dirs": observed_pnpm,
        "observed_bun_cache": str(home / ".bun" / "install" / "cache") if (home / ".bun" / "install" / "cache").exists() else "",
        "observed_npm_cacache": str(home / ".npm" / "_cacache") if (home / ".npm" / "_cacache").exists() else "",
    }


def measure_dir_blocks_and_inodes(root: Path) -> dict:
    """Compute deduplicated allocated bytes (st_blocks * 512) and unique inodes."""
    seen_inodes: set[tuple[int, int]] = set()
    allocated_bytes = 0
    for dirpath, dirnames, filenames in os.walk(root, followlinks=False):
        for name in dirnames + filenames:
            p = Path(dirpath) / name
            try:
                st = os.lstat(p)
            except OSError:
                continue
            key = (st.st_dev, st.st_ino)
            if key not in seen_inodes:
                seen_inodes.add(key)
                allocated_bytes += st.st_blocks * 512
    return {"allocated_bytes": allocated_bytes, "unique_inodes": len(seen_inodes)}


@contextlib.contextmanager
def store_flock(lock_path: Path, timeout_sec: float = 10.0):
    """Per-store non-blocking flock with bounded wait."""
    lock_path.parent.mkdir(parents=True, exist_ok=True)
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
                    raise TimeoutError(f"Timed out waiting for store lock: {lock_path}")
                time.sleep(0.05)
        yield
    finally:
        if acquired:
            try:
                fcntl.flock(fd, fcntl.LOCK_UN)
            except OSError:
                pass
        os.close(fd)


def audit_d2_bypass_paths() -> dict[str, str]:
    """Honest D2 coverage accounting: wrapper/skills cannot block direct native invocations."""
    return {
        "devbox_install_wrapper": "COVERED",
        "direct_native_pnpm": "UNCOVERED",
        "direct_native_npm": "UNCOVERED",
        "direct_native_bun": "UNCOVERED",
        "direct_absolute_binary": "UNCOVERED",
        "subprocess_child_install": "UNCOVERED",
    }


def check_package_manager_alignment(project_path: Path, chosen_backend: str) -> dict:
    """Verify package.json packageManager field matches chosen backend and exact resolved CLI version."""
    pkg_file = project_path / "package.json"
    if not pkg_file.is_file():
        return {"ok": False, "reason": "MISSING_PACKAGE_JSON"}
    try:
        data = __import__("json").loads(pkg_file.read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        return {"ok": False, "reason": f"INVALID_PACKAGE_JSON:{exc}"}
    pm_raw = str(data.get("packageManager", "")).strip()
    if not pm_raw:
        return {"ok": True, "reason": "NO_PACKAGE_MANAGER_DECLARED", "declared": ""}
    if "@" not in pm_raw:
        return {"ok": False, "reason": f"MALFORMED_PACKAGE_MANAGER:{pm_raw}", "declared": pm_raw}
    decl_mgr, decl_ver_raw = pm_raw.split("@", 1)
    decl_ver = decl_ver_raw.split("+", 1)[0].strip()
    if chosen_backend != "bun-gvs" and decl_mgr != chosen_backend:
        return {
            "ok": False,
            "reason": f"PACKAGE_MANAGER_BACKEND_MISMATCH: declared={decl_mgr} chosen={chosen_backend}",
            "declared": pm_raw,
        }
    actual_ver = _cmd_out([decl_mgr, "--version"])
    if not actual_ver:
        return {
            "ok": False,
            "reason": f"PACKAGE_MANAGER_UNAVAILABLE:{decl_mgr}",
            "declared": pm_raw,
        }
    if actual_ver != decl_ver:
        return {
            "ok": False,
            "reason": f"PACKAGE_MANAGER_VERSION_MISMATCH: declared={decl_ver} actual={actual_ver}",
            "declared": pm_raw,
            "actual": actual_ver,
        }
    return {"ok": True, "reason": "OK", "declared": pm_raw, "actual": actual_ver}
