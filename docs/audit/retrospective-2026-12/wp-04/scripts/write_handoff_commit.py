#!/usr/bin/env python3
"""Write handoff-commit.json naming producer commit P and digests (OD-08)."""
from __future__ import annotations

import hashlib
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from wp04_config import REPO_ROOT, WP04_ROOT  # noqa: E402


def sha_file(path: str) -> str:
	h = hashlib.sha256()
	with open(path, "rb") as f:
		for chunk in iter(lambda: f.read(1 << 20), b""):
			h.update(chunk)
	return h.hexdigest()


def main() -> int:
	producer = (
		subprocess.check_output(["git", "-C", REPO_ROOT, "rev-parse", "HEAD"], stderr=subprocess.DEVNULL)
		.decode()
		.strip()
	)
	manifest_path = os.path.join(WP04_ROOT, "manifest.json")
	evidence_path = os.path.join(WP04_ROOT, "evidence.jsonl")
	doc = {
		"handoff_version": "1.0.0",
		"audit_wp": "REA-WP-04",
		"audit_gate": "REA-G04",
		"producer_output_commit": producer,
		"manifest_sha256": sha_file(manifest_path),
		"evidence_jsonl_sha256": sha_file(evidence_path),
		"note": "QA authors qa-receipt.json in a subsequent commit; this file does not embed its own commit hash.",
	}
	out = os.path.join(WP04_ROOT, "handoff-commit.json")
	with open(out, "w", encoding="utf-8") as f:
		json.dump(doc, f, indent=2)
		f.write("\n")
	print(json.dumps(doc, indent=2))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())