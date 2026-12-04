#!/usr/bin/env python3
"""Frozen Acceptance Tests for Builder A: devbox-disk-check."""
import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
LIB_DIR = REPO_ROOT / "lib"
sys.path.insert(0, str(LIB_DIR))


class TestDiskCheck(unittest.TestCase):
    def setUp(self):
        self.td = tempfile.TemporaryDirectory(prefix="devbox_t_disk_")
        self.tmp = Path(self.td.name)
        self.cfg_dir = self.tmp / "config"
        self.state_dir = self.tmp / "state"
        self.cfg_dir.mkdir()
        self.state_dir.mkdir()
        (self.cfg_dir / "config.toml").write_text(
            "version = 1\n[disk]\nwarn_pct = 85\nhigh_pct = 90\ncritical_pct = 95\n"
            "tmp_warn_pct = 80\ntmp_crit_pct = 90\nnotify = false\n",
            encoding="utf-8",
        )
        self.env = os.environ.copy()
        self.env["DEVBOX_ENV_CONFIG_DIR"] = str(self.cfg_dir)
        self.env["DEVBOX_ENV_STATE_DIR"] = str(self.state_dir)
        self.env["PYTHONPATH"] = str(LIB_DIR)

    def tearDown(self):
        self.td.cleanup()

    def test_01_live_tmp_quota_and_nonzero_exit(self):
        """Live /tmp is at >99% usrquota (EDQUOT). Baseline erroneously reports level=OK and exits 0."""
        proc = subprocess.run(
            [sys.executable, str(LIB_DIR / "devbox" / "devbox_disk_check.py"), "--json"],
            env=self.env,
            capture_output=True,
            text=True,
        )
        # Must support --json, detect /tmp quota/writability pressure, and exit non-zero
        self.assertNotEqual(proc.returncode, 0, f"Expected non-zero exit on live /tmp pressure, got 0. stdout={proc.stdout}")
        data = json.loads(proc.stdout)
        self.assertIn("tmp", data)
        self.assertIn(data["level"], ("WARN", "HIGH", "CRITICAL"))
        self.assertGreaterEqual(data["tmp"].get("quota_pct", 0), 80.0)
        self.assertIn(data["tmp"].get("write_probe_status"), ("EDQUOT", "ENOSPC", "OK"))

    def test_02_error_taxonomy_and_levels_order(self):
        """disk_probe must classify EDQUOT, ENOSPC, EACCES, EROFS, INODE, UNKNOWN and respect LEVELS."""
        import errno
        from devbox import disk_probe  # noqa: E402

        self.assertEqual(disk_probe.classify_os_error(OSError(errno.EDQUOT, "Disk quota exceeded")), "EDQUOT")
        self.assertEqual(disk_probe.classify_os_error(OSError(errno.ENOSPC, "No space left")), "ENOSPC")
        self.assertEqual(disk_probe.classify_os_error(OSError(errno.EACCES, "Permission denied")), "EACCES")
        self.assertEqual(disk_probe.classify_os_error(OSError(errno.EROFS, "Read-only fs")), "EROFS")
        self.assertEqual(disk_probe.classify_os_error(OSError(errno.EIO, "Other")), "UNKNOWN")

        # Configurable thresholds must override hardcoded LEVELS
        lvl = disk_probe.evaluate_level(82.0, warn=80, high=90, critical=95)
        self.assertEqual(lvl, "WARN")
        lvl2 = disk_probe.evaluate_level(91.0, warn=80, high=90, critical=95)
        self.assertEqual(lvl2, "HIGH")
        lvl3 = disk_probe.evaluate_level(96.0, warn=80, high=90, critical=95)
        self.assertEqual(lvl3, "CRITICAL")

    def test_03_atomic_writability_probe_leaves_no_artifacts(self):
        """Writability probe on writable ext4 dir succeeds and leaves zero leftover files."""
        from devbox import disk_probe

        probe_dir = self.tmp / "writable"
        probe_dir.mkdir()
        res = disk_probe.probe_writability(probe_dir)
        self.assertEqual(res["status"], "OK")
        self.assertEqual(list(probe_dir.iterdir()), [])


if __name__ == "__main__":
    unittest.main(verbosity=2)
