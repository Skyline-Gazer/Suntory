#!/usr/bin/env python3
"""Merge WP-07 shards into handoff artifacts."""
from __future__ import annotations

import hashlib
import json
import os
import subprocess
import sys
from collections import Counter

sys.path.insert(0, os.path.dirname(__file__))
from git_evidence import write_tsv_lf
from wp07_config import (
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
	G06_EVIDENCE_SHA256,
	G06_MANIFEST_SHA256,
	ORCA_SESSION,
	PRINCIPAL_MODEL,
	PRODUCT_ORIGIN_SHA,
	SOURCE_REPO,
	VERDICT_SEMANTICS,
	WP07_BASE_COMMIT,
	WP07_ROOT,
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


def write_report(counts: dict, hist: Counter, present: Counter, etypes: Counter) -> None:
	lines = [
		"# REA-WP-07 — Audit-06 historical CI/QA evidence forensics",
		"",
		f"Cutoff: `{CUTOFF_UTC}`. Baseline B: `{BASELINE_B}`.",
		"",
		VERDICT_SEMANTICS,
		"",
		"## Coverage",
		"",
		f"- Total rows: **{sum(counts.values())}**",
		*(f"- {k}: {v}" for k, v in sorted(counts.items())),
		"",
		"## Historical verdict distribution",
		"",
		*(f"- {k}: {v}" for k, v in sorted(hist.items())),
		"",
		"## Present audit verdict distribution",
		"",
		*(f"- {k}: {v}" for k, v in sorted(present.items())),
		"",
		"## Evidence type distribution",
		"",
		*(f"- {k}: {v}" for k, v in sorted(etypes.items())),
		"",
		"## Targeted reruns",
		"",
		"Three reruns: wp-01 CI raw digest, gh run count (326), G06 qa-receipt digest at base.",
		"",
		"## TDD classification",
		"",
		"`NOT_VERIFIED_ORDER` for audit-only generators; §14 historical exception does not extend to REA WP-07.",
		"",
		"## Limitations",
		"",
		"- Per-job `log_sha256` left `NOT_RETRIEVED` (jobs API only; logs not bulk-downloaded).",
		"- Artifacts not enumerated per run (`NOT_RETRIEVED`).",
		"- Applicability references G06; no requirement-to-assertion re-derivation.",
	]
	open(os.path.join(WP07_ROOT, "report.md"), "w", encoding="utf-8").write("\n".join(lines) + "\n")


def main() -> int:
	reg = json.load(open(os.path.join(WP07_ROOT, "registers", "expected-ids.json"), encoding="utf-8"))
	expected = set()
	for fam in reg["families_detail"].values():
		expected.update(fam["ids"])
	all_ev: list[dict] = []
	all_matrix: list[list[str]] = []
	merge_receipts = []
	for shard_id, ids in sorted(reg["shard_assignments"].items()):
		sdir = os.path.join(WP07_ROOT, "shards", shard_id)
		ev = load_jsonl(os.path.join(sdir, "shard-evidence.jsonl"))
		ev_sorted = sorted(ev, key=lambda x: x["evidence_id"])
		all_ev.extend(ev_sorted)
		got = {e["stable_id"] for e in ev}
		if got != set(ids):
			raise SystemExit(f"shard {shard_id} missing {len(set(ids) - got)} ids")
		merge_receipts.append(
			{
				"shard_id": shard_id,
				"evidence_sha256": sha_lf(os.path.join(sdir, "shard-evidence.jsonl")),
				"row_count": len(ev),
			}
		)
		for line in open(os.path.join(sdir, "shard-matrix.tsv"), encoding="utf-8"):
			if line.startswith("stable_id"):
				continue
			all_matrix.append(line.rstrip("\n").split("\t"))

	all_ev_sorted = sorted(all_ev, key=lambda x: x["stable_id"])
	ev_path = os.path.join(WP07_ROOT, "evidence.jsonl")
	with open(ev_path, "w", encoding="utf-8") as f:
		for row in all_ev_sorted:
			f.write(json.dumps(row, ensure_ascii=False, sort_keys=True) + "\n")

	os.makedirs(os.path.join(WP07_ROOT, "matrices"), exist_ok=True)
	write_tsv_lf(
		os.path.join(WP07_ROOT, "matrices", "evidence-surface-matrix.tsv"),
		["stable_id", "evidence_type", "historical_verdict", "present_audit_verdict", "verdict", "run_or_job", "evidence_id"],
		all_matrix,
	)

	hist = Counter(r.get("historical_verdict") for r in all_ev)
	present = Counter(r.get("present_audit_verdict") for r in all_ev)
	etypes = Counter(r.get("evidence_type") for r in all_ev)
	counts = reg["denominator_families"]
	write_report(counts, hist, present, etypes)

	runtime = {
		"gh_version": subprocess.check_output(["gh", "--version"], text=True).splitlines()[0],
		"node": subprocess.check_output(["node", "-v"], text=True).strip(),
		"python": subprocess.check_output(["python3", "-V"], text=True).strip(),
		"principal_session": ORCA_SESSION,
		"model": PRINCIPAL_MODEL,
	}
	json.dump(runtime, open(os.path.join(WP07_ROOT, "runtime-facts.json"), "w"), indent=2)

	artifacts = []
	for dirpath, _, names in os.walk(WP07_ROOT):
		if "/shards/" in dirpath.replace("\\", "/") and "/shards/E" in dirpath:
			continue
		for name in names:
			rel = os.path.relpath(os.path.join(dirpath, name), WP07_ROOT).replace("\\", "/")
			if rel in MANIFEST_EXCLUSIONS or rel.startswith("scripts/__pycache__"):
				continue
			full = os.path.join(WP07_ROOT, rel)
			if os.path.isfile(full):
				artifacts.append(
					{"path": rel, "bytes": os.path.getsize(full), "sha256": sha_lf(full)}
				)
	artifacts.sort(key=lambda x: x["path"])

	manifest = {
		"audit_wp": "REA-WP-07",
		"audit_gate": "REA-G07",
		"version": "1.0.0",
		"baseline_B": BASELINE_B,
		"baseline_tree": BASELINE_TREE,
		"product_origin_sha": PRODUCT_ORIGIN_SHA,
		"audited_product_tip": BASELINE_B,
		"cutoff_utc": CUTOFF_UTC,
		"base_commit": WP07_BASE_COMMIT,
		"upstream_manifest_digests": {
			"G01": G01_MANIFEST_SHA256,
			"G02": G02_MANIFEST_SHA256,
			"G03": G03_MANIFEST_SHA256,
			"G04": G04_MANIFEST_SHA256,
			"G05": G05_MANIFEST_SHA256,
			"G06": G06_MANIFEST_SHA256,
		},
		"upstream_evidence_digests": {
			"G01": G01_EVIDENCE_SHA256,
			"G02": G02_EVIDENCE_SHA256,
			"G03": G03_EVIDENCE_SHA256,
			"G04": G04_EVIDENCE_SHA256,
			"G05": G05_EVIDENCE_SHA256,
			"G06": G06_EVIDENCE_SHA256,
		},
		"coverage": counts,
		"coverage_total": reg["total_coverage_rows"],
		"artifacts": artifacts,
		"shard_merge_receipts": merge_receipts,
		"findings": [],
		"blockers": [],
		"principal_session": ORCA_SESSION,
		"tdd_classification": "NOT_VERIFIED_ORDER",
	}
	json.dump(manifest, open(os.path.join(WP07_ROOT, "manifest.json"), "w"), indent=2)
	print(f"merged {len(all_ev)} rows")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())