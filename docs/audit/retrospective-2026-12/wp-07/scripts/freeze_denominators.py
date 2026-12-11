#!/usr/bin/env python3
"""Install frozen WP-07 denominators (no denominator moves)."""
from __future__ import annotations

import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from inventory import build_inventory, build_register  # noqa: E402
from wp07_config import CONTROL_ANCHOR, FROZEN_REGISTER, WP07_ROOT


def write_control_anchor(p1: str) -> None:
	reg_dir = os.path.join(WP07_ROOT, "registers")
	json.dump({"producer_p1": p1}, open(CONTROL_ANCHOR, "w"), indent=2)
	for fname in ("frozen-expected-ids.json", "expected-ids.json"):
		path = os.path.join(reg_dir, fname)
		if os.path.isfile(path):
			reg = json.load(open(path, encoding="utf-8"))
			reg["control_anchor_commit"] = p1
			json.dump(reg, open(path, "w"), indent=2)


def main() -> int:
	reg_dir = os.path.join(WP07_ROOT, "registers")
	os.makedirs(reg_dir, exist_ok=True)
	out = os.path.join(reg_dir, "expected-ids.json")
	omit_controls = os.environ.get("WP07_OMIT_CONTROLS") == "1"
	rows, meta = build_inventory(include_controls=not omit_controls)
	reg = build_register(rows)

	if os.path.isfile(FROZEN_REGISTER):
		frozen = json.load(open(FROZEN_REGISTER, encoding="utf-8"))
		expect = json.loads(json.dumps(reg))
		frozen_cmp = json.loads(json.dumps(frozen))
		if (
			not omit_controls
			and frozen_cmp.get("denominator_families", {}).get("CONTROL", 0) == 0
			and expect.get("denominator_families", {}).get("CONTROL", 0) > 0
		):
			json.dump(reg, open(FROZEN_REGISTER, "w"), indent=2)
			frozen = reg
			frozen_cmp = json.loads(json.dumps(frozen))
		ctrl: set[str] = set()
		if omit_controls:
			ctrl = set(frozen.get("families_detail", {}).get("CONTROL", {}).get("ids", []))
			if expect["families_detail"].get("CONTROL", {}).get("ids"):
				raise SystemExit("omit_controls but inventory has CONTROL rows")
			frozen_cmp["shard_assignments"]["E4"] = [
				x for x in frozen_cmp["shard_assignments"]["E4"] if x not in ctrl
			]
			frozen_cmp["families_detail"]["CONTROL"] = {"count": 0, "ids": []}
			frozen_cmp["denominator_families"]["CONTROL"] = 0
			frozen_cmp["total_coverage_rows"] -= len(ctrl)
			expect["shard_assignments"]["E4"] = list(frozen_cmp["shard_assignments"]["E4"])
			expect["families_detail"]["CONTROL"] = {"count": 0, "ids": []}
			expect["denominator_families"]["CONTROL"] = 0
		for key in ("denominator_families", "total_coverage_rows", "shard_assignments"):
			if frozen_cmp.get(key) != expect.get(key):
				raise SystemExit(f"denominator drift field {key}")
		reg = expect
	else:
		json.dump(reg, open(FROZEN_REGISTER, "w"), indent=2)
		print(f"wrote initial frozen register {FROZEN_REGISTER}")
		frozen = reg

	json.dump(reg, open(out, "w"), indent=2)
	p1 = os.environ.get("WP07_DELIVERED_P1", "").strip()
	if p1 and len(p1) == 40:
		write_control_anchor(p1)
	print(json.dumps({"installed": len(rows), "meta": meta}))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())