#!/usr/bin/env python3
"""REA-WP-07 delivery: P1 → P1b → P2 → Z."""
from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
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
FF_TIP = "388a6a9122cc839a2f1a6a1433d92d1b6e2883b1"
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
		res = run_validate(p2, val_out, require_handoff=False)
		if not res.get("ok"):
			raise SystemExit(f"validator red at P2: {res['failures']}")
		names = {c["check"] for c in res["checks"]}
		for name, reason in (
			("handoff_digest_binding", "no handoff at P2"),
			("handoff_binds_delivered_tip", "handoff at Z"),
		):
			if name not in names:
				res["checks"].append({"check": name, "ok": None, "skipped": True, "reason": reason})
		json.dump(res, open(val_out, "w"), indent=2)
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
			f"{WP07_REL}/validation/controls-results.json",
			f"{WP07_REL}/validation/tdd-transcript.txt",
		]
	)
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "--amend", "-m", P2_MSG, "--no-edit"])
	return git("rev-parse", "HEAD")


def assert_report_hex_tokens_are_ancestors(z: str) -> None:
	p2 = git("rev-parse", f"{z}^")
	report = open(os.path.join(WP07_ROOT, "report.md"), encoding="utf-8").read()
	for token in set(re.findall(r"\b[0-9a-f]{40}\b", report)):
		if token in (z, p2):
			raise SystemExit(f"report.md must not embed Z or P2: {token}")
		if not is_ancestor(token, z):
			raise SystemExit(f"report.md token {token} is not an ancestor of Z")


def assert_handoff_digests_match_z_tip(z: str) -> None:
	hand = json.load(open(os.path.join(WP07_ROOT, "handoff-commit.json"), encoding="utf-8"))
	sys.path.insert(0, SCRIPT_DIR)
	from git_evidence import normalise_crlf  # noqa: E402

	for rel, key in (("manifest.json", "manifest_sha256"), ("evidence.jsonl", "evidence_sha256")):
		blob = subprocess.check_output(
			["git", "-C", REPO_ROOT, "show", f"{z}:{WP07_REL}/{rel}"],
		)
		want = hashlib.sha256(normalise_crlf(blob)).hexdigest()
		got = hand.get(key, "")
		if got != want:
			raise SystemExit(f"handoff {key} {got[:16]} != Z:{rel} {want[:16]}")


def assert_z_diff_handoff_only(z: str) -> None:
	diff_z = subprocess.check_output(
		["git", "-C", REPO_ROOT, "diff", "--name-status", f"{z}^", z],
		text=True,
	).strip()
	if diff_z != f"A\t{WP07_REL}/handoff-commit.json":
		raise SystemExit(f"Z scope not handoff-only: {diff_z!r}")


def assert_post_z_delivery(z: str) -> None:
	assert_report_hex_tokens_are_ancestors(z)
	assert_z_diff_handoff_only(z)
	assert_handoff_digests_match_z_tip(z)
	fd, val_out = tempfile.mkstemp(suffix=".json")
	os.close(fd)
	try:
		res = run_validate(z, val_out, require_handoff=True)
		if not res.get("ok"):
			raise SystemExit(f"validator red at Z: {res['failures']}")
	finally:
		os.unlink(val_out)


def commit_z(p2: str) -> str:
	subprocess.check_call(["git", "-C", REPO_ROOT, "reset", "--hard", p2])
	hand = os.path.join(WP07_ROOT, "handoff-commit.json")
	if os.path.isfile(hand):
		os.remove(hand)
	sys.path.insert(0, SCRIPT_DIR)
	from write_handoff_commit import write_handoff  # noqa: E402

	write_handoff(p2)
	subprocess.check_call(["git", "-C", REPO_ROOT, "add", f"{WP07_REL}/handoff-commit.json"])
	staged = subprocess.check_output(["git", "-C", REPO_ROOT, "diff", "--cached", "--name-only"], text=True).strip()
	if staged != f"{WP07_REL}/handoff-commit.json":
		raise SystemExit(f"Z staging must be handoff only, got: {staged!r}")
	subprocess.check_call(["git", "-C", REPO_ROOT, "commit", "-m", Z_MSG])
	z = git("rev-parse", "HEAD")
	assert_post_z_delivery(z)
	return z


def assert_z_scope(z: str) -> None:
	files = set(
		subprocess.check_output(
			["git", "-C", REPO_ROOT, "diff-tree", "--no-commit-id", "--name-status", "-r", z],
			text=True,
		).strip().splitlines()
	)
	allowed = {f"A\t{WP07_REL}/handoff-commit.json"}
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
		if name in fresh_by and validator_checks_match(want, fresh_by[name])
	)
	return match, total


def validator_checks_match(want: dict, got: dict) -> bool:
	if want.get("skipped") and got.get("ok") is True:
		return True
	return validator_verdict_key(want) == validator_verdict_key(got)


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
	head = git("rev-parse", "HEAD")
	parent = ""
	try:
		parent = git("rev-parse", "HEAD~1")
	except subprocess.CalledProcessError:
		pass
	push_base = FF_TIP
	if head == PRIOR_Z:
		p0 = commit_p0()
	elif parent == FF_TIP:
		p0 = head
	else:
		raise SystemExit(f"HEAD must be {PRIOR_Z} or P0b child of {FF_TIP}")
	p1 = commit_p1(p0)
	p1b = commit_p1b(p1)
	p2 = commit_p2(p1b)
	z = commit_z(p2)
	assert_control_anchor_on_branch(z)
	if not is_ancestor(PRIOR_Z, z):
		raise SystemExit("Z is not a descendant of PRIOR_Z")
	porcelain = step3_regen(p1, z)
	push_line = push_ff(z, push_base)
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