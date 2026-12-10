#!/usr/bin/env python3
"""Read-only G06 dispositions for CI/merge-tree applicability (F2)."""
from __future__ import annotations

import csv
import json
import os

from git_evidence import git_tree_sha
from wp07_config import REPO_ROOT, WP01_PRS_TSV, WP06_EVIDENCE

# G06 report: PR CI on pull_request uses head, not merge tree (merge obligation).
G06_MERGE_CI_FINDING_REF = "MERGE:*"
G06_CI_BUILD_ROW = "CI:004"


def load_pr_trees() -> dict[str, dict]:
	"""head_sha -> pr metadata including merge commit tree."""
	out: dict[str, dict] = {}
	with open(WP01_PRS_TSV, newline="", encoding="utf-8") as f:
		for row in csv.DictReader(f, delimiter="\t"):
			head = row["head_sha"]
			merge = row.get("merge_commit_sha") or ""
			out[head] = {
				"pr": int(row["pr"]),
				"merge_commit_sha": merge,
				"merge_tree": git_tree_sha(merge) if merge else None,
				"head_tree": git_tree_sha(head),
				"disposition": row.get("disposition", ""),
			}
	return out


def applicability_for_run(*, event: str, head_sha: str, workflow: str, pr_info: dict | None) -> dict:
	head_tree = git_tree_sha(head_sha) if head_sha else None
	lineage = False
	if head_sha:
		import subprocess

		try:
			subprocess.check_output(
				[
					"git",
					"-C",
					REPO_ROOT,
					"merge-base",
					"--is-ancestor",
					head_sha,
					"5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd",
				],
				stderr=subprocess.DEVNULL,
			)
			lineage = True
		except subprocess.CalledProcessError:
			lineage = False

	criterion_tree = head_tree
	requirement_id = ""
	g06_row = ""
	offered_for = "workflow_outcome_inventory_only"

	if event == "pull_request" and pr_info and pr_info.get("merge_tree"):
		criterion_tree = pr_info["merge_tree"]
		if "Build and Check" in (workflow or ""):
			requirement_id = "CI:004"
			g06_row = G06_CI_BUILD_ROW
			offered_for = "G06_ci_wiring_playwright_on_pr"
		else:
			offered_for = "G06_pr_ci_qualification"
	elif event == "push":
		criterion_tree = head_tree
		offered_for = "post_merge_or_branch_ci"

	tree_match = bool(
		head_tree and criterion_tree and head_tree == criterion_tree
	)
	if event == "pull_request" and pr_info and pr_info.get("merge_tree") and head_tree != pr_info["merge_tree"]:
		tree_match = False
		g06_row = g06_row or G06_MERGE_CI_FINDING_REF

	return {
		"lineage_ancestor_of_B": lineage,
		"tested_tree": head_tree or "NOT_RETRIEVED",
		"criterion_tree": criterion_tree or "NOT_RETRIEVED",
		"tree_matches_criterion": tree_match,
		"requirement_id": requirement_id or "NONE",
		"g06_disposition_row": g06_row or "NONE",
		"offered_as_evidence_for": offered_for,
	}