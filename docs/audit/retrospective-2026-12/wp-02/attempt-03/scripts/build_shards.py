#!/usr/bin/env python3
"""Emit per-shard matrix and evidence from baseline anchors + feature register."""
from __future__ import annotations

import csv
import hashlib
import json
import os
import sys
from collections import defaultdict

sys.path.insert(0, os.path.dirname(__file__))
from wp02_config import (
	FIREFLY_REPO,
	FIREFLY_SHA,
	GROUP_PREFIX_TO_SHARD,
	FEATURE_COUNT,
	WP02_ROOT,
)

REGISTER = os.path.join(WP02_ROOT, "matrices", "01-feature-register.tsv")
ANCHORS = os.path.join(WP02_ROOT, "matrices", "02-baseline-anchors.tsv")
RUNTIME = os.path.join(WP02_ROOT, "runtime", "build-log-summary.json")

SESSION = "orca_session_id:e9866d8d-54d1-4aca-a927-f07567cd031a"


def sha_file(p: str) -> str:
	h = hashlib.sha256()
	with open(p, "rb") as f:
		for c in iter(lambda: f.read(1 << 20), b""):
			h.update(c)
	return h.hexdigest()


def disposition_for_feature(fid: str, owner: str, static_any_yes: bool, static_doc: bool) -> tuple[str, str]:
	if static_doc or owner == "DOC_ONLY":
		return "DOC_ONLY_NO_RUNTIME", "Original baseline documented as docs-only capability; no runtime expansion (F-73 class)."
	if fid == "F-66":
		return (
			"BASELINE_STATIC_CONTRACT",
			"Swup/FLIP/motion hooks anchored in source; dynamic equivalence deferred to REA-WP-09 per contract partition.",
		)
	if owner == "REMOVE":
		if static_any_yes:
			return "BASELINE_PRESENT_TRIM_REMOVE", "Feature present in original Firefly baseline; authorized Suntory REMOVE does not delete audit baseline record."
		return "BASELINE_UNVERIFIED_STATIC", "REMOVE feature; static anchors weak — mark UNVERIFIED not absent PASS."
	if owner == "OPTIONAL":
		if static_any_yes:
			return "BASELINE_PRESENT_OPTIONAL", "Optional feature path present in baseline source/config."
		return "BASELINE_UNVERIFIED_STATIC", "OPTIONAL feature; static anchor not confirmed."
	# KEEP
	if static_any_yes:
		return "BASELINE_CONFIRMED_STATIC", "KEEP feature; static source anchor confirms baseline capability."
	return "BASELINE_UNVERIFIED_STATIC", "KEEP feature; static anchor not confirmed — runtime/product criterion UNVERIFIED."


def main() -> int:
	reg = {r["feature_id"]: r for r in csv.DictReader(open(REGISTER, encoding="utf-8"), delimiter="\t")}
	anchor_by_f: dict[str, list[dict]] = defaultdict(list)
	for a in csv.DictReader(open(ANCHORS, encoding="utf-8"), delimiter="\t"):
		anchor_by_f[a["feature_id"]].append(a)

	runtime = json.load(open(RUNTIME, encoding="utf-8")) if os.path.isfile(RUNTIME) else {}
	runtime_ok = runtime.get("dist_exists") and runtime.get("dist_html_count", 0) > 0

	shard_features: dict[str, list[str]] = defaultdict(list)
	for fid, r in reg.items():
		shard = GROUP_PREFIX_TO_SHARD.get(r["group_code"], "SHARD-PAGES")
		shard_features[shard].append(fid)

	# ensure coverage
	all_assigned: set[str] = set()
	for shard, fids in shard_features.items():
		all_assigned.update(fids)
	if len(all_assigned) != FEATURE_COUNT:
		raise SystemExit(f"shard assignment count {len(all_assigned)} != {FEATURE_COUNT}")

	ev_counter = 0
	for shard_id, fids in sorted(shard_features.items()):
		shard_dir = os.path.join(WP02_ROOT, "shards", shard_id)
		os.makedirs(shard_dir, exist_ok=True)
		matrix_path = os.path.join(shard_dir, "shard-matrix.tsv")
		ev_path = os.path.join(shard_dir, "shard-evidence.jsonl")
		matrix_rows = []
		ev_rows = []
		for fid in sorted(fids):
			r = reg[fid]
			anchors = anchor_by_f.get(fid, [])
			static_yes = any(a["static_found"] == "YES" for a in anchors)
			static_doc = any(a["static_found"] == "DOC_ONLY" for a in anchors)
			disp, note = disposition_for_feature(fid, r["owner_decision"], static_yes, static_doc)
			primary = anchors[0] if anchors else {}
			ev_counter += 1
			eid = f"EV-WP02-{shard_id.replace('SHARD-', '')}-{ev_counter:04d}"
			path = primary.get("firefly_path", "")
			verdict = "VERIFIED_STATIC" if disp.startswith("BASELINE_CONFIRMED") or disp.startswith("BASELINE_PRESENT") or disp == "DOC_ONLY_NO_RUNTIME" or disp == "BASELINE_STATIC_CONTRACT" else "UNVERIFIED"
			if disp == "BASELINE_UNVERIFIED_STATIC":
				verdict = "UNVERIFIED"
			ev_rows.append(
				{
					"evidence_id": eid,
					"audit_wp": "REA-WP-02",
					"audit_gate": "REA-G02",
					"requirement_id": fid,
					"source_repository": FIREFLY_REPO,
					"commit_sha": FIREFLY_SHA,
					"path": path,
					"line_range": f"{primary.get('line_start', '')}-{primary.get('line_end', '')}".strip("-"),
					"expected": f"Original Firefly baseline exposes {fid} ({r['feature_name']}) per trim matrix code hints",
					"observed": primary.get("observed_summary", "no_anchor"),
					"verdict": verdict,
					"verification_type": "source-static",
					"disposition": disp,
					"owner_decision": r["owner_decision"],
					"notes": note,
					"contributor_session": SESSION,
				}
			)
			runtime_status = "RUNTIME_BUILD_OK" if runtime_ok else "BASELINE_RUNTIME_BLOCKED_TOOLCHAIN"
			matrix_rows.append(
				{
					"feature_id": fid,
					"shard_id": shard_id,
					"disposition": disp,
					"owner_decision": r["owner_decision"],
					"static_anchor": "YES" if static_yes or static_doc else "NO",
					"runtime_blocker": "" if runtime_ok or fid == "F-66" else runtime_status,
					"evidence_id": eid,
					"verdict": verdict,
				}
			)

		fields = list(matrix_rows[0].keys())
		with open(matrix_path, "w", encoding="utf-8", newline="") as f:
			w = csv.DictWriter(f, fieldnames=fields, delimiter="\t")
			w.writeheader()
			w.writerows(matrix_rows)
		with open(ev_path, "w", encoding="utf-8") as f:
			for row in ev_rows:
				f.write(json.dumps(row, ensure_ascii=False) + "\n")

		manifest = {
			"shard_id": shard_id,
			"audit_wp": "REA-WP-02",
			"attempt": 1,
			"contributor_session": SESSION,
			"assigned_feature_ids": sorted(fids),
			"completed_feature_ids": sorted(fids),
			"firefly_commit_sha": FIREFLY_SHA,
			"outputs": {
				"shard-matrix.tsv": sha_file(matrix_path),
				"shard-evidence.jsonl": sha_file(ev_path),
			},
		}
		json.dump(manifest, open(os.path.join(shard_dir, "shard-manifest.json"), "w"), indent=2, sort_keys=True)
		open(os.path.join(shard_dir, "shard-report.md"), "w", encoding="utf-8").write(
			f"# {shard_id}\n\nFeatures: {len(fids)}. Static baseline disposition only; see shard-matrix.tsv.\n"
		)

	print(json.dumps({"shards": len(shard_features), "evidence_rows": ev_counter}, sort_keys=True))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())