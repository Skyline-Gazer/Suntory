#!/usr/bin/env python3
"""Freeze WP-05 denominators and shard plan before shard execution (R1/OD-10)."""
from __future__ import annotations

import csv
import hashlib
import json
import os
import subprocess
import sys
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(__file__))
from authority_maps import build_maps  # noqa: E402
from git_evidence import blob_sha256, load_json_at, write_tsv_lf  # noqa: E402
from wp05_config import (  # noqa: E402
	BASELINE_B,
	BASELINE_TREE,
	CUTOFF_UTC,
	DAG_PATH,
	G01_PRODUCER,
	G04_PRODUCER,
	L5_WP_IDS,
	PRODUCT_ORIGIN_SHA,
	REPO_ROOT,
	ROUND2_CLOSEOUT_SHA,
	WP01_MERGE_PARENT,
	WP01_PRS,
	WP01_RENAMED,
	WP01_REVERTED,
	WP01_UNIQUE_PATHS,
	WP05_BASE_COMMIT,
	WP05_ROOT,
)


def utc_now() -> str:
	return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def sha_path(path: str) -> str:
	h = hashlib.sha256()
	with open(path, "rb") as f:
		for chunk in iter(lambda: f.read(1 << 20), b""):
			h.update(chunk.replace(b"\r\n", b"\n").replace(b"\r", b"\n"))
	return h.hexdigest()


def git_diff_name_status(base: str, head: str) -> list[str]:
	out = subprocess.check_output(
		["git", "-C", REPO_ROOT, "diff", "--name-status", base, head],
		text=True,
	)
	return [ln for ln in out.splitlines() if ln.strip()]


def main() -> int:
	maps = build_maps()
	reg_dir = os.path.join(WP05_ROOT, "registers")
	os.makedirs(reg_dir, exist_ok=True)
	json.dump(maps, open(os.path.join(reg_dir, "authority-maps.json"), "w"), indent=2, sort_keys=True)

	commits = sorted(
		maps["sha_to_cid"].values(),
		key=lambda x: int(x.split("-", 1)[1]),
	)
	paths = open(WP01_UNIQUE_PATHS, encoding="utf-8").read().splitlines()
	path_ids = [f"P-{i:06d}" for i in range(1, len(paths) + 1)]
	path_by_id = dict(zip(path_ids, paths))

	dag = load_json_at(ROUND2_CLOSEOUT_SHA, DAG_PATH)
	r2_wp_ids = sorted(w["id"] for w in dag["work_packages"])
	r2_impl_ids = [f"R2-IMPL:{wp}" for wp in r2_wp_ids]
	l5_impl_ids = [f"L5-IMPL:{wp}" for wp in L5_WP_IDS]

	merge_rows = list(csv.DictReader(open(WP01_MERGE_PARENT, encoding="utf-8"), delimiter="\t"))
	merge_ids = [f"MERGE:{r['commit_id']}" for r in merge_rows]

	product_lines = git_diff_name_status(PRODUCT_ORIGIN_SHA, BASELINE_B)
	product_ids = [f"PROD:{i:04d}" for i in range(1, len(product_lines) + 1)]

	renamed_rows = list(csv.DictReader(open(WP01_RENAMED, encoding="utf-8"), delimiter="\t"))
	rename_ids = [f"RENAME:{r['commit_id']}:{i}" for i, r in enumerate(renamed_rows, start=1)]

	reverted_rows = list(csv.DictReader(open(WP01_REVERTED, encoding="utf-8"), delimiter="\t"))
	revert_ids = [f"REVERT:{r['commit_id']}" for r in reverted_rows]

	unmerged: list[str] = []
	for row in csv.DictReader(open(WP01_PRS, encoding="utf-8"), delimiter="\t"):
		if row.get("disposition") != "MERGED":
			unmerged.append(f"UNMERGED:PR-{row['pr']}")
	unmerged.extend(["UNMERGED:POST-CUTOFF-PR-112", "UNMERGED:POST-CUTOFF-PR-113"])

	cumulative_ids = [f"CUMUL:{i:06d}" for i in range(1, len(maps["cumulative_paths"]) + 1)]

	families = {
		"COMMIT": len(commits),
		"PATH": len(path_ids),
		"R2_WP_IMPL": len(r2_impl_ids),
		"L5_WP_IMPL": len(l5_impl_ids),
		"MERGE_PARENT_DIFF": len(merge_ids),
		"PRODUCT_PATH": len(product_ids),
		"RENAMED": len(rename_ids),
		"REVERTED": len(revert_ids),
		"UNMERGED_CANDIDATE": len(unmerged),
		"CUMULATIVE_EFFECT": len(cumulative_ids),
	}

	all_ids: list[str] = (
		commits
		+ path_ids
		+ r2_impl_ids
		+ l5_impl_ids
		+ merge_ids
		+ product_ids
		+ rename_ids
		+ revert_ids
		+ unmerged
		+ cumulative_ids
	)
	if len(all_ids) != len(set(all_ids)):
		raise SystemExit("duplicate stable ID in frozen denominator")

	n_commit = len(commits)
	third = (n_commit + 2) // 3
	shard_commits = [
		("SHARD-COMMIT-A", commits[:third]),
		("SHARD-COMMIT-B", commits[third : 2 * third]),
		("SHARD-COMMIT-C", commits[2 * third :]),
	]
	half_p = (len(path_ids) + 1) // 2
	shard_paths = [
		("SHARD-PATH-A", path_ids[:half_p]),
		("SHARD-PATH-B", path_ids[half_p:]),
	]
	meta_ids = (
		r2_impl_ids + l5_impl_ids + merge_ids + product_ids + rename_ids + revert_ids + unmerged + cumulative_ids
	)

	shards = []
	for sid, ids in shard_commits + shard_paths:
		shards.append(
			{
				"shard_id": sid,
				"subagent_type": "generalPurpose",
				"write_dir": f"docs/audit/retrospective-2026-12/wp-05/shards/{sid}/",
				"expected_id_count": len(ids),
				"expected_ids_sample": ids[:3],
			}
		)
	shards.append(
		{
			"shard_id": "SHARD-META",
			"subagent_type": "generalPurpose",
			"write_dir": "docs/audit/retrospective-2026-12/wp-05/shards/SHARD-META/",
			"expected_id_count": len(meta_ids),
			"expected_ids_sample": meta_ids[:5],
		}
	)

	input_digests = {
		"wp01_unique_paths": sha_path(WP01_UNIQUE_PATHS),
		"wp01_git_matrix": sha_path(
			os.path.join(REPO_ROOT, "docs/audit/retrospective-2026-12/wp-01/shards/GIT/shard-matrix.tsv")
		),
		"g01_producer": G01_PRODUCER,
		"g04_manifest_at_producer": blob_sha256(G04_PRODUCER, "docs/audit/retrospective-2026-12/wp-04/manifest.json"),
		"product_diff_command": f"git diff --name-status {PRODUCT_ORIGIN_SHA} {BASELINE_B}",
		"product_diff_line_count": len(product_lines),
	}

	derivation_cmds = [
		f"git -C {REPO_ROOT} diff --name-status {PRODUCT_ORIGIN_SHA} {BASELINE_B}",
		f"wc -l {WP01_UNIQUE_PATHS}",
		f"wc -l {WP01_GIT_MATRIX if False else os.path.join(REPO_ROOT, 'docs/audit/retrospective-2026-12/wp-01/shards/GIT/shard-matrix.tsv')}",
	]

	expected = {
		"version": "1.0.0",
		"frozen_at": utc_now(),
		"audit_wp": "REA-WP-05",
		"base_commit": WP05_BASE_COMMIT,
		"baseline_B": BASELINE_B,
		"baseline_tree": BASELINE_TREE,
		"product_origin_sha": PRODUCT_ORIGIN_SHA,
		"audited_product_tip": BASELINE_B,
		"cutoff_utc": CUTOFF_UTC,
		"denominator_families": families,
		"total_coverage_rows": len(all_ids),
		"families_detail": {
			"COMMIT": {"ids": commits, "source": "wp-01 GIT shard-matrix commit_id column"},
			"PATH": {"ids": path_ids, "path_by_id": path_by_id},
			"R2_WP_IMPL": {"ids": r2_impl_ids},
			"L5_WP_IMPL": {"ids": l5_impl_ids},
			"MERGE_PARENT_DIFF": {"ids": merge_ids},
			"PRODUCT_PATH": {"ids": product_ids, "lines": product_lines},
			"RENAMED": {"ids": rename_ids, "rows": renamed_rows},
			"REVERTED": {"ids": revert_ids, "rows": reverted_rows},
			"UNMERGED_CANDIDATE": {"ids": unmerged},
			"CUMULATIVE_EFFECT": {"ids": cumulative_ids, "paths": maps["cumulative_paths"]},
		},
		"shard_assignments": {s["shard_id"]: shard_commits[i][1] if s["shard_id"].startswith("SHARD-COMMIT") else ([] if s["shard_id"] == "SHARD-META" else []) for i, s in enumerate(shards)},
		"input_digests": input_digests,
		"derivation_commands": derivation_cmds,
		"g03_preservation": "210 UNVERIFIED rows preserved read-only; no reclassification",
		"g04_preservation": "658 VERIFIED / 1 UNVERIFIED (CROSS:G03-210-UNVERIFIED-PRESERVED)",
	}

	# Fix shard_assignments properly
	assign: dict[str, list[str]] = {}
	for sid, ids in shard_commits + shard_paths:
		assign[sid] = ids
	assign["SHARD-META"] = meta_ids
	expected["shard_assignments"] = assign

	json.dump(expected, open(os.path.join(reg_dir, "expected-ids.json"), "w"), indent=2)

	plan = {
		"audit_wp": "REA-WP-05",
		"plan_version": "1.0.0",
		"frozen_at": expected["frozen_at"],
		"base_commit": WP05_BASE_COMMIT,
		"baseline_B": BASELINE_B,
		"product_origin_sha": PRODUCT_ORIGIN_SHA,
		"audited_product_tip": BASELINE_B,
		"cutoff_utc": CUTOFF_UTC,
		"register_source": "registers/expected-ids.json",
		"denominator_families": families,
		"total_coverage_rows": len(all_ids),
		"issue_claim_discrepancies": [],
		"shards": shards,
		"checkpoint_plan": {
			"order": [
				"freeze shard-plan.json and expected-ids.json (this script)",
				"probe Task tool read-only",
				"run SHARD-COMMIT-A,B,C and SHARD-PATH-A,B concurrently via Task",
				"run SHARD-META",
				"merge_shards.py then validate_handoff.py + run_controls.py",
				"producer commit P; child commit Z with handoff-commit.json only",
			],
		},
		"reconciliation_procedure": {
			"merge_script": "docs/audit/retrospective-2026-12/wp-05/scripts/merge_shards.py",
			"validate_script": "docs/audit/retrospective-2026-12/wp-05/scripts/validate_handoff.py",
		},
		"input_digests_ref": "registers/expected-ids.json input_digests block",
	}
	json.dump(plan, open(os.path.join(WP05_ROOT, "shards", "shard-plan.json"), "w"), indent=2)
	print(f"frozen {len(all_ids)} rows across {len(families)} families")
	print("families:", families)
	return 0


if __name__ == "__main__":
	raise SystemExit(main())