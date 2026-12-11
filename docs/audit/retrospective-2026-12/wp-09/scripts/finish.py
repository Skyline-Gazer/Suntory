#!/usr/bin/env python3
"""REA-WP-09 delivery orchestration."""
from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
WP09_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
REPO_ROOT = os.path.abspath(os.path.join(WP09_ROOT, "..", "..", "..", ".."))
WP09_REL = os.path.relpath(WP09_ROOT, REPO_ROOT).replace("\\", "/")
ADMISSION = "a3d4d0e589615f410bcf8678ee369dc2b9fe8d7f"

P0_MSG = "docs(audit): REA-WP-09 frozen generators (P0 r1)"
FS_MSG = "docs(audit): REA-WP-09 G09 frozen scenarios and tolerances (pre-evidence)"
P1_MSG = "docs(audit): REA-WP-09 G09 producer evidence (P1 r1)"
P2_MSG = "chore(audit): REA-WP-09 G09 validation receipts (P2 r1)"
Z_MSG = "chore(audit): WP-09 handoff-commit binding (G09 Z r1)"


def git(*args: str) -> str:
	return subprocess.check_output(["git", "-C", REPO_ROOT, *args], text=True).strip()


def run(name: str, *argv: str) -> None:
	cmd = ["python3", os.path.join(SCRIPT_DIR, name), *argv]
	print("+", " ".join(cmd), flush=True)
	subprocess.check_call(cmd, cwd=SCRIPT_DIR)


def add_wp09(no_scripts: bool = False) -> None:
	args = ["git", "-C", REPO_ROOT, "add", "-A", "--", WP09_REL]
	if no_scripts:
		args.extend([f":!{WP09_REL}/scripts", f":!{WP09_REL}/scripts/**"])
	subprocess.check_call(args)


def assert_porcelain_clean(*, derived_only: bool = False) -> None:
	out = git("status", "--porcelain")
	if not out.strip():
		return
	if not derived_only:
		raise SystemExit(f"regen dirty:\n{out}")
	bad = [ln for ln in out.splitlines() if "/shards/" not in ln or "/raw/" not in ln]
	if bad:
		raise SystemExit("regen dirty derived:\n" + "\n".join(bad))


def commit_p0() -> str:
	for rel in (
		f"{WP09_REL}/scripts",
		f"{WP09_REL}/plan.md",
		f"{WP09_REL}/registers/delta-register.jsonl",
		f"{WP09_REL}/.gitignore",
	):
		if os.path.exists(os.path.join(REPO_ROOT, rel)):
			subprocess.check_call(["git", "-C", REPO_ROOT, "add", rel])
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", P0_MSG])
	return git("rev-parse", "HEAD")


def commit_freeze() -> str:
	run("freeze_scenarios.py")
	for rel in (
		f"{WP09_REL}/scenarios",
		f"{WP09_REL}/shards/shard-contract.json",
	):
		subprocess.check_call(["git", "-C", REPO_ROOT, "add", rel])
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", FS_MSG])
	return git("rev-parse", "HEAD")


def commit_p1() -> str:
	for sid in ("S1", "S2", "S3", "S4"):
		run("run_shard.py", sid)
	run("merge_shards.py")
	add_wp09(no_scripts=True)
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", P1_MSG])
	return git("rev-parse", "HEAD")


def validate(commit: str, require_handoff: bool) -> dict:
	fd, path = tempfile.mkstemp(suffix=".json")
	os.close(fd)
	cmd = [
		"python3",
		os.path.join(SCRIPT_DIR, "validate_handoff.py"),
		"--root",
		WP09_ROOT,
		"--git-commit",
		commit,
		"--json-out",
		path,
	]
	if require_handoff:
		cmd.append("--require-handoff")
	subprocess.check_call(cmd)
	res = json.load(open(path))
	os.unlink(path)
	return res


def commit_p2(p1: str) -> str:
	del p1
	commit = git("rev-parse", "HEAD")
	run("run_controls.py", commit)
	os.makedirs(os.path.join(WP09_ROOT, "validation"), exist_ok=True)
	res = validate(commit, require_handoff=os.path.isfile(os.path.join(WP09_ROOT, "handoff-commit.json")))
	json.dump(res, open(os.path.join(WP09_ROOT, "validation.json"), "w"), indent=2)
	add_wp09(no_scripts=True)
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", P2_MSG])
	return git("rev-parse", "HEAD")


def commit_z(p2: str) -> str:
	subprocess.check_call(["git", "-C", REPO_ROOT, "reset", "--hard", p2])
	hand = os.path.join(WP09_ROOT, "handoff-commit.json")
	if os.path.isfile(hand):
		os.remove(hand)
	sys.path.insert(0, SCRIPT_DIR)
	from write_handoff_commit import write_handoff  # noqa: E402

	write_handoff(p2)
	subprocess.check_call(["git", "-C", REPO_ROOT, "add", f"{WP09_REL}/handoff-commit.json"])
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", Z_MSG])
	z = git("rev-parse", "HEAD")
	run("run_controls.py", z)
	res = validate(z, require_handoff=True)
	json.dump(res, open(os.path.join(WP09_ROOT, "validation.json"), "w"), indent=2)
	add_wp09(no_scripts=True)
	subprocess.check_call(
		["git", "-C", REPO_ROOT, "commit", "-m", "chore(audit): REA-WP-09 G09 validation receipts at Z tip"]
	)
	z = git("rev-parse", "HEAD")
	res = validate(z, require_handoff=True)
	if not res.get("ok"):
		raise SystemExit(res["failures"])
	return z


def regenerate_content() -> None:
	env = os.environ.copy()
	env["WP09_REGEN_DERIVED"] = "1"
	for sid in ("S1", "S2", "S3", "S4"):
		subprocess.check_call(
			["python3", os.path.join(SCRIPT_DIR, "run_shard.py"), sid],
			cwd=SCRIPT_DIR,
			env=env,
		)
	subprocess.check_call(["python3", os.path.join(SCRIPT_DIR, "merge_shards.py")], cwd=SCRIPT_DIR, env=env)


def commit_remediation_p1() -> str:
	"""Re-capture after harness fix (post initial P1)."""
	run("freeze_scenarios.py")
	for sid in ("S1", "S2", "S3", "S4"):
		run("run_shard.py", sid)
	run("merge_shards.py")
	add_wp09(no_scripts=True)
	subprocess.check_call(
		["git", "-C", REPO_ROOT, "commit", "-m", "docs(audit): REA-WP-09 G09 producer evidence (P1 r2 probe fix)"]
	)
	return git("rev-parse", "HEAD")


def main() -> int:
	subprocess.check_call(["git", "-C", REPO_ROOT, "cat-file", "-e", f"{ADMISSION}^{{commit}}"])
	if "--step" in sys.argv and sys.argv[sys.argv.index("--step") + 1] == "regen":
		if os.path.isfile(os.path.join(WP09_ROOT, "shards", "r3", "retry", "capture-receipt.json")):
			run("generate_r3.py")
			assert_porcelain_clean()
			print("r3 regen clean")
			return 0
		regenerate_content()
		add_wp09(no_scripts=True)
		if git("status", "--porcelain").strip():
			subprocess.check_call(
				["git", "-C", REPO_ROOT, "commit", "-m", "chore(audit): REA-WP-09 regen derived at tip"]
			)
		print("regen ok")
		return 0
	if "--step" in sys.argv and sys.argv[sys.argv.index("--step") + 1] == "remediate":
		p1 = commit_remediation_p1()
		p2 = commit_p2(p1)
		z = commit_z(p2)
		regenerate_content()
		if git("status", "--porcelain").strip():
			subprocess.check_call(
				["git", "-C", REPO_ROOT, "commit", "-m", "chore(audit): REA-WP-09 regen derived at Z tip"]
			)
		assert_porcelain_clean()
		print("REMEDIATE P1", p1, "P2", p2, "Z", z)
		return 0
	p0 = commit_p0()
	fs = commit_freeze()
	p1 = commit_p1()
	p2 = commit_p2(p1)
	z = commit_z(p2)
	regenerate_content()
	assert_porcelain_clean()
	print("P0", p0)
	print("FREEZE", fs)
	print("P1", p1)
	print("P2", p2)
	print("Z", z)
	return 0


if __name__ == "__main__":
	raise SystemExit(main())
