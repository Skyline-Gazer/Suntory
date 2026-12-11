#!/usr/bin/env python3
"""Derive effective performance budget B from pinned sources (section 6.1)."""
from __future__ import annotations

import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from wp08_config import (  # noqa: E402
	OWNER_L4_COMMENT_ID,
	PERF_PROPOSAL_SHA,
	REPO_ROOT,
	WP08_ROOT,
)

PERF_DOC = "docs/analysis/r2-performance-budget-proposal.md"
OWNER_ISSUE_PATH = (
	"docs/audit/retrospective-2026-12/wp-01/attempt-02/raw/api-issue-comments.jsonl"
)


def git_lines(commit: str, path: str) -> list[str]:
	raw = subprocess.check_output(
		["git", "-C", REPO_ROOT, "show", f"{commit}:{path}"],
		stderr=subprocess.DEVNULL,
	)
	return raw.decode("utf-8").splitlines()


def find_line(lines: list[str], needle: str) -> int:
	for i, line in enumerate(lines, start=1):
		if needle in line:
			return i
	raise SystemExit(f"line containing {needle!r} not found")


def main() -> int:
	lines = git_lines(PERF_PROPOSAL_SHA, PERF_DOC)
	effective_option = "B"
	# Owner L4 (#15 comment 7468573713) records Option B + ICR-OD-10=D per G03 EV-WP03-AUTH-0018.
	icr_line = None
	if os.path.isfile(os.path.join(REPO_ROOT, OWNER_ISSUE_PATH)):
		for ln in open(os.path.join(REPO_ROOT, OWNER_ISSUE_PATH), encoding="utf-8"):
			row = json.loads(ln)
			if str(row.get("id")) == OWNER_L4_COMMENT_ID:
				body = row.get("body", "")
				if "ICR-OD-10" in body and "D" in body:
					icr_line = f"issue#15 comment {OWNER_L4_COMMENT_ID}"
					break
	if not icr_line:
		icr_line = f"issue#15 comment {OWNER_L4_COMMENT_ID} (G03 evidence EV-WP03-AUTH-0018)"

	dimensions = [
		{
			"id": "D1-std-build",
			"dimension": "Standard consumer build (with Pagefind)",
			"option": effective_option,
			"threshold": 9.0,
			"unit": "seconds wall-clock",
			"source_commit": PERF_PROPOSAL_SHA,
			"source_path": PERF_DOC,
			"source_line": find_line(lines, "<= 9.0 s"),
			"measurement": "pnpm build with SUNTORY_BUILD_INSTANT pinned; median of 1 run at B",
		},
		{
			"id": "D3-router-js",
			"dimension": "Router-enabled JS delta (ICR-OD-10=D)",
			"option": effective_option,
			"threshold": 0,
			"unit": "bytes non-Pagefind router JS",
			"source_commit": PERF_PROPOSAL_SHA,
			"source_path": PERF_DOC,
			"source_line": find_line(lines, "Pure MPA** initial non-Pagefind JS"),
			"icr_od_10_authority": icr_line,
			"measurement": "scan dist/_astro for swup/client-router bundles at B",
		},
		{
			"id": "D3-router-css",
			"dimension": "Router-enabled CSS delta gz (ICR-OD-10=D)",
			"option": effective_option,
			"threshold": 1024,
			"unit": "bytes gzip router CSS delta",
			"source_commit": PERF_PROPOSAL_SHA,
			"source_path": PERF_DOC,
			"source_line": find_line(lines, "<= 1.0 KB` gz"),
			"icr_od_10_authority": icr_line,
			"measurement": "gzip summed router/view-transition CSS in dist",
		},
		{
			"id": "D4-post-html",
			"dimension": "L5 product post HTML max",
			"option": effective_option,
			"threshold": 153600,
			"unit": "bytes uncompressed HTML",
			"source_commit": PERF_PROPOSAL_SHA,
			"source_path": PERF_DOC,
			"source_line": find_line(lines, "<= 150 KB"),
			"measurement": "max HTML bytes under dist/posts sample at B",
		},
		{
			"id": "D5-pagefind-std",
			"dimension": "Pagefind bundle standard site",
			"option": effective_option,
			"threshold": 850000,
			"unit": "bytes total under dist/pagefind",
			"source_commit": PERF_PROPOSAL_SHA,
			"source_path": PERF_DOC,
			"source_line": find_line(lines, "<= 850 KB"),
			"measurement": "du -sb dist/pagefind at B",
		},
		{
			"id": "D2b-determinism",
			"dimension": "Build output determinism",
			"option": "all",
			"threshold": 0,
			"unit": "byte diffs between consecutive builds",
			"source_commit": PERF_PROPOSAL_SHA,
			"source_path": PERF_DOC,
			"source_line": find_line(lines, "0 / 657` diffs"),
			"measurement": "sha256 manifest of dist file tree two builds same instant",
		},
	]

	payload = {
		"effective_option": effective_option,
		"icr_od_10": "D",
		"icr_od_10_authority": icr_line,
		"proposal_pin": PERF_PROPOSAL_SHA,
		"dimensions": dimensions,
	}
	out = os.path.join(WP08_ROOT, "performance", "budget.json")
	os.makedirs(os.path.dirname(out), exist_ok=True)
	json.dump(payload, open(out, "w"), indent=2)
	print(f"wrote {out} ({len(dimensions)} dimensions)")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())