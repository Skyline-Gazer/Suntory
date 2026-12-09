#!/usr/bin/env python3
"""Write handoff-commit.json for commit B (run after producer commit A exists)."""
from __future__ import annotations

import hashlib
import json
import subprocess
import sys

sys.path.insert(0, __import__("os").path.dirname(__file__))
from wp02_config import WP02_ROOT

REPO = "/home/ian/workspace/rea/rea-wp-02-audit"
TREE_PREFIX = "docs/audit/retrospective-2026-12/wp-02/attempt-02"


def git_show(commit: str, path: str) -> bytes:
	return subprocess.check_output(["git", "show", f"{commit}:{path}"], cwd=REPO)


def main() -> int:
	if len(sys.argv) != 2:
		print("usage: write_handoff_commit.py <producer_commit_A>", file=sys.stderr)
		return 2
	commit_a = sys.argv[1]
	manifest_bytes = git_show(commit_a, f"{TREE_PREFIX}/manifest.json")
	evidence_bytes = git_show(commit_a, f"{TREE_PREFIX}/evidence.jsonl")
	payload = {
		"audit_wp": "REA-WP-02",
		"attempt": 2,
		"producer_output_commit": commit_a,
		"manifest_sha256": hashlib.sha256(manifest_bytes).hexdigest(),
		"evidence_sha256": hashlib.sha256(evidence_bytes).hexdigest(),
		"handoff_tip_note": "This file is committed in commit B; commit B's parent MUST equal producer_output_commit (commit A).",
	}
	out = __import__("os").path.join(WP02_ROOT, "handoff-commit.json")
	json.dump(payload, open(out, "w"), indent=2, sort_keys=True)
	print(json.dumps(payload, sort_keys=True))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())