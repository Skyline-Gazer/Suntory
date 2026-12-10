#!/usr/bin/env python3
"""Recompute manifest artifact digests from committed blobs at HEAD."""
from __future__ import annotations

import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from git_evidence import blob_sha256, local_blob_sha256  # noqa: E402
from wp04_config import REPO_ROOT, WP04_ROOT  # noqa: E402

REL_PREFIX = "docs/audit/retrospective-2026-12/wp-04/"
EXCL = {
	"manifest.json",
	"handoff-commit.json",
	"qa-receipt.json",
	"qa-receipt-v2.json",
	"validation.json",
}


def list_files() -> list[str]:
	out: list[str] = []
	for dirpath, _, names in os.walk(WP04_ROOT):
		if "/__pycache__" in dirpath.replace("\\", "/"):
			continue
		for name in names:
			if name.endswith(".pyc"):
				continue
			rel = os.path.relpath(os.path.join(dirpath, name), WP04_ROOT).replace("\\", "/")
			if rel not in EXCL:
				out.append(rel)
	return sorted(out)


def main() -> int:
	commit = subprocess.check_output(["git", "-C", REPO_ROOT, "rev-parse", "HEAD"]).decode().strip()
	mp = os.path.join(WP04_ROOT, "manifest.json")
	manifest = json.load(open(mp, encoding="utf-8"))
	arts = []
	for rel in list_files():
		digest = local_blob_sha256(REL_PREFIX + rel) or blob_sha256(commit, REL_PREFIX + rel)
		if not digest:
			raise SystemExit(f"missing blob {rel} at {commit}")
		arts.append(
			{
				"path": rel,
				"sha256": digest,
				"bytes": os.path.getsize(os.path.join(WP04_ROOT, rel)),
			}
		)
	manifest["artifacts"] = arts
	manifest["artifact_count"] = {
		"listed": len(arts),
		"on_disk_excluding_exclusions": len(list_files()),
	}
	with open(mp, "w", encoding="utf-8") as f:
		json.dump(manifest, f, indent=2)
		f.write("\n")
	print(json.dumps({"ok": True, "commit": commit, "artifacts": len(arts)}))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())