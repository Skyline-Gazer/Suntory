#!/usr/bin/env python3
from __future__ import annotations

import hashlib
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from git_evidence import normalise_crlf  # noqa: E402
from wp08_config import WP08_ROOT  # noqa: E402


def lf_sha256(path: str) -> str:
	return hashlib.sha256(normalise_crlf(open(path, "rb").read())).hexdigest()


def write_handoff(producer_p2: str) -> dict:
	payload = {
		"audit_wp": "REA-WP-08",
		"audit_gate": "REA-G08",
		"producer_output_commit": producer_p2,
		"manifest_sha256": lf_sha256(os.path.join(WP08_ROOT, "manifest.json")),
		"evidence_sha256": lf_sha256(os.path.join(WP08_ROOT, "evidence.jsonl")),
	}
	json.dump(payload, open(os.path.join(WP08_ROOT, "handoff-commit.json"), "w"), indent=2)
	return payload


def main() -> int:
	if len(sys.argv) != 2:
		print("usage: write_handoff_commit.py <p2>")
		return 2
	write_handoff(sys.argv[1])
	return 0


if __name__ == "__main__":
	raise SystemExit(main())