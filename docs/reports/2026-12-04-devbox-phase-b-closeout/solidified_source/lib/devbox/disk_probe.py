"""Filesystem, inode, Linux quotactl_fd usrquota (bytes+inodes), and atomic writability probes."""
from __future__ import annotations

import ctypes
import errno
import os
import time
from pathlib import Path

_SYS_QUOTACTL_FD = 443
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


def classify_probe_status(
    write_probe: dict,
    used_pct: float,
    inodes_pct: float,
    quota_pct: float,
    quota_supported: bool = True,
    warn: float = 85.0,
    high: float = 90.0,
    critical: float = 95.0,
) -> tuple[str, str]:
    """Return (status_code, severity_level) covering OK, EDQUOT, ENOSPC, EACCES, EROFS, INODE, UNKNOWN."""
    w_status = write_probe.get("status", "UNKNOWN")
    if not write_probe.get("writable", False):
        if w_status == "ENOSPC" and inodes_pct >= 99.0:
            return "INODE", "CRITICAL"
        if w_status in ("EDQUOT", "ENOSPC", "EACCES", "EROFS", "INODE"):
            return w_status, "CRITICAL"
        return "UNKNOWN", "CRITICAL"
    if inodes_pct >= critical:
        return "INODE", "CRITICAL"
    if quota_pct >= critical:
        return "EDQUOT", "CRITICAL"
    if used_pct >= critical:
        return "ENOSPC", "CRITICAL"
    if not quota_supported and write_probe.get("quota_required", False):
        return "UNKNOWN", "HIGH"
    return "OK", evaluate_level(max(used_pct, inodes_pct, quota_pct), warn=warn, high=high, critical=critical)


def statvfs_usage(path: Path) -> dict:
    st = os.statvfs(str(path))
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


def query_usrquota(path: Path, uid: int | None = None) -> dict:
    """Query Linux usrquota (blocks + inodes) via quotactl_fd (zero external CLI/root needed)."""
    if uid is None:
        uid = os.getuid()
    libc = ctypes.CDLL("libc.so.6", use_errno=True)
    try:
        fd = os.open(str(path), os.O_RDONLY)
    except OSError as exc:
        return {"supported": False, "errno": exc.errno, "quota_pct": 0.0, "block_quota_pct": 0.0, "inode_quota_pct": 0.0}
    try:
        dq = _DqBlk()
        cmd = (_Q_GETQUOTA << 8) | _USRQUOTA
        rc = libc.syscall(_SYS_QUOTACTL_FD, fd, cmd, uid, ctypes.byref(dq))
        if rc != 0:
            err = ctypes.get_errno()
            return {"supported": False, "errno": err, "quota_pct": 0.0, "block_quota_pct": 0.0, "inode_quota_pct": 0.0}
        hard_bytes = dq.dqb_bhardlimit * 1024
        soft_bytes = dq.dqb_bsoftlimit * 1024
        limit_bytes = hard_bytes or soft_bytes
        cur_bytes = dq.dqb_curspace
        b_pct = round((cur_bytes / limit_bytes) * 100.0, 2) if limit_bytes > 0 else 0.0

        ilimit = dq.dqb_ihardlimit or dq.dqb_isoftlimit
        i_pct = round((dq.dqb_curinodes / ilimit) * 100.0, 2) if ilimit > 0 else 0.0
        return {
            "supported": True,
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
    """Atomic O_CREAT|O_EXCL writability probe that leaves zero files behind."""
    name = f".devbox-probe-{os.getpid()}-{time.monotonic_ns()}"
    target = directory / name
    flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL | getattr(os, "O_NOFOLLOW", 0)
    try:
        fd = os.open(str(target), flags, 0o600)
    except OSError as exc:
        return {"writable": False, "status": classify_os_error(exc, inodes_pct=inodes_pct), "errno": exc.errno, "error": str(exc)}
    try:
        os.write(fd, b"1")
    except OSError as exc:
        return {"writable": False, "status": classify_os_error(exc, inodes_pct=inodes_pct), "errno": exc.errno, "error": str(exc)}
    finally:
        os.close(fd)
        try:
            os.unlink(str(target))
        except OSError:
            pass
    return {"writable": True, "status": "OK", "errno": 0}
