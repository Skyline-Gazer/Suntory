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
	capture_revision_from_transcript,
	materialize_wp04_at_commit,
	run_validate_summary,
	transcript_matches_validator,
	transcript_path,
)
from wp04_config import REPO_ROOT, TDD_RED_BASELINE_COMMIT, WP04_ROOT  # noqa: E402

VALIDATE_REL = "docs/audit/retrospective-2026-12/wp-04/scripts/validate_handoff.py"
JSON_OUT_REL = "docs/audit/retrospective-2026-12/wp-04/validation.json"


def patch_capture_revision(text: str, revision: str) -> str:
	lines = text.splitlines()
	out: list[str] = []
	in_green = False
	for line in lines:
		if line.startswith("## GREEN"):
			in_green = True
			out.append(line)
			continue
		if line.startswith("## "):
			in_green = False
		if line.startswith("capture_revision:"):
			out.append(f"capture_revision: {revision}")
			continue
		if in_green and line.startswith("# Executed at producer commit "):
			out.append(f"# Executed at producer commit {revision} (git rev-parse HEAD at capture).")
			continue
		if in_green and line.strip().startswith("--git-commit "):
			out.append(f"    --git-commit {revision} \\")
			continue
		out.append(line)
	return "\n".join(out) + "\n"


def main() -> int:
	import argparse

	parser = argparse.ArgumentParser()
	parser.add_argument("--patch-revision", metavar="SHA", help="Only rewrite capture_revision metadata to this commit")
	args = parser.parse_args()
	if args.patch_revision:
		path = transcript_path()
		text = open(path, encoding="utf-8").read()
		open(path, "w", encoding="utf-8", newline="\n").write(patch_capture_revision(text, args.patch_revision))
		print(f"patched capture_revision -> {args.patch_revision}")
		return 0

	producer = subprocess.check_output(["git", "-C", REPO_ROOT, "rev-parse", "HEAD"]).decode().strip()
	root = WP04_ROOT
	path = transcript_path()
	if os.path.isfile(path):
		existing = open(path, encoding="utf-8").read()
		if (
			capture_revision_from_transcript(existing) == producer
			and transcript_matches_validator(root)
		):
			print(existing)
			return 0
	os.makedirs(os.path.join(root, "validation"), exist_ok=True)

	red_exit, red_metrics = run_validate_summary(root, TDD_RED_BASELINE_COMMIT)
	mat_root, mat_tmp = materialize_wp04_at_commit(producer)
	fd, tmp_json = tempfile.mkstemp(suffix=".json")
	os.close(fd)
	try:
		green_exit, green_metrics = run_validate_summary(mat_root, producer, tmp_json)
	finally:
		os.unlink(tmp_json)
		shutil.rmtree(mat_tmp, ignore_errors=True)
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