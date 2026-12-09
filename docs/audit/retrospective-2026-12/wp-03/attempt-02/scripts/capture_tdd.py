#!/usr/bin/env python3
"""Capture §14 TDD transcript for Attempt-02 validation scripts."""
from __future__ import annotations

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


def run(cmd: list[str], *, cwd: str | None = None) -> tuple[int, str]:
	proc = subprocess.run(
		cmd,
		cwd=cwd or REPO_ROOT,
		capture_output=True,
		text=True,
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
	subprocess.check_call(
		["git", "archive", ATTEMPT01_TIP, "--", A01_PREFIX],
		cwd=REPO_ROOT,
		stdout=subprocess.PIPE,
	)
	# archive via tar
	proc = subprocess.Popen(
		["git", "archive", ATTEMPT01_TIP, "--", A01_PREFIX],
		cwd=REPO_ROOT,
		stdout=subprocess.PIPE,
	)
	subprocess.check_call(["tar", "-x", "-C", dest], stdin=proc.stdout)
	proc.wait()
	return os.path.join(dest, A01_PREFIX)


def main() -> int:
	producer = producer_commit()
	lines: list[str] = []
	scratch = tempfile.mkdtemp(prefix="wp03-tdd-", dir=os.environ.get("TMPDIR", "/tmp"))

	lines.append(f"=== RED: attempt-02 validator on Attempt-01 @ {ATTEMPT01_TIP[:7]} (expect failures on old handoff) ===")
	a01 = attempt01_root(scratch)
	_, red_json = run(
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
	with open(os.path.join(scratch, "red.json"), encoding="utf-8") as f:
		detail = json.load(f)
	lines.append(f"failure_entries: {len(detail['failures'])}")
	lines.append("failure_checks: " + json.dumps([f["check"] for f in detail["failures"]]))

	lines.append("")
	lines.append("=== Diagnostic: missing registers/expected-ids.json (not primary RED) ===")
	tmp_a2 = os.path.join(scratch, "a2-noreg")
	shutil.copytree(ATTEMPT02_ROOT, tmp_a2)
	os.remove(os.path.join(tmp_a2, "registers", "expected-ids.json"))
	rc, diag = run([sys.executable, SCRIPT, "--root", tmp_a2])
	lines.append(diag.strip())

	lines.append("")
	lines.append("=== GREEN: validate_handoff.py --git-commit <producer_output_commit from handoff-commit.json> ===")
	lines.append("Command:")
	lines.append(f"  python3 {SCRIPT} --git-commit <producer_output_commit from handoff-commit.json>")
	green_rc, green = run(
		[
			sys.executable,
			SCRIPT,
			"--git-commit",
			producer,
			"--json-out",
			os.path.join(scratch, "green.json"),
		],
	)
	lines.append("=== GREEN captured stdout (validate @ producer) ===")
	lines.append(green.strip())
	lines.append(f"exit_code: {green_rc}")

	lines.append("")
	lines.append("=== GREEN: run_controls.py @ <producer_output_commit from handoff-commit.json> ===")
	lines.append("Command:")
	lines.append(f"  python3 {RUN_CONTROLS}")
	nc_rc, nc_out = run([sys.executable, RUN_CONTROLS])
	lines.append("=== GREEN captured stdout (controls summary) ===")
	lines.append(nc_out.strip())
	lines.append(f"exit_code: {nc_rc}")

	lines.append("")
	lines.append("=== Negative controls; each must fire named check ===")
	results_path = os.path.join(ATTEMPT02_ROOT, "validation", "controls-results.json")
	if os.path.isfile(results_path):
		lines.append(json.dumps(json.load(open(results_path, encoding="utf-8")), indent=2))

	lines.append("")
	lines.append("=== Positive control: full validate_handoff @ <producer_output_commit from handoff-commit.json> ===")
	green_detail = json.load(open(os.path.join(scratch, "green.json"), encoding="utf-8"))
	lines.append(
		json.dumps(
			{"ok": green_detail["exit_ok"], "failures": len(green_detail["failures"])},
			indent=2,
		),
	)

	os.makedirs(os.path.dirname(OUT), exist_ok=True)
	with open(OUT, "w", encoding="utf-8") as f:
		f.write("\n".join(lines))
		f.write("\n")
	print(json.dumps({"wrote": OUT, "producer": producer}))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())