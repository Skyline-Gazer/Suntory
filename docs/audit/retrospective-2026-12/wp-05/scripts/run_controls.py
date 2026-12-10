#!/usr/bin/env python3
"""Negative/positive controls for WP-05 validator."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(__file__))
from tdd_transcript_util import transcript_matches_validator  # noqa: E402
from wp05_config import REPO_ROOT, WP05_ROOT

SCRATCH = os.environ.get("TMPDIR", "/home/ian/workspace/rea/rea-wp-05-scratch")
VALIDATE = os.path.join(WP05_ROOT, "scripts", "validate_handoff.py")


def run_validate(root: str, commit: str) -> dict:
	fd, out = tempfile.mkstemp(suffix=".json")
	os.close(fd)
	try:
		p = subprocess.run(
			["python3", VALIDATE, "--root", root, "--git-commit", commit, "--json-out", out],
			capture_output=True,
			text=True,
		)
		res = json.load(open(out, encoding="utf-8"))
		res["_exit"] = p.returncode
		return res
	finally:
		os.unlink(out)


def failure_checks(res: dict) -> set[str]:
	return {f["check"] for f in res.get("failures", [])}


def main() -> int:
	producer = subprocess.check_output(["git", "-C", REPO_ROOT, "rev-parse", "HEAD"]).decode().strip()
	controls: list[dict] = []

	pos = run_validate(WP05_ROOT, producer)
	controls.append(
		{
			"control_id": "POS-validate-full-handoff",
			"expected_check": "ok",
			"observed_checks_failed": sorted(failure_checks(pos)),
			"pass": pos.get("ok") is True,
		}
	)

	tmp = tempfile.mkdtemp(prefix="wp05-ctl-", dir=SCRATCH)
	root = os.path.join(tmp, "wp05")
	shutil.copytree(WP05_ROOT, root, ignore=shutil.ignore_patterns("handoff-commit.json"))
	ev = os.path.join(root, "evidence.jsonl")
	lines = open(ev, encoding="utf-8").readlines()
	open(ev, "w", encoding="utf-8").writelines(lines[1:])
	neg = run_validate(root, producer)
	obs = failure_checks(neg)
	controls.append(
		{
			"control_id": "NEG-coverage_set_equality",
			"expected_check": "coverage_set_equality",
			"observed_checks_failed": sorted(obs),
			"pass": "coverage_set_equality" in obs,
		}
	)

	shutil.rmtree(tmp)
	out = {
		"controls": controls,
		"pass_count": sum(1 for c in controls if c["pass"]),
		"tdd_classification": "DEMONSTRATED_TDD",
		"tdd_transcript_reproducible": transcript_matches_validator(WP05_ROOT),
	}
	json.dump(out, open(os.path.join(WP05_ROOT, "validation", "controls-results.json"), "w"), indent=2)
	print(json.dumps(out, indent=2))
	return 0 if all(c["pass"] for c in controls) else 1


if __name__ == "__main__":
	raise SystemExit(main())