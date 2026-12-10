#!/usr/bin/env python3
"""Regenerate validation/tdd-transcript.txt (§14 RED/GREEN) from delivered validate_handoff.py."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(__file__))
from tdd_transcript_util import (  # noqa: E402
	REL_ROOT,
	materialize_wp04_at_commit,
	run_validate_summary,
	transcript_matches_validator,
	transcript_path,
)
from wp04_config import REPO_ROOT, TDD_RED_BASELINE_COMMIT, WP04_ROOT  # noqa: E402

VALIDATE_REL = "docs/audit/retrospective-2026-12/wp-04/scripts/validate_handoff.py"
JSON_OUT_REL = "docs/audit/retrospective-2026-12/wp-04/validation.json"


def main() -> int:
	root = WP04_ROOT
	path = transcript_path()
	if os.path.isfile(path) and transcript_matches_validator(root):
		print(open(path, encoding="utf-8").read())
		return 0

	handoff_path = os.path.join(root, "handoff-commit.json")
	if os.path.isfile(handoff_path):
		producer = (json.load(open(handoff_path, encoding="utf-8")).get("producer_output_commit") or "").strip()
		if not producer:
			raise SystemExit("handoff-commit.json missing producer_output_commit")
	else:
		producer = subprocess.check_output(["git", "-C", REPO_ROOT, "rev-parse", "HEAD"]).decode().strip()
	os.makedirs(os.path.join(root, "validation"), exist_ok=True)

	red_exit, red_metrics = run_validate_summary(root, TDD_RED_BASELINE_COMMIT)
	head = subprocess.check_output(["git", "-C", REPO_ROOT, "rev-parse", "HEAD"]).decode().strip()
	fd, tmp_json = tempfile.mkstemp(suffix=".json")
	os.close(fd)
	try:
		if producer == head:
			green_exit, green_metrics = run_validate_summary(root, producer, tmp_json)
		else:
			mat_root, mat_tmp = materialize_wp04_at_commit(producer)
			try:
				green_exit, green_metrics = run_validate_summary(mat_root, producer, tmp_json)
			finally:
				shutil.rmtree(mat_tmp, ignore_errors=True)
	finally:
		os.unlink(tmp_json)
	if green_exit != 0 or not green_metrics.get("ok"):
		raise SystemExit(
			f"GREEN capture failed at {producer}: exit={green_exit} metrics={green_metrics!r}"
		)

	out = "\n".join(
		[
			"# REA-WP-04 §14 — captured by scripts/capture_tdd.py (delivered validate_handoff.py)",
			"",
			"Classification: NOT_VERIFIED_ORDER",
			f"capture_revision: {producer}",
			"",
			"## RED",
			f"$ python3 {VALIDATE_REL} \\",
			f"    --root {REL_ROOT} \\",
			f"    --git-commit {TDD_RED_BASELINE_COMMIT}",
			f"exit={red_exit}",
			json.dumps(red_metrics, separators=(",", ": ")),
			"",
			"## GREEN",
			f"# Executed at producer commit {producer} (git rev-parse HEAD at capture).",
			f"$ python3 {VALIDATE_REL} \\",
			f"    --root {REL_ROOT} \\",
			f"    --git-commit {producer} \\",
			f"    --json-out {JSON_OUT_REL}",
			f"exit={green_exit}",
			json.dumps(green_metrics, separators=(",", ": ")),
			"",
		]
	)
	with open(transcript_path(), "w", encoding="utf-8", newline="\n") as f:
		f.write(out)
	print(out)
	return 0


if __name__ == "__main__":
	raise SystemExit(main())