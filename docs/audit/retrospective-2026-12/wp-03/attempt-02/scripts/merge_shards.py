#!/usr/bin/env python3
"""Merge attempt-02 shards; full artifact inventory; status counts and open findings."""
from __future__ import annotations

import csv
import hashlib
import json
import os
import sys
from collections import Counter

sys.path.insert(0, os.path.dirname(__file__))
from attempt02_config import (  # noqa: E402
	ATTEMPT,
	ATTEMPT02_ROOT,
	BASELINE_B,
	BASELINE_TREE,
	CUTOFF_UTC,
	G01_MANIFEST_SHA256,
	G02_MANIFEST_SHA256,
	G02_PRODUCER_COMMIT,
	G03_BASE_COMMIT,
	ATTEMPT01_PRODUCER,
	ORCA_SESSION,
	PRINCIPAL_MODEL,
	GIT_PREFIX,
)


def sha_file(path: str) -> str:
	"""SHA-256 over normalized bytes (LF line endings) to match git blob at commit."""
	data = open(path, "rb").read().replace(b"\r\n", b"\n")
	return hashlib.sha256(data).hexdigest()


EXCLUDE_ARTIFACTS = frozenset(
	{"manifest.json", "handoff-commit.json", "validation.json", "qa-receipt.json"},
)


def rel_artifacts(root: str) -> list[str]:
	out: list[str] = []
	for dirpath, _dirs, files in os.walk(root):
		if "__pycache__" in dirpath.split(os.sep):
			continue
		for name in files:
			if name in EXCLUDE_ARTIFACTS:
				continue
			full = os.path.join(dirpath, name)
			rel = os.path.relpath(full, root).replace("\\", "/")
			out.append(rel)
	return sorted(out)


def main() -> int:
	reg = json.load(open(os.path.join(ATTEMPT02_ROOT, "registers", "expected-ids.json"), encoding="utf-8"))
	expected = set()
	for ids in reg["shards"].values():
		expected.update(ids)

	shards_dir = os.path.join(ATTEMPT02_ROOT, "shards")
	all_rows: list[dict] = []
	shard_manifests = []
	for sid in sorted(d for d in os.listdir(shards_dir) if d.startswith("SHARD-")):
		sd = os.path.join(shards_dir, sid)
		if not os.path.isdir(sd):
			continue
		ev = [json.loads(l) for l in open(os.path.join(sd, "shard-evidence.jsonl"), encoding="utf-8") if l.strip()]
		all_rows.extend(ev)
		shard_manifests.append(json.load(open(os.path.join(sd, "shard-manifest.json"), encoding="utf-8")))

	by_stable = {}
	for row in all_rows:
		if row["stable_id"] in by_stable:
			raise SystemExit(f"duplicate {row['stable_id']}")
		by_stable[row["stable_id"]] = row
	if set(by_stable) != expected:
		raise SystemExit("coverage set mismatch")

	ev_path = os.path.join(ATTEMPT02_ROOT, "evidence.jsonl")
	with open(ev_path, "w", encoding="utf-8") as f:
		for sid in sorted(by_stable):
			f.write(json.dumps(by_stable[sid], ensure_ascii=False) + "\n")

	vcounts = Counter(r["verification_status"] for r in all_rows)
	dcounts = Counter(r["disposition"] for r in all_rows)
	open_findings = [
		{"stable_id": r["stable_id"], "disposition": r["disposition"], "verification_status": r["verification_status"]}
		for r in all_rows
		if r["disposition"] != "NO_FINDING" or r["verification_status"] in ("UNVERIFIED", "UNSUPPORTED", "CONTRADICTED")
	]

	status_path = os.path.join(ATTEMPT02_ROOT, "matrices", "verification-status.tsv")
	os.makedirs(os.path.dirname(status_path), exist_ok=True)
	with open(status_path, "w", encoding="utf-8", newline="") as f:
		w = csv.writer(f, delimiter="\t")
		w.writerow(["stable_id", "verification_status", "disposition"])
		for sid in sorted(by_stable):
			r = by_stable[sid]
			w.writerow([sid, r["verification_status"], r["disposition"]])

	coverage_path = os.path.join(ATTEMPT02_ROOT, "matrices", "coverage.tsv")
	with open(coverage_path, "w", encoding="utf-8", newline="") as f:
		w = csv.writer(f, delimiter="\t")
		w.writerow(["metric", "value"])
		w.writerow(["total_rows", len(by_stable)])
		for k, v in sorted(vcounts.items()):
			w.writerow([f"verification_{k}", v])
		for k, v in sorted(dcounts.items()):
			w.writerow([f"disposition_{k}", v])

	artifacts = []
	for rel in rel_artifacts(ATTEMPT02_ROOT):
		p = os.path.join(ATTEMPT02_ROOT, rel)
		artifacts.append({"path": rel, "bytes": os.path.getsize(p), "sha256": sha_file(p)})

	manifest = {
		"audit_wp": "REA-WP-03",
		"audit_gate": "REA-G03",
		"attempt": ATTEMPT,
		"manifest_version": "2.0.0",
		"artifact_self_exclusion": "manifest.json excluded; run scripts/refresh_manifest_digests.py --staged after git add (or --git-commit after producer commit) so digests match committed blobs.",
		"baseline_B": BASELINE_B,
		"baseline_tree": BASELINE_TREE,
		"cutoff_utc": CUTOFF_UTC,
		"g03_base_commit": G03_BASE_COMMIT,
		"attempt01_producer_commit": ATTEMPT01_PRODUCER,
		"upstream_manifest_digests": {"G01": G01_MANIFEST_SHA256, "G02": G02_MANIFEST_SHA256},
		"upstream_producer_commits": {"G02": G02_PRODUCER_COMMIT},
		"denominators": reg["denominators"],
		"denominator_arithmetic": reg.get("denominator_arithmetic"),
		"coverage": {"completed_stable_ids": len(by_stable), "expected_stable_ids": len(expected)},
		"verification_status_counts": dict(vcounts),
		"disposition_counts": dict(dcounts),
		"open_findings": open_findings,
		"blockers": [
			{"id": "GC-REMEDIATION", "status": "ADDRESSED_IN_ATTEMPT02", "note": "Attempt-01 defects GC-VER-01..10 remediated in this tree."}
		],
		"shards": shard_manifests,
		"principal": {"session_id": ORCA_SESSION, "model": PRINCIPAL_MODEL},
		"artifacts": artifacts,
		"git_prefix": GIT_PREFIX,
		"output_commit_ref": "handoff-commit.json in child commit D",
	}
	mp = os.path.join(ATTEMPT02_ROOT, "manifest.json")
	with open(mp, "w", encoding="utf-8") as f:
		json.dump(manifest, f, indent=2)
		f.write("\n")
	print(json.dumps({"rows": len(by_stable), "verification_status_counts": dict(vcounts)}, indent=2))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())