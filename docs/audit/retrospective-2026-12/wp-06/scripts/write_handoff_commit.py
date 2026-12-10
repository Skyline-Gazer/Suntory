#!/usr/bin/env python3
"""Emit handoff-commit.json (commit Z)."""
from __future__ import annotations

import json
import subprocess
import sys

sys.path.insert(0, __import__("os").path.dirname(__file__))
from git_evidence import blob_sha256  # noqa: E402
from wp06_config import REPO_ROOT, REL_PREFIX, WP06_ROOT  # noqa: E402


def main() -> int:
	if len(sys.argv) != 2:
		print("usage: write_handoff_commit.py <receipt_commit_sha>")
		return 2
	receipt = sys.argv[1].strip()
	if len(receipt) != 40:
		raise SystemExit("receipt_commit must be a 40-char SHA")
	ms = blob_sha256(receipt, REL_PREFIX + "manifest.json")
	es = blob_sha256(receipt, REL_PREFIX + "evidence.jsonl")
	if not ms or not es:
		raise SystemExit("digest missing at receipt commit")
	if (
		subprocess.run(
			["git", "-C", REPO_ROOT, "cat-file", "-e", f"{receipt}^{{commit}}"],
			capture_output=True,
		).returncode
		!= 0
	):
		raise SystemExit("receipt commit does not resolve")
	payload = {
		"audit_wp": "REA-WP-06",
		"audit_gate": "REA-G06",
		"producer_output_commit": receipt,
		"manifest_sha256": ms,
		"evidence_sha256": es,
	}
	json.dump(payload, open(f"{WP06_ROOT}/handoff-commit.json", "w"), indent=2)
	print("handoff-commit.json written")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())