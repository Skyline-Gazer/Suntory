"""Phase C Hardened Filesystem, Inode, Linux quotactl_fd usrquota, and Atomic Writability Probes (C1)."""
from __future__ import annotations

import ctypes
import errno
import os
import platform
import sys
import time
from pathlib import Path

_SYS_QUOTACTL_FD_X86_64 = 443
_Q_GETQUOTA = 0x800007
_USRQUOTA = 0


class _DqBlk(ctypes.Structure):
    _fields_ = [
        ("dqb_bhardlimit", ctypes.c_uint64),
        ("dqb_bsoftlimit", ctypes.c_uint64),
        ("dqb_curspace", ctypes.c_uint64),
        ("dqb_ihardlimit", ctypes.c_uint64),
        ("dqb_isoftlimit", ctypes.c_uint64),
        ("dqb_curinodes", ctypes.c_uint64),
        ("dqb_btime", ctypes.c_uint64),
        ("dqb_itime", ctypes.c_uint64),
        ("dqb_valid", ctypes.c_uint32),
    ]


def classify_os_error(exc: OSError, inodes_pct: float = 0.0) -> str:
    err = exc.errno
    if err == errno.EDQUOT:
        return "EDQUOT"
    if err == errno.ENOSPC:
        if inodes_pct >= 99.0:
            return "INODE"
        return "ENOSPC"
    if err in (errno.EACCES, errno.EPERM):
        return "EACCES"
    if err == errno.EROFS:
        return "EROFS"
    return "UNKNOWN"


def evaluate_level(pct: float, warn: float = 85.0, high: float = 90.0, critical: float = 95.0) -> str:
    if pct >= critical:
        return "CRITICAL"
    if pct >= high:
        return "HIGH"
    if pct >= warn:
        return "WARN"
    return "OK"


def detect_mount_quota_expectation(path: Path, mountinfo_raw: str | None = None) -> dict:
    """Inspect /proc/self/mountinfo to determine whether usrquota is mounted on path's filesystem.
    Never infers NOT_APPLICABLE from a failed quotactl syscall alone."""
    try:
        raw = mountinfo_raw if mountinfo_raw is not None else Path("/proc/self/mountinfo").read_text(encoding="utf-8", errors="replace")
    except OSError as exc:
        return {"known": False, "quota_expected": False, "mount_point": "", "fstype": "unknown", "reason": f"mountinfo_unreadable:{exc}"}

    resolved = str(path.resolve())
    best_mp = ""
    best_fs = "unknown"
    best_opts = ""
    for line in raw.splitlines():
        if " - " not in line:
            continue
        left, right = line.split(" - ", 1)
        lparts = left.split(" ")
        rparts = right.split(" ")
        if len(lparts) < 5 or len(rparts) < 3:
            continue
        mp = lparts[4].replace("\\040", " ")
        fstype = rparts[0]
        sb_opts = rparts[2]
        if resolved == mp or (mp == "/" and resolved.startswith("/")) or resolved.startswith(mp.rstrip("/") + "/"):
            if len(mp) >= len(best_mp):
                best_mp = mp
                best_fs = fstype
                best_opts = sb_opts
    if not best_mp:
        return {"known": False, "quota_expected": False, "mount_point": "", "fstype": "unknown", "reason": "mount_not_found"}

    opt_set = set(best_opts.split(","))
    quota_expected = any(o.startswith(("usrquota", "uquota", "usrjquota")) for o in opt_set)
    return {
        "known": True,
        "quota_expected": quota_expected,
        "mount_point": best_mp,
        "fstype": best_fs,
        "super_options": best_opts,
        "reason": "MOUNT_USRQUOTA_ENABLED" if quota_expected else "MOUNT_NO_USRQUOTA",
    }


def classify_probe_status(
    write_probe: dict,
    used_pct: float,
    inodes_pct: float,
    quota_pct: float | None,
    quota_supported: bool = True,
    warn: float = 85.0,
    high: float = 90.0,
    critical: float = 95.0,
    quota_status: str | None = None,
    statvfs_ok: bool = True,
) -> tuple[str, str]:
    """Return (status_code, severity_level) distinguishing actual errno vs threshold severity vs quota UNKNOWN.
    Also preserves Phase B compatibility for direct callers passing (write_probe, used_pct, inodes_pct, quota_pct)."""
    if not statvfs_ok:
        return "UNKNOWN", "CRITICAL"

    w_status = write_probe.get("status", "UNKNOWN")
    if not write_probe.get("writable", False):
        if w_status == "ENOSPC" and inodes_pct >= 99.0:
            return "INODE", "CRITICAL"
        if w_status in ("EDQUOT", "ENOSPC", "EACCES", "EROFS", "INODE"):
            return w_status, "CRITICAL"
        return "UNKNOWN", "CRITICAL"

    # Evaluate CRITICAL thresholds before DEGRADED statuses so CRITICAL never downgrades to DEGRADED (P2-C1-1)
    q_val = float(quota_pct) if quota_pct is not None else 0.0
    if inodes_pct >= critical:
        return "INODE", "CRITICAL"
    if q_val >= critical:
        return "THRESHOLD_QUOTA_CRITICAL" if quota_status == "MEASURED" else "EDQUOT", "CRITICAL"
    if used_pct >= critical:
        return "THRESHOLD_SPACE_CRITICAL" if quota_status is not None else "ENOSPC", "CRITICAL"

    # Cleanup failure on probe file is never silently swallowed
    if write_probe.get("cleanup_ok") is False:
        return "PROBE_CLEANUP_FAILED", "DEGRADED"

    # Explicit quota UNKNOWN when quota was expected on this mount (e.g. /tmp with usrquota)
    if quota_status == "UNKNOWN" or (not quota_supported and write_probe.get("quota_required", False)):
        return "QUOTA_UNKNOWN", "DEGRADED"

    lvl = evaluate_level(max(used_pct, inodes_pct, q_val), warn=warn, high=high, critical=critical)
    if lvl == "OK":
        return "OK", "OK"
    return f"THRESHOLD_{lvl}", lvl


def statvfs_usage(path: Path) -> dict:
    try:
        st = os.statvfs(str(path))
    except OSError as exc:
        return {
            "ok": False,
            "path": str(path),
            "error": str(exc),
            "errno_code": classify_os_error(exc),
            "total_bytes": 0,
            "used_bytes": 0,
            "avail_bytes": 0,
            "used_pct": 0.0,
            "inodes_total": 0,
            "inodes_used": 0,
            "inodes_avail": 0,
            "inodes_pct": 0.0,
        }
    total = st.f_blocks * st.f_frsize
    avail = st.f_bavail * st.f_frsize
    used = max(0, (st.f_blocks - st.f_bfree) * st.f_frsize)
    denom = used + avail
    pct = round((used / denom) * 100.0, 2) if denom > 0 else 0.0

    itotal = st.f_files
    ifree = st.f_favail
    iused = max(0, itotal - st.f_ffree)
    ipct = round((iused / itotal) * 100.0, 2) if itotal > 0 else 0.0
    return {
        "ok": True,
        "path": str(path),
        "total_bytes": total,
        "used_bytes": used,
        "avail_bytes": avail,
        "used_pct": pct,
        "inodes_total": itotal,
        "inodes_used": iused,
        "inodes_avail": ifree,
        "inodes_pct": ipct,
    }


def query_usrquota(
    path: Path,
    uid: int | None = None,
    mount_expectation: dict | None = None,
) -> dict:
    """Query Linux x86_64 usrquota via quotactl_fd; cleanly distinguishes MEASURED, NOT_APPLICABLE, and UNKNOWN."""
    m_exp = mount_expectation if mount_expectation is not None else detect_mount_quota_expectation(path)
    if m_exp.get("known") and not m_exp.get("quota_expected"):
        return {
            "supported": False,
            "quota_status": "NOT_APPLICABLE",
            "reason": m_exp.get("reason", "MOUNT_NO_USRQUOTA"),
            "quota_pct": None,
            "block_quota_pct": None,
            "inode_quota_pct": None,
        }

    if sys.platform != "linux" or platform.machine() != "x86_64":
        return {
            "supported": False,
            "quota_status": "UNKNOWN",
            "reason": f"UNSUPPORTED_PLATFORM:{sys.platform}/{platform.machine()}",
            "quota_pct": None,
            "block_quota_pct": None,
            "inode_quota_pct": None,
        }

    try:
        libc = ctypes.CDLL("libc.so.6", use_errno=True)
    except OSError as exc:
        return {
            "supported": False,
            "quota_status": "UNKNOWN",
            "reason": f"LIBC_UNAVAILABLE:{exc}",
            "quota_pct": None,
            "block_quota_pct": None,
            "inode_quota_pct": None,
        }

    if uid is None:
        uid = os.getuid()
    try:
        fd = os.open(str(path), os.O_RDONLY)
    except OSError as exc:
        return {
            "supported": False,
            "quota_status": "UNKNOWN",
            "errno": exc.errno,
            "reason": f"OPEN_FAILED:{classify_os_error(exc)}",
            "quota_pct": None,
            "block_quota_pct": None,
            "inode_quota_pct": None,
        }
    try:
        dq = _DqBlk()
        cmd = (_Q_GETQUOTA << 8) | _USRQUOTA
        rc = libc.syscall(_SYS_QUOTACTL_FD_X86_64, fd, cmd, uid, ctypes.byref(dq))
        if rc != 0:
            err = ctypes.get_errno()
            return {
                "supported": False,
                "quota_status": "UNKNOWN",
                "errno": err,
                "reason": f"QUOTACTL_FD_FAILED:errno={err}",
                "quota_pct": None,
                "block_quota_pct": None,
                "inode_quota_pct": None,
            }
        hard_bytes = dq.dqb_bhardlimit * 1024
        soft_bytes = dq.dqb_bsoftlimit * 1024
        limit_bytes = hard_bytes or soft_bytes
        cur_bytes = dq.dqb_curspace
        b_pct = round((cur_bytes / limit_bytes) * 100.0, 2) if limit_bytes > 0 else 0.0

        ilimit = dq.dqb_ihardlimit or dq.dqb_isoftlimit
        i_pct = round((dq.dqb_curinodes / ilimit) * 100.0, 2) if ilimit > 0 else 0.0
        return {
            "supported": True,
            "quota_status": "MEASURED",
            "reason": "OK",
            "curspace_bytes": cur_bytes,
            "bhardlimit_bytes": hard_bytes,
            "bsoftlimit_bytes": soft_bytes,
            "curinodes": dq.dqb_curinodes,
            "ihardlimit": dq.dqb_ihardlimit,
            "isoftlimit": dq.dqb_isoftlimit,
            "block_quota_pct": b_pct,
            "inode_quota_pct": i_pct,
            "quota_pct": max(b_pct, i_pct),
        }
    finally:
        os.close(fd)


def probe_writability(directory: Path, inodes_pct: float = 0.0) -> dict:
    """Atomic O_CREAT|O_EXCL writability probe; reports cleanup failure instead of swallowing it."""
    name = f".devbox-probe-{os.getpid()}-{time.monotonic_ns()}"
    target = directory / name
    flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL | getattr(os, "O_NOFOLLOW", 0)
    try:
        fd = os.open(str(target), flags, 0o600)
    except OSError as exc:
        return {
            "writable": False,
            "status": classify_os_error(exc, inodes_pct=inodes_pct),
            "errno": exc.errno,
            "errno_kind": "ACTUAL_ERRNO",
            "cleanup_ok": True,
            "error": str(exc),
        }
    write_exc: OSError | None = None
    try:
        os.write(fd, b"1")
    except OSError as exc:
        write_exc = exc
    finally:
        os.close(fd)

    cleanup_ok = True
    cleanup_err = ""
    try:
        os.unlink(str(target))
    except OSError as exc:
        cleanup_ok = False
        cleanup_err = f"{classify_os_error(exc)}:{exc}"

    if write_exc is not None:
        return {
            "writable": False,
            "status": classify_os_error(write_exc, inodes_pct=inodes_pct),
            "errno": write_exc.errno,
            "errno_kind": "ACTUAL_ERRNO",
            "cleanup_ok": cleanup_ok,
            "cleanup_error": cleanup_err,
            "error": str(write_exc),
        }
    return {
        "writable": True,
        "status": "OK" if cleanup_ok else "PROBE_CLEANUP_FAILED",
        "errno": 0,
        "errno_kind": "NONE",
        "cleanup_ok": cleanup_ok,
        "cleanup_error": cleanup_err,
    }
