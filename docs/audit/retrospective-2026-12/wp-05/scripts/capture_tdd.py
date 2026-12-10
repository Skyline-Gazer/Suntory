#!/usr/bin/env python3
"""Regenerate validation/tdd-transcript.txt (§14 fixed-point wrapper)."""
from __future__ import annotations

import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from tdd_transcript_util import (  # noqa: E402
	resolve_capture_producer,
	transcript_matches_validator,
	transcript_path,
)
from write_tdd_transcript import write_for_producer  # noqa: E402
from wp05_config import WP05_ROOT  # noqa: E402


def main() -> int:
	producer = resolve_capture_producer()
	path = transcript_path()
	if os.path.isfile(path) and transcript_matches_validator(WP05_ROOT):
		print(open(path, encoding="utf-8").read())
		return 0
	print(write_for_producer(producer))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())