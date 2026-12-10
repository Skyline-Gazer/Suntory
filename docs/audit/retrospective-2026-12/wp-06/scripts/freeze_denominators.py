#!/usr/bin/env python3
"""Install frozen WP-06 denominators (no denominator moves)."""
from __future__ import annotations

import hashlib
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from inventory import build_inventory  # noqa: E402
from wp06_config import WP06_ROOT

FROZEN_INSTALL = os.environ.get(
	"WP06_FROZEN_IDS", "/tmp/wp06-frozen-expected-ids.json"
)


def main() -> int:
	inv = build_inventory()
	reg_dir = os.path.join(WP06_ROOT, "registers")
	os.makedirs(reg_dir, exist_ok=True)
	out = os.path.join(reg_dir, "expected-ids.json")

	if not os.path.isfile(FROZEN_INSTALL):
		raise SystemExit(f"missing frozen register {FROZEN_INSTALL}")

	frozen = json.load(open(FROZEN_INSTALL, encoding="utf-8"))
	omit_controls = os.environ.get("WP06_OMIT_CONTROLS") == "1"
	if omit_controls:
		ctrl_ids = frozenset(frozen.get("families_detail", {}).get("CONTROL", {}).get("ids", []))
		frozen = json.loads(json.dumps(frozen))
		frozen["shard_assignments"]["T5"] = [
			sid for sid in frozen["shard_assignments"]["T5"] if sid not in ctrl_ids
		]
		if "CONTROL" in frozen.get("families_detail", {}):
			frozen["families_detail"]["CONTROL"]["ids"] = []
		frozen["denominator_families"]["CONTROL"] = 0
		frozen["total_coverage_rows"] = frozen["total_coverage_rows"] - len(ctrl_ids)

	counts = {
		"ARTIFACT": len(inv.artifacts),
		"TEST_CASE": len(inv.cases),
		"CI_STEP": len(inv.ci_steps),
		"GATE_SCRIPT": len(inv.gate_scripts),
		"MERGE_TREE": len(inv.merge_rows),
		"REQ_ASSERTION": len(inv.req_rows),
		"CONTROL": len(inv.controls),
	}
	expect_counts = dict(counts)
	if omit_controls:
		expect_counts["CONTROL"] = 0
	if frozen["denominator_families"] != expect_counts:
		raise SystemExit(f"denominator drift {frozen['denominator_families']} vs {expect_counts}")
	total = sum(counts.values())
	if omit_controls:
		total -= len(ctrl_ids)
	if frozen["total_coverage_rows"] != total:
		raise SystemExit(f"total drift {frozen['total_coverage_rows']} vs {total}")

	json.dump(frozen, open(out, "w"), indent=2)
	print(f"installed frozen {total} rows -> {out}")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())