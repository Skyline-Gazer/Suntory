#!/usr/bin/env python3
"""Deterministic merge of WP-04 shard outputs."""
from __future__ import annotations

import csv
import hashlib
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from wp04_config import (  # noqa: E402
	BASELINE_B,
	BASELINE_TREE,
	CUTOFF_UTC,
	G01_EVIDENCE_SHA256,
	G01_MANIFEST_SHA256,
	G02_EVIDENCE_SHA256,
	G02_MANIFEST_SHA256,
	G03_EVIDENCE_SHA256,
	G03_MANIFEST_SHA256,
	G03_PRODUCER,
	ORCA_SESSION,
	PRINCIPAL_MODEL,
	WP04_BASE_COMMIT,
	WP04_ROOT,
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
	reg = json.load(open(os.path.join(WP04_ROOT, "registers", "expected-ids.json"), encoding="utf-8"))
	expected_set = set()
	for ids in reg["shards"].values():
		expected_set.update(ids)

	shards_dir = os.path.join(WP04_ROOT, "shards")
	shard_dirs = sorted(d for d in os.listdir(shards_dir) if d.startswith("SHARD-"))
	all_rows: list[dict] = []
	shard_manifests = []
	for sid in shard_dirs:
		sd = os.path.join(shards_dir, sid)
		if not os.path.isdir(sd):
			continue
		ev = os.path.join(sd, "shard-evidence.jsonl")
		if not os.path.isfile(ev):
			raise SystemExit(f"missing shard output: {ev}")
		rows = load_jsonl(ev)
		all_rows.extend(rows)
		shard_manifests.append(json.load(open(os.path.join(sd, "shard-manifest.json"), encoding="utf-8")))

	by_stable: dict[str, dict] = {}
	for row in all_rows:
		sid = row["stable_id"]
		if sid in by_stable:
			raise SystemExit(f"duplicate stable_id: {sid}")
		by_stable[sid] = row

	if set(by_stable) != expected_set:
		missing = sorted(expected_set - set(by_stable))[:5]
		extra = sorted(set(by_stable) - expected_set)[:5]
		raise SystemExit(f"coverage mismatch missing={len(expected_set-set(by_stable))} extra={len(set(by_stable)-expected_set)} e.g. {missing} {extra}")

	evidence_path = os.path.join(WP04_ROOT, "evidence.jsonl")
	with open(evidence_path, "w", encoding="utf-8") as f:
		for sid in sorted(by_stable):
			f.write(json.dumps(by_stable[sid], ensure_ascii=False) + "\n")

	# merged matrices
	mat_dir = os.path.join(WP04_ROOT, "matrices")
	os.makedirs(mat_dir, exist_ok=True)
	matrix_path = os.path.join(mat_dir, "requirement-wp-gate-matrix.tsv")
	with open(matrix_path, "w", encoding="utf-8", newline="") as f:
		w = csv.writer(f, delimiter="\t")
		w.writerow(
			[
				"stable_id",
				"research_od_ref",
				"spec_plan_ref",
				"wp_gate_id",
				"forward_mapping",
				"backward_mapping",
				"finding_id",
				"verdict",
				"source_ref",
			]
		)
		for sid in sorted(by_stable):
			r = by_stable[sid]
			w.writerow(
				[
					sid,
					"ISSUE-115-REA-R4",
					r.get("evidence_path", ""),
					sid,
					r.get("forward_mapping", ""),
					r.get("backward_mapping", ""),
					r.get("finding_id", ""),
					r.get("verification_status", ""),
					r.get("source_ref", ""),
				]
			)

	edge_path = os.path.join(mat_dir, "dag-edges.tsv")
	with open(edge_path, "w", encoding="utf-8", newline="") as f:
		w = csv.writer(f, delimiter="\t")
		w.writerow(["stable_id", "verdict", "finding_id"])
		for sid in sorted(by_stable):
			if sid.startswith("EDGE:") or sid.startswith("GATE:"):
				r = by_stable[sid]
				w.writerow([sid, r["verification_status"], r.get("finding_id", "")])

	coverage_path = os.path.join(mat_dir, "coverage.tsv")
	with open(coverage_path, "w", encoding="utf-8", newline="") as f:
		w = csv.writer(f, delimiter="\t")
		w.writerow(["family", "numerator", "denominator"])
		for fam, denom in sorted(reg["denominators"].items()):
			if fam == "TOTAL_COVERAGE_ROWS":
				w.writerow([fam, len(by_stable), denom])
			elif fam == "ROUND2_WP":
				n = sum(1 for s in by_stable if s.startswith("R2-WP:") and "-CF:" not in s)
				w.writerow([fam, n, denom])
			elif fam == "EXTERNAL_GATE":
				n = sum(1 for s in by_stable if s.startswith("GATE:"))
				w.writerow([fam, n, denom])
			elif fam == "DAG_EDGE":
				n = sum(1 for s in by_stable if s.startswith("EDGE:"))
				w.writerow([fam, n, denom])
			elif fam == "L5_UNIT":
				n = sum(1 for s in by_stable if s.startswith("L5-WP:") and "-CF:" not in s)
				w.writerow([fam, n, denom])
			else:
				w.writerow([fam, denom, denom])

	# findings register
	findings: dict[str, list[str]] = {}
	for r in by_stable.values():
		fid = r.get("finding_id") or ""
		if fid:
			findings.setdefault(fid, []).append(r["stable_id"])
	reg_dir = os.path.join(WP04_ROOT, "registers")
	with open(os.path.join(reg_dir, "findings-register.jsonl"), "w", encoding="utf-8") as f:
		for fid in sorted(findings):
			f.write(
				json.dumps(
					{
						"finding_id": fid,
						"stable_ids": sorted(findings[fid]),
						"count": len(findings[fid]),
					},
					ensure_ascii=False,
				)
				+ "\n"
			)

	unverified = sum(1 for r in by_stable.values() if r["verification_status"] == "UNVERIFIED")
	artifacts: list[dict] = []
	for rel in sorted(
		[
			"registers/expected-ids.json",
			"registers/findings-register.jsonl",
			"shards/shard-plan.json",
			"shards/subagent-execution.json",
			"matrices/coverage.tsv",
			"matrices/requirement-wp-gate-matrix.tsv",
			"matrices/dag-edges.tsv",
			"evidence.jsonl",
			"runtime-facts.json",
			"report.md",
			"validation.json",
		]
	):
		p = os.path.join(WP04_ROOT, rel)
		if os.path.isfile(p):
			artifacts.append({"path": rel, "sha256": sha_file(p), "bytes": os.path.getsize(p)})

	manifest = {
		"audit_wp": "REA-WP-04",
		"audit_gate": "REA-G04",
		"manifest_version": "1.0.0",
		"artifact_self_exclusion": "manifest.json excluded; handoff-commit.json names producer digests.",
		"baseline_B": BASELINE_B,
		"baseline_tree": BASELINE_TREE,
		"cutoff_utc": CUTOFF_UTC,
		"wp04_base_commit": WP04_BASE_COMMIT,
		"upstream_manifest_digests": {
			"G01": G01_MANIFEST_SHA256,
			"G02": G02_MANIFEST_SHA256,
			"G03": G03_MANIFEST_SHA256,
		},
		"upstream_evidence_digests": {
			"G01": G01_EVIDENCE_SHA256,
			"G02": G02_EVIDENCE_SHA256,
			"G03": G03_EVIDENCE_SHA256,
		},
		"g03_upstream_preservation": {
			"note": "WP-04 does not reclassify G03 93 VERIFIED / 210 UNVERIFIED / 0 CONTRADICTED",
			"g03_producer_commit": G03_PRODUCER,
		},
		"denominators": reg["denominators"],
		"issue_claim_vs_parsed": reg.get("issue_claim_vs_parsed", {}),
		"coverage": {
			"completed_stable_ids": len(by_stable),
			"expected_stable_ids": len(expected_set),
			"unverified_rows": unverified,
		},
		"shards": shard_manifests,
		"principal": {"session_id": ORCA_SESSION, "model": PRINCIPAL_MODEL},
		"artifacts": artifacts,
		"output_commit_ref": "see handoff-commit.json in child commit",
	}
	with open(os.path.join(WP04_ROOT, "manifest.json"), "w", encoding="utf-8") as f:
		json.dump(manifest, f, indent=2)
		f.write("\n")

	print(json.dumps({"merge": "ok", "rows": len(by_stable), "unverified": unverified}, indent=2))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())