#!/usr/bin/env python3
"""F3 Real Multi-Version Qualification: pnpm 10.34.9, 11.28.2, 12.23.0, npm 11.19.1, Bun 1.4.4, Node v24.22.3 (ABI 137)."""
import json
import os
import shutil
import subprocess
import sys
import tempfile
import threading
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
LIB_DIR = REPO_ROOT / "lib"
sys.path.insert(0, str(LIB_DIR))

from devbox import install_engine as IE  # noqa: E402

PNPM_10_BIN = Path("/usr/bin/pnpm")
PNPM_11_BIN = Path.home() / ".local/share/pnpm/.tools/pnpm/11.28.2/bin/pnpm"
PNPM_12_BIN = Path.home() / ".local/share/pnpm/.tools/pnpm/12.23.0/bin/pnpm"
NPM_BIN = Path("/usr/bin/npm")
BUN_BIN = Path.home() / ".local/share/mise/shims/bun"


def _count_hardlinks_and_blocks(root: Path) -> dict:
    seen = set()
    alloc_bytes = 0
    hardlinked_files = 0
    total_files = 0
    for dp, dns, fns in os.walk(root, followlinks=False):
        for fn in fns:
            p = Path(dp) / fn
            try:
                st = os.lstat(p)
            except OSError:
                continue
            if os.path.islink(p):
                continue
            total_files += 1
            if st.st_nlink > 1:
                hardlinked_files += 1
            k = (st.st_dev, st.st_ino)
            if k not in seen:
                seen.add(k)
                alloc_bytes += st.st_blocks * 512
    return {
        "total_files": total_files,
        "hardlinked_files": hardlinked_files,
        "unique_inodes": len(seen),
        "allocated_bytes": alloc_bytes,
    }


class TestF3RealMultiVersion(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.td = tempfile.TemporaryDirectory(prefix="devbox_f3_")
        cls.root = Path(cls.td.name)
        cls.tar_dir = cls.root / "tarballs"
        cls.tar_dir.mkdir()
        cls.results_log = cls.root / "f3_metrics.json"
        cls.metrics = {}

        # Pack real local package @devbox/core-util (256 KiB payload so block sharing is unambiguous)
        pkg_a = cls.root / "src_core_util"
        pkg_a.mkdir()
        (pkg_a / "package.json").write_text(
            json.dumps({
                "name": "devbox-core-util",
                "version": "1.0.0",
                "main": "index.cjs",
                "exports": {".": {"require": "./index.cjs", "import": "./index.mjs"}},
            }),
            encoding="utf-8",
        )
        (pkg_a / "payload.txt").write_text("DEVBOX_REAL_PAYLOAD_LINE\n" * 12000, encoding="utf-8")
        (pkg_a / "index.cjs").write_text(
            'const fs=require("fs"), p=require("path");\n'
            'module.exports={ ok:true, len:fs.readFileSync(p.join(__dirname,"payload.txt"),"utf8").length };\n',
            encoding="utf-8",
        )
        (pkg_a / "index.mjs").write_text(
            'import fs from "fs"; import path from "path"; import {fileURLToPath} from "url";\n'
            'const d=path.dirname(fileURLToPath(import.meta.url));\n'
            'export const ok=true; export const len=fs.readFileSync(path.join(d,"payload.txt"),"utf8").length;\n',
            encoding="utf-8",
        )
        env = os.environ.copy()
        env["npm_config_cache"] = str(cls.root / "npm_pack_cache")
        subprocess.run([str(NPM_BIN), "pack", "--pack-destination", str(cls.tar_dir)], cwd=str(pkg_a), env=env, check=True, capture_output=True)
        cls.core_tgz = cls.tar_dir / "devbox-core-util-1.0.0.tgz"

        # Pack real local package with postinstall build step checking Node ABI
        pkg_b = cls.root / "src_build_pkg"
        pkg_b.mkdir()
        (pkg_b / "package.json").write_text(
            json.dumps({
                "name": "devbox-build-pkg",
                "version": "1.0.0",
                "main": "index.cjs",
                "scripts": {"postinstall": "node build.cjs"},
            }),
            encoding="utf-8",
        )
        (pkg_b / "build.cjs").write_text(
            'const fs=require("fs");\n'
            'fs.mkdirSync("dist",{recursive:true});\n'
            'fs.writeFileSync("dist/abi.json", JSON.stringify({node:process.version, abi:process.versions.modules}));\n',
            encoding="utf-8",
        )
        (pkg_b / "index.cjs").write_text(
            'const fs=require("fs"), p=require("path");\n'
            'module.exports={ readAbi: () => JSON.parse(fs.readFileSync(p.join(__dirname,"dist/abi.json"),"utf8")) };\n',
            encoding="utf-8",
        )
        subprocess.run([str(NPM_BIN), "pack", "--pack-destination", str(cls.tar_dir)], cwd=str(pkg_b), env=env, check=True, capture_output=True)
        cls.build_tgz = cls.tar_dir / "devbox-build-pkg-1.0.0.tgz"

    @classmethod
    def tearDownClass(cls):
        out_path = os.environ.get("DEVBOX_F3_METRICS_OUT")
        if out_path:
            Path(out_path).write_text(json.dumps(cls.metrics, indent=2), encoding="utf-8")
        cls.td.cleanup()

    def _make_consumer_project(self, dest: Path, allow_postinstall: bool = True):
        dest.mkdir(parents=True, exist_ok=True)
        pkg = {
            "name": f"consumer-{dest.name}",
            "version": "1.0.0",
            "private": True,
            "dependencies": {
                "devbox-core-util": f"file:{self.core_tgz}",
                "devbox-build-pkg": f"file:{self.build_tgz}",
            },
        }
        if allow_postinstall:
            pkg["trustedDependencies"] = ["devbox-build-pkg"]
            # pnpm 10/11/12 cross-version support via pnpm-workspace.yaml (dangerouslyAllowAllBuilds works on 10, 11, and 12 without conflict)
            (dest / "pnpm-workspace.yaml").write_text(
                "dangerouslyAllowAllBuilds: true\n",
                encoding="utf-8",
            )
            (dest / ".npmrc").write_text("dangerously-allow-all-builds=true\n", encoding="utf-8")
        (dest / "package.json").write_text(json.dumps(pkg, indent=2), encoding="utf-8")

    def _verify_consumer_runtime(self, proj: Path, check_postinstall: bool = True):
        # Verify CJS + ESM consumption under Node v24.22.3
        cjs = subprocess.run(
            ["node", "-e", 'const u=require("devbox-core-util"); if(!u.ok || u.len<200000) process.exit(1); console.log(u.len);'],
            cwd=str(proj),
            capture_output=True,
            text=True,
        )
        self.assertEqual(cjs.returncode, 0, f"CJS failed in {proj}: {cjs.stderr}")
        esm = subprocess.run(
            ["node", "--input-type=module", "-e", 'import {ok,len} from "devbox-core-util"; if(!ok || len<200000) process.exit(1);'],
            cwd=str(proj),
            capture_output=True,
            text=True,
        )
        self.assertEqual(esm.returncode, 0, f"ESM failed in {proj}: {esm.stderr}")
        if check_postinstall:
            abi_check = subprocess.run(
                ["node", "-e", 'const b=require("devbox-build-pkg"); const a=b.readAbi(); if(a.abi!=="137") process.exit(1); console.log(JSON.stringify(a));'],
                cwd=str(proj),
                capture_output=True,
                text=True,
            )
            self.assertEqual(abi_check.returncode, 0, f"postinstall ABI check failed in {proj}: {abi_check.stderr}")

    def _run_pnpm_version(self, label: str, bin_path: Path, shared_store_root: Path):
        self.assertTrue(bin_path.is_file(), f"Missing binary {bin_path}")
        ver = subprocess.check_output([str(bin_path), "--version"], text=True).strip()
        wt1 = self.root / f"{label}_wt1"
        wt2 = self.root / f"{label}_wt2"
        self._make_consumer_project(wt1)
        self._make_consumer_project(wt2)
        env = os.environ.copy()
        env["npm_config_store_dir"] = str(shared_store_root)
        env["COREPACK_ENABLE_STRICT"] = "0"
        env["CI"] = "true"

        p1 = subprocess.run([str(bin_path), "install", "--store-dir", str(shared_store_root), "--ignore-scripts=false"], cwd=str(wt1), env=env, capture_output=True, text=True)
        self.assertEqual(p1.returncode, 0, f"{label} wt1 failed: {p1.stdout}\n{p1.stderr}")
        before_wt2 = IE.measure_dir_blocks_and_inodes(self.root)

        p2 = subprocess.run([str(bin_path), "install", "--store-dir", str(shared_store_root), "--ignore-scripts=false"], cwd=str(wt2), env=env, capture_output=True, text=True)
        self.assertEqual(p2.returncode, 0, f"{label} wt2 failed: {p2.stdout}\n{p2.stderr}")
        after_wt2 = IE.measure_dir_blocks_and_inodes(self.root)

        self._verify_consumer_runtime(wt1, check_postinstall=True)
        self._verify_consumer_runtime(wt2, check_postinstall=True)

        hl = _count_hardlinks_and_blocks(wt2 / "node_modules")
        store_subdirs = sorted(p.name for p in shared_store_root.iterdir() if p.is_dir()) if shared_store_root.is_dir() else []
        self.assertGreater(hl["hardlinked_files"], 0, f"{label} expected real hardlinks in wt2/node_modules")
        self.metrics[label] = {
            "version": ver,
            "store_subdirs": store_subdirs,
            "wt2_hardlinked_files": hl["hardlinked_files"],
            "wt2_total_files": hl["total_files"],
            "delta_allocated_bytes_wt2": after_wt2["allocated_bytes"] - before_wt2["allocated_bytes"],
            "wt1_and_wt2_runtime_ok": True,
        }

    def test_01_pnpm_10_11_12_real_installs_and_cross_version_store(self):
        """Real installs across pnpm 10.34.9, 11.28.2, 12.23.0 sharing one ext4 store root."""
        shared_store = self.root / "shared_pnpm_store"
        shared_store.mkdir()
        self._run_pnpm_version("pnpm_10", PNPM_10_BIN, shared_store)
        self._run_pnpm_version("pnpm_11", PNPM_11_BIN, shared_store)
        self._run_pnpm_version("pnpm_12", PNPM_12_BIN, shared_store)
        self.assertEqual(self.metrics["pnpm_10"]["version"], "10.34.9")
        self.assertEqual(self.metrics["pnpm_11"]["version"], "11.28.2")
        self.assertEqual(self.metrics["pnpm_12"]["version"], "12.23.0")

    def test_02_npm_11_and_bun_1_4_real_installs(self):
        """Real installs for npm 11.19.1 and Bun 1.4.4 with consumer compatibility checks."""
        # npm 11.19.1
        npm_ver = subprocess.check_output([str(NPM_BIN), "--version"], text=True).strip()
        npm_cache = self.root / "npm_cache"
        n1 = self.root / "npm_wt1"
        n2 = self.root / "npm_wt2"
        self._make_consumer_project(n1)
        self._make_consumer_project(n2)
        env = os.environ.copy()
        env["npm_config_cache"] = str(npm_cache)
        for d in (n1, n2):
            p = subprocess.run([str(NPM_BIN), "install", "--offline", "--prefer-offline"], cwd=str(d), env=env, capture_output=True, text=True)
            self.assertEqual(p.returncode, 0, f"npm install failed: {p.stderr}")
            self._verify_consumer_runtime(d, check_postinstall=True)
        hl_npm = _count_hardlinks_and_blocks(n2 / "node_modules")
        self.metrics["npm_11"] = {
            "version": npm_ver,
            "wt2_hardlinked_files": hl_npm["hardlinked_files"],
            "wt2_total_files": hl_npm["total_files"],
            "runtime_ok": True,
        }

        # Bun 1.4.4
        bun_ver = subprocess.check_output([str(BUN_BIN), "--version"], text=True).strip()
        bun_cache = self.root / "bun_cache"
        b1 = self.root / "bun_wt1"
        b2 = self.root / "bun_wt2"
        self._make_consumer_project(b1)
        self._make_consumer_project(b2)
        benv = os.environ.copy()
        benv["BUN_INSTALL_CACHE_DIR"] = str(bun_cache)
        for d in (b1, b2):
            p = subprocess.run([str(BUN_BIN), "install"], cwd=str(d), env=benv, capture_output=True, text=True)
            self.assertEqual(p.returncode, 0, f"bun install failed: {p.stdout}\n{p.stderr}")
            # Note: bun may not run postinstall for file: tarball unless explicitly trusted/triggered; verify core-util CJS/ESM
            self._verify_consumer_runtime(d, check_postinstall=False)
        hl_bun = _count_hardlinks_and_blocks(b2 / "node_modules")
        self.metrics["bun_1_4"] = {
            "version": bun_ver,
            "wt2_hardlinked_files": hl_bun["hardlinked_files"],
            "wt2_total_files": hl_bun["total_files"],
            "runtime_ok": True,
        }

    def test_03_concurrent_flock_and_cache_invalidation_recovery(self):
        """Real concurrent pnpm 12.23.0 installs serialized with store_flock + cold cache recovery."""
        conc_store = self.root / "conc_store"
        lock_file = self.root / "conc_store.lock"
        c1 = self.root / "conc_wt1"
        c2 = self.root / "conc_wt2"
        self._make_consumer_project(c1)
        self._make_consumer_project(c2)
        errs = []

        def run_one(proj: Path):
            try:
                with IE.store_flock(lock_file, timeout_sec=30.0):
                    p = subprocess.run(
                        [str(PNPM_12_BIN), "install", "--store-dir", str(conc_store), "--ignore-scripts=false"],
                        cwd=str(proj),
                        capture_output=True,
                        text=True,
                    )
                    if p.returncode != 0:
                        errs.append(f"{proj.name}: {p.stderr}")
            except Exception as exc:
                errs.append(str(exc))

        t1 = threading.Thread(target=run_one, args=(c1,))
        t2 = threading.Thread(target=run_one, args=(c2,))
        t1.start()
        t2.start()
        t1.join()
        t2.join()
        self.assertEqual(errs, [], f"Concurrent install errors: {errs}")
        self._verify_consumer_runtime(c1, check_postinstall=True)
        self._verify_consumer_runtime(c2, check_postinstall=True)

        # Cache invalidation: wipe store and verify clean cold-cache reinstall
        shutil.rmtree(conc_store)
        c3 = self.root / "cold_wt3"
        self._make_consumer_project(c3)
        p3 = subprocess.run(
            [str(PNPM_12_BIN), "install", "--store-dir", str(conc_store), "--ignore-scripts=false"],
            cwd=str(c3),
            capture_output=True,
            text=True,
        )
        self.assertEqual(p3.returncode, 0, p3.stderr)
        self._verify_consumer_runtime(c3, check_postinstall=True)
        self.metrics["concurrency_and_cold_cache"] = {"concurrent_errors": 0, "cold_cache_recovery": "PASS"}

    def test_04_d2_minimal_path_shim_vs_uncovered_bypasses(self):
        """D2: PATH shim intercepts bare 'pnpm' on tmpfs (exit 2), while absolute path & env -i subprocess remain UNCOVERED."""
        shim_dir = self.root / "shims"
        shim_dir.mkdir()
        shim = shim_dir / "pnpm"
        shim.write_text(
            "#!/bin/sh\n"
            "set -eu\n"
            "case \"$(pwd -P)\" in /tmp|/tmp/*) echo 'DEVBOX_SHIM_REFUSED_TMPFS' >&2; exit 2;; esac\n"
            f"exec {PNPM_10_BIN} \"$@\"\n",
            encoding="utf-8",
        )
        shim.chmod(0o755)
        env = os.environ.copy()
        env["PATH"] = f"{shim_dir}:{env.get('PATH', '')}"

        # Bare 'pnpm' inside /tmp is intercepted by PATH shim (exit 2)
        p_shim = subprocess.run(["pnpm", "--version"], cwd="/tmp", env=env, capture_output=True, text=True)
        self.assertEqual(p_shim.returncode, 2)
        self.assertIn("DEVBOX_SHIM_REFUSED_TMPFS", p_shim.stderr)

        # Absolute path bypasses PATH shim (empirically UNCOVERED)
        p_abs = subprocess.run([str(PNPM_10_BIN), "--version"], cwd="/tmp", env=env, capture_output=True, text=True)
        self.assertEqual(p_abs.returncode, 0)

        # Clean-env subprocess bypasses PATH shim (empirically UNCOVERED)
        p_sub = subprocess.run(["env", "-i", "PATH=/usr/bin:/bin", "pnpm", "--version"], cwd="/tmp", capture_output=True, text=True)
        self.assertEqual(p_sub.returncode, 0)

        self.metrics["d2_empirical_bypass"] = {
            "path_shim_bare_pnpm_on_tmpfs": "COVERED_EXIT_2",
            "absolute_path_binary": "UNCOVERED",
            "clean_env_subprocess": "UNCOVERED",
        }


if __name__ == "__main__":
    unittest.main(verbosity=2)
