#!/usr/bin/env python3
"""Frozen Acceptance Tests for Builder B: devbox-install, D2 Bypass Audit, D6 Multi-Version."""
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


class TestInstallD2D6(unittest.TestCase):
    def setUp(self):
        self.td = tempfile.TemporaryDirectory(prefix="devbox_t_inst_")
        self.tmp = Path(self.td.name)
        self.cfg_dir = self.tmp / "config"
        self.state_dir = self.tmp / "state"
        self.cfg_dir.mkdir()
        self.state_dir.mkdir()
        (self.cfg_dir / "config.toml").write_text(
            'version = 1\n[install]\ndefault_backend = "native"\n'
            f'store_lock = "{self.state_dir}/install.lock"\n'
            "space_warn_pct = 85\nspace_refuse_pct = 95\n",
            encoding="utf-8",
        )
        self.env = os.environ.copy()
        self.env["DEVBOX_ENV_CONFIG_DIR"] = str(self.cfg_dir)
        self.env["DEVBOX_ENV_STATE_DIR"] = str(self.state_dir)
        self.env["PYTHONPATH"] = str(LIB_DIR)

    def tearDown(self):
        self.td.cleanup()

    def test_01_refuses_tmpfs_target(self):
        """devbox-install must refuse installing inside tmpfs (/tmp) fail-closed (exit 2)."""
        from devbox import install_engine as IE

        res = IE.check_install_target_fs(Path("/tmp"))
        self.assertFalse(res["allowed"])
        self.assertEqual(res["fstype"], "tmpfs")

        # Also test CLI refusal when targeting /tmp (read-only check, writes nothing to /tmp)
        proc = subprocess.run(
            [sys.executable, str(LIB_DIR / "devbox" / "devbox_install.py"), "plan", "--path", "/tmp"],
            env=self.env,
            capture_output=True,
            text=True,
        )
        self.assertEqual(proc.returncode, 2, f"Expected exit 2 for tmpfs target, got {proc.returncode}: {proc.stdout} {proc.stderr}")

    def test_02_d6_multiversion_and_node_abi_telemetry(self):
        """D6: Dynamic store discovery (no hardcoded unverified mappings), Node ABI 137, real block/inode deltas."""
        from devbox import install_engine as IE

        tel = IE.collect_toolchain_telemetry()
        self.assertEqual(tel["node"]["abi"], "137")
        self.assertEqual(tel["node"]["version"], "v24.22.3")
        self.assertRegex(tel["pnpm"]["version"], r"^(10|11|12)\.")
        self.assertIn("11.", tel["npm"]["version"])
        self.assertIn("1.", tel["bun"]["version"])
        self.assertTrue(len(tel["observed_pnpm_store_dirs"]) >= 1)

        # Real ext4 block & inode delta measurement on hardlink sharing
        store_dir = self.tmp / "ext4_store"
        store_dir.mkdir()
        blob = store_dir / "pkg_blob.bin"
        blob.write_bytes(b"X" * 65536)

        proj1 = self.tmp / "proj1" / "node_modules"
        proj2 = self.tmp / "proj2" / "node_modules"
        proj1.mkdir(parents=True)
        proj2.mkdir(parents=True)

        before = IE.measure_dir_blocks_and_inodes(self.tmp)
        os.link(blob, proj1 / "pkg_blob.bin")
        after_first = IE.measure_dir_blocks_and_inodes(self.tmp)
        os.link(blob, proj2 / "pkg_blob.bin")
        after_second = IE.measure_dir_blocks_and_inodes(self.tmp)

        # Hardlink adds 0 new 512B disk blocks
        self.assertEqual(after_first["allocated_bytes"], before["allocated_bytes"])
        self.assertEqual(after_second["allocated_bytes"], after_first["allocated_bytes"])

    def test_03_per_store_flock_and_d2_bypass_detection(self):
        """Per-store flock serializes concurrent writers; D2 bypasses explicitly classified UNCOVERED."""
        from devbox import install_engine as IE

        lock_path = self.state_dir / "store.lock"
        with IE.store_flock(lock_path, timeout_sec=2.0):
            # Non-blocking second acquisition in child must fail/timeout
            proc = subprocess.run(
                [
                    sys.executable,
                    "-c",
                    f"import sys; sys.path.insert(0, {str(LIB_DIR)!r}); "
                    f"from devbox import install_engine as IE; "
                    f"from pathlib import Path; "
                    f"IE.store_flock(Path({str(lock_path)!r}), timeout_sec=0.1).__enter__()",
                ],
                capture_output=True,
                text=True,
            )
            self.assertNotEqual(proc.returncode, 0)

        audit = IE.audit_d2_bypass_paths()
        self.assertEqual(audit["direct_native_pnpm"], "UNCOVERED")
        self.assertEqual(audit["direct_absolute_binary"], "UNCOVERED")
        self.assertEqual(audit["subprocess_child_install"], "UNCOVERED")
        self.assertEqual(audit["devbox_install_wrapper"], "COVERED")


if __name__ == "__main__":
    unittest.main(verbosity=2)
