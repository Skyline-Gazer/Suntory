#!/usr/bin/env python3
"""Phase C2 Targeted Acceptance Tests: Limited Explicit Entrypoint, --reinstall Fail-Closed, Version Alignment."""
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


class TestC2PhaseCInstall(unittest.TestCase):
    def setUp(self):
        self.td = tempfile.TemporaryDirectory(prefix="devbox_c2_")
        self.tmp = Path(self.td.name)
        self.fake_home = self.tmp / "home"
        self.cfg_dir = self.fake_home / ".config" / "devbox-env"
        self.state_dir = self.fake_home / ".local" / "state" / "devbox"
        self.ws_root = self.fake_home / "workspace"
        for d in (self.fake_home, self.cfg_dir, self.state_dir, self.ws_root):
            d.mkdir(parents=True, exist_ok=True)
        (self.cfg_dir / "config.toml").write_text(
            f'version = 1\n[install]\ndefault_backend = "native"\nstore_lock = "{self.state_dir}/bun.lock"\n'
            f'space_warn_pct = 85\nspace_refuse_pct = 95\n',
            encoding="utf-8",
        )
        self.env = os.environ.copy()
        self.env["HOME"] = str(self.fake_home)
        self.env["DEVBOX_ENV_CONFIG_DIR"] = str(self.cfg_dir)
        self.env["DEVBOX_ENV_STATE_DIR"] = str(self.state_dir)

    def tearDown(self):
        self.td.cleanup()

    def test_01_reinstall_and_node_modules_delete_refused_via_wrapper_and_direct_python(self):
        """R-08: --reinstall and backend-mismatch node_modules deletion must fail-closed (exit 2, zero mutation)."""
        proj = self.ws_root / "mismatch_proj"
        nm = proj / "node_modules"
        nm.mkdir(parents=True)
        (proj / "package.json").write_text('{"name":"mm","version":"1.0.0"}', encoding="utf-8")
        (proj / "package-lock.json").write_text('{"name":"mm","lockfileVersion":3}', encoding="utf-8")
        (nm / ".modules.yaml").write_text("hoistedDependencies: {}\n", encoding="utf-8")  # pnpm marker vs npm lockfile
        (nm / "keep_sentinel.txt").write_text("MUST_NOT_BE_DELETED", encoding="utf-8")
        before_sha = tree_sha256(proj)

        for cmd in (
            [str(BIN_DIR / "devbox-install"), "install", str(proj), "--reinstall"],
            [sys.executable, str(LIB_DIR / "devbox" / "devbox_install.py"), "install", str(proj), "--reinstall"],
            [str(BIN_DIR / "devbox-install"), "install", str(proj)],
        ):
            p = subprocess.run(cmd, env=self.env, capture_output=True, text=True)
            self.assertEqual(p.returncode, 2, f"Expected exit 2 for {cmd}, got {p.returncode}: {p.stdout} {p.stderr}")
            self.assertIn("PHASE_C_REINSTALL_DELETE_DISABLED", p.stderr)
            self.assertEqual(tree_sha256(proj), before_sha, "Project mutated on rejected reinstall!")

    def test_02_package_manager_version_mismatch_refused_with_zero_mutation(self):
        """Exact packageManager version mismatch must fail-closed with exit 2 and zero mutation."""
        proj = self.ws_root / "ver_mismatch"
        proj.mkdir()
        (proj / "package.json").write_text(
            json.dumps({"name": "vm", "version": "1.0.0", "packageManager": "pnpm@99.99.99"}),
            encoding="utf-8",
        )
        (proj / "pnpm-lock.yaml").write_text("lockfileVersion: '9.0'\n", encoding="utf-8")
        before_sha = tree_sha256(proj)

        p = subprocess.run([str(BIN_DIR / "devbox-install"), "install", str(proj)], env=self.env, capture_output=True, text=True)
        self.assertEqual(p.returncode, 2)
        self.assertIn("PACKAGE_MANAGER_VERSION_MISMATCH", p.stderr)
        self.assertEqual(tree_sha256(proj), before_sha)

    def test_03_tmpfs_refused_and_disposable_ext4_fixture_install_passes(self):
        """/tmp refused fail-closed; new disposable ext4 fixture installs cleanly via explicit wrapper."""
        p_tmp = subprocess.run([str(BIN_DIR / "devbox-install"), "install", "/tmp"], env=self.env, capture_output=True, text=True)
        self.assertEqual(p_tmp.returncode, 2)

        proj = self.ws_root / "clean_npm_fixture"
        proj.mkdir()
        npm_ver = subprocess.check_output(["npm", "--version"], text=True).strip()
        (proj / "package.json").write_text(
            json.dumps({"name": "c2-fixture", "version": "1.0.0", "packageManager": f"npm@{npm_ver}"}),
            encoding="utf-8",
        )
        (proj / "package-lock.json").write_text(
            json.dumps({"name": "c2-fixture", "version": "1.0.0", "lockfileVersion": 3, "requires": True, "packages": {"": {"name": "c2-fixture", "version": "1.0.0"}}}),
            encoding="utf-8",
        )
        p_ok = subprocess.run(
            [str(BIN_DIR / "devbox-install"), "install", str(proj), "--isolated-cache"],
            env=self.env,
            capture_output=True,
            text=True,
        )
        self.assertEqual(p_ok.returncode, 0, f"stdout={p_ok.stdout}\nstderr={p_ok.stderr}")
        self.assertTrue((self.state_dir / "store-npm.lock").exists())


if __name__ == "__main__":
    unittest.main(verbosity=2)
