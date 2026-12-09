#!/usr/bin/env python3
"""Write handoff-commit.json for commit D (run after producer commit C exists)."""
from __future__ import annotations

import hashlib
import json
import subprocess
import sys

sys.path.insert(0, __import__("os").path.dirname(__file__))
from attempt02_config import ATTEMPT, ATTEMPT02_ROOT, G03_BASE_COMMIT, GIT_PREFIX, REPO_ROOT  # noqa: E402


def git_show(commit: str, path: str) -> bytes:
	return subprocess.check_output(["git", "show", f"{commit}:{path}"], cwd=REPO_ROOT)


def main() -> int:
	if len(sys.argv) != 2:
		print("usage: write_handoff_commit.py <producer_commit_C>", file=sys.stderr)
		return 2
	commit_c = sys.argv[1]
	mp = f"{GIT_PREFIX}/manifest.json"
	ep = f"{GIT_PREFIX}/evidence.jsonl"
	manifest_bytes = git_show(commit_c, mp)
	evidence_bytes = git_show(commit_c, ep)
	payload = {
		"audit_wp": "REA-WP-03",
		"audit_gate": "REA-G03",
		"attempt": ATTEMPT,
		"producer_output_commit": commit_c,
		"manifest_sha256": hashlib.sha256(manifest_bytes).hexdigest(),
		"evidence_sha256": hashlib.sha256(evidence_bytes).hexdigest(),
		"g03_base_commit": G03_BASE_COMMIT,
		"handoff_tip_note": "Handoff tip commit parent MUST equal producer_output_commit (producer E).",
	}
	out = __import__("os").path.join(ATTEMPT02_ROOT, "handoff-commit.json")
	with open(out, "w", encoding="utf-8") as f:
		json.dump(payload, f, indent=2, sort_keys=True)
		f.write("\n")
	print(json.dumps(payload, sort_keys=True))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())