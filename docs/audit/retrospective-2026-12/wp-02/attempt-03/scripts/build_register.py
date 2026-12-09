#!/usr/bin/env python3
"""Build matrices/01-feature-register.tsv from frozen trim matrix."""
from __future__ import annotations

import csv
import hashlib
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from wp02_config import FEATURE_COUNT, MATRIX_BLOB_SHA256, WP02_ROOT

MATRIX = os.path.join(WP02_ROOT, "raw", "final-feature-decision-matrix.tsv")
OUT = os.path.join(WP02_ROOT, "matrices", "01-feature-register.tsv")
VAL = os.path.join(WP02_ROOT, "matrices", "01-feature-register.validation.json")


def sha_file(p: str) -> str:
	h = hashlib.sha256()
	with open(p, "rb") as f:
		for chunk in iter(lambda: f.read(1 << 20), b""):
			h.update(chunk)
	return h.hexdigest()


def main() -> int:
	os.makedirs(os.path.dirname(OUT), exist_ok=True)
	rows = list(csv.DictReader(open(MATRIX, encoding="utf-8"), delimiter="\t"))
	seen: set[str] = set()
	out_rows = []
	for r in rows:
		fid = r["feature_id"].strip()
		if fid in seen:
			raise SystemExit(f"duplicate feature_id {fid}")
		seen.add(fid)
		group = r["group"]
		prefix = group.split()[0] if group else ""
		out_rows.append(
			{
				"feature_id": fid,
				"group_code": prefix,
				"feature_name": r["feature"],
				"owner_decision": r["owner_decision"],
				"trim_recommendation": r["recommendation"],
				"implementation_state": r["implementation_state"],
				"code_anchor_hint": r["code_config_deps_assets_routes"],
				"matrix_blob_sha256": MATRIX_BLOB_SHA256,
			}
		)
	if len(out_rows) != FEATURE_COUNT:
		raise SystemExit(f"expected {FEATURE_COUNT} features, got {len(out_rows)}")
	expected_ids = {f"F-{i:02d}" for i in range(1, 83)}
	if seen != expected_ids:
		missing = sorted(expected_ids - seen)
		extra = sorted(seen - expected_ids)
		raise SystemExit(f"ID set mismatch missing={missing} extra={extra}")

	fields = list(out_rows[0].keys())
	with open(OUT, "w", encoding="utf-8", newline="") as f:
		w = csv.DictWriter(f, fieldnames=fields, delimiter="\t")
		w.writeheader()
		w.writerows(sorted(out_rows, key=lambda x: x["feature_id"]))

	val = {
		"feature_count": len(out_rows),
		"matrix_source": MATRIX,
		"output_sha256": sha_file(OUT),
		"ok": True,
	}
	json.dump(val, open(VAL, "w"), indent=2, sort_keys=True)
	print(json.dumps(val, sort_keys=True))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())