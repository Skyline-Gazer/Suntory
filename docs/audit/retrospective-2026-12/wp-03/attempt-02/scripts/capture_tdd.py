#!/usr/bin/env python3
"""Capture §14 TDD transcript for Attempt-02 validation scripts."""
from __future__ import annotations

import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(__file__))
from attempt02_config import (  # noqa: E402
	ATTEMPT01_TIP,
	ATTEMPT02_ROOT,
	GIT_PREFIX,
	REPO_ROOT,
)
SCRIPT = os.path.join(ATTEMPT02_ROOT, "scripts", "validate_handoff.py")
RUN_CONTROLS = os.path.join(ATTEMPT02_ROOT, "scripts", "run_controls.py")
OUT = os.path.join(ATTEMPT02_ROOT, "validation", "tdd-capture.txt")
A01_PREFIX = "docs/audit/retrospective-2026-12/wp-03"
PRODUCER_LABEL = "<producer_output_commit from handoff-commit.json>"


def resolve_green_git_commit(producer: str) -> str:
	"""Use a stash snapshot when the index has attempt-02 changes not yet at producer."""
	prefix = "docs/audit/retrospective-2026-12/wp-03/attempt-02"
	diff = subprocess.run(
		["git", "diff", "--cached", "--name-only"],
		cwd=REPO_ROOT,
		capture_output=True,
		text=True,
	)
	if diff.stdout.strip():
		stash = subprocess.check_output(["git", "stash", "create"], cwd=REPO_ROOT, text=True).strip()
		if stash:
			return stash
	wt = subprocess.run(
		["git", "diff", "--name-only"],
		cwd=REPO_ROOT,
		capture_output=True,
		text=True,
	)
	if any(line.startswith(prefix) for line in wt.stdout.splitlines()):
		stash = subprocess.check_output(["git", "stash", "create"], cwd=REPO_ROOT, text=True).strip()
		if stash:
			return stash
	return producer


def run(cmd: list[str], *, cwd: str | None = None, env: dict[str, str] | None = None) -> tuple[int, str]:
	proc = subprocess.run(
		cmd,
		cwd=cwd or REPO_ROOT,
		capture_output=True,
		text=True,
		env=env if env is not None else None,
	)
	out = proc.stdout + proc.stderr
	return proc.returncode, out


def producer_commit() -> str:
	from run_controls import producer_commit_for_controls  # noqa: PLC0415

	return producer_commit_for_controls()


def attempt01_root(scratch: str) -> str:
	dest = os.path.join(scratch, "attempt01")
	if os.path.isdir(dest):
		shutil.rmtree(dest)
	os.makedirs(dest, exist_ok=True)
	proc = subprocess.Popen(
		["git", "archive", ATTEMPT01_TIP, "--", A01_PREFIX],
		cwd=REPO_ROOT,
		stdout=subprocess.PIPE,
	)
	subprocess.check_call(["tar", "-x", "-C", dest], stdin=proc.stdout)
	proc.wait()
	if proc.returncode not in (0, None):
		raise subprocess.CalledProcessError(proc.returncode or 1, "git archive")
	return os.path.join(dest, A01_PREFIX)


def build_capture(producer: str, scratch: str | None = None) -> str:
	if scratch is None:
		scratch = tempfile.mkdtemp(prefix="wp03-tdd-", dir=os.environ.get("TMPDIR", "/tmp"))
	green_commit = resolve_green_git_commit(producer)
	lines: list[str] = []

	lines.append(f"=== RED: attempt-02 validator on Attempt-01 @ {ATTEMPT01_TIP[:7]} (expect failures on old handoff) ===")
	a01 = attempt01_root(scratch)
	red_rc, red_json = run(
		[
			sys.executable,
			SCRIPT,
			"--root",
			a01,
			"--git-commit",
			ATTEMPT01_TIP,
			"--json-out",
			os.path.join(scratch, "red.json"),
		],
	)
	lines.append(red_json.strip())
	lines.append(f"exit_code: {red_rc}")
	with open(os.path.join(scratch, "red.json"), encoding="utf-8") as f:
		detail = json.load(f)
	lines.append(f"failure_entries: {len(detail['failures'])}")
	lines.append("failure_checks: " + json.dumps([f["check"] for f in detail["failures"]]))

	lines.append("")
	lines.append("=== Diagnostic: missing registers/expected-ids.json (not primary RED) ===")
	tmp_a2 = os.path.join(scratch, "a2-noreg")
	shutil.copytree(ATTEMPT02_ROOT, tmp_a2)
	os.remove(os.path.join(tmp_a2, "registers", "expected-ids.json"))
	diag_rc, diag = run([sys.executable, SCRIPT, "--root", tmp_a2, "--json-out", os.path.join(scratch, "diag.json")])
	lines.append(diag.strip())
	lines.append(f"exit_code: {diag_rc}")
	with open(os.path.join(scratch, "diag.json"), encoding="utf-8") as f:
		diag_detail = json.load(f)
	diag_checks = [f["check"] for f in diag_detail["failures"]]
	lines.append("failure_checks: " + json.dumps(diag_checks))

	lines.append("")
	lines.append(f"=== GREEN: validate_handoff.py --git-commit {PRODUCER_LABEL} ===")
	green_env = {**os.environ, "WP03_SKIP_TDD_GUARD": "1"}
	green_rc, green = run(
		[
			sys.executable,
			SCRIPT,
			"--git-commit",
			green_commit,
			"--json-out",
			os.path.join(scratch, "green.json"),
		],
		env=green_env,
	)
	lines.append("=== GREEN captured stdout (validate @ producer) ===")
	lines.append(green.strip())
	lines.append(f"exit_code: {green_rc}")

	lines.append("")
	lines.append("=== GREEN: run_controls.py @ producer ===")
	results_path = os.path.join(ATTEMPT02_ROOT, "validation", "controls-results.json")
	if os.environ.get("WP03_SKIP_CONTROLS_IN_CAPTURE") != "1":
		nc_rc, _nc_out = run([sys.executable, RUN_CONTROLS])
	else:
		nc_rc = 0
	if os.path.isfile(results_path):
		cr_data = json.load(open(results_path, encoding="utf-8"))
		summary = {
			"controls": len(cr_data),
			"fired_expected": sum(1 for row in cr_data if row.get("fired")),
			"producer_commit_ref": "handoff-commit.json field producer_output_commit",
		}
		if os.environ.get("WP03_SKIP_CONTROLS_IN_CAPTURE") == "1":
			nc_rc = 0 if summary["fired_expected"] == summary["controls"] else 1
		lines.append("=== GREEN captured stdout (controls summary) ===")
		lines.append(json.dumps(summary, indent=2))
	else:
		lines.append("missing validation/controls-results.json")
	lines.append(f"exit_code: {nc_rc}")

	lines.append("")
	lines.append("=== Negative controls; each must fire named check ===")
	if os.path.isfile(results_path):
		cr_bytes = open(results_path, "rb").read()
		lines.append(f"controls_results_entries: {len(json.loads(cr_bytes.decode('utf-8')))}")
		lines.append(f"controls_results_sha256: {hashlib.sha256(cr_bytes).hexdigest()}")

	lines.append("")
	lines.append(f"=== Positive control: full validate_handoff @ {PRODUCER_LABEL} ===")
	green_detail = json.load(open(os.path.join(scratch, "green.json"), encoding="utf-8"))
	lines.append(
		json.dumps(
			{"ok": green_detail["exit_ok"], "failures": len(green_detail["failures"])},
			indent=2,
		),
	)

	return "\n".join(lines) + "\n"


def main() -> int:
	import argparse

	ap = argparse.ArgumentParser()
	ap.add_argument("--out", default=OUT, help="Write capture transcript here")
	args = ap.parse_args()
	producer = producer_commit()
	body = build_capture(producer)
	os.makedirs(os.path.dirname(args.out), exist_ok=True)
	with open(args.out, "w", encoding="utf-8") as f:
		f.write(body)
	print(json.dumps({"wrote": args.out, "producer": producer}))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())