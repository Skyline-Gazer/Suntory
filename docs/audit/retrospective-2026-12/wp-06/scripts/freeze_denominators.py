#!/usr/bin/env python3
"""Freeze WP-06 denominators and shard plan (R3/OD-10)."""
from __future__ import annotations

import json
import os
import sys
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(__file__))
from inventory import build_inventory  # noqa: E402
from wp06_config import (  # noqa: E402
	BASELINE_B,
	BASELINE_TREE,
	CUTOFF_UTC,
	PRODUCT_ORIGIN_SHA,
	WP06_BASE_COMMIT,
	WP06_ROOT,
)


def utc_now() -> str:
	return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def main() -> int:
	inv = build_inventory()
	families: dict[str, list[str]] = {
		"ARTIFACT": [a["stable_id"] for a in inv.artifacts],
		"TEST_CASE": [c.stable_id for c in inv.cases],
		"CI_STEP": [c["stable_id"] for c in inv.ci_steps],
		"GATE_SCRIPT": [g["stable_id"] for g in inv.gate_scripts],
		"MERGE_TREE": [m["stable_id"] for m in inv.merge_rows],
		"REQ_ASSERTION": [r["stable_id"] for r in inv.req_rows],
		"CONTROL": [c["stable_id"] for c in inv.controls],
	}
	denom = {k: len(v) for k, v in families.items()}
	all_ids: list[str] = []
	for fam in (
		"ARTIFACT",
		"TEST_CASE",
		"CI_STEP",
		"GATE_SCRIPT",
		"MERGE_TREE",
		"REQ_ASSERTION",
		"CONTROL",
	):
		all_ids.extend(families[fam])

	shard_assignments: dict[str, list[str]] = {s: [] for s in ("T1", "T2", "T3", "T4", "T5")}
	for a in inv.artifacts:
		shard_assignments[a["shard"]].append(a["stable_id"])
	for c in inv.cases:
		shard_assignments[c.shard].append(c.stable_id)
	for row in inv.ci_steps + inv.gate_scripts + inv.merge_rows:
		shard_assignments[row["shard"]].append(row["stable_id"])
	for row in inv.req_rows + inv.controls:
		shard_assignments[row["shard"]].append(row["stable_id"])

	for sid in shard_assignments:
		shard_assignments[sid] = sorted(set(shard_assignments[sid]))

	reg_dir = os.path.join(WP06_ROOT, "registers")
	os.makedirs(reg_dir, exist_ok=True)
	out = os.path.join(reg_dir, "expected-ids.json")
	prev_frozen_at = None
	if os.path.isfile(out):
		try:
			prev = json.load(open(out, encoding="utf-8"))
			if prev.get("total_coverage_rows") == len(all_ids):
				prev_frozen_at = prev.get("frozen_at")
		except (OSError, json.JSONDecodeError):
			pass
	payload = {
		"version": "1.0.0",
		"frozen_at": prev_frozen_at or utc_now(),
		"audit_wp": "REA-WP-06",
		"base_commit": WP06_BASE_COMMIT,
		"baseline_B": BASELINE_B,
		"baseline_tree": BASELINE_TREE,
		"product_origin_sha": PRODUCT_ORIGIN_SHA,
		"audited_product_tip": BASELINE_B,
		"cutoff_utc": CUTOFF_UTC,
		"denominator_families": denom,
		"total_coverage_rows": len(all_ids),
		"families_detail": {k: {"ids": families[k]} for k in families},
		"shard_assignments": shard_assignments,
		"shard_plan": {
			"T1": "Round 2 node test modules",
			"T2": "L5 WP01–06 package gate scripts",
			"T3": "L5 WP06+ Playwright and residual scripts",
			"T4": "CI wiring, package scripts, merge-tree",
			"T5": "Requirement→assertion and controls",
		},
	}
	json.dump(payload, open(out, "w"), indent=2)
	print(f"frozen {len(all_ids)} rows -> {out}")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())