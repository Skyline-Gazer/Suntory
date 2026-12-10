#!/usr/bin/env python3
"""Regenerate validation/tdd-transcript.txt (§14 fixed-point wrapper)."""
from __future__ import annotations

import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from tdd_transcript_util import (  # noqa: E402
	capture_revision_from_transcript,
	transcript_matches_validator,
	transcript_path,
)
from write_tdd_transcript import write_for_producer  # noqa: E402
from wp05_config import REPO_ROOT, WP05_ROOT  # noqa: E402


def main() -> int:
	producer = subprocess.check_output(["git", "-C", REPO_ROOT, "rev-parse", "HEAD"]).decode().strip()
	path = transcript_path()
	if os.path.isfile(path):
		text = open(path, encoding="utf-8").read()
		rev = capture_revision_from_transcript(text)
		if rev == producer and transcript_matches_validator(WP05_ROOT):
			print(text)
			return 0
	print(write_for_producer(producer))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())