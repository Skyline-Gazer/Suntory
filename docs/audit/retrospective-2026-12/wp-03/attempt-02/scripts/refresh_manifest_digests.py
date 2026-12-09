#!/usr/bin/env python3
"""Refresh manifest.json artifact digests from git committed blobs or the index (pre-commit)."""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from attempt02_config import ATTEMPT02_ROOT, GIT_PREFIX, REPO_ROOT  # noqa: E402
from validate_handoff import sha256_bytes  # noqa: E402


def blob_bytes(commit: str | None, tree_path: str, staged: bool) -> bytes:
	if staged:
		ref = f":{tree_path}"
	else:
		ref = f"{commit}:{tree_path}"
	return subprocess.check_output(["git", "show", ref], cwd=REPO_ROOT, stderr=subprocess.PIPE)


def main() -> int:
	ap = argparse.ArgumentParser()
	ap.add_argument("--git-commit", default="", help="Producer commit (committed blobs)")
	ap.add_argument("--staged", action="store_true", help="Use index blobs (run after git add, before commit)")
	args = ap.parse_args()
	if bool(args.git_commit) == args.staged:
		print("specify exactly one of --git-commit or --staged", file=sys.stderr)
		return 2

	mp = os.path.join(ATTEMPT02_ROOT, "manifest.json")
	manifest = json.load(open(mp, encoding="utf-8"))
	updated = 0
	for art in manifest.get("artifacts", []):
		rel = art["path"]
		tree = f"{GIT_PREFIX}/{rel}"
		try:
			raw = blob_bytes(args.git_commit or None, tree, args.staged)
		except subprocess.CalledProcessError as exc:
			print(f"missing blob {tree}: {exc.stderr.decode(errors='replace')[:200]}", file=sys.stderr)
			return 1
		art["sha256"] = sha256_bytes(raw)
		art["bytes"] = len(raw)
		updated += 1

	with open(mp, "w", encoding="utf-8") as f:
		json.dump(manifest, f, indent=2)
		f.write("\n")
	print(json.dumps({"artifacts_updated": updated, "staged": args.staged, "commit": args.git_commit or None}))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())