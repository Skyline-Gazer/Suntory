#!/usr/bin/env python3
"""Phase C3 Targeted Acceptance Tests: Physically Constrained Non-Destructive Clean CLI Guard (R-09)."""
import hashlib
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


def tree_sha256(root: Path) -> str:
    h = hashlib.sha256()
    for p in sorted(root.rglob("*")):
        rel = p.relative_to(root).as_posix()
        h.update(rel.encode("utf-8"))
        if p.is_file() and not p.is_symlink():
            h.update(p.read_bytes())
    return h.hexdigest()


class TestC3PhaseCCleanGuard(unittest.TestCase):
    def setUp(self):
        self.td = tempfile.TemporaryDirectory(prefix="devbox_c3_")
        self.tmp = Path(self.td.name)
        self.fake_home = self.tmp / "home"
        self.cfg_dir = self.fake_home / ".config" / "devbox-env"
        self.state_dir = self.fake_home / ".local" / "state" / "devbox"
        self.ws_root = self.fake_home / "workspace"
        self.wt_root = self.fake_home / "worktrees"
        self.sentinel = self.tmp / "sentinel"
        for d in (self.fake_home, self.cfg_dir, self.state_dir, self.ws_root, self.wt_root, self.sentinel):
            d.mkdir(parents=True, exist_ok=True)
        (self.sentinel / "keep.txt").write_text("C3_SENTINEL", encoding="utf-8")
        self.sentinel_sha = tree_sha256(self.sentinel)

        (self.cfg_dir / "config.toml").write_text(
            f'version = 1\n[clean]\nroots = ["{self.ws_root}"]\nagent_worktree_roots = ["{self.wt_root}"]\n'
            f'ignored_artifact_warn_bytes = 52428800\nmin_idle_seconds = 0\n',
            encoding="utf-8",
        )
        self.env = {
            "HOME": str(self.fake_home),
            "PATH": f"{BIN_DIR}:/usr/local/bin:/usr/bin:/bin",
            "TMPDIR": str(self.tmp),
            "DEVBOX_ENV_CONFIG_DIR": str(self.cfg_dir),
            "DEVBOX_ENV_STATE_DIR": str(self.state_dir),
        }
        # Create a clean pushed secondary worktree fixture
        bare = self.tmp / "remote.git"
        self.main_repo = self.ws_root / "proj"
        subprocess.run(["git", "init", "--bare", str(bare)], check=True, capture_output=True)
        subprocess.run(["git", "init", str(self.main_repo)], check=True, capture_output=True)
        subprocess.run(["git", "-C", str(self.main_repo), "config", "user.name", "T"], check=True)
        subprocess.run(["git", "-C", str(self.main_repo), "config", "user.email", "t@local"], check=True)
        (self.main_repo / "README.md").write_text("ok\n", encoding="utf-8")
        subprocess.run(["git", "-C", str(self.main_repo), "add", "."], check=True)
        subprocess.run(["git", "-C", str(self.main_repo), "commit", "-m", "init"], check=True, capture_output=True)
        subprocess.run(["git", "-C", str(self.main_repo), "remote", "add", "origin", str(bare)], check=True)
        subprocess.run(["git", "-C", str(self.main_repo), "push", "-u", "origin", "HEAD"], check=True, capture_output=True)
        self.wt = self.wt_root / "wt-safe"
        subprocess.run(["git", "-C", str(self.main_repo), "worktree", "add", "-b", "feat/c3", str(self.wt)], check=True, capture_output=True)
        subprocess.run(["git", "-C", str(self.wt), "push", "-u", "origin", "feat/c3"], check=True, capture_output=True)
        self.wt_sha = tree_sha256(self.wt)
        self.repo_sha = tree_sha256(self.main_repo)

    def tearDown(self):
        self.assertEqual(tree_sha256(self.sentinel), self.sentinel_sha)
        self.assertEqual(tree_sha256(self.wt), self.wt_sha, "Worktree mutated under Phase C guard!")
        self.assertEqual(tree_sha256(self.main_repo), self.repo_sha, "Main repo mutated under Phase C guard!")
        self.td.cleanup()

    def test_01_permitted_read_only_and_dry_run_commands_succeed_with_zero_mutation(self):
        """scan, report, verify, tmp-scan, dry-run, plan, and --dry-run variants succeed with zero target mutation."""
        for args in (
            ["scan"],
            ["report"],
            ["verify"],
            ["tmp-scan"],
            ["dry-run"],
            ["plan", str(self.wt)],
            ["apply", "--dry-run"],
            ["finalize", "--dry-run", "--issue", "THEB-1"],
            ["prune", "--dry-run"],
            ["tmp-clean", "--dry-run"],
        ):
            p = subprocess.run([str(BIN_DIR / "devbox-clean"), *args], env=self.env, capture_output=True, text=True)
            self.assertEqual(p.returncode, 0, f"Permitted command {args} failed: {p.stdout}\n{p.stderr}")

    def test_02_all_destructive_commands_and_bypass_attempts_denied_via_wrapper_and_direct_python(self):
        """apply, finalize, prune, tmp-clean, archive, forbidden plan flags, forged plan-id, and env/direct-python bypass all exit 2."""
        # First emit a real plan_id via plan (evidence-only)
        p_plan = subprocess.run([str(BIN_DIR / "devbox-clean"), "plan", str(self.wt)], env=self.env, capture_output=True, text=True)
        plan_id = json.loads(p_plan.stdout)["plan_id"]

        denied_cases = [
            ["apply", "--plan-id", plan_id],
            ["finalize", "--plan-id", plan_id, "--issue", "THEB-1"],
            ["prune", "--plan-id", plan_id],
            ["tmp-clean", "--plan-id", plan_id],
            ["archive", str(self.wt), "--dest", str(self.tmp / "arch")],
            ["plan", str(self.wt), "--auto-delete"],
            ["plan", str(self.wt), "--maintenance-window"],
            ["plan", str(self.wt), "--daemon-stopped"],
            ["apply", "--dry-run", "--plan-id", "../plans/evil"],
            ["apply", "--dry-run", "--plan-id", "plan-000000000000"],
        ]
        # Test BOTH wrapper AND direct Python invocation AND env bypass attempts
        bypass_env = {**self.env, "DEVBOX_ALLOW_DELETE": "1", "DEVBOX_PHASE_C_BYPASS": "1", "PHASE_C_GUARD": "0"}
        for case in denied_cases:
            for entry in ([str(BIN_DIR / "devbox-clean")], [sys.executable, str(LIB_DIR / "devbox" / "devbox_clean.py")]):
                p = subprocess.run([*entry, *case], env=bypass_env, capture_output=True, text=True)
                self.assertEqual(p.returncode, 2, f"Expected exit 2 for {entry + case}, got {p.returncode}: {p.stdout} {p.stderr}")
                self.assertIn("PHASE_C_NON_DESTRUCTIVE_GUARD", p.stderr)

    def test_03_direct_python_handler_calls_without_command_attr_raise_policy_error(self):
        """P0-C3-1: Calling cmd_tmp_clean/cmd_prune/cmd_safe_apply/cmd_finalize directly with Namespace(dry_run=False) fails closed."""
        import argparse
        sys.path.insert(0, str(LIB_DIR))
        from devbox import devbox_clean as DCL
        from devbox import policy as P

        ns = argparse.Namespace(dry_run=False, plan_id="plan-000000000000", config=str(self.cfg_dir / "config.toml"), min_age_hours=0, issue="THEB-1")
        for fn in (DCL.cmd_tmp_clean, DCL.cmd_prune, DCL.cmd_safe_apply, DCL.cmd_finalize, DCL.cmd_archive):
            with self.assertRaises(P.PolicyError):
                fn(ns)


if __name__ == "__main__":
    unittest.main(verbosity=2)
