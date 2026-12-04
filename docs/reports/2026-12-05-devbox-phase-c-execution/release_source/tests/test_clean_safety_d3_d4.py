#!/usr/bin/env python3
"""Frozen Acceptance Tests for Builder C: devbox-clean, D3 Interlock, D4 Cleanup Safety."""
import hashlib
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


def tree_sha256(root: Path) -> str:
    h = hashlib.sha256()
    for p in sorted(root.rglob("*")):
        rel = p.relative_to(root).as_posix()
        h.update(rel.encode("utf-8"))
        if p.is_file() and not p.is_symlink():
            h.update(p.read_bytes())
    return h.hexdigest()


class TestCleanSafetyD3D4(unittest.TestCase):
    def setUp(self):
        self.td = tempfile.TemporaryDirectory(prefix="devbox_t_clean_")
        self.tmp = Path(self.td.name)
        self.cfg_dir = self.tmp / "config"
        self.state_dir = self.tmp / "state"
        self.sentinel = self.tmp / "external_sentinel"
        self.cfg_dir.mkdir()
        self.state_dir.mkdir()
        self.sentinel.mkdir()
        (self.sentinel / "keep.txt").write_text("DO_NOT_TOUCH_SENTINEL", encoding="utf-8")
        self.sentinel_hash_before = tree_sha256(self.sentinel)

        (self.cfg_dir / "config.toml").write_text(
            f'version = 1\n[clean]\nroots = ["{self.tmp / "workspace"}"]\n'
            f'agent_worktree_roots = ["{self.tmp / "worktrees"}"]\n'
            "ignored_artifact_warn_bytes = 1024\nmin_idle_seconds = 0\n",
            encoding="utf-8",
        )
        self.env = os.environ.copy()
        self.env["DEVBOX_ENV_CONFIG_DIR"] = str(self.cfg_dir)
        self.env["DEVBOX_ENV_STATE_DIR"] = str(self.state_dir)
        self.env["PYTHONPATH"] = str(LIB_DIR)

    def tearDown(self):
        self.assertEqual(tree_sha256(self.sentinel), self.sentinel_hash_before, "EXTERNAL SENTINEL MUTATED!")
        self.td.cleanup()

    def _init_repo_with_bare_remote(self):
        bare = self.tmp / "remote.git"
        main_repo = self.tmp / "workspace" / "proj"
        main_repo.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["git", "init", "--bare", str(bare)], check=True, capture_output=True)
        subprocess.run(["git", "init", str(main_repo)], check=True, capture_output=True)
        subprocess.run(["git", "-C", str(main_repo), "config", "user.name", "Test"], check=True)
        subprocess.run(["git", "-C", str(main_repo), "config", "user.email", "t@local"], check=True)
        (main_repo / "README.md").write_text("init\n", encoding="utf-8")
        subprocess.run(["git", "-C", str(main_repo), "add", "."], check=True)
        subprocess.run(["git", "-C", str(main_repo), "commit", "-m", "init"], check=True, capture_output=True)
        subprocess.run(["git", "-C", str(main_repo), "remote", "add", "origin", str(bare)], check=True)
        subprocess.run(["git", "-C", str(main_repo), "push", "-u", "origin", "HEAD"], check=True, capture_output=True)
        return bare, main_repo

    def test_01_d4_same_device_bind_mount_detection(self):
        """D4: /proc/self/mountinfo parser must detect same-device bind mounts."""
        from devbox import clean_safety as CS

        sample_mountinfo = (
            "29 1 8:2 / / rw,relatime shared:1 - ext4 /dev/sda2 rw\n"
            "99 29 8:2 /home/testuser/secret /home/testuser/workspace/wt/sub rw,relatime - ext4 /dev/sda2 rw\n"
        )
        mounts = CS.parse_mountinfo(sample_mountinfo)
        self.assertTrue(CS.contains_nested_mount(Path("/home/testuser/workspace/wt"), mounts))
        self.assertFalse(CS.contains_nested_mount(Path("/home/testuser/workspace/other"), mounts))

    def test_02_d4_toctou_and_git_safety_gates(self):
        """D4: Detect unpushed commits via ls-remote, stash, nested .git, ignored .env, and TOCTOU swap."""
        from devbox import clean_safety as CS

        bare, main_repo = self._init_repo_with_bare_remote()
        wt = self.tmp / "worktrees" / "wt1"
        wt.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(["git", "-C", str(main_repo), "worktree", "add", "-b", "feat/t", str(wt)], check=True, capture_output=True)

        # Unpushed commit must FAIL remote ancestry check
        (wt / "a.txt").write_text("local only\n", encoding="utf-8")
        subprocess.run(["git", "-C", str(wt), "add", "a.txt"], check=True)
        subprocess.run(["git", "-C", str(wt), "commit", "-m", "local"], check=True, capture_output=True)
        git_gate = CS.check_git_safety(wt, check_remote_online=True)
        self.assertFalse(git_gate["safe"])
        self.assertIn("UNPUSHED_OR_UNREACHABLE_HEAD", git_gate["reasons"])

        # Push it, then test stash, nested .git, and .env
        subprocess.run(["git", "-C", str(wt), "push", "-u", "origin", "feat/t"], check=True, capture_output=True)
        (wt / "b.txt").write_text("stash me\n", encoding="utf-8")
        subprocess.run(["git", "-C", str(wt), "add", "b.txt"], check=True)
        subprocess.run(["git", "-C", str(wt), "stash"], check=True, capture_output=True)
        (wt / ".env").write_text("SECRET=1\n", encoding="utf-8")
        nested = wt / "nested_repo"
        nested.mkdir()
        subprocess.run(["git", "init", str(nested)], check=True, capture_output=True)

        git_gate2 = CS.check_git_safety(wt, check_remote_online=True)
        self.assertFalse(git_gate2["safe"])
        self.assertIn("GIT_STASH_PRESENT", git_gate2["reasons"])
        self.assertIn("NESTED_GIT_REPO", git_gate2["reasons"])
        self.assertIn("SENSITIVE_OR_IGNORED_FILE", git_gate2["reasons"])

        # TOCTOU inode swap detection
        target_dir = self.tmp / "toctou_dir"
        target_dir.mkdir()
        st_before = os.lstat(target_dir)
        target_dir.rmdir()
        (self.tmp / "inode_consumer").mkdir()  # prevent ext4 immediate inode reuse
        target_dir.mkdir()  # new inode!
        with self.assertRaises(CS.SafetyViolation):
            CS.verify_dir_identity_nofollow(target_dir, st_before.st_dev, st_before.st_ino)

    def test_03_d4_private_archive_and_restore_verification(self):
        """D4: Private archive must generate SHA-256 manifest and pass real extraction restore verification."""
        from devbox import clean_safety as CS

        src = self.tmp / "exp_dir"
        src.mkdir()
        (src / "evidence.md").write_text("# Evidence\nimportant=42\n", encoding="utf-8")
        (src / "node_modules").mkdir()
        (src / "node_modules" / "pkg.js").write_text("regenerable", encoding="utf-8")

        archive_dir = self.tmp / "archives"
        res = CS.create_and_verify_private_archive(src, archive_dir, exclude_dirs={"node_modules"})
        self.assertTrue(res["verified"])
        self.assertTrue(Path(res["archive_path"]).exists())
        self.assertTrue(Path(res["manifest_path"]).exists())
        self.assertIn("evidence.md", res["restored_files"])
        self.assertNotIn("node_modules/pkg.js", res["restored_files"])

    def test_04_d3_multica_interlock_and_unified_entrypoints(self):
        """D3: Must refuse automatic whole-dir deletion on live Multica-managed dirs without proven mutex;
        all entrypoints (apply, tmp-clean, prune, finalize) must enforce unified fail-closed contract."""
        from devbox import clean_safety as CS

        # Live Multica-managed dir must be REFUSED for automatic whole-dir deletion
        multica_dir = self.tmp / "multica_workspaces" / "thebe-1"
        multica_dir.mkdir(parents=True)
        res = CS.check_multica_interlock(multica_dir, multica_managed_roots=[self.tmp / "multica_workspaces"], auto_delete=True)
        self.assertFalse(res["allowed"])
        self.assertIn("MULTICA_NATIVE_GC_MUTEX_UNPROVEN", res["reason"])

        # Unified entrypoints must all refuse unapproved / missing plan_id
        for subcmd in ("apply", "tmp-clean", "prune", "finalize"):
            proc = subprocess.run(
                [sys.executable, str(LIB_DIR / "devbox" / "devbox_clean.py"), subcmd],
                env=self.env,
                capture_output=True,
                text=True,
            )
            self.assertNotEqual(proc.returncode, 0, f"{subcmd} must fail-closed without valid plan/args")


if __name__ == "__main__":
    unittest.main(verbosity=2)
