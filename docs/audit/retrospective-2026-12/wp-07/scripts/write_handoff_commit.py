#!/usr/bin/env python3
"""Emit handoff-commit.json (commit Z)."""
from __future__ import annotations

import hashlib
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from git_evidence import normalise_crlf  # noqa: E402
from wp07_config import WP07_ROOT  # noqa: E402


def lf_sha256(path: str) -> str:
	data = normalise_crlf(open(path, "rb").read())
	return hashlib.sha256(data).hexdigest()


def write_handoff(producer_p2: str) -> dict:
	manifest = os.path.join(WP07_ROOT, "manifest.json")
	evidence = os.path.join(WP07_ROOT, "evidence.jsonl")
	if not os.path.isfile(manifest) or not os.path.isfile(evidence):
		raise SystemExit("manifest or evidence missing for handoff")
	ms = lf_sha256(manifest)
	es = lf_sha256(evidence)
	payload = {
		"audit_wp": "REA-WP-07",
		"audit_gate": "REA-G07",
		"producer_output_commit": producer_p2,
		"manifest_sha256": ms,
		"evidence_sha256": es,
	}
	json.dump(payload, open(os.path.join(WP07_ROOT, "handoff-commit.json"), "w"), indent=2)
	return payload


def main() -> int:
	if len(sys.argv) != 2:
		print("usage: write_handoff_commit.py <producer_p2_commit>")
		return 2
	write_handoff(sys.argv[1].strip())
	print("handoff-commit.json written")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())