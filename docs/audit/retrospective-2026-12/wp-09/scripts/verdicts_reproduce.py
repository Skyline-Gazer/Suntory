#!/usr/bin/env python3
"""Recompute verdicts from committed captures (R7 regen fixed point)."""
from __future__ import annotations

import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from motion_runtime import compare_verdict  # noqa: E402
from wp09_config import FROZEN_EXPECTED, WP09_ROOT  # noqa: E402

SPEC = json.load(open(FROZEN_EXPECTED))


def check_verdicts_reproduce(root: str) -> tuple[bool, str]:
	mismatch = []
	for ln in open(os.path.join(root, "evidence.jsonl"), encoding="utf-8"):
		if not ln.strip():
			continue
		row = json.loads(ln)
		sid = row["scenario_id"]
		scenario = SPEC["scenarios"][sid]
		cap_path = os.path.join(root, row.get("evidence_path", ""))
		if not os.path.isfile(cap_path):
			mismatch.append(f"{sid}: missing capture")
			continue
		cap = json.load(open(cap_path))
		verdict, obs = compare_verdict(
			sid, scenario, cap.get("baseline", {}), cap.get("candidate", cap)
		)
		if verdict != row["verdict"] or obs[:200] != row["observed"][:200]:
			mismatch.append(f"{sid}: {row['verdict']} vs {verdict}")
	if mismatch:
		return False, "; ".join(mismatch[:5])
	return True, f"reproduced {root}"


def main() -> int:
	ok, msg = check_verdicts_reproduce(WP09_ROOT)
	print(msg)
	return 0 if ok else 1


if __name__ == "__main__":
	raise SystemExit(main())