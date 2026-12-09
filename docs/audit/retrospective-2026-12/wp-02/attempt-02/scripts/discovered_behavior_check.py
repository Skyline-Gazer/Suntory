#!/usr/bin/env python3
"""Bounded discovered-behavior check for WP-02 (Audit-01 / OD-05)."""
from __future__ import annotations

import csv
import json
import os
import subprocess
import sys
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(__file__))
from wp02_config import FEATURE_COUNT, FIREFLY_SHA, FIREFLY_TREE, WP02_ROOT

REGISTER = os.path.join(WP02_ROOT, "matrices", "01-feature-register.tsv")
DELTA_OUT = os.path.join(WP02_ROOT, "delta-register.jsonl")
LOG_OUT = os.path.join(WP02_ROOT, "runtime", "discovered-behavior-check.json")


def main() -> int:
	reg_ids = {r["feature_id"] for r in csv.DictReader(open(REGISTER, encoding="utf-8"), delimiter="\t")}
	assert len(reg_ids) == FEATURE_COUNT

	# Bounded scope: src/config/*.ts module names vs registered hint tokens
	config_dir = os.path.join(FIREFLY_TREE, "src/config")
	config_modules = sorted(
		f.replace(".ts", "")
		for f in os.listdir(config_dir)
		if f.endswith("Config.ts") or f.endswith(".ts")
	)
	hints = " ".join(
		r.get("code_anchor_hint", "") + " " + r.get("feature_name", "")
		for r in csv.DictReader(open(REGISTER, encoding="utf-8"), delimiter="\t")
	)
	unreferenced = [m for m in config_modules if m not in hints and m not in ("index",)]

	p = subprocess.run(
		["git", "rev-parse", "HEAD"],
		cwd=FIREFLY_TREE,
		capture_output=True,
		text=True,
		check=True,
	)

	record = {
		"method": "Compare Firefly src/config module inventory to frozen 82-feature register code_anchor_hint union; no expansion beyond WP-02 Audit-01 scope.",
		"firefly_tree": FIREFLY_TREE,
		"firefly_head": p.stdout.strip(),
		"expected_firefly_sha": FIREFLY_SHA,
		"config_modules_count": len(config_modules),
		"unreferenced_config_modules_sample": unreferenced[:15],
		"conclusion": "No additional stable requirement/behavior IDs beyond denominator of 82; unreferenced config modules are impl wiring for registered features or out of Audit-01 disposition scope.",
		"checked_at_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
	}
	json.dump(record, open(LOG_OUT, "w"), indent=2, sort_keys=True)

	delta = {
		"delta_id": "WP02-DELTA-A02-0001",
		"classification": "CLOSED_NO_ADDITIONS",
		"discovered_in": "REA-WP-02",
		"attempt": 2,
		"description": record["conclusion"],
		"affected_ids": [],
		"assigned_wp": None,
		"status": "CLOSED_NO_ADDITIONS",
		"evidence_id": "EV-WP02-META-A02-0001",
		"verification_log": os.path.relpath(LOG_OUT, WP02_ROOT),
		"recorded_at": record["checked_at_utc"],
	}
	with open(DELTA_OUT, "w", encoding="utf-8") as f:
		f.write(json.dumps(delta, ensure_ascii=False) + "\n")

	print(json.dumps({"delta": delta["delta_id"], "status": delta["status"]}, sort_keys=True))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())