#!/usr/bin/env python3
"""Regression tests closing every P0/P1 defect found by Independent Safety Reviewer (3A-3I + Disk/Install/Clean)."""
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

from devbox import clean_safety as CS  # noqa: E402
from devbox import disk_probe as DP  # noqa: E402


class TestReviewerRegressions(unittest.TestCase):
    def setUp(self):
        self.orig_home = os.environ.get("HOME")
        self.td = tempfile.TemporaryDirectory(prefix="devbox_rev_")
        self.tmp = Path(self.td.name)
        self.fake_home = self.tmp / "home"
        self.cfg_dir = self.fake_home / ".config" / "devbox-env"
        self.state_dir = self.fake_home / ".local" / "state" / "devbox"
        self.ws_root = self.fake_home / "workspace"
        self.ag_wt_root = self.fake_home / ".gemini" / "antigravity-cli" / "worktrees"
        for d in (self.fake_home, self.cfg_dir, self.state_dir, self.ws_root, self.ag_wt_root):
            d.mkdir(parents=True, exist_ok=True)
        os.environ["HOME"] = str(self.fake_home)
        (self.cfg_dir / "config.toml").write_text(
            f'version = 1\n[disk]\nwarn_pct = 85\nhigh_pct = 90\ncritical_pct = 95\nnotify = false\n'
            f'[install]\ndefault_backend = "native"\nstore_lock = "{self.state_dir}/bun.lock"\n'
            f'[clean]\nroots = ["{self.ws_root}"]\nagent_worktree_roots = ["{self.ag_wt_root}"]\n'
            f'ignored_artifact_warn_bytes = 128\nmin_idle_seconds = 0\n',
            encoding="utf-8",
        )
        self.env = os.environ.copy()
        self.env["HOME"] = str(self.fake_home)
        self.env["DEVBOX_ENV_CONFIG_DIR"] = str(self.cfg_dir)
        self.env["DEVBOX_ENV_STATE_DIR"] = str(self.state_dir)
        self.env["PYTHONPATH"] = str(LIB_DIR)

    def tearDown(self):
        if self.orig_home is not None:
            os.environ["HOME"] = self.orig_home
        for p in self.tmp.rglob("*"):
            try:
                if p.is_dir():
                    os.chmod(p, 0o755)
            except OSError:
                pass
        self.td.cleanup()

    def _init_repo_and_wt(self, name="myrepo", wt_parent=None, wt_name="wt1", branch="feat/r1"):
        bare = self.tmp / f"{name}.git"
        repo = self.ws_root / name
        if not bare.exists():
            subprocess.run(["git", "init", "--bare", str(bare)], check=True, capture_output=True)
            subprocess.run(["git", "init", str(repo)], check=True, capture_output=True)
            subprocess.run(["git", "-C", str(repo), "config", "user.name", "T"], check=True)
            subprocess.run(["git", "-C", str(repo), "config", "user.email", "t@local"], check=True)
            (repo / "README.md").write_text("ok\n", encoding="utf-8")
            (repo / ".gitignore").write_text("secrets/\n", encoding="utf-8")
            subprocess.run(["git", "-C", str(repo), "add", "."], check=True)
            subprocess.run(["git", "-C", str(repo), "commit", "-m", "init"], check=True, capture_output=True)
            subprocess.run(["git", "-C", str(repo), "remote", "add", "origin", str(bare)], check=True)
            subprocess.run(["git", "-C", str(repo), "push", "-u", "origin", "HEAD"], check=True, capture_output=True)
        wt = (wt_parent or self.ag_wt_root) / wt_name
        subprocess.run(["git", "-C", str(repo), "worktree", "add", "-b", branch, str(wt)], check=True, capture_output=True)
        subprocess.run(["git", "-C", str(wt), "push", "-u", "origin", branch], check=True, capture_output=True)
        return bare, repo, wt

    def test_3A_main_repo_forbidden_and_ignored_dir_secrets_detected(self):
        """Probe 3A: Main repo must NEVER be SAFE; ignored-dir secrets/.env + dump.bin must be blocked."""
        _, main_repo, wt = self._init_repo_and_wt("myrepo")
        p_main = subprocess.run([str(BIN_DIR / "devbox-clean"), "plan", str(main_repo)], env=self.env, capture_output=True, text=True)
        plan_main = json.loads(p_main.stdout)
        self.assertEqual(len(plan_main["safe_targets"]), 0)
        self.assertIn("MAIN_GIT_REPOSITORY_FORBIDDEN", plan_main["all_evaluated"][0]["reasons"])

        # Ignored directory containing .env and large dump.bin (>128B)
        sec = wt / "secrets"
        sec.mkdir()
        (sec / ".env").write_text("API_KEY=TOP_SECRET\n", encoding="utf-8")
        (sec / "dump.bin").write_bytes(b"A" * 1024)
        p_wt = subprocess.run([str(BIN_DIR / "devbox-clean"), "plan", str(wt)], env=self.env, capture_output=True, text=True)
        plan_wt = json.loads(p_wt.stdout)
        self.assertEqual(len(plan_wt["safe_targets"]), 0)
        self.assertIn("SENSITIVE_OR_IGNORED_FILE", plan_wt["all_evaluated"][0]["reasons"])
        self.assertIn("LARGE_IGNORED_ARTIFACT", plan_wt["all_evaluated"][0]["reasons"])

    def test_3B_antigravity_worktrees_allowed_while_brain_protected(self):
        """Probe 3B: ~/.gemini/antigravity-cli/worktrees/<wt> is allowed; brain/ remains protected."""
        _, _, wt = self._init_repo_and_wt("myrepo", wt_parent=self.ag_wt_root, wt_name="wt-ag")
        p = subprocess.run([str(BIN_DIR / "devbox-clean"), "plan", str(wt)], env=self.env, capture_output=True, text=True)
        plan = json.loads(p.stdout)
        self.assertEqual(len(plan["safe_targets"]), 1, plan)

        brain_dir = self.fake_home / ".gemini" / "antigravity-cli" / "brain" / "sess1"
        brain_dir.mkdir(parents=True)
        self.assertTrue(CS.is_protected_path(brain_dir))

    def test_3C_cross_project_isolated_without_main_repo_flag(self):
        """Probe 3C: Omitting --main-repo must STILL enforce --repo cross-project isolation."""
        _, repo_a, wt_a = self._init_repo_and_wt("repoA", wt_name="wt-a", branch="feat/a")
        _, repo_b, _ = self._init_repo_and_wt("repoB", wt_name="wt-b", branch="feat/b")
        p = subprocess.run(
            [str(BIN_DIR / "devbox-clean"), "plan", str(wt_a), "--repo", str(repo_b)],
            env=self.env,
            capture_output=True,
            text=True,
        )
        plan = json.loads(p.stdout)
        self.assertEqual(len(plan["safe_targets"]), 0)
        self.assertIn("CROSS_PROJECT_REJECTED", plan["all_evaluated"][0]["reasons"])

    def test_3E_3F_3G_plan_id_traversal_type_binding_and_apply_dry_run(self):
        """Probes 3E, 3F, 3G: apply --dry-run exits 0; prune rejects worktree plan & ../ traversal."""
        p_dry = subprocess.run([str(BIN_DIR / "devbox-clean"), "apply", "--dry-run"], env=self.env, capture_output=True, text=True)
        self.assertEqual(p_dry.returncode, 0)

        _, _, wt = self._init_repo_and_wt("repoC", wt_name="wt-c", branch="feat/c")
        p_plan = subprocess.run([str(BIN_DIR / "devbox-clean"), "plan", str(wt)], env=self.env, capture_output=True, text=True)
        wt_plan_id = json.loads(p_plan.stdout)["plan_id"]

        # prune must REJECT a worktree plan_id (wrong plan_type)
        p_wrong = subprocess.run([str(BIN_DIR / "devbox-clean"), "prune", "--plan-id", wt_plan_id], env=self.env, capture_output=True, text=True)
        self.assertEqual(p_wrong.returncode, 2)

        # prune must REJECT path traversal in --plan-id
        p_trav = subprocess.run([str(BIN_DIR / "devbox-clean"), "prune", "--plan-id", f"../plans/{wt_plan_id}"], env=self.env, capture_output=True, text=True)
        self.assertEqual(p_trav.returncode, 2)

    def test_3H_3I_install_cmd_refuses_tmpfs_and_honors_backend_override(self):
        """Probes 3H & 3I: devbox-install install refuses /tmp directly, honors --backend npm, supports --isolated-cache."""
        # 3I: cmd_install on /tmp MUST exit 2 directly (not just plan!)
        p_tmp = subprocess.run([str(BIN_DIR / "devbox-install"), "install", "/tmp"], env=self.env, capture_output=True, text=True)
        self.assertEqual(p_tmp.returncode, 2)
        self.assertIn("tmpfs", p_tmp.stderr.lower())

        # 3H: --backend npm override on a pnpm project must actually pick npm
        proj = self.ws_root / "pnpm_proj"
        proj.mkdir()
        (proj / "package.json").write_text('{"name":"p","version":"1.0.0"}', encoding="utf-8")
        (proj / "pnpm-lock.yaml").write_text("lockfileVersion: '9.0'\n", encoding="utf-8")
        p_ov = subprocess.run(
            [str(BIN_DIR / "devbox-install"), "install", str(proj), "--backend", "npm", "--dry-run"],
            env=self.env,
            capture_output=True,
            text=True,
        )
        self.assertEqual(p_ov.returncode, 0, p_ov.stderr)
        self.assertIn("backend      npm", p_ov.stdout)
        self.assertIn("npm ci", p_ov.stdout)

        # End-to-end real install via bin/devbox-install install --isolated-cache on an ext4 npm project
        iso_proj = self.ws_root / "npm_real_proj"
        iso_proj.mkdir()
        (iso_proj / "package.json").write_text('{"name":"iso-e2e","version":"1.0.0"}', encoding="utf-8")
        (iso_proj / "package-lock.json").write_text(
            json.dumps({"name": "iso-e2e", "version": "1.0.0", "lockfileVersion": 3, "requires": True, "packages": {"": {"name": "iso-e2e", "version": "1.0.0"}}}),
            encoding="utf-8",
        )
        p_real = subprocess.run(
            [str(BIN_DIR / "devbox-install"), "install", str(iso_proj), "--isolated-cache"],
            env=self.env,
            capture_output=True,
            text=True,
        )
        self.assertEqual(p_real.returncode, 0, f"stdout={p_real.stdout}\nstderr={p_real.stderr}")
        self.assertIn("isolated     ext4 cache root =", p_real.stdout)
        self.assertTrue((self.state_dir / "store-npm.lock").exists())

    def test_B4_bun_gvs_no_self_deadlock(self):
        """Probe B4: bun-gvs install must NOT self-deadlock between IE.store_flock and bun command."""
        import hashlib
        gvs_proj = self.ws_root / "gvs_proj"
        gvs_proj.mkdir()
        (gvs_proj / "package.json").write_text('{"name":"gvs-proj","version":"1.0.0"}', encoding="utf-8")
        lf = gvs_proj / "package-lock.json"
        lf.write_text('{"name":"gvs-proj","lockfileVersion":3}\n', encoding="utf-8")
        lf_sha = hashlib.sha256(lf.read_bytes()).hexdigest()

        # Fake bun binary on PATH that creates node_modules/.bun and exits 0 immediately
        mock_bin = self.tmp / "mock_bin"
        mock_bin.mkdir()
        mock_bun = mock_bin / "bun"
        mock_bun.write_text(
            "#!/bin/sh\n"
            "if [ \"$1\" = \"--version\" ]; then echo '1.4.4'; exit 0; fi\n"
            "mkdir -p node_modules/.bun\n"
            "exit 0\n",
            encoding="utf-8",
        )
        mock_bun.chmod(0o755)

        (self.cfg_dir / "config.toml").write_text(
            f'version = 1\n[install]\ndefault_backend = "native"\nstore_lock = "{self.state_dir}/bun.lock"\n'
            f'[install.projects."gvs_proj"]\ngvs = "enabled"\nlockfile = "package-lock.json"\n',
            encoding="utf-8",
        )
        (self.cfg_dir / "verification.toml").write_text(
            f'[projects."gvs_proj"]\nlockfile = "package-lock.json"\nlockfile_sha256 = "{lf_sha}"\n'
            'bun = "1.4.4"\nbuild = "pass"\nvitest = "pass"\nplaywright = "pass"\n',
            encoding="utf-8",
        )
        env = self.env.copy()
        env["PATH"] = f"{mock_bin}:{env.get('PATH', '')}"
        p = subprocess.run(
            [str(BIN_DIR / "devbox-install"), "install", str(gvs_proj)],
            env=env,
            capture_output=True,
            text=True,
            timeout=5,
        )
        self.assertEqual(p.returncode, 0, f"bun-gvs failed: stdout={p.stdout}\nstderr={p.stderr}")
        self.assertIn("backend      bun-gvs", p.stdout)
        self.assertTrue((gvs_proj / "node_modules" / ".bun").is_dir())

    def test_disk_check_json_status_fields_and_ro_log_resilience(self):
        """Disk check emits root.status + tmp.status via classify_probe_status and survives RO state dir."""
        os.chmod(self.state_dir, 0o555)
        try:
            p = subprocess.run([str(BIN_DIR / "devbox-disk-check"), "--json"], env=self.env, capture_output=True, text=True)
            self.assertEqual(p.returncode, 12)
            data = json.loads(p.stdout)
            self.assertIn("status", data["root"])
            self.assertIn(data["tmp"]["status"], ("EDQUOT", "THRESHOLD_QUOTA_CRITICAL"))
            self.assertEqual(data.get("log_write_error"), "EACCES")
        finally:
            os.chmod(self.state_dir, 0o755)


if __name__ == "__main__":
    unittest.main(verbosity=2)
