#!/usr/bin/env python3
"""REA-WP-06 delivery: P1 → P1b → P2 → Z."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import tempfile

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
WP06_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
REPO_ROOT = os.path.abspath(os.path.join(WP06_ROOT, "..", "..", "..", ".."))
WP06_REL = os.path.relpath(WP06_ROOT, REPO_ROOT).replace("\\", "/")

P1_MSG = "docs(audit): REA-WP-06 G06 remediation r1d producer (P1)"
P1B_MSG = "docs(audit): REA-WP-06 G06 remediation r1d control-registry rows (P1b)"
P2_MSG = "chore(audit): REA-WP-06 G06 remediation r1d receipts (P2)"
Z_MSG = "chore(audit): WP-06 handoff-commit binding (G06 remediation r1d Z)"

VALIDATE = os.path.join(SCRIPT_DIR, "validate_handoff.py")
CTRL_IDS = frozenset({"CTRL:001", "CTRL:002", "CTRL:003"})
RESET_BASE = "001313f5b"
AUDIT_BRANCH = "audit/rea-2026-12"
PUSH_REMOTE = "canonical"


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
		"validation-z-snapshot.json",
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


def build_producer(ctrl_anchor: str | None, *, omit_controls: bool) -> None:
	env = os.environ.copy()
	if omit_controls:
		env["WP06_OMIT_CONTROLS"] = "1"
	elif ctrl_anchor:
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


def load_evidence_jsonl(path: str) -> dict[str, dict]:
	return {
		json.loads(line)["stable_id"]: json.loads(line)
		for line in open(path, encoding="utf-8")
		if line.strip()
	}


def load_evidence_jsonl_from_text(text: str) -> dict[str, dict]:
	return {
		json.loads(line)["stable_id"]: json.loads(line)
		for line in text.splitlines()
		if line.strip()
	}


def fix_assert_p1b_extends_p1(p1: str) -> None:
	ev_rel = f"{WP06_REL}/evidence.jsonl"
	raw = subprocess.check_output(["git", "-C", REPO_ROOT, "show", f"{p1}:{ev_rel}"], text=True)
	p1_rows = load_evidence_jsonl_from_text(raw)
	p1b_rows = load_evidence_jsonl(os.path.join(WP06_ROOT, "evidence.jsonl"))
	if len(p1b_rows) != 1214:
		raise SystemExit(f"P1b expected 1214 rows, got {len(p1b_rows)}")
	if len(p1_rows) != 1211:
		raise SystemExit(f"P1 expected 1211 rows, got {len(p1_rows)}")
	for sid, row in p1_rows.items():
		if sid in CTRL_IDS:
			raise SystemExit(f"P1 must not contain {sid}")
		other = p1b_rows.get(sid)
		if not other:
			raise SystemExit(f"P1b missing {sid}")
		cmp_a = {k: v for k, v in row.items() if k != "evidence_id"}
		cmp_b = {k: v for k, v in other.items() if k != "evidence_id"}
		if cmp_a != cmp_b:
			raise SystemExit(f"row drift {sid}")
	for sid in CTRL_IDS:
		row = p1b_rows[sid]
		if row.get("source_commit") != p1:
			raise SystemExit(f"{sid} source_commit must be P1, got {row.get('source_commit')}")


def assert_p1_row_count(p1: str) -> None:
	ev_rel = f"{WP06_REL}/evidence.jsonl"
	raw = subprocess.check_output(["git", "-C", REPO_ROOT, "show", f"{p1}:{ev_rel}"], text=True)
	rows = [line for line in raw.splitlines() if line.strip()]
	if len(rows) != 1211:
		raise SystemExit(f"P1 expected 1211 evidence rows at commit, got {len(rows)}")


def commit_p1(parent: str) -> str:
	scrub_p2_artifacts()
	build_producer(None, omit_controls=True)
	subprocess.check_call(["git", "-C", REPO_ROOT, "add", "-A", WP06_REL])
	scrub_p2_artifacts()
	subprocess.check_call(["git", "-C", REPO_ROOT, "add", "-u", WP06_REL])
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", P1_MSG], stderr=subprocess.DEVNULL)
	p1 = git("rev-parse", "HEAD")
	assert_p1_row_count(p1)
	return p1


def commit_p1b(p1: str) -> str:
	scrub_p2_artifacts()
	build_producer(p1, omit_controls=False)
	fix_assert_p1b_extends_p1(p1)
	subprocess.check_call(["git", "-C", REPO_ROOT, "add", "-A", WP06_REL])
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", P1B_MSG])
	return git("rev-parse", "HEAD")


def run_validate(
	commit: str,
	p1_bound: str,
	json_out: str,
	*,
	require_handoff: bool = False,
) -> dict:
	cmd = [
		"python3",
		VALIDATE,
		"--root",
		WP06_ROOT,
		"--git-commit",
		commit,
		"--p1-commit",
		p1_bound,
		"--json-out",
		json_out,
	]
	if require_handoff:
		cmd.append("--require-handoff")
	subprocess.check_call(cmd)
	return json.load(open(json_out, encoding="utf-8"))


def handoff_binding_line(res: dict, p2: str) -> str:
	for c in res.get("checks", []):
		if c.get("check") == "handoff_digest_binding" and c.get("ok") is True:
			return f"handoff_digest_binding: producer={p2[:12]} manifest=ok evidence=ok"
	raise SystemExit(f"handoff_digest_binding not ok in {res!r}")


def commit_p2(p1b: str, p1_bound: str) -> str:
	run_script("write_tdd_transcript.py", p1b)
	env = os.environ.copy()
	env["WP06_P1_COMMIT"] = p1_bound
	run_script("run_controls.py", env=env)
	fd, val_out = tempfile.mkstemp(suffix=".json")
	os.close(fd)
	try:
		run_validate(p1b, p1_bound, val_out)
		shutil.copy(val_out, os.path.join(WP06_ROOT, "validation.json"))
	finally:
		os.unlink(val_out)
	subprocess.check_call(["git", "-C", REPO_ROOT, "add", f"{WP06_REL}/validation.json", f"{WP06_REL}/validation"])
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", P2_MSG])
	return git("rev-parse", "HEAD")


def commit_z(p2: str, p1_bound: str) -> str:
	run_script("write_handoff_commit.py", p2)
	subprocess.check_call(["git", "-C", REPO_ROOT, "add", f"{WP06_REL}/handoff-commit.json"])
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", Z_MSG])
	z = git("rev-parse", "HEAD")
	fd, val_out = tempfile.mkstemp(suffix=".json")
	os.close(fd)
	try:
		res = run_validate(z, p1_bound, val_out, require_handoff=True)
		binding = handoff_binding_line(res, p2)
	finally:
		os.unlink(val_out)
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "--amend", "-m", Z_MSG, "-m", binding])
	return git("rev-parse", "HEAD")


def assert_z_only_handoff(z: str) -> None:
	files = subprocess.check_output(
		["git", "-C", REPO_ROOT, "diff-tree", "--no-commit-id", "--name-status", "-r", z],
		text=True,
	).strip()
	if files != "A\tdocs/audit/retrospective-2026-12/wp-06/handoff-commit.json":
		raise SystemExit(f"Z must touch handoff alone, got: {files!r}")


def assert_p1b_diff(p1b: str) -> None:
	files = subprocess.check_output(
		["git", "-C", REPO_ROOT, "diff-tree", "--no-commit-id", "--name-status", "-r", p1b],
		text=True,
	).strip().splitlines()
	if not files:
		raise SystemExit("P1b must change files")
	print("P1B_FILES:", files)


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


def summarise_checks(res: dict) -> list[dict]:
	return [
		{
			"check": c.get("check"),
			"ok": c.get("ok"),
			"skipped": c.get("skipped", False),
		}
		for c in res.get("checks", [])
	]


def assert_head_is_tip(z: str) -> None:
	head = git("rev-parse", "HEAD")
	if head != z:
		raise SystemExit(f"HEAD {head} must equal Z {z}")
	children = subprocess.check_output(
		["git", "-C", REPO_ROOT, "rev-list", "--children", "-n", "1", z],
		text=True,
	).strip()
	print("HEAD_AT_Z:", head)


def push_fast_forward(z: str, parent_base: str) -> str:
	remote_ref = f"refs/heads/{AUDIT_BRANCH}"
	ls_before = git("ls-remote", PUSH_REMOTE, remote_ref)
	remote_sha = ls_before.split()[0] if ls_before.strip() else ""
	if git("rev-parse", remote_sha) != git("rev-parse", parent_base):
		raise SystemExit(
			f"remote {AUDIT_BRANCH} at {remote_sha!r}, expected base {parent_base!r}",
		)
	subprocess.check_call(
		["git", "-C", REPO_ROOT, "push", PUSH_REMOTE, f"HEAD:refs/heads/{AUDIT_BRANCH}"],
	)
	ls_after = git("ls-remote", PUSH_REMOTE, remote_ref)
	print("PUSH_LS_REMOTE:", ls_after)
	if ls_after.split()[0] != z:
		raise SystemExit(f"remote tip after push {ls_after!r} != Z {z}")
	return ls_after


def step5_validate_all(p1b: str, p2: str, z: str, p1_bound: str) -> None:
	specs = (
		("P1b", p1b, False),
		("P2", p2, False),
		("Z", z, True),
	)
	for label, commit, req_handoff in specs:
		fd, out = tempfile.mkstemp(suffix=f"-{label}.json")
		os.close(fd)
		try:
			res = run_validate(commit, p1_bound, out, require_handoff=req_handoff)
		finally:
			os.unlink(out)
		skipped = res.get("skipped_checks") or []
		print(f"STEP5_{label}:", json.dumps({"ok": res["ok"], "skipped": skipped}))
		print(f"STEP5_{label}_CHECKS:", json.dumps(summarise_checks(res)))
		if label == "P2":
			if skipped != ["handoff_digest_binding"]:
				raise SystemExit(f"P2 must skip handoff_digest_binding only, got {skipped!r}")
		elif skipped:
			raise SystemExit(f"{label} must have zero skipped checks, got {skipped!r}")
		if not res.get("ok"):
			raise SystemExit(f"step 5: validator failed at {label}")


def main() -> int:
	parent = git("rev-parse", "HEAD")
	if git("rev-parse", parent) != git("rev-parse", RESET_BASE):
		raise SystemExit(f"HEAD must be reset base {RESET_BASE}, got {parent}")
	p1 = commit_p1(parent)
	p1b = commit_p1b(p1)
	assert_p1b_diff(p1b)
	p2 = commit_p2(p1b, p1)
	z = commit_z(p2, p1)
	assert_z_only_handoff(z)
	assert_head_is_tip(z)
	step3_regen_clean(p1, z)
	step5_validate_all(p1b, p2, z, p1)
	status = subprocess.check_output(["git", "-C", REPO_ROOT, "status", "--porcelain"], text=True)
	if status.strip():
		raise SystemExit(f"dirty tree at Z: {status!r}")
	assert_head_is_tip(z)
	push_line = push_fast_forward(z, parent)
	print(json.dumps({"P1": p1, "P1b": p1b, "P2": p2, "Z": z, "parent": parent, "push": push_line}))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())