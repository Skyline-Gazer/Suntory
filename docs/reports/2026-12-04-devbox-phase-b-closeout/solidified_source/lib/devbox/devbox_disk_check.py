#!/usr/bin/env python3
"""devbox-disk-check - root + /tmp + usrquota (bytes & inodes) + atomic writability probe."""
from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from devbox import disk_probe as DP  # noqa: E402
from devbox import policy as P  # noqa: E402

EXIT_BY_LEVEL = {"OK": 0, "WARN": 10, "HIGH": 11, "CRITICAL": 12}
LEVEL_RANK = {"OK": 0, "WARN": 1, "HIGH": 2, "CRITICAL": 3}


def run_probe() -> dict:
    try:
        cfg_all = P.load_config()
    except P.PolicyError:
        cfg_all = {}
    cfg = cfg_all.get("disk", {}) or {}
    warn = float(cfg.get("warn_pct", 85))
    high = float(cfg.get("high_pct", 90))
    critical = float(cfg.get("critical_pct", 95))
    tmp_warn = float(cfg.get("tmp_warn_pct", 80))
    tmp_crit = float(cfg.get("tmp_crit_pct", 90))
    tmp_high = max(tmp_warn, (tmp_warn + tmp_crit) / 2.0)

    root_probe_dir = P.STATE_DIR if P.STATE_DIR.exists() else P.HOME
    root_info = DP.statvfs_usage(P.HOME)
    root_quota = DP.query_usrquota(P.HOME)
    root_write = DP.probe_writability(root_probe_dir, inodes_pct=root_info["inodes_pct"])
    root_status, root_level = DP.classify_probe_status(
        root_write,
        used_pct=root_info["used_pct"],
        inodes_pct=root_info["inodes_pct"],
        quota_pct=root_quota.get("quota_pct", 0.0),
        quota_supported=root_quota.get("supported", False),
        warn=warn,
        high=high,
        critical=critical,
    )

    tmp_path = Path("/tmp")
    tmp_info = DP.statvfs_usage(tmp_path)
    tmp_quota = DP.query_usrquota(tmp_path)
    tmp_write = DP.probe_writability(tmp_path, inodes_pct=tmp_info["inodes_pct"])
    tmp_status, tmp_level = DP.classify_probe_status(
        tmp_write,
        used_pct=tmp_info["used_pct"],
        inodes_pct=tmp_info["inodes_pct"],
        quota_pct=tmp_quota.get("quota_pct", 0.0),
        quota_supported=tmp_quota.get("supported", False),
        warn=tmp_warn,
        high=tmp_high,
        critical=tmp_crit,
    )

    overall = root_level if LEVEL_RANK[root_level] >= LEVEL_RANK[tmp_level] else tmp_level
    return {
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
        "level": overall,
        "root": {
            **root_info,
            "quota": root_quota,
            "quota_pct": root_quota.get("quota_pct", 0.0),
            "write_probe": root_write,
            "write_probe_status": root_write["status"],
            "status": root_status,
            "level": root_level,
        },
        "tmp": {
            **tmp_info,
            "quota": tmp_quota,
            "quota_pct": tmp_quota.get("quota_pct", 0.0),
            "write_probe": tmp_write,
            "write_probe_status": tmp_write["status"],
            "status": tmp_status,
            "level": tmp_level,
        },
        "notify": bool(cfg.get("notify", True)),
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="devbox-disk-check")
    parser.add_argument("--json", action="store_true", help="Emit structured JSON telemetry")
    args = parser.parse_args(argv)

    result = run_probe()
    line = (
        f"{result['timestamp']} level={result['level']} "
        f"root={result['root']['used_pct']}% root_status={result['root']['status']} "
        f"root_inodes={result['root']['inodes_pct']}% "
        f"tmp_quota={result['tmp']['quota_pct']}% tmp_status={result['tmp']['status']} "
        f"tmp_write={result['tmp']['write_probe_status']} "
        f"avail={P.human_bytes(result['root']['avail_bytes'])}"
    )
    # Guard log write so a full or read-only root filesystem never crashes telemetry output
    log_error = None
    try:
        P.ensure_dirs()
        with (P.STATE_DIR / "disk.log").open("a", encoding="utf-8") as handle:
            handle.write(line + "\n")
    except OSError as exc:
        log_error = DP.classify_os_error(exc)
        result["log_write_error"] = log_error
        if LEVEL_RANK[result["level"]] < LEVEL_RANK["CRITICAL"]:
            result["level"] = "CRITICAL"

    if args.json:
        print(json.dumps(result, indent=2))
    else:
        print(line)
        if log_error:
            print(f"devbox-disk-check: warning: disk.log write failed ({log_error})", file=sys.stderr)

    return EXIT_BY_LEVEL.get(result["level"], 12)


if __name__ == "__main__":
    sys.exit(main())
