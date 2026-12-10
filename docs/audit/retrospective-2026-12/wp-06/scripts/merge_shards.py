#!/usr/bin/env python3
"""Merge WP-06 shards into handoff artifacts."""
from __future__ import annotations

import hashlib
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from git_evidence import write_tsv_lf  # noqa: E402
from wp06_config import (  # noqa: E402
	BASELINE_B,
	BASELINE_TREE,
	CUTOFF_UTC,
	G01_EVIDENCE_SHA256,
	G01_MANIFEST_SHA256,
	G02_EVIDENCE_SHA256,
	G02_MANIFEST_SHA256,
	G03_EVIDENCE_SHA256,
	G03_MANIFEST_SHA256,
	G04_EVIDENCE_SHA256,
	G04_MANIFEST_SHA256,
	G05_EVIDENCE_SHA256,
	G05_MANIFEST_SHA256,
	ORCA_SESSION,
	PRINCIPAL_MODEL,
	PRODUCT_ORIGIN_SHA,
	WP06_BASE_COMMIT,
	WP06_ROOT,
)

MANIFEST_EXCLUSIONS = {
	"manifest.json",
	"handoff-commit.json",
	"qa-receipt.json",
	"validation.json",
	"validation/controls-results.json",
	"validation/tdd-transcript.txt",
}


def load_jsonl(path: str) -> list[dict]:
	return [json.loads(line) for line in open(path, encoding="utf-8") if line.strip()]


def sha_lf(path: str) -> str:
	data = open(path, "rb").read().replace(b"\r\n", b"\n").replace(b"\r", b"\n")
	return hashlib.sha256(data).hexdigest()


def main() -> int:
	reg = json.load(open(os.path.join(WP06_ROOT, "registers", "expected-ids.json"), encoding="utf-8"))
	expected = set()
	for fam in reg["families_detail"].values():
		expected.update(fam["ids"])

	all_ev: list[dict] = []
	all_matrix: list[list[str]] = []
	findings = []
	merge_receipts = []
	dispositions: dict[str, int] = {}

	for shard_id, ids in sorted(reg["shard_assignments"].items()):
		sdir = os.path.join(WP06_ROOT, "shards", shard_id)
		ev = load_jsonl(os.path.join(sdir, "shard-evidence.jsonl"))
		all_ev.extend(ev)
		for line in open(os.path.join(sdir, "shard-matrix.tsv"), encoding="utf-8"):
			if line.startswith("stable_id"):
				continue
			all_matrix.append(line.rstrip("\n").split("\t"))
		got = {e["stable_id"] for e in ev}
		if got != set(ids):
			raise SystemExit(f"shard {shard_id} missing {len(set(ids) - got)} ids")
		merge_receipts.append(
			{
				"shard_id": shard_id,
				"row_count": len(ev),
				"digest": sha_lf(os.path.join(sdir, "shard-evidence.jsonl")),
			}
		)
		for e in ev:
			d = e.get("disposition") or e.get("verdict", "")
			dispositions[d] = dispositions.get(d, 0) + 1
			if e.get("finding_id"):
				findings.append(
					{
						"finding_id": e["finding_id"],
						"stable_id": e["stable_id"],
						"disposition": e.get("disposition", ""),
					}
				)

	if {e["stable_id"] for e in all_ev} != expected:
		raise SystemExit("coverage mismatch after merge")

	ev_path = os.path.join(WP06_ROOT, "evidence.jsonl")
	with open(ev_path, "w", encoding="utf-8") as f:
		for e in sorted(all_ev, key=lambda x: x["stable_id"]):
			f.write(json.dumps(e, ensure_ascii=False) + "\n")

	write_tsv_lf(
		os.path.join(WP06_ROOT, "matrices", "test-surface-matrix.tsv"),
		["stable_id", "disposition", "invocation_path", "verdict", "evidence_id"],
		sorted(all_matrix, key=lambda r: r[0]),
	)

	os.makedirs(os.path.join(WP06_ROOT, "registers"), exist_ok=True)
	with open(os.path.join(WP06_ROOT, "registers", "dispositions.jsonl"), "w", encoding="utf-8") as f:
		for k in sorted(dispositions):
			f.write(json.dumps({"disposition": k, "count": dispositions[k]}) + "\n")

	artifacts: list[dict] = []
	for dirpath, _, names in os.walk(WP06_ROOT):
		if "/__pycache__" in dirpath:
			continue
		for name in names:
			if name.endswith(".pyc"):
				continue
			rel = os.path.relpath(os.path.join(dirpath, name), WP06_ROOT).replace("\\", "/")
			if rel in MANIFEST_EXCLUSIONS:
				continue
			full = os.path.join(dirpath, name)
			artifacts.append({"path": rel, "bytes": os.path.getsize(full), "sha256": sha_lf(full)})
	artifacts.sort(key=lambda a: a["path"])

	manifest = {
		"audit_wp": "REA-WP-06",
		"audit_gate": "REA-G06",
		"version": "1.0.0",
		"baseline_B": BASELINE_B,
		"baseline_tree": BASELINE_TREE,
		"product_origin_sha": PRODUCT_ORIGIN_SHA,
		"audited_product_tip": BASELINE_B,
		"cutoff_utc": CUTOFF_UTC,
		"base_commit": WP06_BASE_COMMIT,
		"upstream_manifest_digests": {
			"G01": G01_MANIFEST_SHA256,
			"G02": G02_MANIFEST_SHA256,
			"G03": G03_MANIFEST_SHA256,
			"G04": G04_MANIFEST_SHA256,
			"G05": G05_MANIFEST_SHA256,
		},
		"upstream_evidence_digests": {
			"G01": G01_EVIDENCE_SHA256,
			"G02": G02_EVIDENCE_SHA256,
			"G03": G03_EVIDENCE_SHA256,
			"G04": G04_EVIDENCE_SHA256,
			"G05": G05_EVIDENCE_SHA256,
		},
		"coverage": reg["denominator_families"],
		"coverage_total": reg["total_coverage_rows"],
		"disposition_counts": dispositions,
		"artifacts": artifacts,
		"shard_merge_receipts": merge_receipts,
		"principal_session": ORCA_SESSION,
		"principal_model": PRINCIPAL_MODEL,
		"output_commit_ref": "handoff-commit.json",
	}
	json.dump(manifest, open(os.path.join(WP06_ROOT, "manifest.json"), "w"), indent=2)
	print(f"merged {len(all_ev)} evidence rows")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())