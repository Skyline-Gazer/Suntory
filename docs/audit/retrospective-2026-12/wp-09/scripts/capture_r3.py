#!/usr/bin/env python3
"""Capture the frozen comparison with exclusive fixture servers for each shard."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
from threading import Thread

from wp09_config import BASELINE_B, FIREFLY_SHA, FIREFLY_TREE, REPO_ROOT, WP09_ROOT

FREEZE = "3a7271a2eae16392b606fef8dc5519a807695485"
RETRY_FREEZE = "cc7d3fb85"
WP = Path(WP09_ROOT)
REGISTER = WP / "scenarios/r3/scenario-register.jsonl"
RAW = WP / "shards/r3"
ENV = {**os.environ, "GIT_OPTIONAL_LOCKS": "0"}


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def git(tree, *args):
    return subprocess.run(["git", "-C", str(tree), *args], capture_output=True, text=True, env=ENV)


def command(cwd, argv):
    proc = subprocess.run(argv, cwd=cwd, capture_output=True, text=True)
    return {"command": argv, "cwd": str(cwd), "exit_code": proc.returncode,
            "stdout": proc.stdout, "stderr": proc.stderr}


def receipt(source, sha):
    commands = [["cat-file", "-e", f"{sha}^{{commit}}"], ["rev-parse", "HEAD"],
                ["rev-parse", "HEAD^{tree}"], ["diff", "--stat", sha, "HEAD"],
                ["diff", "--name-status", sha, "HEAD"], ["diff", "--exit-code", sha, "HEAD"],
                ["diff", "--exit-code"], ["diff", "--cached", "--exit-code"],
                ["status", "--porcelain=v1", "--untracked-files=all"], ["clean", "-ndx"]]
    output = [command(source, ["env", "GIT_OPTIONAL_LOCKS=0", "git", *argv]) for argv in commands]
    if any(row["exit_code"] for row in output) or output[1]["stdout"].strip() != sha or output[-2]["stdout"]:
        raise SystemExit(f"Source pin or tracked cleanliness check failed for {source}")
    return output


def source_receipt(scratch, suffix, sha):
    tree = scratch / f"rea-wp-09-source-{suffix}"
    if not tree.exists():
        subprocess.run(["git", "worktree", "add", "--detach", str(tree), sha], cwd=REPO_ROOT, check=True)
        for path in sorted(tree.rglob("*"), reverse=True):
            if path.name != ".git" and not path.is_symlink():
                path.chmod(path.stat().st_mode & ~0o222)
        tree.chmod(tree.stat().st_mode & ~0o222)
    result = receipt(tree, sha)
    if result[-1]["stdout"]:
        raise SystemExit(f"Read-only source has ignored or untracked data: {tree}")
    try:
        with (tree / "package.json").open("a"):
            pass
    except PermissionError:
        result.append({"permission_test": "open pinned package.json for append", "observed": "PermissionError"})
    else:
        raise SystemExit("Read-only source write probe unexpectedly succeeded")
    return result


class StaticHandler(SimpleHTTPRequestHandler):
    def log_message(self, _format, *args):
        pass


def capture_shard(scratch, shard, sources, rows, toolchain, raw_root, register, retry):
    fixture = scratch / f"rea-wp-09-test-{shard}{'-r2' if retry else ''}"
    fixture.mkdir()
    out = raw_root / shard / "raw"
    out.mkdir(parents=True)
    servers = {}
    try:
        for role, tree, _ in sources:
            dist = fixture / role
            shutil.copytree(tree / "dist", dist)
            server = ThreadingHTTPServer(("127.0.0.1", 0), partial(StaticHandler, directory=dist))
            Thread(target=server.serve_forever, daemon=True).start()
            servers[role] = server
        for row in rows:
            sid = row["scenario_id"]
            slug = sid.replace(":", "_")
            for role, tree, sha in sources:
                if row["applicability"] != "runtime":
                    result = command(REPO_ROOT, ["git", "ls-tree", "-r", "--name-only", sha, "src"])
                    result["matches"] = [path for path in result["stdout"].splitlines() if "/music" in path.lower()]
                    result.pop("stdout")
                    result["source_commit"] = sha
                    result["scenario_id"] = sid
                    result["toolchain"] = toolchain
                    (out / f"{slug}-{role}.json").write_text(json.dumps(result, indent=2) + "\n")
                    continue
                url = f"http://127.0.0.1:{servers[role].server_port}"
                argv = ["node", str(WP / "scripts/r3_browser.mjs"), url, sid, str(register), sha]
                proc = subprocess.run(argv, cwd=REPO_ROOT, capture_output=True, text=True, timeout=45)
                raw = out / f"{slug}-{role}.log"
                raw.write_text(proc.stdout)
                err = out / f"{slug}-{role}.stderr"
                err.write_text(proc.stderr)
                data = {"scenario_id": sid, "source_commit": sha, "command": argv, "cwd": REPO_ROOT,
                        "exit_code": proc.returncode, "toolchain": toolchain,
                        "raw_log_path": raw.relative_to(WP).as_posix(), "output_sha256": digest(raw),
                        "stderr_path": err.relative_to(WP).as_posix(), "stderr_sha256": digest(err),
                        "fixture_dist": str(fixture / role)}
                (out / f"{slug}-{role}.json").write_text(json.dumps(data, indent=2) + "\n")
                print(shard, sid, role, proc.returncode, flush=True)
    finally:
        for server in servers.values():
            server.shutdown()
            server.server_close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scratch", type=Path)
    parser.add_argument("--candidate", required=True, type=Path)
    parser.add_argument("--retry", action="store_true")
    args = parser.parse_args()
    raw_root = RAW / "retry" if args.retry else RAW
    register = REGISTER.with_name("retry-register.jsonl") if args.retry else REGISTER
    freeze = RETRY_FREEZE if args.retry else FREEZE
    if raw_root.exists():
        raise SystemExit("r3 capture already exists. Preserve it before starting another attempt.")
    if git(REPO_ROOT, "merge-base", "--is-ancestor", freeze, "HEAD").returncode:
        raise SystemExit("Freeze is not an ancestor")
    raw_register = git(REPO_ROOT, "show", f"{freeze}:{register.relative_to(REPO_ROOT)}").stdout
    if raw_register != register.read_text():
        raise SystemExit("Freeze mismatch")
    tools = {
        name: command(REPO_ROOT, argv)["stdout"].strip() for name, argv in (
            ("node", ["node", "--version"]), ("pnpm", ["pnpm", "--version"]),
            ("playwright", ["node", "-p", 'require("@playwright/test/package.json").version']),
            ("python", ["python3", "--version"]))
    }
    sources = [("baseline", Path(FIREFLY_TREE), FIREFLY_SHA), ("candidate", args.candidate, BASELINE_B)]
    before = {role: source_receipt(args.scratch, role, sha) for role, _, sha in sources}
    test = {role: receipt(tree, sha) for role, tree, sha in sources}
    inputs = {role: {"dist": str(tree / "dist"), "head": sha, "lockfile_sha256": digest(tree / "pnpm-lock.yaml"),
                     "index_sha256": digest(tree / "dist/index.html")}
              for role, tree, sha in sources}
    rows = list(map(json.loads, raw_register.splitlines()))
    raw_root.mkdir(parents=True)
    try:
        with ThreadPoolExecutor(max_workers=4) as pool:
            futures = [pool.submit(capture_shard, args.scratch, shard, sources,
                                   [row for row in rows if row["shard"] == shard], tools, raw_root, register, args.retry)
                       for shard in sorted({row["shard"] for row in rows})]
            for future in futures:
                future.result()
    finally:
        after = {role: source_receipt(args.scratch, role, sha) for role, _, sha in sources}
        (raw_root / "capture-receipt.json").write_text(json.dumps({
            "freeze": git(REPO_ROOT, "rev-parse", freeze).stdout.strip(), "command": ["python3", *os.sys.argv], "tools": tools, "fixture_inputs": inputs,
            "network": "Playwright routes only the current loopback fixture, plus local data/blob",
            "test_worktree_checks": test, "source_before": before, "source_after": after,
            "baseline_reuse": "G02 pinned Firefly preview dist; existing dependencies and build reused",
            "candidate_build": "CI=1 ASTRO_BASE=/ SUNTORY_BUILD_INSTANT=2026-01-01T00:00:00Z pnpm build",
        }, indent=2) + "\n")


if __name__ == "__main__":
    main()
