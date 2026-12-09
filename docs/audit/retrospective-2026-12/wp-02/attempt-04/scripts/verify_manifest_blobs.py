#!/usr/bin/env python3
"""Verify manifest.json artifact digests against git blobs at a commit (OD-08 D1)."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from wp02_config import REPO_ROOT, WP02_ROOT

TREE_PREFIX = "docs/audit/retrospective-2026-12/wp-02/attempt-04"


def main() -> int:
	ap = argparse.ArgumentParser()
	ap.add_argument("--git-commit", required=True)
	ap.add_argument("--root", default=WP02_ROOT)
	ap.add_argument("--repo-root", default=REPO_ROOT)
	ap.add_argument("--write-json", default=None)
	args = ap.parse_args()

	manifest = json.load(open(os.path.join(args.root, "manifest.json"), encoding="utf-8"))
	mismatches = []
	for art in manifest.get("artifacts", []):
		rel = art["path"]
		tp = f"{TREE_PREFIX}/{rel}"
		try:
			data = subprocess.check_output(["git", "show", f"{args.git_commit}:{tp}"], cwd=args.repo_root)
		except subprocess.CalledProcessError:
			mismatches.append({"path": rel, "error": "blob_missing"})
			continue
		got_sha = hashlib.sha256(data).hexdigest()
		got_bytes = len(data)
		if got_sha != art.get("sha256") or got_bytes != art.get("bytes"):
			mismatches.append(
				{
					"path": rel,
					"manifest_sha256": art.get("sha256"),
					"blob_sha256": got_sha,
					"manifest_bytes": art.get("bytes"),
					"blob_bytes": got_bytes,
				}
			)
	result = {
		"git_commit": args.git_commit,
		"artifact_count": len(manifest.get("artifacts", [])),
		"mismatch_count": len(mismatches),
		"ok": len(mismatches) == 0,
		"mismatches": mismatches[:20],
	}
	if args.write_json:
		json.dump(result, open(args.write_json, "w"), indent=2, sort_keys=True)
	print(json.dumps({k: result[k] for k in ("ok", "artifact_count", "mismatch_count")}, sort_keys=True))
	return 0 if result["ok"] else 1


if __name__ == "__main__":
	raise SystemExit(main())