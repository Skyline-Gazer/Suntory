#!/usr/bin/env python3
"""Extract Issue #115 body from pinned WP-01 issues gzip into line-addressable raw markdown."""
from __future__ import annotations

import gzip
import hashlib
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from wp04_config import (  # noqa: E402
	ISSUE_115_GZ_PATH,
	ISSUE_115_GZ_SHA256,
	REPO_ROOT,
	WP04_ROOT,
)


def normalise_lf(data: bytes) -> bytes:
	return data.replace(b"\r\n", b"\n").replace(b"\r", b"\n")


def main() -> int:
	gz_abs = os.path.join(REPO_ROOT, ISSUE_115_GZ_PATH)
	gz_sha = hashlib.sha256(open(gz_abs, "rb").read()).hexdigest()
	if gz_sha != ISSUE_115_GZ_SHA256:
		raise SystemExit(f"gz sha256 mismatch: got {gz_sha}, expected {ISSUE_115_GZ_SHA256}")

	with gzip.open(gz_abs, "rt", encoding="utf-8") as f:
		issue = next(item for item in json.load(f) if item.get("number") == 115)
	body = issue["body"].replace("\r\n", "\n").replace("\r", "\n")
	raw_dir = os.path.join(WP04_ROOT, "raw")
	os.makedirs(raw_dir, exist_ok=True)
	out_abs = os.path.join(raw_dir, "issue-115-body.md")
	out_bytes = body.encode("utf-8")
	if not body.endswith("\n"):
		out_bytes += b"\n"
	with open(out_abs, "wb") as f:
		f.write(out_bytes)
	out_sha = hashlib.sha256(normalise_lf(out_bytes)).hexdigest()

	cmd = "python3 docs/audit/retrospective-2026-12/wp-04/scripts/extract_issue_115_body.py"
	prov = {
		"source_gz_path": ISSUE_115_GZ_PATH,
		"source_gz_sha256": ISSUE_115_GZ_SHA256,
		"issue_number": 115,
		"issue_title": issue.get("title", ""),
		"issue_updated_at": issue.get("updated_at", ""),
		"extraction_command": cmd,
		"output_path": "raw/issue-115-body.md",
		"output_sha256": out_sha,
		"line_count": len(body.splitlines()),
	}
	prov_abs = os.path.join(raw_dir, "issue-115-extraction.json")
	with open(prov_abs, "w", encoding="utf-8") as f:
		json.dump(prov, f, indent=2)
		f.write("\n")
	print(json.dumps(prov, indent=2))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())