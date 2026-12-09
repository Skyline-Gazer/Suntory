#!/usr/bin/env python3
"""Validate REA-WP-02 handoff integrity."""
from __future__ import annotations

import csv
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from wp02_config import FEATURE_COUNT, WP02_ROOT

RESULT = {"checks": [], "failures": []}


def fail(name: str, msg: str) -> None:
	RESULT["failures"].append({"check": name, "message": msg})
	RESULT["checks"].append({"check": name, "ok": False, "message": msg})


def ok(name: str, msg: str = "") -> None:
	RESULT["checks"].append({"check": name, "ok": True, "message": msg})


def main() -> int:
	required = [
		"manifest.json",
		"evidence.jsonl",
		"report.md",
		"matrices/01-feature-register.tsv",
		"matrices/02-baseline-anchors.tsv",
		"delta-register.jsonl",
	]
	for rel in required:
		(ok if os.path.isfile(os.path.join(WP02_ROOT, rel)) else fail)("artifact_" + rel.replace("/", "_"), rel)

	if RESULT["failures"]:
		RESULT["ok"] = False
		json.dump(RESULT, open(os.path.join(WP02_ROOT, "validation.json"), "w"), indent=2, sort_keys=True)
		return 1

	ev = [json.loads(l) for l in open(os.path.join(WP02_ROOT, "evidence.jsonl"), encoding="utf-8") if l.strip()]
	ids = {r.get("requirement_id") for r in ev}
	(ok if len(ids) == FEATURE_COUNT else fail)("feature_coverage", f"{len(ids)} vs {FEATURE_COUNT}")
	eids = [r["evidence_id"] for r in ev]
	(ok if len(eids) == len(set(eids)) else fail)("evidence_id_unique", f"dup={len(eids)-len(set(eids))}")

	reg_ids = {r["feature_id"] for r in csv.DictReader(open(os.path.join(WP02_ROOT, "matrices/01-feature-register.tsv"), encoding="utf-8"), delimiter="\t")}
	if ids == reg_ids:
		ok("register_alignment")
	else:
		fail("register_alignment", f"symdiff={ids.symmetric_difference(reg_ids)}")

	for row in ev:
		for field in ("evidence_id", "audit_wp", "audit_gate", "commit_sha", "verdict", "verification_type"):
			if field not in row or row[field] in ("", None):
				fail("od04_schema", f"missing {field} in {row.get('evidence_id')}")
				break

	RESULT["ok"] = len(RESULT["failures"]) == 0
	json.dump(RESULT, open(os.path.join(WP02_ROOT, "validation.json"), "w"), indent=2, sort_keys=True)
	print(json.dumps({"ok": RESULT["ok"], "failures": len(RESULT["failures"])}, sort_keys=True))
	return 0 if RESULT["ok"] else 1


if __name__ == "__main__":
	raise SystemExit(main())