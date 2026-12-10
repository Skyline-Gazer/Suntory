#!/usr/bin/env python3
"""Write validation/tdd-transcript.txt for an explicit producer commit (no HEAD drift)."""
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
	derive_tdd_classification,
	materialize_wp05_at_commit,
	run_validate_summary,
	transcript_path,
)
from wp05_config import REPO_ROOT, WP05_PREFIX, WP05_ROOT  # noqa: E402

VALIDATE_REL = "docs/audit/retrospective-2026-12/wp-05/scripts/validate_handoff.py"


def write_for_producer(producer: str) -> str:
	os.makedirs(os.path.join(WP05_ROOT, "validation"), exist_ok=True)
	mat_root, mat_tmp = materialize_wp05_at_commit(producer)
	try:
		red_exit, red_metrics = run_validate_summary(mat_root, TDD_RED_BASELINE_COMMIT)
		green_exit, green_metrics = run_validate_summary(mat_root, producer)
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
			"# REA-WP-05 §14 — captured by scripts/write_tdd_transcript.py (delivered validate_handoff.py)",
			"",
			f"Classification: {classification}",
			f"capture_revision: {producer}",
			"",
			"## RED",
			f"# Materialise producer tree: git archive {producer} {WP05_PREFIX} | tar -x -C $T",
			f"$ python3 {VALIDATE_REL} \\",
			f"    --root $T/{REL_ROOT} \\",
			f"    --git-commit {TDD_RED_BASELINE_COMMIT} \\",
			f"    --json-out /tmp/wp05-red.json",
			f"exit={red_exit}",
			json.dumps(red_metrics, separators=(",", ": ")),
			"",
			"## GREEN",
			f"# Materialise producer tree: git archive {producer} {WP05_PREFIX} | tar -x -C $T",
			f"# Same materialised tree at capture_revision {producer}:",
			f"$ python3 {VALIDATE_REL} \\",
			f"    --root $T/{REL_ROOT} \\",
			f"    --git-commit {producer} \\",
			f"    --json-out /tmp/wp05-green.json",
			f"exit={green_exit}",
			json.dumps(green_metrics, separators=(",", ": ")),
			"",
		]
	)
	path = transcript_path()
	with open(path, "w", encoding="utf-8", newline="\n") as f:
		f.write(out)
	return out


def main() -> int:
	ap = argparse.ArgumentParser()
	ap.add_argument("--producer", required=True, help="40-hex producer commit SHA")
	args = ap.parse_args()
	print(write_for_producer(args.producer))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())