#!/usr/bin/env python3
"""REA-WP-07 delivery: P1 → P1b → P2 → Z."""
from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import subprocess
import tempfile

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
WP07_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
REPO_ROOT = os.path.abspath(os.path.join(WP07_ROOT, "..", "..", "..", ".."))
WP07_REL = os.path.relpath(WP07_ROOT, REPO_ROOT).replace("\\", "/")

P0_MSG = "docs(audit): REA-WP-07 Attempt-03 frozen generators (P0)"
P1_MSG = "docs(audit): REA-WP-07 G07-r2 producer evidence (P1)"
P1B_MSG = "docs(audit): REA-WP-07 G07-r2 control-registry rows (P1b)"
P2_MSG = "chore(audit): REA-WP-07 G07-r2 validation receipts (P2)"
Z_MSG = "chore(audit): WP-07 handoff-commit binding (G07 Attempt-03 Z)"

VALIDATE = os.path.join(SCRIPT_DIR, "validate_handoff.py")
CTRL_IDS = frozenset({f"CTRL:{n:03d}" for n in range(1, 6)})
PRIOR_Z = "13da6f7873248c037ed8303202727a06d43a36b5"
AUDIT_BRANCH = "audit/rea-2026-12"
PUSH_REMOTE = "canonical"


def git(*args: str) -> str:
	return subprocess.check_output(["git", "-C", REPO_ROOT, *args], text=True).strip()


def is_ancestor(ancestor: str, descendant: str) -> bool:
	try:
		subprocess.check_output(
			["git", "-C", REPO_ROOT, "merge-base", "--is-ancestor", ancestor, descendant],
			stderr=subprocess.DEVNULL,
		)
		return True
	except subprocess.CalledProcessError:
		return False


def run_script(name: str, *argv: str, env: dict[str, str] | None = None) -> None:
	base = {k: v for k, v in os.environ.items() if not k.startswith("WP07_")}
	if env:
		base.update(env)
	cmd = ["python3", os.path.join(SCRIPT_DIR, name), *argv]
	print("+", " ".join(cmd), flush=True)
	subprocess.check_call(cmd, cwd=SCRIPT_DIR, env=base)


def add_wp07_without_scripts() -> None:
	subprocess.check_call(
		[
			"git",
			"-C",
			REPO_ROOT,
			"add",
			"-A",
			"--",
			WP07_REL,
			f":!{WP07_REL}/scripts",
			f":!{WP07_REL}/scripts/**",
		]
	)


def commit_p0() -> str:
	bak = os.path.join(WP07_ROOT, "scripts", "validate_handoff.py.bak")
	if os.path.isfile(bak):
		os.remove(bak)
	subprocess.check_call(["git", "-C", REPO_ROOT, "add", f"{WP07_REL}/scripts"])
	staged = subprocess.check_output(
		["git", "-C", REPO_ROOT, "diff", "--cached", "--name-only"], text=True
	).strip()
	if not staged:
		raise SystemExit("P0: no script changes to commit")
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", P0_MSG])
	return git("rev-parse", "HEAD")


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


def build_producer(*, omit_controls: bool, p1: str = "") -> None:
	env: dict[str, str] = {}
	if omit_controls:
		env["WP07_OMIT_CONTROLS"] = "1"
	if p1:
		env["WP07_DELIVERED_P1"] = p1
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
	anchor_path = os.path.join(WP07_ROOT, "registers", "control-anchor.json")
	if os.path.isfile(anchor_path):
		os.remove(anchor_path)
	build_producer(omit_controls=True)
	add_wp07_without_scripts()
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", P1_MSG])
	p1 = git("rev-parse", "HEAD")
	write_control_anchor(p1)
	subprocess.check_call(["git", "-C", REPO_ROOT, "add", f"{WP07_REL}/registers/control-anchor.json", f"{WP07_REL}/registers/frozen-expected-ids.json", f"{WP07_REL}/registers/expected-ids.json"])
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "--amend", "-m", P1_MSG, "--no-edit"])
	return git("rev-parse", "HEAD")


def commit_p1b(p1: str) -> str:
	scrub_p2()
	build_producer(omit_controls=False, p1=p1)
	add_wp07_without_scripts()
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", P1B_MSG])
	return git("rev-parse", "HEAD")


def run_validate(commit: str, json_out: str, *, require_handoff: bool = False) -> dict:
	cmd = ["python3", VALIDATE, "--root", WP07_ROOT, "--git-commit", commit, "--json-out", json_out]
	if require_handoff:
		cmd.append("--require-handoff")
	subprocess.check_call(cmd)
	return json.load(open(json_out, encoding="utf-8"))


def commit_p2(p1b: str) -> str:
	del p1b
	for sid in ("E1", "E2", "E3", "E4"):
		run_script("run_shard.py", sid)
	run_script("merge_shards.py")
	subprocess.check_call(
		[
			"git",
			"-C",
			REPO_ROOT,
			"add",
			f"{WP07_REL}/evidence.jsonl",
			f"{WP07_REL}/manifest.json",
			f"{WP07_REL}/report.md",
			f"{WP07_REL}/shards/E4",
			f"{WP07_REL}/matrices",
			f"{WP07_REL}/runtime-facts.json",
			f"{WP07_REL}/registers/delta-register.jsonl",
		]
	)
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", P2_MSG])
	p2 = git("rev-parse", "HEAD")
	run_script("run_controls.py", p2)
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
		]
	)
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "--amend", "-m", P2_MSG, "--no-edit"])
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


def patch_report_checkout_sha(z: str) -> None:
	report = os.path.join(WP07_ROOT, "report.md")
	text = open(report, encoding="utf-8").read()
	text = re.sub(r"^git checkout \S+$", f"git checkout {z}", text, count=1, flags=re.MULTILINE)
	open(report, "w", encoding="utf-8").write(text)


def refresh_manifest_report_digest() -> None:
	report = os.path.join(WP07_ROOT, "report.md")
	data = open(report, "rb").read()
	digest = hashlib.sha256(data).hexdigest()
	manifest_path = os.path.join(WP07_ROOT, "manifest.json")
	manifest = json.load(open(manifest_path, encoding="utf-8"))
	for art in manifest.get("artifacts", []):
		if art.get("path") == "report.md":
			art["bytes"] = len(data)
			art["sha256"] = digest
			break
	else:
		raise SystemExit("manifest missing report.md artifact")
	json.dump(manifest, open(manifest_path, "w"), indent=2)
	text = open(manifest_path, encoding="utf-8").read()
	if not text.endswith("\n"):
		open(manifest_path, "a", encoding="utf-8").write("\n")


def commit_z(p2: str) -> str:
	run_script("write_handoff_commit.py", p2)
	subprocess.check_call(["git", "-C", REPO_ROOT, "add", f"{WP07_REL}/handoff-commit.json"])
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", Z_MSG])
	z = git("rev-parse", "HEAD")
	patch_report_checkout_sha(z)
	refresh_manifest_report_digest()
	subprocess.check_call(
		["git", "-C", REPO_ROOT, "add", f"{WP07_REL}/report.md", f"{WP07_REL}/manifest.json"]
	)
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "--amend", "-m", Z_MSG, "--no-edit"])
	z = git("rev-parse", "HEAD")
	run_script("run_controls.py", z)
	run_script("run_shard.py", "E4")
	run_script("merge_shards.py")
	patch_report_checkout_sha(z)
	refresh_manifest_report_digest()
	subprocess.check_call(
		[
			"git",
			"-C",
			REPO_ROOT,
			"add",
			f"{WP07_REL}/evidence.jsonl",
			f"{WP07_REL}/manifest.json",
			f"{WP07_REL}/report.md",
			f"{WP07_REL}/shards/E4",
			f"{WP07_REL}/validation/controls-results.json",
			f"{WP07_REL}/validation/tdd-transcript.txt",
		]
	)
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "--amend", "-m", Z_MSG, "--no-edit"])
	z = git("rev-parse", "HEAD")
	patch_report_checkout_sha(z)
	refresh_manifest_report_digest()
	subprocess.check_call(
		["git", "-C", REPO_ROOT, "add", f"{WP07_REL}/report.md", f"{WP07_REL}/manifest.json"]
	)
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "--amend", "-m", Z_MSG, "--no-edit"])
	z = git("rev-parse", "HEAD")
	fd, val_out = tempfile.mkstemp(suffix=".json")
	os.close(fd)
	try:
		res = run_validate(z, val_out, require_handoff=True)
		if not res.get("ok"):
			raise SystemExit(f"validator red at Z: {res['failures']}")
		shutil.copy(val_out, os.path.join(WP07_ROOT, "validation.json"))
	finally:
		os.unlink(val_out)
	subprocess.check_call(
		[
			"git",
			"-C",
			REPO_ROOT,
			"add",
			f"{WP07_REL}/validation.json",
		]
	)
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "--amend", "-m", Z_MSG, "--no-edit"])
	z = git("rev-parse", "HEAD")
	fd, val_out = tempfile.mkstemp(suffix=".json")
	os.close(fd)
	try:
		res = run_validate(z, val_out, require_handoff=True)
		if not res.get("ok"):
			raise SystemExit(f"validator red at Z post-amend: {res['failures']}")
	finally:
		os.unlink(val_out)
	return z


def assert_z_scope(z: str) -> None:
	files = set(
		subprocess.check_output(
			["git", "-C", REPO_ROOT, "diff-tree", "--no-commit-id", "--name-status", "-r", z],
			text=True,
		).strip().splitlines()
	)
	allowed = {
		f"A\t{WP07_REL}/handoff-commit.json",
		f"M\t{WP07_REL}/report.md",
		f"M\t{WP07_REL}/manifest.json",
		f"M\t{WP07_REL}/validation.json",
		f"M\t{WP07_REL}/validation/controls-results.json",
		f"M\t{WP07_REL}/evidence.jsonl",
		f"M\t{WP07_REL}/shards/E4/shard-evidence.jsonl",
		f"M\t{WP07_REL}/shards/E4/shard-manifest.json",
	}
	if not files <= allowed:
		raise SystemExit(f"Z scope violation: {files!r}")


def assert_control_anchor_on_branch(z: str) -> None:
	anchor = json.load(open(os.path.join(WP07_ROOT, "registers", "control-anchor.json"))).get("producer_p1", "")
	if not anchor or not is_ancestor(anchor, z):
		raise SystemExit(f"control anchor {anchor[:12]} not ancestor of Z")


def control_verdict_key(c: dict) -> tuple:
	return (c.get("pass"), tuple(sorted(c.get("observed_checks_failed", []))))


def validator_verdict_key(c: dict) -> tuple:
	return (c.get("ok"), c.get("skipped", False))


def compare_controls(committed: dict, fresh: dict) -> tuple[int, int]:
	by_id = {c["control_id"]: c for c in committed.get("controls", [])}
	match = 0
	total = len(by_id)
	for cid, want in by_id.items():
		got = next((c for c in fresh.get("controls", []) if c["control_id"] == cid), None)
		if got and control_verdict_key(want) == control_verdict_key(got):
			match += 1
	return match, total


def compare_validator(committed: dict, fresh: dict) -> tuple[int, int]:
	want_by = {c["check"]: c for c in committed.get("checks", [])}
	fresh_by = {c["check"]: c for c in fresh.get("checks", [])}
	total = len(want_by)
	match = sum(
		1
		for name, want in want_by.items()
		if name in fresh_by and validator_verdict_key(want) == validator_verdict_key(fresh_by[name])
	)
	return match, total


def step3_regen(p1: str, z: str) -> str:
	del p1
	tmp = tempfile.mkdtemp(prefix="wp07-step3-")
	scratch_ctl = tempfile.mkstemp(suffix="-controls.json")[1]
	scratch_val = tempfile.mkstemp(suffix="-validation.json")[1]
	try:
		subprocess.check_call(["git", "-C", REPO_ROOT, "worktree", "add", "--detach", tmp, z])
		wt = os.path.join(tmp, WP07_REL, "scripts")
		root = os.path.join(tmp, WP07_REL)
		env = {k: v for k, v in os.environ.items() if not k.startswith("WP07_")}
		env["WP07_DELIVERED_P1"] = json.load(
			open(os.path.join(root, "registers", "control-anchor.json"), encoding="utf-8")
		)["producer_p1"]
		subprocess.check_call(["python3", os.path.join(wt, "freeze_denominators.py")], cwd=wt, env=env)
		for sid in ("E1", "E2", "E3", "E4"):
			subprocess.check_call(["python3", os.path.join(wt, "run_shard.py"), sid], cwd=wt, env=env)
		subprocess.check_call(["python3", os.path.join(wt, "merge_shards.py")], cwd=wt, env=env)
		status = subprocess.check_output(["git", "-C", tmp, "status", "--porcelain"], text=True)
		if status.strip():
			raise SystemExit(f"regen dirty: {status}")
		subprocess.check_call(["python3", os.path.join(wt, "run_controls.py"), z], cwd=wt, env=env)
		ctl_path = os.path.join(root, "validation", "controls-results.json")
		fresh_ctl = json.load(open(ctl_path, encoding="utf-8"))
		shutil.copy(ctl_path, scratch_ctl)
		subprocess.check_call(
			["git", "-C", tmp, "checkout", "--", f"{WP07_REL}/validation"],
		)
		subprocess.check_call(
			[
				"python3",
				os.path.join(wt, "validate_handoff.py"),
				"--root",
				root,
				"--git-commit",
				z,
				"--json-out",
				scratch_val,
				"--require-handoff",
			],
			cwd=wt,
			env=env,
		)
		fresh_val = json.load(open(scratch_val, encoding="utf-8"))
		committed_ctl = json.loads(
			subprocess.check_output(
				["git", "-C", REPO_ROOT, "show", f"{z}:{WP07_REL}/validation/controls-results.json"],
				text=True,
			)
		)
		committed_val = json.loads(
			subprocess.check_output(
				["git", "-C", REPO_ROOT, "show", f"{z}:{WP07_REL}/validation.json"], text=True
			)
		)
		c_match, c_total = compare_controls(committed_ctl, fresh_ctl)
		v_match, v_total = compare_validator(committed_val, fresh_val)
		if c_match != c_total or v_match != v_total:
			raise SystemExit(f"receipt verdict mismatch controls={c_match}/{c_total} validator={v_match}/{v_total}")
		print(
			f"STEP3_OK content=identical controls={c_match}/{c_total} validator={v_match}/{v_total}",
			flush=True,
		)
		return status
	finally:
		subprocess.call(["git", "-C", REPO_ROOT, "worktree", "remove", "--force", tmp])
		for p in (scratch_ctl, scratch_val):
			try:
				os.unlink(p)
			except OSError:
				pass


def push_ff(z: str, prior_tip: str) -> str:
	ref = f"refs/heads/{AUDIT_BRANCH}"
	ls = git("ls-remote", PUSH_REMOTE, ref)
	if not ls:
		raise SystemExit(f"missing remote ref {ref}")
	remote = ls.split()[0]
	if remote != prior_tip:
		raise SystemExit(f"remote tip {remote} != expected prior Z {prior_tip}")
	if not is_ancestor(remote, z):
		raise SystemExit("new Z is not a descendant of remote; not fast-forward")
	subprocess.check_call(["git", "-C", REPO_ROOT, "push", PUSH_REMOTE, f"HEAD:refs/heads/{AUDIT_BRANCH}"])
	line = git("ls-remote", PUSH_REMOTE, ref)
	if line.split()[0] != z:
		raise SystemExit("push tip mismatch")
	return line


def main() -> int:
	if git("rev-parse", "HEAD") != PRIOR_Z:
		raise SystemExit(f"HEAD must be {PRIOR_Z} (remote audit tip)")
	p0 = commit_p0()
	p1 = commit_p1(p0)
	p1b = commit_p1b(p1)
	p2 = commit_p2(p1b)
	z = commit_z(p2)
	assert_z_scope(z)
	assert_control_anchor_on_branch(z)
	if not is_ancestor(PRIOR_Z, z):
		raise SystemExit("Z is not a descendant of PRIOR_Z")
	porcelain = step3_regen(p1, z)
	push_line = push_ff(z, PRIOR_Z)
	out = {
		"P0": p0,
		"P1": p1,
		"P1b": p1b,
		"P2": p2,
		"Z": z,
		"push": push_line,
		"ancestor_ok": is_ancestor(PRIOR_Z, z),
		"step3_porcelain": porcelain.strip(),
	}
	print(json.dumps(out))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())