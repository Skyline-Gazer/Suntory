#!/usr/bin/env python3
"""REA-WP-07 delivery: P1 → P1b → P2 → Z."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import tempfile

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
WP07_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
REPO_ROOT = os.path.abspath(os.path.join(WP07_ROOT, "..", "..", "..", ".."))
WP07_REL = os.path.relpath(WP07_ROOT, REPO_ROOT).replace("\\", "/")

P1_MSG = "docs(audit): REA-WP-07 G07-r1 producer evidence (P1)"
P1B_MSG = "docs(audit): REA-WP-07 G07-r1 control-registry rows (P1b)"
P2_MSG = "chore(audit): REA-WP-07 G07-r1 validation receipts (P2)"
Z_MSG = "chore(audit): WP-07 handoff-commit binding (G07-r1 Z)"

VALIDATE = os.path.join(SCRIPT_DIR, "validate_handoff.py")
CTRL_IDS = frozenset({f"CTRL:{n:03d}" for n in range(1, 6)})
RESET_BASE = "9a95b560722f372b089a61d9b3ce11ce71f8552f"
AUDIT_BRANCH = "audit/rea-2026-12"
PUSH_REMOTE = "canonical"


def git(*args: str) -> str:
	return subprocess.check_output(["git", "-C", REPO_ROOT, *args], text=True).strip()


def run_script(name: str, *argv: str, env: dict[str, str] | None = None) -> None:
	cmd = ["python3", os.path.join(SCRIPT_DIR, name), *argv]
	print("+", " ".join(cmd), flush=True)
	subprocess.check_call(cmd, cwd=SCRIPT_DIR, env=env or os.environ)


def scrub_p2() -> None:
	for rel in (
		"handoff-commit.json",
		"validation.json",
		"validation/controls-results.json",
		"validation/tdd-transcript.txt",
	):
		p = os.path.join(WP07_ROOT, rel)
		if os.path.isfile(p):
			os.remove(p)
	vd = os.path.join(WP07_ROOT, "validation")
	if os.path.isdir(vd):
		shutil.rmtree(vd)


def build_producer(*, omit_controls: bool) -> None:
	env = {k: v for k, v in os.environ.items() if not k.startswith("WP07_")}
	if omit_controls:
		env["WP07_OMIT_CONTROLS"] = "1"
	run_script("freeze_denominators.py", env=env)
	for sid in ("E1", "E2", "E3", "E4"):
		run_script("run_shard.py", sid, env=env)
	run_script("merge_shards.py", env=env)


def evidence_rows_at(commit: str) -> int:
	raw = subprocess.check_output(["git", "-C", REPO_ROOT, "show", f"{commit}:{WP07_REL}/evidence.jsonl"], text=True)
	return len([ln for ln in raw.splitlines() if ln.strip()])


def write_control_anchor(p1: str) -> None:
	anchor = os.path.join(WP07_ROOT, "registers", "control-anchor.json")
	json.dump({"producer_p1": p1}, open(anchor, "w"), indent=2)
	frozen = os.path.join(WP07_ROOT, "registers", "frozen-expected-ids.json")
	reg = json.load(open(frozen, encoding="utf-8"))
	reg["control_anchor_commit"] = p1
	json.dump(reg, open(frozen, "w"), indent=2)
	exp = os.path.join(WP07_ROOT, "registers", "expected-ids.json")
	if os.path.isfile(exp):
		r2 = json.load(open(exp, encoding="utf-8"))
		r2["control_anchor_commit"] = p1
		json.dump(r2, open(exp, "w"), indent=2)


def commit_p1(parent: str) -> str:
	scrub_p2()
	build_producer(omit_controls=True)
	subprocess.check_call(["git", "-C", REPO_ROOT, "add", "-A", WP07_REL])
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", P1_MSG])
	p1 = git("rev-parse", "HEAD")
	write_control_anchor(p1)
	subprocess.check_call(["git", "-C", REPO_ROOT, "add", f"{WP07_REL}/registers/control-anchor.json", f"{WP07_REL}/registers/frozen-expected-ids.json", f"{WP07_REL}/registers/expected-ids.json"])
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "--amend", "-m", P1_MSG, "--no-edit"])
	return git("rev-parse", "HEAD")


def commit_p1b(p1: str) -> str:
	scrub_p2()
	build_producer(omit_controls=False)
	subprocess.check_call(["git", "-C", REPO_ROOT, "add", "-A", WP07_REL])
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", P1B_MSG])
	return git("rev-parse", "HEAD")


def run_validate(commit: str, json_out: str, *, require_handoff: bool = False) -> dict:
	cmd = ["python3", VALIDATE, "--root", WP07_ROOT, "--git-commit", commit, "--json-out", json_out]
	if require_handoff:
		cmd.append("--require-handoff")
	subprocess.check_call(cmd)
	return json.load(open(json_out, encoding="utf-8"))


def commit_p2(p1b: str) -> str:
	del p1b  # P2 commit is validated at its own tip after E4 regen.
	run_script("run_controls.py")
	run_script("run_shard.py", "E4")
	run_script("merge_shards.py")
	subprocess.check_call(
		[
			"git",
			"-C",
			REPO_ROOT,
			"add",
			f"{WP07_REL}/validation",
			f"{WP07_REL}/evidence.jsonl",
			f"{WP07_REL}/manifest.json",
			f"{WP07_REL}/report.md",
			f"{WP07_REL}/shards/E4",
			f"{WP07_REL}/matrices",
			f"{WP07_REL}/runtime-facts.json",
		]
	)
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", P2_MSG])
	p2 = git("rev-parse", "HEAD")
	fd, val_out = tempfile.mkstemp(suffix=".json")
	os.close(fd)
	try:
		run_validate(p2, val_out)
		shutil.copy(val_out, os.path.join(WP07_ROOT, "validation.json"))
	finally:
		os.unlink(val_out)
	subprocess.check_call(["git", "-C", REPO_ROOT, "add", f"{WP07_REL}/validation.json"])
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "--amend", "-m", P2_MSG, "--no-edit"])
	return git("rev-parse", "HEAD")


def commit_z(p2: str) -> str:
	run_script("write_handoff_commit.py", p2)
	subprocess.check_call(["git", "-C", REPO_ROOT, "add", f"{WP07_REL}/handoff-commit.json"])
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", Z_MSG])
	z = git("rev-parse", "HEAD")
	fd, val_out = tempfile.mkstemp(suffix=".json")
	os.close(fd)
	try:
		res = run_validate(z, val_out, require_handoff=True)
		if not res.get("ok"):
			raise SystemExit(f"validator red at Z: {res['failures']}")
	finally:
		os.unlink(val_out)
	return z


def assert_z_only_handoff(z: str) -> None:
	files = subprocess.check_output(
		["git", "-C", REPO_ROOT, "diff-tree", "--no-commit-id", "--name-status", "-r", z],
		text=True,
	).strip()
	if files != f"A\t{WP07_REL}/handoff-commit.json":
		raise SystemExit(f"Z scope violation: {files!r}")


def step3_regen(p1: str, z: str) -> None:
	tmp = tempfile.mkdtemp(prefix="wp07-step3-")
	try:
		subprocess.check_call(["git", "-C", REPO_ROOT, "worktree", "add", "--detach", tmp, z])
		wt = os.path.join(tmp, WP07_REL, "scripts")
		env = {k: v for k, v in os.environ.items() if not k.startswith("WP07_")}
		subprocess.check_call(["python3", os.path.join(wt, "freeze_denominators.py")], cwd=wt, env=env)
		for sid in ("E1", "E2", "E3", "E4"):
			subprocess.check_call(["python3", os.path.join(wt, "run_shard.py"), sid], cwd=wt, env=env)
		subprocess.check_call(["python3", os.path.join(wt, "merge_shards.py")], cwd=wt, env=env)
		status = subprocess.check_output(["git", "-C", tmp, "status", "--porcelain"], text=True)
		if status.strip():
			raise SystemExit(f"regen dirty: {status}")
		print("STEP3_OK byte-identical regen at Z")
	finally:
		subprocess.call(["git", "-C", REPO_ROOT, "worktree", "remove", "--force", tmp])


def push_ff(z: str, parent: str) -> str:
	ref = f"refs/heads/{AUDIT_BRANCH}"
	ls = git("ls-remote", PUSH_REMOTE, ref)
	if not ls:
		raise SystemExit(f"missing remote ref {ref}")
	remote = ls.split()[0]
	parent_rev = git("rev-parse", parent)
	if git("rev-parse", remote) == parent_rev:
		subprocess.check_call(["git", "-C", REPO_ROOT, "push", PUSH_REMOTE, f"HEAD:refs/heads/{AUDIT_BRANCH}"])
	else:
		# Prior WP-07 tip may sit on the same branch; replace with rebuilt chain.
		subprocess.check_call(
			[
				"git",
				"-C",
				REPO_ROOT,
				"push",
				f"--force-with-lease=refs/heads/{AUDIT_BRANCH}:{remote}",
				PUSH_REMOTE,
				f"HEAD:refs/heads/{AUDIT_BRANCH}",
			]
		)
	line = git("ls-remote", PUSH_REMOTE, ref)
	if line.split()[0] != z:
		raise SystemExit("push tip mismatch")
	return line


def main() -> int:
	parent = git("rev-parse", "HEAD")
	if parent != RESET_BASE:
		raise SystemExit(f"HEAD must be {RESET_BASE}, got {parent}")
	frozen = os.path.join(WP07_ROOT, "registers", "frozen-expected-ids.json")
	if os.path.isfile(frozen):
		os.remove(frozen)
	run_script("freeze_denominators.py")
	p1 = commit_p1(parent)
	p1b = commit_p1b(p1)
	p2 = commit_p2(p1b)
	z = commit_z(p2)
	assert_z_only_handoff(z)
	step3_regen(p1, z)
	push_line = push_ff(z, parent)
	out = {"P1": p1, "P1b": p1b, "P2": p2, "Z": z, "push": push_line}
	print(json.dumps(out))
	# second dry-run
	step3_regen(p1, z)
	return 0


if __name__ == "__main__":
	raise SystemExit(main())