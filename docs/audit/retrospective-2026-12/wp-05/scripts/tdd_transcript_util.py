"""TDD transcript helpers for WP-05 §14."""
from __future__ import annotations

import os
import subprocess

from wp05_config import WP05_ROOT

VALIDATE = os.path.join(WP05_ROOT, "scripts", "validate_handoff.py")


def transcript_path(root: str | None = None) -> str:
	return os.path.join(root or WP05_ROOT, "validation", "tdd-transcript.txt")


def parse_transcript_blocks(text: str) -> list[dict]:
	blocks: list[dict] = []
	cur: dict = {}
	for line in text.splitlines():
		if line.startswith("### "):
			if cur:
				blocks.append(cur)
			cur = {"title": line[4:].strip(), "lines": []}
		elif cur is not None:
			cur.setdefault("lines", []).append(line)
	if cur:
		blocks.append(cur)
	return blocks


def transcript_matches_validator(root: str) -> bool:
	tp = transcript_path(root)
	if not os.path.isfile(tp):
		return False
	body = open(tp, encoding="utf-8").read()
	if "validate_handoff.py" not in body:
		return False
	producer = subprocess.check_output(["git", "-C", root, "rev-parse", "HEAD"]).decode().strip()
	p = subprocess.run(
		["python3", VALIDATE, "--root", root, "--git-commit", producer],
		capture_output=True,
		text=True,
	)
	return p.returncode == 0