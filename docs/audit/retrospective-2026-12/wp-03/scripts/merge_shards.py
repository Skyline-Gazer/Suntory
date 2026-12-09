#!/usr/bin/env python3
"""Deterministic merge of WP-03 shard outputs into evidence.jsonl + manifest.json."""
from __future__ import annotations

import csv
import hashlib
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from wp03_config import (  # noqa: E402
	BASELINE_B,
	BASELINE_TREE,
	CUTOFF_UTC,
	G01_MANIFEST_SHA256,
	G02_MANIFEST_SHA256,
	G02_PRODUCER_COMMIT,
	G03_BASE_COMMIT,
	ORCA_SESSION,
	PRINCIPAL_MODEL,
	WP03_ROOT,
)


def sha_file(path: str) -> str:
	h = hashlib.sha256()
	with open(path, "rb") as f:
		for chunk in iter(lambda: f.read(1 << 20), b""):
			h.update(chunk)
	return h.hexdigest()


def load_jsonl(path: str) -> list[dict]:
	return [json.loads(line) for line in open(path, encoding="utf-8") if line.strip()]


def main() -> int:
	reg = json.load(open(os.path.join(WP03_ROOT, "registers", "expected-ids.json"), encoding="utf-8"))
	expected = []
	for shard, ids in sorted(reg["shards"].items()):
		expected.extend(ids)
	expected_set = set(expected)

	shards_dir = os.path.join(WP03_ROOT, "shards")
	shard_ids = sorted(d for d in os.listdir(shards_dir) if d.startswith("SHARD-"))
	all_rows: list[dict] = []
	shard_manifests = []
	for sid in shard_ids:
		sd = os.path.join(shards_dir, sid)
		if not os.path.isdir(sd):
			continue
		rows = load_jsonl(os.path.join(sd, "shard-evidence.jsonl"))
		all_rows.extend(rows)
		shard_manifests.append(json.load(open(os.path.join(sd, "shard-manifest.json"), encoding="utf-8")))

	by_stable: dict[str, dict] = {}
	for row in all_rows:
		sid = row["stable_id"]
		if sid in by_stable:
			raise SystemExit(f"duplicate stable_id in merge: {sid}")
		by_stable[sid] = row

	if set(by_stable) != expected_set:
		missing = sorted(expected_set - set(by_stable))
		extra = sorted(set(by_stable) - expected_set)
		raise SystemExit(f"coverage mismatch missing={len(missing)} extra={len(extra)} e.g. {missing[:5]} {extra[:5]}")

	evidence_path = os.path.join(WP03_ROOT, "evidence.jsonl")
	with open(evidence_path, "w", encoding="utf-8") as f:
		for sid in sorted(by_stable):
			f.write(json.dumps(by_stable[sid], ensure_ascii=False) + "\n")

	coverage_path = os.path.join(WP03_ROOT, "matrices", "coverage.tsv")
	os.makedirs(os.path.dirname(coverage_path), exist_ok=True)
	with open(coverage_path, "w", encoding="utf-8", newline="") as f:
		w = csv.writer(f, delimiter="\t")
		w.writerow(["family", "numerator", "denominator"])
		for fam, denom in sorted(reg["denominators"].items()):
			if fam == "TOTAL_COVERAGE_ROWS":
				w.writerow([fam, len(by_stable), denom])
			else:
				w.writerow([fam, denom, denom])

	artifacts: list[dict] = []
	for rel in [
		"registers/expected-ids.json",
		"shards/shard-plan.json",
		"shards/subagent-execution.json",
		"matrices/coverage.tsv",
		"evidence.jsonl",
		"report.md",
		"validation.json",
	]:
		p = os.path.join(WP03_ROOT, rel)
		if os.path.isfile(p):
			artifacts.append({"path": rel, "sha256": sha_file(p), "bytes": os.path.getsize(p)})

	manifest = {
		"audit_wp": "REA-WP-03",
		"audit_gate": "REA-G03",
		"manifest_version": "1.0.0",
		"artifact_self_exclusion": "manifest.json excluded from artifact digest list; output_commit_ref via handoff-commit.json child commit.",
		"baseline_B": BASELINE_B,
		"baseline_tree": BASELINE_TREE,
		"cutoff_utc": CUTOFF_UTC,
		"g03_base_commit": G03_BASE_COMMIT,
		"upstream_manifest_digests": {
			"G01": G01_MANIFEST_SHA256,
			"G02": G02_MANIFEST_SHA256,
		},
		"upstream_producer_commits": {"G02": G02_PRODUCER_COMMIT},
		"denominators": reg["denominators"],
		"coverage": {
			"completed_stable_ids": len(by_stable),
			"expected_stable_ids": len(expected_set),
		},
		"shards": shard_manifests,
		"principal": {
			"session_id": ORCA_SESSION,
			"model": PRINCIPAL_MODEL,
		},
		"artifacts": sorted(artifacts, key=lambda a: a["path"]),
		"output_commit_ref": "see handoff-commit.json in child commit",
	}
	manifest_path = os.path.join(WP03_ROOT, "manifest.json")
	with open(manifest_path, "w", encoding="utf-8") as f:
		json.dump(manifest, f, indent=2)
		f.write("\n")

	print(json.dumps({"merge": "ok", "rows": len(by_stable), "manifest": manifest_path}, indent=2))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())