#!/usr/bin/env python3
"""Write validation/tdd-transcript.txt for WP-06."""
from __future__ import annotations

import argparse
import json
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(__file__))
from tdd_transcript_util import (  # noqa: E402
	REL_ROOT,
	TDD_RED_BASELINE_COMMIT,
	RED_DEMONSTRATES,
	derive_tdd_classification,
	materialize_wp06_at_commit,
	run_validate_summary,
	transcript_path,
)
from wp06_config import WP06_PREFIX, WP06_ROOT  # noqa: E402

VALIDATE_REL = "docs/audit/retrospective-2026-12/wp-06/scripts/validate_handoff.py"


def write_for_producer(producer: str) -> str:
	os.makedirs(os.path.join(WP06_ROOT, "validation"), exist_ok=True)
	mat_root, mat_tmp = materialize_wp06_at_commit(producer)
	try:
		red_exit, red_metrics = run_validate_summary(mat_root, TDD_RED_BASELINE_COMMIT)
		green_exit, green_metrics = run_validate_summary(mat_root, producer, p1_commit=producer)
	finally:
		shutil.rmtree(mat_tmp, ignore_errors=True)
	if green_exit != 0 or not green_metrics.get("ok"):
		raise SystemExit(f"GREEN failed for {producer}: {green_metrics!r}")
	if red_exit == 0 or red_metrics.get("ok") is not False:
		raise SystemExit(f"RED must fail for {producer}: {red_metrics!r}")

	classification = derive_tdd_classification(
		reproducible=True,
		red_metrics=red_metrics,
		green_metrics=green_metrics,
		controls_all_pass=True,
	)

	out = "\n".join(
		[
			"# REA-WP-06 §14 — captured by scripts/write_tdd_transcript.py",
			"",
			f"Classification: {classification}",
			f"red_demonstrates: {RED_DEMONSTRATES}",
			f"capture_revision: {producer}",
			"",
			"## RED",
			f"# git archive {producer} {WP06_PREFIX} | tar -x -C $T",
			f"$ python3 {VALIDATE_REL} --root $T/{REL_ROOT} --git-commit {TDD_RED_BASELINE_COMMIT} --json-out /tmp/wp06-red.json",
			f"exit={red_exit}",
			json.dumps(red_metrics, separators=(",", ": ")),
			"",
			"## GREEN",
			f"$ python3 {VALIDATE_REL} --root $T/{REL_ROOT} --git-commit {producer} --json-out /tmp/wp06-green.json",
			f"exit={green_exit}",
			json.dumps(green_metrics, separators=(",", ": ")),
			"",
		]
	)
	p = transcript_path()
	with open(p, "w", encoding="utf-8", newline="\n") as f:
		f.write(out)
	return classification


def main() -> int:
	ap = argparse.ArgumentParser()
	ap.add_argument("producer_commit")
	args = ap.parse_args()
	cls = write_for_producer(args.producer_commit)
	print(cls)
	return 0


if __name__ == "__main__":
	raise SystemExit(main())