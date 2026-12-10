#!/usr/bin/env python3
"""Merge WP-04 shards; LF TSVs; manifest binds committed-blob digests."""
from __future__ import annotations

import hashlib
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from git_evidence import blob_sha256, write_tsv_lf  # noqa: E402
from wp04_config import (  # noqa: E402
	BASELINE_B,
	BASELINE_TREE,
	CUTOFF_UTC,
	DAG_PATH,
	G01_EVIDENCE_SHA256,
	G01_MANIFEST_SHA256,
	G02_EVIDENCE_SHA256,
	G02_MANIFEST_SHA256,
	G03_EVIDENCE_SHA256,
	G03_MANIFEST_SHA256,
	G03_PRODUCER,
	L5_PACKAGES_PATH,
	L5_READINESS_SHA,
	ORCA_SESSION,
	PRINCIPAL_MODEL,
	REPO_ROOT,
	ROUND2_CLOSEOUT_SHA,
	WP04_BASE_COMMIT,
	WP04_ROOT,
)

REL_PREFIX = "docs/audit/retrospective-2026-12/wp-04/"

MANIFEST_EXCLUSIONS = {
	"manifest.json": "manifest self-hash excluded per OD-08",
	"handoff-commit.json": "written only on Z/Z2 child commit",
	"qa-receipt.json": "Independent QA verdict only",
	"qa-receipt-v2.json": "Independent QA verdict (supersedes prior receipt)",
	"validation.json": "validator output; listed in exclusions with rationale",
}


def sha_lf_file(path: str) -> str:
	data = open(path, "rb").read().replace(b"\r\n", b"\n").replace(b"\r", b"\n")
	return hashlib.sha256(data).hexdigest()


def load_jsonl(path: str) -> list[dict]:
	return [json.loads(line) for line in open(path, encoding="utf-8") if line.strip()]


def list_handoff_files() -> list[str]:
	out: list[str] = []
	for dirpath, _, filenames in os.walk(WP04_ROOT):
		if "/__pycache__" in dirpath.replace("\\", "/"):
			continue
		for name in filenames:
			if name.endswith(".pyc"):
				continue
			full = os.path.join(dirpath, name)
			rel = os.path.relpath(full, WP04_ROOT).replace("\\", "/")
			out.append(rel)
	return sorted(out)


def artifact_digest(commit: str, rel_path: str) -> str:
	"""Digest matching committed blob after commit (LF normalised)."""
	tree_path = REL_PREFIX + rel_path
	blob = blob_sha256(commit, tree_path)
	if blob:
		return blob
	return sha_lf_file(os.path.join(WP04_ROOT, rel_path))


def main() -> int:
	reg = json.load(open(os.path.join(WP04_ROOT, "registers", "expected-ids.json"), encoding="utf-8"))
	expected_set: set[str] = set()
	for ids in reg["shards"].values():
		expected_set.update(ids)

	shards_dir = os.path.join(WP04_ROOT, "shards")
	all_rows: list[dict] = []
	shard_manifests = []
	for sid in sorted(d for d in os.listdir(shards_dir) if d.startswith("SHARD-")):
		sd = os.path.join(shards_dir, sid)
		rows = load_jsonl(os.path.join(sd, "shard-evidence.jsonl"))
		all_rows.extend(rows)
		shard_manifests.append(json.load(open(os.path.join(sd, "shard-manifest.json"), encoding="utf-8")))

	by_stable = {r["stable_id"]: r for r in all_rows}
	if len(by_stable) != len(all_rows):
		raise SystemExit("duplicate stable_id across shards")
	if set(by_stable) != expected_set:
		raise SystemExit(
			f"coverage mismatch missing={len(expected_set-set(by_stable))} extra={len(set(by_stable)-expected_set)}"
		)

	prior_unverified = sum(1 for r in all_rows if r["verification_status"] == "UNVERIFIED")

	evidence_path = os.path.join(WP04_ROOT, "evidence.jsonl")
	with open(evidence_path, "w", encoding="utf-8") as f:
		for sid in sorted(by_stable):
			f.write(json.dumps(by_stable[sid], ensure_ascii=False) + "\n")

	mat_dir = os.path.join(WP04_ROOT, "matrices")
	os.makedirs(mat_dir, exist_ok=True)
	write_tsv_lf(
		os.path.join(mat_dir, "requirement-wp-gate-matrix.tsv"),
		[
			"stable_id",
			"contract_judgment",
			"forward_mapping",
			"backward_mapping",
			"finding_id",
			"verdict",
			"source_commit",
			"evidence_path",
			"source_ref",
		],
		[
			[
				sid,
				by_stable[sid].get("contract_judgment", ""),
				by_stable[sid]["forward_mapping"],
				by_stable[sid]["backward_mapping"],
				by_stable[sid].get("finding_id", ""),
				by_stable[sid]["verification_status"],
				by_stable[sid]["source_commit"],
				by_stable[sid]["evidence_path"],
				by_stable[sid]["source_ref"],
			]
			for sid in sorted(by_stable)
		],
	)

	write_tsv_lf(
		os.path.join(mat_dir, "dag-edges.tsv"),
		["stable_id", "verdict", "finding_id", "contract_judgment"],
		[
			[sid, by_stable[sid]["verification_status"], by_stable[sid].get("finding_id", ""), by_stable[sid].get("contract_judgment", "")]
			for sid in sorted(by_stable)
			if sid.startswith("EDGE:") or sid.startswith("GATE:")
		],
	)

	write_tsv_lf(
		os.path.join(mat_dir, "coverage.tsv"),
		["family", "numerator", "denominator"],
		[
			(fam, num, denom)
			for fam, num, denom in [
				("ROUND2_WP", sum(1 for s in by_stable if s.startswith("R2-WP:") and "-CF:" not in s), reg["denominators"]["ROUND2_WP"]),
				("EXTERNAL_GATE", sum(1 for s in by_stable if s.startswith("GATE:")), reg["denominators"]["EXTERNAL_GATE"]),
				("DAG_EDGE", sum(1 for s in by_stable if s.startswith("EDGE:")), reg["denominators"]["DAG_EDGE"]),
				("L5_UNIT", sum(1 for s in by_stable if s.startswith("L5-WP:") and "-CF:" not in s), reg["denominators"]["L5_UNIT"]),
				("SUCCESSOR_DELTA", sum(1 for s in by_stable if s.startswith("SUCC:")), reg["denominators"]["SUCCESSOR_DELTA"]),
				("CROSS_STAGE_CHECK", sum(1 for s in by_stable if s.startswith("CROSS:")), reg["denominators"]["CROSS_STAGE_CHECK"]),
				(
					"TOTAL_COVERAGE_ROWS",
					len(by_stable),
					reg["denominators"]["TOTAL_COVERAGE_ROWS"],
				),
				("UNVERIFIED_ROWS", sum(1 for r in by_stable.values() if r["verification_status"] == "UNVERIFIED"), ""),
			]
		],
	)

	# Build findings register with OD-09 fields
	findings: dict[str, list[str]] = {}
	for r in by_stable.values():
		fid = r.get("finding_id") or ""
		if fid:
			findings.setdefault(fid, []).append(r["stable_id"])

	def finding_severity(fid: str) -> str:
		if "EDGE-DANGLING" in fid or "WITHOUT-REQ" in fid:
			return "high"
		if "SUCCESSOR" in fid:
			return "medium"
		return "low"

	def finding_root_cause(fid: str, stable_ids: list[str]) -> str:
		if "SUCCESSOR-WITHOUT-AUTHORITY" in fid:
			notes = [by_stable[s].get("notes", "") for s in stable_ids if by_stable[s].get("notes")]
			if notes:
				return notes[0]
			return (
				"Successor delta row: searched Issue #115 comment export and frozen DAG; "
				"no successor authority comment matched (SUCCESSOR_WITHOUT_AUTHORITY gap class, not evidence)."
			)
		if fid == "FIND-WP04-L5-CF-wp_gate":
			notes = [by_stable[s].get("notes", "") for s in stable_ids if by_stable[s].get("notes")]
			if notes:
				return notes[0]
			return "L5 wp_gate row could not be tied to package-matrix Status/Dependencies at pinned L5 spec."
		if fid.startswith("FIND-WP04-L5-CF-") or fid.startswith("FIND-WP04-R2-CF-"):
			return "Contract-field bullet not anchored at cited commit/path under OD-04."
		return "Planning anchor or authority could not be verified at cited commit/path (OD-04)."

	reg_path = os.path.join(WP04_ROOT, "registers", "findings-register.jsonl")
	with open(reg_path, "w", encoding="utf-8") as f:
		for fid in sorted(findings):
			sids = sorted(findings[fid])
			f.write(
				json.dumps(
					{
						"finding_id": fid,
						"stable_ids": sids,
						"count": len(sids),
						"severity": finding_severity(fid),
						"root_cause": finding_root_cause(fid, sids),
						"proposed_repair_wp": "REA-WP-07" if "SUCCESSOR" in fid or "B2-WAVE" in str(findings[fid]) else "Owner/PLAN clarification",
						"evidence_ids": [by_stable[s]["evidence_id"] for s in findings[fid][:5]],
					},
					ensure_ascii=False,
				)
				+ "\n"
			)

	# WP disposition summary TSV
	write_tsv_lf(
		os.path.join(mat_dir, "r2-wp-disposition-summary.tsv"),
		["wp_id", "verdict", "contract_judgment", "acceptance_anchor_verified"],
		[
			[
				sid.split(":", 1)[1],
				by_stable[sid]["verification_status"],
				by_stable[sid].get("contract_judgment", ""),
				by_stable[sid]["verification_status"],
			]
			for sid in sorted(by_stable)
			if sid.startswith("R2-WP:") and "-CF:" not in sid
		],
	)

	producer_commit = subprocess.check_output(["git", "-C", REPO_ROOT, "rev-parse", "HEAD"]).decode().strip()

	# Pre-commit manifest: disk LF digests (must match blob after commit when LF)
	artifacts = []
	for rel in list_handoff_files():
		if rel in MANIFEST_EXCLUSIONS:
			continue
		artifacts.append(
			{
				"path": rel,
				"sha256": sha_lf_file(os.path.join(WP04_ROOT, rel)),
				"bytes": os.path.getsize(os.path.join(WP04_ROOT, rel)),
			}
		)

	manifest = {
		"audit_wp": "REA-WP-04",
		"audit_gate": "REA-G04",
		"manifest_version": "1.1.0",
		"remediation": "P2 fixes F1–F9 evidence/manifest/validator/disposition",
		"artifact_self_exclusion": MANIFEST_EXCLUSIONS,
		"baseline_B": BASELINE_B,
		"baseline_tree": BASELINE_TREE,
		"cutoff_utc": CUTOFF_UTC,
		"wp04_base_commit": WP04_BASE_COMMIT,
		"upstream_manifest_digests": {"G01": G01_MANIFEST_SHA256, "G02": G02_MANIFEST_SHA256, "G03": G03_MANIFEST_SHA256},
		"upstream_evidence_digests": {"G01": G01_EVIDENCE_SHA256, "G02": G02_EVIDENCE_SHA256, "G03": G03_EVIDENCE_SHA256},
		"g03_upstream_preservation": {
			"note": "93 VERIFIED / 210 UNVERIFIED / 0 CONTRADICTED unchanged",
			"g03_producer_commit": G03_PRODUCER,
		},
		"denominators": reg["denominators"],
		"parsed_source_pins": {"round2": ROUND2_CLOSEOUT_SHA, "l5": L5_READINESS_SHA},
		"coverage": {
			"completed_stable_ids": len(by_stable),
			"expected_stable_ids": len(expected_set),
			"unverified_rows": sum(1 for r in by_stable.values() if r["verification_status"] == "UNVERIFIED"),
			"prior_p_unverified": prior_unverified,
		},
		"shards": shard_manifests,
		"principal": {"session_id": ORCA_SESSION, "model": PRINCIPAL_MODEL},
		"artifacts": sorted(artifacts, key=lambda a: a["path"]),
		"artifact_count": {"listed": len(artifacts), "on_disk_excluding_exclusions": len([f for f in list_handoff_files() if f not in MANIFEST_EXCLUSIONS])},
		"output_commit_ref": "handoff-commit.json on Z2 child commit",
	}
	with open(os.path.join(WP04_ROOT, "manifest.json"), "w", encoding="utf-8") as f:
		json.dump(manifest, f, indent=2)
		f.write("\n")

	subprocess.run([sys.executable, os.path.join(WP04_ROOT, "scripts", "build_report.py")], check=True)

	print(
		json.dumps(
			{
				"merge": "ok",
				"rows": len(by_stable),
				"verified": sum(1 for r in by_stable.values() if r["verification_status"] == "VERIFIED"),
				"unverified": sum(1 for r in by_stable.values() if r["verification_status"] == "UNVERIFIED"),
				"listed_artifacts": len(artifacts),
			},
			indent=2,
		)
	)
	return 0


if __name__ == "__main__":
	raise SystemExit(main())