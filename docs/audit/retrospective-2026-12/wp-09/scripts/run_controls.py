#!/usr/bin/env python3
"""Negative controls for WP-09 validator checks."""
from __future__ import annotations

import json
import os
import subprocess
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
WP09_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))


def run_control(name: str, extra_args: list[str], expect_fail: bool) -> dict:
	cmd = [
		"python3",
		os.path.join(SCRIPT_DIR, "validate_handoff.py"),
		"--root",
		WP09_ROOT,
		"--git-commit",
		sys.argv[1],
		"--json-out",
		os.path.join(WP09_ROOT, "validation", f"nc-{name}.json"),
		*extra_args,
	]
	proc = subprocess.run(cmd, capture_output=True, text=True)
	res = json.load(open(os.path.join(WP09_ROOT, "validation", f"nc-{name}.json")))
	passed = (proc.returncode != 0) if expect_fail else (proc.returncode == 0 and res.get("ok"))
	return {
		"control": name,
		"expect_fail": expect_fail,
		"pass": passed,
		"exit_code": proc.returncode,
		"validator_ok": res.get("ok"),
	}


def main() -> int:
	if len(sys.argv) != 2:
		print("usage: run_controls.py <git-commit>")
		return 2
	commit = sys.argv[1]
	results = [
		run_control("coverage-gap", ["--negative-control-coverage"], expect_fail=True),
	]
	json.dump(
		{"git_commit": commit, "controls": results},
		open(os.path.join(WP09_ROOT, "validation", "controls-results.json"), "w"),
		indent=2,
	)
	if not all(r["pass"] for r in results):
		raise SystemExit("negative control failed")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())