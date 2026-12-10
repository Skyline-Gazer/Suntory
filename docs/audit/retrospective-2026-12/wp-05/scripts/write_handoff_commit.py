#!/usr/bin/env python3
"""Emit handoff-commit.json for commit Z (OD-08)."""
from __future__ import annotations

import hashlib
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from git_evidence import blob_sha256  # noqa: E402
from wp05_config import REPO_ROOT, REL_PREFIX, WP05_ROOT


def main() -> int:
	if len(sys.argv) != 2:
		print("usage: write_handoff_commit.py <producer_commit_sha>")
		return 2
	p = sys.argv[1]
	ms = blob_sha256(p, REL_PREFIX + "manifest.json")
	es = blob_sha256(p, REL_PREFIX + "evidence.jsonl")
	if not ms or not es:
		raise SystemExit("digest missing at producer commit")
	payload = {
		"audit_wp": "REA-WP-05",
		"audit_gate": "REA-G05",
		"producer_output_commit": p,
		"manifest_sha256": ms,
		"evidence_sha256": es,
	}
	json.dump(payload, open(os.path.join(WP05_ROOT, "handoff-commit.json"), "w"), indent=2)
	subprocess.check_call(["git", "-C", REPO_ROOT, "merge-base", "--is-ancestor", p, "HEAD"])
	print("handoff-commit.json written")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())