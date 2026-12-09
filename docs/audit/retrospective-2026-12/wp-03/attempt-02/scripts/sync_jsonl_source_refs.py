#!/usr/bin/env python3
"""Set source_ref from cited JSONL record html_url (jsonl-N-M rows)."""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from attempt02_config import ATTEMPT02_ROOT, FROZEN_WP01_HANDOFF_COMMIT, REPO_ROOT  # noqa: E402
from git_anchor import JSONL_RANGE_RE, html_url_for_jsonl_range  # noqa: E402


def at_git_for_derive() -> str:
	head = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=REPO_ROOT, text=True).strip()
	return head


def patch_jsonl_path(path: str, *, at_git: str, dry_run: bool) -> list[dict]:
	lines = open(path, encoding="utf-8").readlines()
	changes: list[dict] = []
	out_lines: list[str] = []
	for line in lines:
		if not line.strip():
			out_lines.append(line)
			continue
		row = json.loads(line)
		lr = row.get("evidence_line_range") or ""
		if not JSONL_RANGE_RE.match(lr):
			out_lines.append(line)
			continue
		commit = row.get("evidence_commit_sha") or ""
		epath = row.get("evidence_path") or ""
		expected = html_url_for_jsonl_range(commit, epath, lr, at_git=at_git)
		if expected is None:
			raise SystemExit(f"{row.get('stable_id')}: cannot derive html_url for {lr}")
		old = row.get("source_ref") or ""
		if old != expected:
			changes.append(
				{
					"stable_id": row.get("stable_id"),
					"line_range": lr,
					"old_source_ref": old,
					"new_source_ref": expected,
				},
			)
			row["source_ref"] = expected
		out_lines.append(json.dumps(row, ensure_ascii=False) + "\n")
	if changes and not dry_run:
		with open(path, "w", encoding="utf-8") as f:
			f.writelines(out_lines)
	return changes


def main() -> int:
	ap = argparse.ArgumentParser()
	ap.add_argument("--dry-run", action="store_true")
	ap.add_argument("--at-git", default="", help="Commit for frozen-wp01 blob reads (default HEAD)")
	args = ap.parse_args()
	at_git = args.at_git or at_git_for_derive()
	targets = [
		os.path.join(ATTEMPT02_ROOT, "evidence.jsonl"),
	]
	shards = os.path.join(ATTEMPT02_ROOT, "shards")
	for name in sorted(os.listdir(shards)):
		if name.startswith("SHARD-"):
			se = os.path.join(shards, name, "shard-evidence.jsonl")
			if os.path.isfile(se):
				targets.append(se)
	all_changes: list[dict] = []
	for path in targets:
		all_changes.extend(patch_jsonl_path(path, at_git=at_git, dry_run=args.dry_run))
	report = {
			"frozen_wp01_handoff_commit": FROZEN_WP01_HANDOFF_COMMIT,
			"derive_at_git": at_git,
			"rows_updated": len(all_changes),
			"changes": all_changes,
		}
	print(json.dumps(report, indent=2))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())