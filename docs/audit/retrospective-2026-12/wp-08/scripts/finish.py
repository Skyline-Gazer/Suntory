#!/usr/bin/env python3
"""REA-WP-08 delivery orchestration (P0 → PCR → P1 → P2 → Z)."""
from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
WP08_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
REPO_ROOT = os.path.abspath(os.path.join(WP08_ROOT, "..", "..", "..", ".."))
WP08_REL = os.path.relpath(WP08_ROOT, REPO_ROOT).replace("\\", "/")
ADMISSION = "2f7f1944f898f031d392583408660e2b321f8796"

P0_MSG = "docs(audit): REA-WP-08 frozen generators (P0 r1)"
PCR_MSG = "docs(audit): REA-WP-08 G08 frozen criteria and budget (pre-evidence)"
P1_MSG = "docs(audit): REA-WP-08 G08 producer evidence (P1 r1)"
P2_MSG = "chore(audit): REA-WP-08 G08 validation receipts (P2 r1)"
Z_MSG = "chore(audit): WP-08 handoff-commit binding (G08 Z r1)"


def git(*args: str) -> str:
	return subprocess.check_output(["git", "-C", REPO_ROOT, *args], text=True).strip()


def run(name: str, *argv: str) -> None:
	cmd = ["python3", os.path.join(SCRIPT_DIR, name), *argv]
	print("+", " ".join(cmd), flush=True)
	subprocess.check_call(cmd, cwd=SCRIPT_DIR)


def add_wp08(no_scripts: bool = False) -> None:
	args = ["git", "-C", REPO_ROOT, "add", "-A", "--", WP08_REL]
	if no_scripts:
		args.extend([f":!{WP08_REL}/scripts", f":!{WP08_REL}/scripts/**"])
	subprocess.check_call(args)


def assert_porcelain_clean(*, derived_only: bool = False) -> None:
	out = git("status", "--porcelain")
	if not out.strip():
		return
	if not derived_only:
		raise SystemExit(f"R2 regen left dirty tree:\n{out}")
	bad: list[str] = []
	for line in out.splitlines():
		path = line[3:].strip()
		if f"{WP08_REL}/shards/" in path and "/raw/" in path:
			continue
		bad.append(line)
	if bad:
		raise SystemExit(f"R2 regen dirty derived artifacts:\n" + "\n".join(bad))


def commit_p0() -> str:
	for rel in (
		f"{WP08_REL}/scripts",
		f"{WP08_REL}/plan.md",
		f"{WP08_REL}/registers/delta-register.jsonl",
		f"{WP08_REL}/.gitignore",
	):
		subprocess.check_call(["git", "-C", REPO_ROOT, "add", rel])
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", P0_MSG])
	return git("rev-parse", "HEAD")


def commit_pcr() -> str:
	run("freeze_criteria.py")
	run("derive_budget.py")
	criteria_only = [
		f"{WP08_REL}/criteria",
		f"{WP08_REL}/performance/budget.json",
		f"{WP08_REL}/plan.md",
		f"{WP08_REL}/registers/delta-register.jsonl",
		f"{WP08_REL}/.gitignore",
	]
	subprocess.check_call(["git", "-C", REPO_ROOT, "add", *criteria_only])
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", PCR_MSG])
	return git("rev-parse", "HEAD")


def commit_p1() -> str:
	for sid in ("E3", "E2", "E1"):
		run("run_shard.py", sid)
	run("merge_shards.py")
	add_wp08(no_scripts=True)
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", P1_MSG])
	return git("rev-parse", "HEAD")


def validate(commit: str, require_handoff: bool) -> dict:
	fd, path = tempfile.mkstemp(suffix=".json")
	os.close(fd)
	cmd = [
		"python3",
		os.path.join(SCRIPT_DIR, "validate_handoff.py"),
		"--root",
		WP08_ROOT,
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
	os.makedirs(os.path.join(WP08_ROOT, "validation"), exist_ok=True)
	require_handoff = os.path.isfile(os.path.join(WP08_ROOT, "handoff-commit.json"))
	res = validate(commit, require_handoff=require_handoff)
	json.dump(res, open(os.path.join(WP08_ROOT, "validation.json"), "w"), indent=2)
	add_wp08(no_scripts=True)
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", P2_MSG])
	return git("rev-parse", "HEAD")


def refresh_validation_at_z(z: str) -> None:
	"""After handoff-only Z, pin controls and validation receipt at delivered tip."""
	run("run_controls.py", z)
	res = validate(z, require_handoff=True)
	json.dump(res, open(os.path.join(WP08_ROOT, "validation.json"), "w"), indent=2)


def commit_z(p2: str) -> str:
	subprocess.check_call(["git", "-C", REPO_ROOT, "reset", "--hard", p2])
	hand = os.path.join(WP08_ROOT, "handoff-commit.json")
	if os.path.isfile(hand):
		os.remove(hand)
	sys.path.insert(0, SCRIPT_DIR)
	from write_handoff_commit import write_handoff  # noqa: E402

	write_handoff(p2)
	subprocess.check_call(["git", "-C", REPO_ROOT, "add", f"{WP08_REL}/handoff-commit.json"])
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", Z_MSG])
	z = git("rev-parse", "HEAD")
	diff = git("diff", "--name-status", f"{z}^", z)
	if diff not in (f"A\t{WP08_REL}/handoff-commit.json", f"M\t{WP08_REL}/handoff-commit.json"):
		raise SystemExit(f"Z not handoff-only: {diff}")
	refresh_validation_at_z(z)
	add_wp08(no_scripts=True)
	subprocess.check_call(
		["git", "-C", REPO_ROOT, "commit", "-m", "chore(audit): REA-WP-08 G08 validation receipts at Z tip"]
	)
	z = git("rev-parse", "HEAD")
	res = validate(z, require_handoff=True)
	if not res.get("ok"):
		raise SystemExit(res["failures"])
	return z


def regenerate_content() -> None:
	env = os.environ.copy()
	env["WP08_REGEN_DERIVED"] = "1"
	for sid in ("E3", "E2", "E1"):
		cmd = ["python3", os.path.join(SCRIPT_DIR, "run_shard.py"), sid]
		print("+", " ".join(cmd), flush=True)
		subprocess.check_call(cmd, cwd=SCRIPT_DIR, env=env)
	cmd = ["python3", os.path.join(SCRIPT_DIR, "merge_shards.py")]
	print("+", " ".join(cmd), flush=True)
	subprocess.check_call(cmd, cwd=SCRIPT_DIR, env=env)


def main() -> int:
	subprocess.check_call(["git", "-C", REPO_ROOT, "cat-file", "-e", f"{ADMISSION}^{{commit}}"])
	if "--step" in sys.argv and sys.argv[sys.argv.index("--step") + 1] == "regen":
		regenerate_content()
		assert_porcelain_clean(derived_only=True)
		print("regen clean (derived artifacts)")
		return 0
	if "--from-pcr" in sys.argv:
		subprocess.check_call(["git", "-C", REPO_ROOT, "add", f"{WP08_REL}/scripts", f"{WP08_REL}/.gitignore"])
		subprocess.check_call(
			["git", "-C", REPO_ROOT, "commit", "-m", "docs(audit): REA-WP-08 generator fixes (P0 r1b)"]
		)
		p1 = commit_p1()
		p2 = commit_p2(p1)
		z = commit_z(p2)
		regenerate_content()
		assert_porcelain_clean()
		print("P1", p1, "P2", p2, "Z", z)
		return 0
	p0 = commit_p0()
	pcr = commit_pcr()
	p1 = commit_p1()
	p2 = commit_p2(p1)
	z = commit_z(p2)
	regenerate_content()
	assert_porcelain_clean()
	print("P0", p0)
	print("PCR", pcr)
	print("P1", p1)
	print("P2", p2)
	print("Z", z)
	return 0


if __name__ == "__main__":
	raise SystemExit(main())