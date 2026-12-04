#!/usr/bin/env python3
"""Phase C1 Targeted Acceptance Tests: R-01/R-02/R-03/R-04 Disk Check Hardening."""
import errno
import fcntl
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
BIN_DIR = REPO_ROOT / "bin"
LIB_DIR = REPO_ROOT / "lib"
sys.path.insert(0, str(LIB_DIR))

from devbox import devbox_disk_check as DC  # noqa: E402
from devbox import disk_probe as DP  # noqa: E402


class TestC1PhaseCDiskCheck(unittest.TestCase):
    def setUp(self):
        self.td = tempfile.TemporaryDirectory(prefix="devbox_c1_")
        self.tmp = Path(self.td.name)
        self.cfg_dir = self.tmp / "config"
        self.state_dir = self.tmp / "state"
        self.cfg_dir.mkdir()
        self.state_dir.mkdir()
        (self.cfg_dir / "config.toml").write_text(
            "version = 1\n[disk]\nwarn_pct = 85\nhigh_pct = 90\ncritical_pct = 95\n"
            "tmp_warn_pct = 80\ntmp_crit_pct = 90\nnotify = false\nalert_min_interval_sec = 1800\n",
            encoding="utf-8",
        )
        self.env = os.environ.copy()
        self.env["DEVBOX_ENV_CONFIG_DIR"] = str(self.cfg_dir)
        self.env["DEVBOX_ENV_STATE_DIR"] = str(self.state_dir)
        self.env["PYTHONPATH"] = str(LIB_DIR)

    def tearDown(self):
        for p in self.tmp.rglob("*"):
            try:
                if p.is_dir():
                    os.chmod(p, 0o755)
            except OSError:
                pass
        self.td.cleanup()

    def test_01_quota_not_applicable_vs_unknown_vs_measured_zero(self):
        """R-04: Distinguish NOT_APPLICABLE (mount has no usrquota), UNKNOWN (expected but unreadable), and MEASURED 0%."""
        mi_no_quota = "42 1 8:2 / / rw,relatime shared:1 - ext4 /dev/sda2 rw\n"
        exp_root = DP.detect_mount_quota_expectation(Path("/"), mountinfo_raw=mi_no_quota)
        self.assertTrue(exp_root["known"])
        self.assertFalse(exp_root["quota_expected"])
        q_root = DP.query_usrquota(Path("/"), mount_expectation=exp_root)
        self.assertEqual(q_root["quota_status"], "NOT_APPLICABLE")
        self.assertIsNone(q_root["quota_pct"])

        # Expected quota on /tmp that fails query => QUOTA_UNKNOWN / DEGRADED (never 0% OK!)
        st, lvl = DP.classify_probe_status(
            {"writable": True, "status": "OK", "cleanup_ok": True},
            used_pct=10.0,
            inodes_pct=10.0,
            quota_pct=None,
            quota_supported=False,
            quota_status="UNKNOWN",
        )
        self.assertEqual(st, "QUOTA_UNKNOWN")
        self.assertEqual(lvl, "DEGRADED")

        # Measured 0% quota => OK
        st2, lvl2 = DP.classify_probe_status(
            {"writable": True, "status": "OK", "cleanup_ok": True},
            used_pct=10.0,
            inodes_pct=10.0,
            quota_pct=0.0,
            quota_supported=True,
            quota_status="MEASURED",
        )
        self.assertEqual(st2, "OK")
        self.assertEqual(lvl2, "OK")

    def test_02_actual_errno_vs_threshold_severity_and_cleanup_failure(self):
        """R-01/R-04: Actual errno stays EDQUOT/ENOSPC; threshold exceedance is THRESHOLD_*; unlink error is DEGRADED."""
        st_th, lvl_th = DP.classify_probe_status(
            {"writable": True, "status": "OK", "cleanup_ok": True},
            used_pct=50.0,
            inodes_pct=10.0,
            quota_pct=96.0,
            quota_supported=True,
            quota_status="MEASURED",
        )
        self.assertEqual(st_th, "THRESHOLD_QUOTA_CRITICAL")
        self.assertEqual(lvl_th, "CRITICAL")

        st_cl, lvl_cl = DP.classify_probe_status(
            {"writable": True, "status": "PROBE_CLEANUP_FAILED", "cleanup_ok": False},
            used_pct=10.0,
            inodes_pct=10.0,
            quota_pct=0.0,
            quota_supported=True,
            quota_status="MEASURED",
        )
        self.assertEqual(st_cl, "PROBE_CLEANUP_FAILED")
        self.assertEqual(lvl_cl, "DEGRADED")

    def test_03_alert_dedupe_rate_limit_and_recovery_signal(self):
        """R-02: Alert transition -> dedupe suppression -> recovery signal end-to-end."""
        a1 = DC.evaluate_alert_transition(self.state_dir, "CRITICAL", "tmp EDQUOT", min_interval_sec=1800, notify_enabled=False, now=1000.0)
        self.assertEqual(a1["event"], "ALERT_EMITTED")
        self.assertEqual(a1["channels"], ["journal"])
        self.assertEqual(a1["notify_result"], "DISABLED_BY_CONFIG")

        a2 = DC.evaluate_alert_transition(self.state_dir, "CRITICAL", "tmp EDQUOT", min_interval_sec=1800, notify_enabled=False, now=1300.0)
        self.assertEqual(a2["event"], "ALERT_SUPPRESSED_DEDUPE")

        a3 = DC.evaluate_alert_transition(self.state_dir, "CRITICAL", "tmp EDQUOT", min_interval_sec=1800, notify_enabled=False, now=2900.0)
        self.assertEqual(a3["event"], "ALERT_REMINDER")

        a4 = DC.evaluate_alert_transition(self.state_dir, "OK", "recovered", min_interval_sec=1800, notify_enabled=False, now=3000.0)
        self.assertEqual(a4["event"], "RECOVERED")

    def test_04_json_plain_exit_consistency_on_log_failure_and_overlap_guard(self):
        """R-01/R-03: Log write error aligns JSON/plain/exit; overlapping lock skips cleanly."""
        os.chmod(self.state_dir, 0o555)
        try:
            pj = subprocess.run([str(BIN_DIR / "devbox-disk-check"), "--json", "--no-notify"], env=self.env, capture_output=True, text=True)
            pp = subprocess.run([str(BIN_DIR / "devbox-disk-check"), "--no-notify"], env=self.env, capture_output=True, text=True)
            self.assertEqual(pj.returncode, 12)
            self.assertEqual(pp.returncode, 12)
            dj = json.loads(pj.stdout)
            self.assertEqual(dj["level"], "CRITICAL")
            self.assertEqual(dj["log_write_error"], "EACCES")
            self.assertIn("level=CRITICAL", pp.stdout)
            self.assertIn("log_error=EACCES", pp.stdout)
        finally:
            os.chmod(self.state_dir, 0o755)

        # Overlapping execution guard
        lock_file = self.state_dir / "disk-check.lock"
        fd = os.open(str(lock_file), os.O_CREAT | os.O_RDWR, 0o600)
        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        try:
            po = subprocess.run([str(BIN_DIR / "devbox-disk-check"), "--json", "--no-notify"], env=self.env, capture_output=True, text=True)
            self.assertEqual(po.returncode, 0)
            self.assertTrue(json.loads(po.stdout).get("skipped"))
        finally:
            fcntl.flock(fd, fcntl.LOCK_UN)
            os.close(fd)

    def test_05_systemd_unit_files_have_5m_cadence_and_success_exit_status(self):
        """R-03: Verify systemd unit/timer templates configure 5m cadence and SuccessExitStatus=0 10 11 12."""
        svc = (REPO_ROOT / "systemd" / "devbox-disk-check.service").read_text(encoding="utf-8")
        tmr = (REPO_ROOT / "systemd" / "devbox-disk-check.timer").read_text(encoding="utf-8")
        self.assertIn("SuccessExitStatus=0 10 11 12", svc)
        self.assertIn("Type=oneshot", svc)
        self.assertIn("OnUnitActiveSec=5m", tmr)


if __name__ == "__main__":
    unittest.main(verbosity=2)
