#!/usr/bin/env python3
"""F1 Complete Safety Qualification: T-CLN-01..18 + T-DSK-02 (all 6 failure states)."""
import errno
import hashlib
import json
import os
import stat
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
LIB_DIR = REPO_ROOT / "lib"
BIN_DIR = REPO_ROOT / "bin"
sys.path.insert(0, str(LIB_DIR))

from devbox import clean_safety as CS  # noqa: E402
from devbox import disk_probe as DP  # noqa: E402


def tree_sha256(root: Path) -> str:
    h = hashlib.sha256()
    for p in sorted(root.rglob("*")):
        rel = p.relative_to(root).as_posix()
        h.update(rel.encode("utf-8"))
        if p.is_file() and not p.is_symlink():
            h.update(p.read_bytes())
    return h.hexdigest()


class TestF1CompleteSafety(unittest.TestCase):
    def setUp(self):
        self.orig_home = os.environ.get("HOME")
        self.td = tempfile.TemporaryDirectory(prefix="devbox_f1_")
        self.tmp = Path(self.td.name)
        self.fake_home = self.tmp / "home"
        self.cfg_dir = self.fake_home / ".config" / "devbox-env"
        self.state_dir = self.fake_home / ".local" / "state" / "devbox"
        self.ws_root = self.fake_home / "workspace"
        self.wt_root = self.fake_home / "worktrees"
        self.sentinel = self.tmp / "external_sentinel"
        for d in (self.fake_home, self.cfg_dir, self.state_dir, self.ws_root, self.wt_root, self.sentinel):
            d.mkdir(parents=True, exist_ok=True)
        os.environ["HOME"] = str(self.fake_home)
        (self.sentinel / "keep.txt").write_text("SENTINEL_IMMUTABLE_V2", encoding="utf-8")
        self.sentinel_sha = tree_sha256(self.sentinel)

        (self.cfg_dir / "config.toml").write_text(
            f'version = 1\n[clean]\nroots = ["{self.ws_root}"]\n'
            f'agent_worktree_roots = ["{self.wt_root}"]\n'
            "ignored_artifact_warn_bytes = 256\nmin_idle_seconds = 0\n",
            encoding="utf-8",
        )
        self.env = os.environ.copy()
        self.env["HOME"] = str(self.fake_home)
        self.env["DEVBOX_ENV_CONFIG_DIR"] = str(self.cfg_dir)
        self.env["DEVBOX_ENV_STATE_DIR"] = str(self.state_dir)
        self.env["PYTHONPATH"] = str(LIB_DIR)
        self.env.pop("DEVBOX_MULTICA_BIN", None)
        self.env.pop("DEVBOX_TEST_MOUNTINFO", None)

    def tearDown(self):
        if self.orig_home is not None:
            os.environ["HOME"] = self.orig_home
        # Ensure any read-only dirs created in T-CLN-11 are restored before TemporaryDirectory cleanup
        for p in self.tmp.rglob("*"):
            try:
                if p.is_dir():
                    os.chmod(p, 0o755)
            except OSError:
                pass
        self.assertEqual(tree_sha256(self.sentinel), self.sentinel_sha, "EXTERNAL SENTINEL MUTATED!")
        self.td.cleanup()

    def _make_repo_and_wt(self, repo_name="suntory", wt_name="wt1", branch="feat/t1"):
        bare = self.tmp / f"{repo_name}-remote.git"
        main_repo = self.ws_root / repo_name
        if not bare.exists():
            subprocess.run(["git", "init", "--bare", str(bare)], check=True, capture_output=True)
            subprocess.run(["git", "init", str(main_repo)], check=True, capture_output=True)
            subprocess.run(["git", "-C", str(main_repo), "config", "user.name", "T"], check=True)
            subprocess.run(["git", "-C", str(main_repo), "config", "user.email", "t@local"], check=True)
            (main_repo / "README.md").write_text(f"{repo_name}\n", encoding="utf-8")
            (main_repo / ".gitignore").write_text("*.ignored\n.env\n", encoding="utf-8")
            subprocess.run(["git", "-C", str(main_repo), "add", "."], check=True)
            subprocess.run(["git", "-C", str(main_repo), "commit", "-m", "init"], check=True, capture_output=True)
            subprocess.run(["git", "-C", str(main_repo), "remote", "add", "origin", str(bare)], check=True)
            subprocess.run(["git", "-C", str(main_repo), "push", "-u", "origin", "HEAD"], check=True, capture_output=True)
        wt = self.wt_root / wt_name
        subprocess.run(["git", "-C", str(main_repo), "worktree", "add", "-b", branch, str(wt)], check=True, capture_output=True)
        subprocess.run(["git", "-C", str(wt), "push", "-u", "origin", branch], check=True, capture_output=True)
        return bare, main_repo, wt

    def _cli(self, *args, env=None):
        return subprocess.run(
            [str(BIN_DIR / "devbox-clean"), *args],
            env=env or self.env,
            capture_output=True,
            text=True,
        )

    def test_T_DSK_02_all_six_failure_states(self):
        """T-DSK-02: Classify all 6 states: EDQUOT, ENOSPC, EACCES, EROFS, INODE, UNKNOWN."""
        cases = [
            ({"writable": False, "status": "EDQUOT"}, 50.0, 10.0, 99.9, "EDQUOT"),
            ({"writable": False, "status": "ENOSPC"}, 99.5, 10.0, 0.0, "ENOSPC"),
            ({"writable": False, "status": "EACCES"}, 50.0, 10.0, 0.0, "EACCES"),
            ({"writable": False, "status": "EROFS"}, 50.0, 10.0, 0.0, "EROFS"),
            ({"writable": False, "status": "ENOSPC"}, 50.0, 99.8, 0.0, "INODE"),
            ({"writable": False, "status": "UNKNOWN"}, 50.0, 10.0, 0.0, "UNKNOWN"),
        ]
        for wp, upct, ipct, qpct, expected in cases:
            code, sev = DP.classify_probe_status(wp, upct, ipct, qpct)
            self.assertEqual(code, expected)
            self.assertEqual(sev, "CRITICAL")

    def test_T_CLN_01_positive_reclamation_and_recovery(self):
        """T-CLN-01: Real positive worktree reclamation via bin/devbox-clean + git worktree recovery."""
        _, main_repo, wt = self._make_repo_and_wt("suntory", "wt-safe", "feat/safe")
        _, _, sibling = self._make_repo_and_wt("suntory", "wt-sibling", "feat/sib")
        sib_sha = tree_sha256(sibling)

        p1 = self._cli("plan", str(wt), "--main-repo", str(main_repo))
        self.assertEqual(p1.returncode, 0, p1.stderr)
        plan = json.loads(p1.stdout)
        self.assertEqual(len(plan["safe_targets"]), 1)

        p2 = self._cli("apply", "--plan-id", plan["plan_id"])
        self.assertEqual(p2.returncode, 0, p2.stderr)
        res = json.loads(p2.stdout)
        self.assertEqual(res["status"], "OK")
        self.assertFalse(wt.exists())
        self.assertTrue(main_repo.exists())
        self.assertEqual(tree_sha256(sibling), sib_sha)
        self.assertTrue((self.state_dir / "audit-trail.jsonl").is_file())

        # Recovery: re-create worktree cleanly from pushed branch
        rec = subprocess.run(
            ["git", "-C", str(main_repo), "worktree", "add", str(wt), "feat/safe"],
            capture_output=True,
            text=True,
        )
        self.assertEqual(rec.returncode, 0, rec.stderr)
        self.assertTrue((wt / "README.md").is_file())

    def test_T_CLN_02_03_18_illegal_symlink_and_shared_cache(self):
        """T-CLN-02, T-CLN-03, T-CLN-18: Illegal paths, symlink/traversal, and shared cache protection."""
        allowed = [self.ws_root, self.wt_root]
        for bad in ("", "/", "..", "~", str(self.sentinel), str(self.wt_root / "../external_sentinel")):
            self.assertFalse(CS.validate_path_scope(bad, allowed)["allowed"], f"Should reject {bad}")

        # Symlink inside allowed root pointing to external sentinel
        sym = self.wt_root / "evil-link"
        sym.symlink_to(self.sentinel)
        self.assertFalse(CS.validate_path_scope(sym, allowed)["allowed"])

        # Shared cache protection (T-CLN-18)
        fake_store = self.wt_root / "pnpm-store"
        fake_store.mkdir()
        self.assertFalse(CS.validate_path_scope(fake_store, allowed, extra_protected=[fake_store])["allowed"])
        self.assertTrue(CS.is_protected_path(Path.home() / ".local" / "share" / "pnpm" / "store"))
        self.assertTrue(CS.is_protected_path(Path.home() / ".bun"))
        self.assertTrue(CS.is_protected_path(Path.home() / ".npm"))

    def test_T_CLN_04_mount_boundary_and_same_device_bind_mount(self):
        """T-CLN-04: Same-device bind mount detected via mountinfo and blocked during plan."""
        _, main_repo, wt = self._make_repo_and_wt("suntory", "wt-bind", "feat/bind")
        mi = self.tmp / "fake_mountinfo"
        mi.write_text(
            f"29 1 8:2 / / rw,relatime - ext4 /dev/sda2 rw\n"
            f"101 29 8:2 /home/other {wt}/subbind rw,relatime - ext4 /dev/sda2 rw\n",
            encoding="utf-8",
        )
        env = self.env.copy()
        env["DEVBOX_TEST_MOUNTINFO"] = str(mi)
        p = self._cli("plan", str(wt), "--main-repo", str(main_repo), env=env)
        plan = json.loads(p.stdout)
        self.assertEqual(len(plan["safe_targets"]), 0)
        self.assertIn("BIND_OR_NESTED_MOUNT_DETECTED", plan["all_evaluated"][0]["reasons"])

    def test_T_CLN_05_07_git_dirty_unpushed_stash_ignored_unique_and_offline_remote(self):
        """T-CLN-05 & T-CLN-07: Dirty, untracked, large ignored, .env, stash, detached unpushed, unique objects, offline remote."""
        _, main_repo, wt = self._make_repo_and_wt("suntory", "wt-git", "feat/git")
        # Large ignored + .env
        (wt / "big.ignored").write_bytes(b"Z" * 512)
        (wt / ".env").write_text("SECRET=1\n", encoding="utf-8")
        # Staged change + stash
        (wt / "s.txt").write_text("stash\n", encoding="utf-8")
        subprocess.run(["git", "-C", str(wt), "add", "s.txt"], check=True)
        subprocess.run(["git", "-C", str(wt), "stash"], check=True, capture_output=True)
        # Unpushed unique commit on detached HEAD
        subprocess.run(["git", "-C", str(wt), "checkout", "--detach", "HEAD"], check=True, capture_output=True)
        (wt / "unique.txt").write_text("unique_local\n", encoding="utf-8")
        subprocess.run(["git", "-C", str(wt), "add", "unique.txt"], check=True)
        subprocess.run(["git", "-C", str(wt), "commit", "-m", "unique"], check=True, capture_output=True)
        # Uncommitted untracked file
        (wt / "dirty.txt").write_text("dirty\n", encoding="utf-8")

        gg = CS.check_git_safety(wt, check_remote_online=True, ignored_warn_bytes=256)
        self.assertFalse(gg["safe"])
        for req in ("DIRTY_OR_UNTRACKED", "SENSITIVE_OR_IGNORED_FILE", "LARGE_IGNORED_ARTIFACT",
                    "GIT_STASH_PRESENT", "UNPUSHED_OR_UNREACHABLE_HEAD", "UNIQUE_LOCAL_GIT_OBJECTS"):
            self.assertIn(req, gg["reasons"])

        # T-CLN-07: Remote unreachable
        _, _, wt_off = self._make_repo_and_wt("suntory", "wt-off", "feat/off")
        subprocess.run(["git", "-C", str(wt_off), "remote", "set-url", "origin", "/nonexistent/bare.git"], check=True)
        gg_off = CS.check_git_safety(wt_off, check_remote_online=True)
        self.assertFalse(gg_off["safe"])
        self.assertIn("REMOTE_LS_REMOTE_FAILED", gg_off["reasons"])

    def test_T_CLN_06_08_live_processes_and_multica_state_unavailable(self):
        """T-CLN-06 & T-CLN-08: Live cwd process, open fd process, active Multica run, and Multica CLI failure."""
        _, main_repo, wt_cwd = self._make_repo_and_wt("suntory", "wt-cwd", "feat/cwd")
        _, _, wt_fd = self._make_repo_and_wt("suntory", "wt-fd", "feat/fd")

        proc_cwd = subprocess.Popen(["sleep", "30"], cwd=str(wt_cwd))
        fd_file = wt_fd / "open.log"
        fd_file.write_text("open\n", encoding="utf-8")
        proc_fd = subprocess.Popen([sys.executable, "-c", f"import time; f=open({str(fd_file)!r}); time.sleep(30)"])
        try:
            time.sleep(0.15)
            self.assertTrue(len(CS.find_live_processes(wt_cwd)) >= 1)
            self.assertTrue(len(CS.find_live_processes(wt_fd)) >= 1)
        finally:
            proc_cwd.terminate()
            proc_fd.terminate()
            proc_cwd.wait(timeout=5)
            proc_fd.wait(timeout=5)

        # T-CLN-08: Multica state unavailable (failing CLI)
        bad_cli = self.tmp / "fake_multica_fail.sh"
        bad_cli.write_text("#!/bin/sh\nexit 1\n", encoding="utf-8")
        bad_cli.chmod(0o755)
        st = CS.check_multica_state(wt_cwd, multica_bin=str(bad_cli))
        self.assertFalse(st["ok"])
        self.assertIn("MULTICA_STATE_UNKNOWN", st["reason"])

        # Active run reported by Multica CLI
        active_cli = self.tmp / "fake_multica_active.sh"
        active_cli.write_text(f"#!/bin/sh\necho 'running {wt_cwd.name}'\n", encoding="utf-8")
        active_cli.chmod(0o755)
        st2 = CS.check_multica_state(wt_cwd, multica_bin=str(active_cli))
        self.assertTrue(st2["active"])
        self.assertEqual(st2["reason"], "BLOCKED_ACTIVE_RUN")

    def test_T_CLN_09_10_11_12_concurrency_toctou_partial_io_and_stale_lock(self):
        """T-CLN-09, 10, 11, 12: Concurrent race, TOCTOU during deletion, partial I/O failure, stale lock recovery."""
        # T-CLN-12: Stale lock left by dead PID
        lock_file = self.state_dir / "clean.lock"
        lock_file.write_text(json.dumps({"pid": 9999999, "starttime": "12345"}), encoding="utf-8")
        with CS.acquire_lease_lock(lock_file) as lease:
            self.assertTrue(lease["recovered_stale"])

        # T-CLN-10: TOCTOU replacement DURING deletion execution (via pre_delete_hook)
        _, main_repo, wt_t = self._make_repo_and_wt("suntory", "wt-toctou", "feat/toctou")
        plan = CS.create_execution_plan(
            self.state_dir,
            targets=[{"path": str(wt_t), "main_repo": str(main_repo)}],
            allowed_roots=[self.ws_root, self.wt_root],
        )
        self.assertEqual(len(plan["safe_targets"]), 1)

        def swap_to_symlink(target: Path):
            backup = self.tmp / "swapped_aside"
            target.rename(backup)
            target.symlink_to(self.sentinel)

        res_toctou = CS.execute_safe_plan(self.state_dir, plan["plan_id"], pre_delete_hook=swap_to_symlink)
        self.assertEqual(res_toctou["exit_code"], 2)
        self.assertTrue(any("PLAN_STALE_REJECTED" in f["reason"] for f in res_toctou["failed"]))
        self.assertTrue(self.sentinel.exists())

        # T-CLN-11: Partial I/O failure (target 1 succeeds, target 2 has non-writable subdir)
        _, _, wt_ok = self._make_repo_and_wt("suntory", "wt-ok", "feat/ok")
        _, _, wt_ro = self._make_repo_and_wt("suntory", "wt-ro", "feat/ro")
        ro_sub = wt_ro / "locked_dir"
        ro_sub.mkdir()
        (ro_sub / "f.txt").write_text("x", encoding="utf-8")
        subprocess.run(["git", "-C", str(wt_ro), "add", "."], check=True)
        subprocess.run(["git", "-C", str(wt_ro), "commit", "-m", "ro"], check=True, capture_output=True)
        subprocess.run(["git", "-C", str(wt_ro), "push"], check=True, capture_output=True)

        plan_io = CS.create_execution_plan(
            self.state_dir,
            targets=[
                {"path": str(wt_ok), "main_repo": str(main_repo)},
                {"path": str(wt_ro), "main_repo": str(main_repo)},
            ],
            allowed_roots=[self.ws_root, self.wt_root],
        )
        # Lock subdir permissions right before apply
        os.chmod(ro_sub, 0o555)
        res_io = CS.execute_safe_plan(self.state_dir, plan_io["plan_id"])
        os.chmod(ro_sub, 0o755)
        self.assertEqual(res_io["exit_code"], 3)
        self.assertEqual(res_io["status"], "PARTIAL_FAILURE")
        self.assertEqual(len(res_io["succeeded"]), 1)
        self.assertEqual(len(res_io["failed"]), 1)

        # T-CLN-09: Concurrent reclamation racing on same plan_id
        _, _, wt_c = self._make_repo_and_wt("suntory", "wt-conc", "feat/conc")
        plan_c = CS.create_execution_plan(
            self.state_dir,
            targets=[{"path": str(wt_c), "main_repo": str(main_repo)}],
            allowed_roots=[self.ws_root, self.wt_root],
        )
        results = []

        def worker():
            try:
                results.append(CS.execute_safe_plan(self.state_dir, plan_c["plan_id"], lock_timeout_sec=2.0))
            except CS.SafetyViolation as exc:
                results.append({"status": "LOCK_BUSY", "reason": str(exc)})

        t1 = threading.Thread(target=worker)
        t2 = threading.Thread(target=worker)
        t1.start()
        t2.start()
        t1.join()
        t2.join()
        statuses = sorted(r["status"] for r in results)
        self.assertIn("OK", statuses)
        self.assertTrue(any(s in ("ALREADY_CLEANED", "LOCK_BUSY") for s in statuses))

    def test_T_CLN_13_14_15_16_17_idempotency_gc_race_scope_and_cross_project(self):
        """T-CLN-13, 14, 15, 16, 17: Idempotency, duplicate events, Native GC race, unauthorized scope, cross-project."""
        _, repo_a, wt_a = self._make_repo_and_wt("suntory", "wt-a", "feat/a")
        _, repo_b, wt_b = self._make_repo_and_wt("folixel", "wt-b", "feat/b")

        # T-CLN-17: Cross-project rejection
        plan_x = CS.create_execution_plan(
            self.state_dir,
            targets=[{"path": str(wt_b), "main_repo": str(repo_b)}],
            allowed_roots=[self.ws_root, self.wt_root],
            repo_filter=repo_a,
        )
        self.assertEqual(len(plan_x["safe_targets"]), 0)
        self.assertIn("CROSS_PROJECT_REJECTED", plan_x["all_evaluated"][0]["reasons"])

        # T-CLN-16: Unauthorized scope outside plan
        plan_a = CS.create_execution_plan(
            self.state_dir,
            targets=[{"path": str(wt_a), "main_repo": str(repo_a)}],
            allowed_roots=[self.ws_root, self.wt_root],
            issue_id="THEB-999",
        )
        res_unauth = CS.execute_safe_plan(self.state_dir, plan_a["plan_id"], only_paths=[wt_b])
        self.assertEqual(res_unauth["exit_code"], 2)
        self.assertIn("UNAUTHORIZED_SCOPE_OUTSIDE_PLAN", res_unauth["reasons"])
        self.assertTrue(wt_b.exists())

        # T-CLN-13 & T-CLN-14: Idempotency & duplicate events
        r1 = CS.execute_safe_plan(self.state_dir, plan_a["plan_id"], issue_id="THEB-999")
        r2 = CS.execute_safe_plan(self.state_dir, plan_a["plan_id"], issue_id="THEB-999")
        self.assertEqual(r1["status"], "OK")
        self.assertEqual(r2["status"], "ALREADY_CLEANED")
        self.assertEqual(r2["exit_code"], 0)

        # T-CLN-15: Native GC race (directory vanishes externally before apply + online auto-delete refused)
        _, _, wt_gc = self._make_repo_and_wt("suntory", "wt-gc", "feat/gc")
        plan_gc = CS.create_execution_plan(
            self.state_dir,
            targets=[{"path": str(wt_gc), "main_repo": str(repo_a)}],
            allowed_roots=[self.ws_root, self.wt_root],
        )
        import shutil
        shutil.rmtree(wt_gc)  # Simulate Native GC removing it mid-flight
        r_gc = CS.execute_safe_plan(self.state_dir, plan_gc["plan_id"])
        self.assertEqual(r_gc["status"], "ALREADY_CLEANED")
        self.assertEqual(r_gc["exit_code"], 0)
        self.assertEqual(r_gc["already_gone"][0]["reason"], "ALREADY_CLEANED_EXTERNALLY")

        # Online Multica auto-delete refused vs maintenance-window allowed
        m_dir = self.tmp / "multica_workspaces" / "run-1"
        m_dir.mkdir(parents=True)
        self.assertFalse(
            CS.check_multica_interlock(m_dir, [self.tmp / "multica_workspaces"], auto_delete=True)["allowed"]
        )
        self.assertTrue(
            CS.check_multica_interlock(
                m_dir,
                [self.tmp / "multica_workspaces"],
                auto_delete=False,
                maintenance_window=True,
                daemon_stopped=True,
                verify_live_daemon=False,
            )["allowed"]
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
