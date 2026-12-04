#!/usr/bin/env python3
"""F5 Real CLI Callability (shell + systemd-like minimal env) & Maintenance-Window Reclamation Tests."""
import json
import os
import subprocess
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
BIN_DIR = REPO_ROOT / "bin"


class TestF5CallabilityAndLifecycle(unittest.TestCase):
    def setUp(self):
        self.td = tempfile.TemporaryDirectory(prefix="devbox_f5_")
        self.tmp = Path(self.td.name)
        self.fake_home = self.tmp / "home"
        self.cfg_dir = self.fake_home / ".config" / "devbox-env"
        self.state_dir = self.fake_home / ".local" / "state" / "devbox"
        self.ws_root = self.fake_home / "workspace"
        self.m_root = self.fake_home / "multica_workspaces"
        for d in (self.fake_home, self.cfg_dir, self.state_dir, self.ws_root, self.m_root):
            d.mkdir(parents=True, exist_ok=True)
        (self.cfg_dir / "config.toml").write_text(
            f'version = 1\n[disk]\nwarn_pct = 85\nhigh_pct = 90\ncritical_pct = 95\nnotify = false\n'
            f'[clean]\nroots = ["{self.ws_root}", "{self.m_root}"]\nagent_worktree_roots = []\nmin_idle_seconds = 0\n',
            encoding="utf-8",
        )
        # Minimal systemd --user compatible environment (no interactive shell rc, no PYTHONPATH)
        self.systemd_env = {
            "HOME": str(self.fake_home),
            "PATH": f"{BIN_DIR}:/usr/local/bin:/usr/bin:/bin",
            "TMPDIR": str(self.tmp),
            "DEVBOX_ENV_CONFIG_DIR": str(self.cfg_dir),
            "DEVBOX_ENV_STATE_DIR": str(self.state_dir),
        }

    def tearDown(self):
        self.td.cleanup()

    def test_01_all_three_executables_callable_under_minimal_systemd_env(self):
        """Real bin/devbox-disk-check, bin/devbox-install, bin/devbox-clean callable via PATH in env -i."""
        # 1. devbox-disk-check --json
        p_dsk = subprocess.run(["devbox-disk-check", "--json"], env=self.systemd_env, capture_output=True, text=True)
        self.assertNotEqual(p_dsk.returncode, 0)
        dsk_data = json.loads(p_dsk.stdout)
        self.assertIn(dsk_data["level"], ("WARN", "HIGH", "CRITICAL"))

        # 2. devbox-install plan --path /tmp (must refuse tmpfs with exit 2)
        p_ins = subprocess.run(["devbox-install", "plan", "--path", "/tmp"], env=self.systemd_env, capture_output=True, text=True)
        self.assertEqual(p_ins.returncode, 2)

        # 3. devbox-clean apply without --plan-id (must fail-closed with exit 2)
        p_cln = subprocess.run(["devbox-clean", "apply"], env=self.systemd_env, capture_output=True, text=True)
        self.assertEqual(p_cln.returncode, 2)

        # 4. devbox-clean finalize --dry-run
        p_fin = subprocess.run(["devbox-clean", "finalize", "--issue", "THEB-100", "--dry-run"], env=self.systemd_env, capture_output=True, text=True)
        self.assertEqual(p_fin.returncode, 0)
        self.assertTrue(json.loads(p_fin.stdout)["dry_run"])

    def test_02_online_multica_refused_vs_maintenance_window_batch_reclaim(self):
        """F5: Online Multica-managed dir refused for auto-delete; allowed only in maintenance window with daemon stopped."""
        bare = self.tmp / "remote.git"
        main_repo = self.ws_root / "suntory"
        subprocess.run(["git", "init", "--bare", str(bare)], check=True, capture_output=True)
        subprocess.run(["git", "init", str(main_repo)], check=True, capture_output=True)
        subprocess.run(["git", "-C", str(main_repo), "config", "user.name", "T"], check=True)
        subprocess.run(["git", "-C", str(main_repo), "config", "user.email", "t@local"], check=True)
        (main_repo / "a.txt").write_text("hi\n", encoding="utf-8")
        subprocess.run(["git", "-C", str(main_repo), "add", "."], check=True)
        subprocess.run(["git", "-C", str(main_repo), "commit", "-m", "init"], check=True, capture_output=True)
        subprocess.run(["git", "-C", str(main_repo), "remote", "add", "origin", str(bare)], check=True)
        subprocess.run(["git", "-C", str(main_repo), "push", "-u", "origin", "HEAD"], check=True, capture_output=True)

        m_wt = self.m_root / "run-done-001"
        subprocess.run(["git", "-C", str(main_repo), "worktree", "add", "-b", "feat/m1", str(m_wt)], check=True, capture_output=True)
        subprocess.run(["git", "-C", str(m_wt), "push", "-u", "origin", "feat/m1"], check=True, capture_output=True)

        # Online auto-delete MUST be refused
        p_online = subprocess.run(
            ["devbox-clean", "plan", str(m_wt), "--main-repo", str(main_repo), "--auto-delete"],
            env=self.systemd_env,
            capture_output=True,
            text=True,
        )
        self.assertEqual(p_online.returncode, 0, p_online.stderr)
        plan_online = json.loads(p_online.stdout)
        self.assertEqual(len(plan_online["safe_targets"]), 0)
        self.assertTrue(any("MULTICA_NATIVE_GC_MUTEX_UNPROVEN" in r for r in plan_online["all_evaluated"][0]["reasons"]))

        # Even with --maintenance-window --daemon-stopped, if daemon is ACTUALLY running, MUST refuse
        running_cli = self.tmp / "multica_running.sh"
        running_cli.write_text("#!/bin/sh\necho 'Daemon: running'\n", encoding="utf-8")
        running_cli.chmod(0o755)
        env_running = {**self.systemd_env, "DEVBOX_MULTICA_BIN": str(running_cli)}
        p_still_run = subprocess.run(
            ["devbox-clean", "plan", str(m_wt), "--maintenance-window", "--daemon-stopped"],
            env=env_running,
            capture_output=True,
            text=True,
        )
        plan_still = json.loads(p_still_run.stdout)
        self.assertEqual(len(plan_still["safe_targets"]), 0)
        self.assertTrue(any("MULTICA_DAEMON_STILL_RUNNING" in r for r in plan_still["all_evaluated"][0]["reasons"]))

        # Safe maintenance window (daemon verified stopped via CLI + no daemon.pid) succeeds end-to-end
        stopped_cli = self.tmp / "multica_stopped.sh"
        stopped_cli.write_text("#!/bin/sh\necho 'Daemon: stopped'\n", encoding="utf-8")
        stopped_cli.chmod(0o755)
        env_stopped = {**self.systemd_env, "DEVBOX_MULTICA_BIN": str(stopped_cli)}
        p_mw = subprocess.run(
            ["devbox-clean", "plan", str(m_wt), "--maintenance-window", "--daemon-stopped"],
            env=env_stopped,
            capture_output=True,
            text=True,
        )
        self.assertEqual(p_mw.returncode, 0, p_mw.stderr)
        plan_mw = json.loads(p_mw.stdout)
        self.assertEqual(len(plan_mw["safe_targets"]), 1, plan_mw)

        p_apply = subprocess.run(
            ["devbox-clean", "apply", "--plan-id", plan_mw["plan_id"]],
            env=env_stopped,
            capture_output=True,
            text=True,
        )
        self.assertEqual(p_apply.returncode, 0, p_apply.stderr)
        self.assertFalse(m_wt.exists())


if __name__ == "__main__":
    unittest.main(verbosity=2)
