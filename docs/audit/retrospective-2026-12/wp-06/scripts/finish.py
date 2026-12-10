#!/usr/bin/env python3
"""REA-WP-06 delivery: P1 → P2 → Z, fixed-point producer, full gates."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
WP06_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
REPO_ROOT = os.path.abspath(os.path.join(WP06_ROOT, "..", "..", "..", ".."))
WP06_REL = os.path.relpath(WP06_ROOT, REPO_ROOT).replace("\\", "/")

P1_MSG = "docs(audit): REA-WP-06 G06 remediation r1 producer (P1)"
P2_MSG = "chore(audit): REA-WP-06 G06 remediation r1 receipts (P2)"
Z_MSG = "chore(audit): WP-06 handoff-commit binding (G06 remediation r1 Z)"

VALIDATE = os.path.join(SCRIPT_DIR, "validate_handoff.py")


def git(*args: str) -> str:
	return subprocess.check_output(["git", "-C", REPO_ROOT, *args], text=True).strip()


def run_script(name: str, *argv: str, env: dict[str, str] | None = None) -> None:
	cmd = ["python3", os.path.join(SCRIPT_DIR, name), *argv]
	print("+", " ".join(cmd), flush=True)
	e = (env or os.environ).copy()
	subprocess.check_call(cmd, cwd=SCRIPT_DIR, env=e)


def scrub_p2_artifacts() -> None:
	for rel in (
		"handoff-commit.json",
		"validation.json",
		"validation/controls-results.json",
		"validation/tdd-transcript.txt",
	):
		path = os.path.join(WP06_ROOT, rel)
		if os.path.isfile(path):
			os.remove(path)
	valdir = os.path.join(WP06_ROOT, "validation")
	if os.path.isdir(valdir):
		shutil.rmtree(valdir)
	pycache = os.path.join(WP06_ROOT, "scripts", "__pycache__")
	if os.path.isdir(pycache):
		shutil.rmtree(pycache)


def build_producer(ctrl_anchor: str) -> None:
	env = os.environ.copy()
	env["WP06_PRODUCER_COMMIT"] = ctrl_anchor
	run_script("freeze_denominators.py", env=env)
	for sid in ("T1", "T2", "T3", "T4", "T5"):
		run_script("run_shard.py", sid, env=env)
	run_script("merge_shards.py", env=env)
	json.dump(
		{"node": subprocess.check_output(["node", "-v"], text=True).strip(), "cwd": WP06_ROOT},
		open(os.path.join(WP06_ROOT, "runtime-facts.json"), "w"),
		indent=2,
	)


def commit_p1(parent: str) -> str:
	scrub_p2_artifacts()
	build_producer(parent)
	subprocess.check_call(["git", "-C", REPO_ROOT, "add", "-A", WP06_REL])
	scrub_p2_artifacts()
	subprocess.check_call(["git", "-C", REPO_ROOT, "add", "-u", WP06_REL])
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", P1_MSG], stderr=subprocess.DEVNULL)
	return git("rev-parse", "HEAD")


def run_validate(commit: str, p1: str, json_out: str) -> dict:
	subprocess.check_call(
		[
			"python3",
			VALIDATE,
			"--root",
			WP06_ROOT,
			"--git-commit",
			commit,
			"--p1-commit",
			p1,
			"--json-out",
			json_out,
		]
	)
	return json.load(open(json_out, encoding="utf-8"))


def commit_p2(p1: str) -> str:
	run_script("write_tdd_transcript.py", p1)
	run_script("run_controls.py")
	run_validate(p1, p1, os.path.join(WP06_ROOT, "validation.json"))
	subprocess.check_call(["git", "-C", REPO_ROOT, "add", f"{WP06_REL}/validation.json", f"{WP06_REL}/validation"])
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", P2_MSG])
	return git("rev-parse", "HEAD")


def commit_z(p2: str) -> str:
	run_script("write_handoff_commit.py", p2)
	subprocess.check_call(["git", "-C", REPO_ROOT, "add", f"{WP06_REL}/handoff-commit.json"])
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", Z_MSG])
	return git("rev-parse", "HEAD")


def assert_z_only_handoff(z: str) -> None:
	files = subprocess.check_output(
		["git", "-C", REPO_ROOT, "diff-tree", "--no-commit-id", "--name-status", "-r", z],
		text=True,
	).strip()
	if files != "A\tdocs/audit/retrospective-2026-12/wp-06/handoff-commit.json":
		raise SystemExit(f"Z must touch handoff alone, got: {files!r}")


def step3_regen_clean(ctrl_anchor: str, z: str) -> None:
	tmp = tempfile.mkdtemp(prefix="wp06-step3-")
	try:
		subprocess.check_call(["git", "-C", REPO_ROOT, "worktree", "add", "--detach", tmp, z])
		wt_scripts = os.path.join(tmp, WP06_REL, "scripts")
		env = os.environ.copy()
		env["WP06_PRODUCER_COMMIT"] = ctrl_anchor
		subprocess.check_call(
			["python3", os.path.join(wt_scripts, "freeze_denominators.py")],
			cwd=wt_scripts,
			env=env,
		)
		for sid in ("T1", "T2", "T3", "T4", "T5"):
			subprocess.check_call(
				["python3", os.path.join(wt_scripts, "run_shard.py"), sid],
				cwd=wt_scripts,
				env=env,
			)
		subprocess.check_call(
			["python3", os.path.join(wt_scripts, "merge_shards.py")],
			cwd=wt_scripts,
			env=env,
		)
		status = subprocess.check_output(["git", "-C", tmp, "status", "--porcelain"], text=True)
		print("STEP3_PORCELAIN:", repr(status))
		if status.strip():
			raise SystemExit("step 3: generators changed tree at delivered tip")
		print("STEP3_OK: byte-identical regen at Z")
	finally:
		subprocess.call(["git", "-C", REPO_ROOT, "worktree", "remove", "--force", tmp])


def step5_validate_all(p1: str, p2: str, z: str) -> None:
	for label, commit in ("P1", p1), ("P2", p2), ("Z", z):
		out = tempfile.mktemp(suffix=f"-{label}.json")
		res = run_validate(commit, p1, out)
		print(f"STEP5_{label}:", json.dumps({"ok": res["ok"], "checks": res["check_count"]}))
		if not res.get("ok"):
			raise SystemExit(f"step 5: validator failed at {label}")


def main() -> int:
	parent = git("rev-parse", "HEAD")
	p1 = commit_p1(parent)
	p2 = commit_p2(p1)
	z = commit_z(p2)
	assert_z_only_handoff(z)
	step3_regen_clean(parent, z)
	step5_validate_all(p1, p2, z)
	status = subprocess.check_output(["git", "-C", REPO_ROOT, "status", "--porcelain"], text=True)
	if status.strip():
		raise SystemExit(f"dirty tree at Z: {status!r}")
	print(json.dumps({"P1": p1, "P2": p2, "Z": z, "parent": parent}))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())