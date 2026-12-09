#!/usr/bin/env python3
"""Merge shard evidence into wp-02/evidence.jsonl and build manifest.json."""
from __future__ import annotations

import csv
import hashlib
import json
import os
import sys
from collections import Counter

sys.path.insert(0, os.path.dirname(__file__))
from wp02_config import (
	BASELINE_B,
	CUTOFF_UTC,
	FEATURE_COUNT,
	FIREFLY_SHA,
	G01_MANIFEST_SHA256,
	G01_RECEIPT_SHA256,
	WP02_ROOT,
)

SESSION = "orca_session_id:e9866d8d-54d1-4aca-a927-f07567cd031a"


def sha_file(p: str) -> str:
	h = hashlib.sha256()
	with open(p, "rb") as f:
		for c in iter(lambda: f.read(1 << 20), b""):
			h.update(c)
	return h.hexdigest()


def load_jsonl(p: str) -> list[dict]:
	return [json.loads(l) for l in open(p, encoding="utf-8") if l.strip()]


def main() -> int:
	shards_root = os.path.join(WP02_ROOT, "shards")
	shard_ids = sorted(
		d for d in os.listdir(shards_root) if os.path.isdir(os.path.join(shards_root, d))
	)
	all_ev: list[dict] = []
	shard_manifests = []
	for sid in shard_ids:
		ev_path = os.path.join(shards_root, sid, "shard-evidence.jsonl")
		all_ev.extend(load_jsonl(ev_path))
		shard_manifests.append(json.load(open(os.path.join(shards_root, sid, "shard-manifest.json"), encoding="utf-8")))

	ids_seen = {r["requirement_id"] for r in all_ev if "requirement_id" in r}
	if len(ids_seen) != FEATURE_COUNT:
		raise SystemExit(f"evidence feature coverage {len(ids_seen)} != {FEATURE_COUNT}")

	ev_path = os.path.join(WP02_ROOT, "evidence.jsonl")
	with open(ev_path, "w", encoding="utf-8") as f:
		for row in sorted(all_ev, key=lambda r: r["evidence_id"]):
			f.write(json.dumps(row, ensure_ascii=False) + "\n")

	verdicts = Counter(r.get("verdict", "") for r in all_ev)
	coverage_path = os.path.join(WP02_ROOT, "matrices", "04-coverage.tsv")
	with open(coverage_path, "w", encoding="utf-8", newline="") as f:
		w = csv.writer(f, delimiter="\t")
		w.writerow(["metric", "value"])
		w.writerow(["feature_denominator", FEATURE_COUNT])
		w.writerow(["evidence_rows", len(all_ev)])
		w.writerow(["VERIFIED_STATIC", verdicts.get("VERIFIED_STATIC", 0)])
		w.writerow(["UNVERIFIED", verdicts.get("UNVERIFIED", 0)])

	artifacts = []
	for rel in [
		"plan.md",
		"matrices/01-feature-register.tsv",
		"matrices/02-baseline-anchors.tsv",
		"matrices/04-coverage.tsv",
		"evidence.jsonl",
		"runtime/build-log-summary.json",
		"runtime/runtime-facts.json",
		"delta-register.jsonl",
	]:
		p = os.path.join(WP02_ROOT, rel)
		if os.path.isfile(p):
			artifacts.append({"path": rel, "sha256": sha_file(p), "bytes": os.path.getsize(p)})

	for sid in shard_ids:
		for name in ("shard-matrix.tsv", "shard-evidence.jsonl", "shard-manifest.json"):
			rel = f"shards/{sid}/{name}"
			p = os.path.join(WP02_ROOT, rel)
			artifacts.append({"path": rel, "sha256": sha_file(p), "bytes": os.path.getsize(p)})

	manifest = {
		"audit_wp": "REA-WP-02",
		"audit_gate": "REA-G02",
		"contract": "https://github.com/Skyline-Gazer/Suntory/issues/115",
		"baseline_B": BASELINE_B,
		"cutoff_utc": CUTOFF_UTC,
		"original_firefly_sha": FIREFLY_SHA,
		"upstream_g01_manifest_sha256": G01_MANIFEST_SHA256,
		"upstream_g01_receipt_sha256": G01_RECEIPT_SHA256,
		"producer_session": SESSION,
		"shard_ids": shard_ids,
		"shard_manifests_digest": hashlib.sha256(
			json.dumps(shard_manifests, sort_keys=True).encode()
		).hexdigest(),
		"coverage": {
			"feature_denominator": FEATURE_COUNT,
			"features_dispositioned": len(ids_seen),
			"coverage_gaps": 0,
			"evidence_rows": len(all_ev),
			"verdict_counts": dict(verdicts),
		},
		"artifacts": sorted(artifacts, key=lambda x: x["path"]),
		"qa_receipt_path": "docs/audit/retrospective-2026-12/wp-02/qa-receipt.json",
		"open_blockers": [],
	}
	json.dump(manifest, open(os.path.join(WP02_ROOT, "manifest.json"), "w"), indent=2, sort_keys=True)
	print(json.dumps(manifest["coverage"], sort_keys=True))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())