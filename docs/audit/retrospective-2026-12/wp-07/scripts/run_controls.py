#!/usr/bin/env python3
"""Negative/positive controls for WP-07 validator."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(__file__))
from wp07_config import REPO_ROOT, WP07_ROOT

SCRATCH = os.environ.get("TMPDIR", "/home/ian/workspace/tmp/scratch/audit-archive/wp07-principal")
VALIDATE = os.path.join(WP07_ROOT, "scripts", "validate_handoff.py")


def run_validate(root: str, commit: str) -> dict:
	fd, out = tempfile.mkstemp(suffix=".json")
	os.close(fd)
	try:
		subprocess.run(
			["python3", VALIDATE, "--root", root, "--git-commit", commit, "--json-out", out],
			capture_output=True,
			text=True,
		)
		return json.load(open(out, encoding="utf-8"))
	finally:
		os.unlink(out)


def failure_checks(res: dict) -> set[str]:
	return {f["check"] for f in res.get("failures", [])}


def copy_handoff(dest: str) -> None:
	if os.path.isdir(dest):
		shutil.rmtree(dest)
	shutil.copytree(WP07_ROOT, dest, ignore=shutil.ignore_patterns("handoff-commit.json"))


def main() -> int:
	os.makedirs(SCRATCH, exist_ok=True)
	producer = subprocess.check_output(["git", "-C", REPO_ROOT, "rev-parse", "HEAD"]).decode().strip()
	controls: list[dict] = []
	pos = run_validate(WP07_ROOT, producer)
	controls.append(
		{
			"control_id": "POS-validate-full-handoff",
			"pass": pos.get("ok") is True,
			"observed_checks_failed": sorted(failure_checks(pos)),
		}
	)
	tmp = tempfile.mkdtemp(prefix="wp07-ctl-", dir=SCRATCH)
	try:
		root = os.path.join(tmp, "wp07")
		copy_handoff(root)
		ev = os.path.join(root, "evidence.jsonl")
		lines = open(ev, encoding="utf-8").readlines()
		open(ev, "w", encoding="utf-8").writelines(lines[1:])
		neg = run_validate(root, producer)
		controls.append(
			{
				"control_id": "NEG-coverage_set_equality",
				"pass": "coverage_set_equality" in failure_checks(neg),
				"observed_checks_failed": sorted(failure_checks(neg)),
			}
		)
		copy_handoff(root)
		manifest = json.load(open(os.path.join(root, "manifest.json"), encoding="utf-8"))
		manifest["artifacts"].append({"path": "validation/phantom.txt", "bytes": 0, "sha256": "0" * 64})
		json.dump(manifest, open(os.path.join(root, "manifest.json"), "w"), indent=2)
		neg2 = run_validate(root, producer)
		controls.append(
			{
				"control_id": "NEG-manifest_digest_blob",
				"pass": "manifest_digest_blob" in failure_checks(neg2),
				"observed_checks_failed": sorted(failure_checks(neg2)),
			}
		)
	finally:
		shutil.rmtree(tmp)
	valdir = os.path.join(WP07_ROOT, "validation")
	os.makedirs(valdir, exist_ok=True)
	json.dump({"controls": controls, "pass_count": sum(1 for c in controls if c["pass"])}, open(os.path.join(valdir, "controls-results.json"), "w"), indent=2)
	open(os.path.join(valdir, "tdd-transcript.txt"), "w").write(
		"CLASSIFICATION=NOT_VERIFIED_ORDER\naudit-only WP-07 generators; no behavior-changing product code\n"
	)
	return 0 if all(c["pass"] for c in controls) else 1


if __name__ == "__main__":
	raise SystemExit(main())