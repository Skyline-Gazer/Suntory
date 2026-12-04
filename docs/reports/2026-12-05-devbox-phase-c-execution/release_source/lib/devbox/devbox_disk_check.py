#!/usr/bin/env python3
"""devbox-disk-check (Phase C1) - root + /tmp + usrquota + atomic writability + local alert/recovery."""
from __future__ import annotations

import argparse
import fcntl
import json
import os
import subprocess
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from devbox import disk_probe as DP  # noqa: E402
from devbox import policy as P  # noqa: E402

EXIT_BY_LEVEL = {"OK": 0, "WARN": 10, "DEGRADED": 11, "HIGH": 11, "CRITICAL": 12}
LEVEL_RANK = {"OK": 0, "WARN": 1, "DEGRADED": 2, "HIGH": 2, "CRITICAL": 3}
LOG_SOFT_CAP_BYTES = 10 * 1024 * 1024  # 10 MiB advisory cap; never deletes existing logs


def evaluate_alert_transition(
    state_dir: Path,
    level: str,
    reason: str,
    min_interval_sec: int = 1800,
    notify_enabled: bool = True,
    now: float | None = None,
) -> dict:
    """Rate-limited, deduplicated local alert + recovery state machine (journal + optional notify-send)."""
    ts = now if now is not None else time.time()
    state_file = state_dir / "disk-alert-state.json"
    prev: dict = {}
    if state_file.is_file():
        try:
            prev = json.loads(state_file.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            prev = {}

    prev_level = prev.get("level", "OK")
    last_alert_ts = float(prev.get("last_alert_ts", 0.0))

    event = "NONE"
    if level != "OK":
        if prev_level == "OK" or LEVEL_RANK.get(level, 0) > LEVEL_RANK.get(prev_level, 0):
            event = "ALERT_EMITTED"
        elif (ts - last_alert_ts) >= min_interval_sec:
            event = "ALERT_REMINDER"
        else:
            event = "ALERT_SUPPRESSED_DEDUPE"
    elif prev_level != "OK":
        event = "RECOVERED"

    channels = ["journal"]
    notify_result = "SKIPPED"
    if event in ("ALERT_EMITTED", "ALERT_REMINDER", "RECOVERED"):
        if notify_enabled and P.which("notify-send") and os.environ.get("DBUS_SESSION_BUS_ADDRESS"):
            urgency = "critical" if level == "CRITICAL" else "normal"
            summary = f"DevBox disk {event}: {level}"
            try:
                proc = subprocess.run(
                    ["notify-send", "-u", urgency, summary, reason],
                    capture_output=True,
                    text=True,
                    timeout=3,
                )
                if proc.returncode == 0:
                    channels.append("notify-send")
                    notify_result = "DELIVERED"
                else:
                    notify_result = f"FAILED_RC_{proc.returncode}"
            except (OSError, subprocess.TimeoutExpired) as exc:
                notify_result = f"FAILED:{exc}"
        elif not notify_enabled:
            notify_result = "DISABLED_BY_CONFIG"
        else:
            notify_result = "UNAVAILABLE_NO_DBUS_OR_BIN"

    new_state = {
        "level": level,
        "reason": reason,
        "last_event": event,
        "last_checked_ts": ts,
        "last_alert_ts": ts if event in ("ALERT_EMITTED", "ALERT_REMINDER") else last_alert_ts,
    }
    state_write_error = None
    try:
        state_dir.mkdir(parents=True, exist_ok=True)
        tmp = state_file.with_suffix(".json.tmp")
        tmp.write_text(json.dumps(new_state, indent=2), encoding="utf-8")
        os.replace(tmp, state_file)
    except OSError as exc:
        state_write_error = DP.classify_os_error(exc)

    return {
        "event": event,
        "previous_level": prev_level,
        "channels": channels,
        "notify_result": notify_result,
        "state_write_error": state_write_error,
    }


def run_probe(
    root_path: Path | None = None,
    tmp_path: Path | None = None,
    synthetic_override: dict | None = None,
) -> dict:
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

    if synthetic_override is not None:
        root_info = synthetic_override["root_info"]
        root_quota = synthetic_override["root_quota"]
        root_write = synthetic_override["root_write"]
        tmp_info = synthetic_override["tmp_info"]
        tmp_quota = synthetic_override["tmp_quota"]
        tmp_write = synthetic_override["tmp_write"]
    else:
        r_path = root_path or P.HOME
        r_probe_dir = P.STATE_DIR if P.STATE_DIR.exists() else r_path
        root_info = DP.statvfs_usage(r_path)
        root_quota = DP.query_usrquota(r_path)
        root_write = DP.probe_writability(r_probe_dir, inodes_pct=root_info["inodes_pct"])

        t_path = tmp_path or Path("/tmp")
        tmp_info = DP.statvfs_usage(t_path)
        tmp_quota = DP.query_usrquota(t_path)
        tmp_write = DP.probe_writability(t_path, inodes_pct=tmp_info["inodes_pct"])

    root_status, root_level = DP.classify_probe_status(
        root_write,
        used_pct=root_info["used_pct"],
        inodes_pct=root_info["inodes_pct"],
        quota_pct=root_quota.get("quota_pct"),
        quota_supported=root_quota.get("supported", False),
        warn=warn,
        high=high,
        critical=critical,
        quota_status=root_quota.get("quota_status"),
        statvfs_ok=root_info.get("ok", True),
    )

    tmp_status, tmp_level = DP.classify_probe_status(
        tmp_write,
        used_pct=tmp_info["used_pct"],
        inodes_pct=tmp_info["inodes_pct"],
        quota_pct=tmp_quota.get("quota_pct"),
        quota_supported=tmp_quota.get("supported", False),
        warn=tmp_warn,
        high=tmp_high,
        critical=tmp_crit,
        quota_status=tmp_quota.get("quota_status"),
        statvfs_ok=tmp_info.get("ok", True),
    )

    overall = root_level if LEVEL_RANK[root_level] >= LEVEL_RANK[tmp_level] else tmp_level
    return {
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
        "level": overall,
        "root": {
            **root_info,
            "quota": root_quota,
            "quota_status": root_quota.get("quota_status", "UNKNOWN"),
            "quota_pct": root_quota.get("quota_pct"),
            "write_probe": root_write,
            "write_probe_status": root_write["status"],
            "status": root_status,
            "level": root_level,
        },
        "tmp": {
            **tmp_info,
            "quota": tmp_quota,
            "quota_status": tmp_quota.get("quota_status", "UNKNOWN"),
            "quota_pct": tmp_quota.get("quota_pct"),
            "write_probe": tmp_write,
            "write_probe_status": tmp_write["status"],
            "status": tmp_status,
            "level": tmp_level,
        },
        "notify": bool(cfg.get("notify", True)),
        "alert_min_interval_sec": int(cfg.get("alert_min_interval_sec", 1800)),
    }


def _acquire_non_overlapping_lock(state_dir: Path) -> int | None:
    try:
        state_dir.mkdir(parents=True, exist_ok=True)
        fd = os.open(str(state_dir / "disk-check.lock"), os.O_CREAT | os.O_RDWR, 0o600)
        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        return fd
    except BlockingIOError:
        return -1
    except OSError:
        return None


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="devbox-disk-check")
    parser.add_argument("--json", action="store_true", help="Emit structured JSON telemetry")
    parser.add_argument("--no-notify", action="store_true", help="Disable desktop notify-send for this run")
    args = parser.parse_args(argv)

    lock_fd = _acquire_non_overlapping_lock(P.STATE_DIR)
    if lock_fd == -1:
        msg = "devbox-disk-check: overlapping execution skipped (lock held)"
        if args.json:
            print(json.dumps({"level": "OK", "skipped": True, "reason": "OVERLAPPING_EXECUTION"}))
        else:
            print(msg)
        return 0

    try:
        result = run_probe()
        # Append disk.log BEFORE emitting JSON/plain output so severity agrees across all channels
        log_path = P.STATE_DIR / "disk.log"
        log_error = None
        log_size = 0
        try:
            P.ensure_dirs()
            tmp_q_str = f"{result['tmp']['quota_pct']}%" if result["tmp"]["quota_pct"] is not None else result["tmp"]["quota_status"]
            prelim_line = (
                f"{result['timestamp']} level={result['level']} "
                f"root={result['root']['used_pct']}% root_status={result['root']['status']} "
                f"root_inodes={result['root']['inodes_pct']}% "
                f"tmp_quota={tmp_q_str} tmp_status={result['tmp']['status']} "
                f"tmp_write={result['tmp']['write_probe_status']} "
                f"avail={P.human_bytes(result['root']['avail_bytes'])}"
            )
            with log_path.open("a", encoding="utf-8") as handle:
                handle.write(prelim_line + "\n")
            log_size = log_path.stat().st_size
        except OSError as exc:
            log_error = DP.classify_os_error(exc)
            result["log_write_error"] = log_error
            if LEVEL_RANK[result["level"]] < LEVEL_RANK["CRITICAL"]:
                result["level"] = "CRITICAL"

        result["log_retention"] = {
            "disk_log_bytes": log_size,
            "soft_cap_bytes": LOG_SOFT_CAP_BYTES,
            "exceeds_soft_cap": log_size >= LOG_SOFT_CAP_BYTES,
            "policy": "ADVISORY_ONLY_NO_AUTO_DELETE",
        }

        reason = (
            f"root={result['root']['used_pct']}%({result['root']['status']}) "
            f"tmp_quota={result['tmp']['quota_pct'] if result['tmp']['quota_pct'] is not None else result['tmp']['quota_status']}"
            f"({result['tmp']['status']})"
        )
        alert = evaluate_alert_transition(
            P.STATE_DIR,
            level=result["level"],
            reason=reason,
            min_interval_sec=result["alert_min_interval_sec"],
            notify_enabled=(result["notify"] and not args.no_notify),
        )
        result["alert"] = alert

        tmp_q_str = f"{result['tmp']['quota_pct']}%" if result["tmp"]["quota_pct"] is not None else result["tmp"]["quota_status"]
        line = (
            f"{result['timestamp']} level={result['level']} "
            f"root={result['root']['used_pct']}% root_status={result['root']['status']} "
            f"root_inodes={result['root']['inodes_pct']}% "
            f"tmp_quota={tmp_q_str} tmp_status={result['tmp']['status']} "
            f"tmp_write={result['tmp']['write_probe_status']} "
            f"alert={alert['event']} avail={P.human_bytes(result['root']['avail_bytes'])}"
        )
        if log_error:
            line += f" log_error={log_error}"

        if args.json:
            print(json.dumps(result, indent=2))
        else:
            print(line)
            if alert["event"] in ("ALERT_EMITTED", "ALERT_REMINDER", "RECOVERED"):
                print(
                    f"DEVBOX_DISK_ALERT event={alert['event']} level={result['level']} "
                    f"channels={','.join(alert['channels'])} notify={alert['notify_result']} {reason}",
                    file=sys.stderr,
                )

        return EXIT_BY_LEVEL.get(result["level"], 12)
    finally:
        if lock_fd is not None and lock_fd >= 0:
            try:
                fcntl.flock(lock_fd, fcntl.LOCK_UN)
                os.close(lock_fd)
            except OSError:
                pass


if __name__ == "__main__":
    sys.exit(main())
