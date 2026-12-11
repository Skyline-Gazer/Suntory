#!/usr/bin/env python3
"""Deterministic REA-WP-10 consolidation from accepted upstream artifacts."""
from __future__ import annotations

import json
import os
import re
import subprocess
import sys
from typing import Any

sys.path.insert(0, os.path.dirname(__file__))
from wp10_config import (  # noqa: E402
	ACCEPTED_RECEIPTS,
	ADMISSION_TIP,
	AUDIT_REL,
	AUDIT_ROOT,
	BASELINE_B,
	CONSOLIDATED_ARTIFACTS,
	CUTOFF_UTC,
	DELTA_SOURCES,
	REPO_ROOT,
	SOURCE_REPO,
	UPSTREAM_EVIDENCE,
	UPSTREAM_MANIFESTS,
	WP10_REL,
)
from wp10_io import read_jsonl, sha256_file, stable_id_from_row, tsv_row, write_jsonl, write_text  # noqa: E402
from wp10_selection import FIVE_QUANTITY_REPRO, build_wp_selection_records  # noqa: E402
from wp10_verdict import (  # noqa: E402
	OPEN_FINDING_VERDICTS,
	REMEDIATION_VERDICTS,
	VERDICT_MAPPING_SOURCES,
	criteria_index_disposition,
	criteria_index_verdict,
	effective_verdict,
	is_findings_index_row,
	is_open_finding_row,
	is_remediation_row,
	preserved_unverified_summary,
)


class ConsolidationError(Exception):
	pass


def git(*args: str) -> str:
	return subprocess.check_output(["git", "-C", REPO_ROOT, *args], text=True).strip()


def verify_receipts(errors: list[str]) -> list[dict[str, Any]]:
	gates: list[dict[str, Any]] = []
	allowed = {"PASS", "PASS_WITH_LIMITATIONS"}
	for rec in ACCEPTED_RECEIPTS:
		full = os.path.join(REPO_ROOT, rec["path"])
		if not os.path.isfile(full):
			errors.append(f"missing receipt: {rec['path']}")
			continue
		at_commit = git("log", "-1", "--format=%H", "--", rec["path"])
		if at_commit != rec["receipt_commit"]:
			errors.append(
				f"receipt commit mismatch {rec['path']}: want {rec['receipt_commit']} got {at_commit}",
			)
		payload = json.load(open(full, encoding="utf-8"))
		verdict = payload.get("verdict", "")
		if verdict not in allowed:
			errors.append(f"receipt {rec['path']} verdict {verdict!r} not admitted")
		gates.append(
			{
				"audit_wp": f"REA-WP-{rec['wp']}",
				"audit_gate": f"REA-{rec['gate']}",
				"qa_receipt_path": rec["path"],
				"qa_receipt_commit": rec["receipt_commit"],
				"verdict": verdict,
				"limitations": payload.get("limitations") or [],
			},
		)
	return gates


def merge_deltas(errors: list[str]) -> list[dict[str, Any]]:
	merged: list[dict[str, Any]] = []
	seen: dict[str, dict[str, Any]] = {}
	for rel in DELTA_SOURCES:
		path = os.path.join(AUDIT_ROOT, rel)
		if not os.path.isfile(path):
			errors.append(f"missing delta source: {rel}")
			continue
		for row in read_jsonl(path):
			did = row.get("delta_id") or row.get("id")
			if not did:
				errors.append(f"{rel}: row without delta_id")
				continue
			did = str(did)
			row_copy = dict(row)
			if did in seen and json.dumps(seen[did], sort_keys=True) != json.dumps(row_copy, sort_keys=True):
				ns = f"{did}@{rel.replace('/', '_')}"
				if ns in seen:
					errors.append(f"conflicting delta_id {did} after namespace in {rel}")
					continue
				row_copy["delta_id"] = ns
				row_copy["_id_collision_source"] = rel
				row_copy["_id_collision_with"] = did
				did = ns
			elif did in seen:
				continue
			norm = row_copy
			if not norm.get("classification"):
				norm["classification"] = norm.get("class") or norm.get("kind") or ""
				if norm.get("class") or norm.get("kind"):
					norm["_classification_source_field"] = "class" if norm.get("class") else "kind"
			if not norm.get("classification") and did in ("DELTA-G07-r1", "DELTA-G07-r2"):
				norm["classification"] = "ADDITIVE_DELTA"
				norm["_classification_source_field"] = "wp07_register_fields"
			seen[did] = norm
			merged.append({**norm, "_source": rel})
	merged.sort(key=lambda r: str(r.get("delta_id", "")))
	return merged


def iter_upstream_evidence():
	for spec in UPSTREAM_EVIDENCE:
		path = os.path.join(AUDIT_ROOT, spec["rel"])
		if not os.path.isfile(path):
			raise ConsolidationError(f"missing upstream evidence: {spec['rel']}")
		with open(path, encoding="utf-8") as f:
			for ln in f:
				ln = ln.strip()
				if not ln:
					continue
				row = json.loads(ln)
				yield spec["wp"], row, spec["rel"]


def verify_wp01_evidence_union(errors: list[str]) -> None:
	ids_a: set[str] = set()
	ids_b: set[str] = set()
	for spec in UPSTREAM_EVIDENCE:
		if spec["wp"] != "01":
			continue
		path = os.path.join(AUDIT_ROOT, spec["rel"])
		target = ids_a if spec["rel"] == "wp-01/evidence.jsonl" else ids_b
		for ln in open(path, encoding="utf-8"):
			if not ln.strip():
				continue
			row = json.loads(ln)
			eid = str(row.get("evidence_id", ""))
			if eid:
				target.add(eid)
	if ids_a & ids_b:
		errors.append(f"WP-01 evidence_id overlap attempt01∩attempt02: {sorted(ids_a & ids_b)[:3]}")


def upstream_evidence_provenance() -> list[dict[str, str]]:
	out: list[dict[str, str]] = []
	for spec in UPSTREAM_EVIDENCE:
		rel = spec["rel"]
		full = os.path.join(REPO_ROOT, f"{AUDIT_REL}/{rel}")
		commit = git("log", "-1", "--format=%H", "--", f"{AUDIT_REL}/{rel}") if os.path.isfile(full) else ""
		n = sum(1 for _ in open(os.path.join(AUDIT_ROOT, rel), encoding="utf-8") if _.strip())
		out.append(
			{
				"wp": spec["wp"],
				"evidence_path": f"{AUDIT_REL}/{rel}",
				"evidence_commit": commit,
				"row_count": str(n),
				"selection_rule": spec.get("selection_rule", ""),
			},
		)
	return out


def build_criteria_index() -> list[str]:
	lines = [
		"stable_id\taudit_wp\taudit_gate\tupstream_evidence_id\tverdict\tdisposition\tverification_type\tupstream_rel",
	]
	for wp, row, rel in iter_upstream_evidence():
		sid = stable_id_from_row(row)
		eid = row.get("evidence_id", "")
		if not eid:
			continue
		gate = row.get("audit_gate", f"REA-G{wp}")
		wp_label = row.get("audit_wp", f"REA-WP-{wp}")
		verdict = criteria_index_verdict(wp, row)
		disp = criteria_index_disposition(wp, row)
		vtype = str(row.get("verification_type", ""))
		lines.append(tsv_row([sid, wp_label, gate, eid, verdict, disp, vtype, rel]))
	header, *body = lines
	body.sort()
	return [header, *body]


def build_findings_index() -> list[str]:
	lines = [
		"finding_key\taudit_wp\taudit_gate\tupstream_evidence_id\tverdict\tseverity\tsummary",
	]
	for wp, row, _rel in iter_upstream_evidence():
		if not is_findings_index_row(wp, row):
			continue
		display_verdict, _ = effective_verdict(wp, row)
		sid = stable_id_from_row(row)
		eid = row.get("evidence_id", "")
		gate = row.get("audit_gate", f"REA-G{wp}")
		wp_label = row.get("audit_wp", f"REA-WP-{wp}")
		sev = str(row.get("severity", "") or row.get("disposition", "") or "")
		if display_verdict == "PRESERVED_UNVERIFIED":
			summary = preserved_unverified_summary(wp, row)[:500]
		else:
			summary = str(
				row.get("observed", "") or row.get("claim_quote", "") or row.get("expected", ""),
			)[:500]
		key = sid or eid
		lines.append(tsv_row([key, wp_label, gate, eid, display_verdict, sev, summary]))
	header, *body = lines
	body.sort()
	return [header, *body]


def compute_verdict_stats() -> dict[str, Any]:
	"""Effective-verdict distribution (criteria-index row count must reconcile)."""
	per_wp: dict[str, dict[str, int]] = {}
	total: dict[str, int] = {}
	criteria_rows = 0
	schema_gaps = 0
	for wp, row, _rel in iter_upstream_evidence():
		criteria_rows += 1
		col = criteria_index_verdict(wp, row)
		if not col:
			schema_gaps += 1
			display = "SCHEMA_GAP"
		else:
			display = col
		bucket = per_wp.setdefault(wp, {})
		bucket[display] = bucket.get(display, 0) + 1
		total[display] = total.get(display, 0) + 1
	return {
		"criteria_rows": criteria_rows,
		"schema_gap_rows": schema_gaps,
		"per_wp": per_wp,
		"total_by_verdict": dict(sorted(total.items())),
	}


def manifest_coverage_row(wp: str, manifest: dict[str, Any]) -> list[str]:
	gate = manifest.get("audit_gate", f"REA-G{wp}")
	wp_label = manifest.get("audit_wp", f"REA-WP-{wp}")
	rows: list[str] = []
	if wp == "01" and isinstance(manifest.get("denominators"), dict):
		d = manifest["denominators"]
		assigned = int(d.get("frozen_assigned_total", 0))
		aux = int(d.get("auxiliary_evidence_items", 0))
		proc = int(d.get("process_evidence_items", 0))
		effective = int(d.get("total_effective_evidence_rows", 0))
		src = d.get("frozen_assigned_source_ids") or {}
		parts = ";".join(f"{k}={v}" for k, v in sorted(src.items()))
		rows.append(
			tsv_row(
				[wp_label, gate, "frozen_assigned_total", str(assigned), str(assigned), "denominators.frozen_assigned_total"],
			),
		)
		rows.append(
			tsv_row([wp_label, gate, "assigned_components", str(assigned), parts, "denominators.frozen_assigned_source_ids"]),
		)
		rows.append(
			tsv_row([wp_label, gate, "auxiliary_evidence", str(aux), str(aux), "denominators.auxiliary_evidence_items"]),
		)
		rows.append(
			tsv_row([wp_label, gate, "process_evidence", str(proc), str(proc), "denominators.process_evidence_items"]),
		)
		rows.append(
			tsv_row(
				[wp_label, gate, "effective_evidence_rows", str(effective), str(effective), "denominators.total_effective_evidence_rows"],
			),
		)
		attempt01_shard = assigned - int(src.get("PR_conversation_comments", 394))
		rows.append(
			tsv_row(
				[
					wp_label,
					gate,
					"attempt01_shard_assignments",
					str(attempt01_shard),
					str(attempt01_shard),
					"assigned minus PR_conversation_comments (394); Attempt-01 shard denominator excluding comment rows",
				],
			),
		)
		return rows
	cov = manifest.get("coverage")
	if isinstance(cov, list):
		exp = sum(int(str(block.get("expected", 0))) for block in cov)
		comp = sum(int(str(block.get("completed", 0))) for block in cov)
		rows.append(
			tsv_row([wp_label, gate, "shard_denominator", str(exp), str(comp), "manifest.coverage.list"]),
		)
	elif isinstance(cov, dict) and wp == "05" and "COMMIT" in cov:
		total = int(manifest.get("coverage_total", sum(v for v in cov.values() if isinstance(v, int))))
		rows.append(
			tsv_row([wp_label, gate, "coverage_total", str(total), str(total), "manifest.coverage_total"]),
		)
		parts = ";".join(f"{k}={v}" for k, v in sorted(cov.items()))
		rows.append(
			tsv_row([wp_label, gate, "category_breakdown", str(total), parts, "manifest.coverage"]),
		)
	elif isinstance(cov, dict):
		if "completed_stable_ids" in cov and "expected_stable_ids" in cov:
			rows.append(
				tsv_row(
					[
						wp_label,
						gate,
						"stable_ids",
						str(cov["expected_stable_ids"]),
						str(cov["completed_stable_ids"]),
						"manifest.coverage",
					],
				),
			)
		if "criteria_total" in cov:
			rows.append(
				tsv_row(
					[
						wp_label,
						gate,
						"criteria",
						str(cov["criteria_total"]),
						str(cov.get("criteria_dispositioned", cov["criteria_total"])),
						"manifest.coverage",
					],
				),
			)
		if "scenarios_total" in cov:
			rows.append(
				tsv_row(
					[
						wp_label,
						gate,
						"scenarios",
						str(cov["scenarios_total"]),
						str(cov.get("scenarios_dispositioned", cov["scenarios_total"])),
						"manifest.coverage",
					],
				),
			)
		if "verdict_counts" in cov:
			parts = ";".join(f"{k}={v}" for k, v in sorted(cov["verdict_counts"].items()))
			rows.append(tsv_row([wp_label, gate, "verdict_counts", "-", parts, "manifest.coverage.verdict_counts"]))
		if not rows and cov and all(isinstance(v, int) for v in cov.values()):
			total = int(manifest.get("coverage_total", sum(cov.values())))
			rows.append(
				tsv_row([wp_label, gate, "coverage_total", str(total), str(total), "manifest.coverage_total"]),
			)
			parts = ";".join(f"{k}={v}" for k, v in sorted(cov.items()))
			rows.append(
				tsv_row([wp_label, gate, "category_breakdown", str(total), parts, "manifest.coverage"]),
			)
			disp = manifest.get("disposition_counts")
			if isinstance(disp, dict):
				dparts = ";".join(f"{k}={v}" for k, v in sorted(disp.items()))
				rows.append(
					tsv_row([wp_label, gate, "disposition_counts", str(total), dparts, "manifest.disposition_counts"]),
				)
	elif isinstance(cov, dict) and cov and all(isinstance(v, int) for v in cov.values()):
		total = int(manifest.get("coverage_total", sum(cov.values())))
		rows.append(
			tsv_row([wp_label, gate, "coverage_total", str(total), str(total), "manifest.coverage_total"]),
		)
		parts = ";".join(f"{k}={v}" for k, v in sorted(cov.items()))
		rows.append(
			tsv_row([wp_label, gate, "category_breakdown", str(total), parts, "manifest.coverage"]),
		)
		disp = manifest.get("disposition_counts")
		if isinstance(disp, dict):
			dparts = ";".join(f"{k}={v}" for k, v in sorted(disp.items()))
			rows.append(
				tsv_row([wp_label, gate, "disposition_counts", str(total), dparts, "manifest.disposition_counts"]),
			)
	if not rows:
		rows.append(
			tsv_row(
				[
					wp_label,
					gate,
					"unreconciled",
					"-",
					"-",
					"manifest.coverage shape not handled",
				],
			),
		)
	return rows


def build_coverage_table() -> list[str]:
	lines = ["audit_wp\taudit_gate\tmetric\texpected\tactual\tsource"]
	for spec in UPSTREAM_MANIFESTS:
		if spec["wp"] == "01":
			path = os.path.join(AUDIT_ROOT, "wp-01/attempt-02/manifest.json")
		else:
			path = os.path.join(AUDIT_ROOT, spec["rel"])
		manifest = json.load(open(path, encoding="utf-8"))
		for r in manifest_coverage_row(spec["wp"], manifest):
			lines.append(r)
	header, *body = lines
	body.sort()
	return [header, *body]


def verify_g08_g09_partition(errors: list[str]) -> dict[str, Any]:
	g08: set[str] = set()
	g09: set[str] = set()
	for wp, row, _rel in iter_upstream_evidence():
		sid = stable_id_from_row(row)
		if sid.startswith("G08:"):
			g08.add(sid)
		if sid.startswith("G09:"):
			g09.add(sid)
	overlap = sorted(g08 & g09)
	if overlap:
		errors.append(f"G08/G09 partition overlap: {overlap[:5]}")
	return {"g08_ids": len(g08), "g09_ids": len(g09), "overlap_count": len(overlap)}


def _manifest_blob_digests(manifest: dict[str, Any], wp_root: str) -> dict[str, str]:
	out: dict[str, str] = {}
	for key in ("evidence.jsonl", "manifest.json"):
		if key in (manifest.get("artifacts") or {}):
			out[key] = str(manifest["artifacts"][key])
	artifacts = manifest.get("artifacts")
	if isinstance(artifacts, list):
		for art in artifacts:
			if art.get("path") in ("evidence.jsonl", "manifest.json") and art.get("sha256"):
				out[str(art["path"])] = str(art["sha256"])
	return out


def verify_handoff_digests(errors: list[str]) -> None:
	"""Verify each upstream wp-NN manifest lists sha256 values matching blobs at admission tip."""
	for spec in UPSTREAM_MANIFESTS:
		wp = spec["wp"]
		wp_root = os.path.join(AUDIT_ROOT, f"wp-{wp}")
		man_path = os.path.join(wp_root, "manifest.json")
		if not os.path.isfile(man_path):
			errors.append(f"wp-{wp} missing manifest.json")
			continue
		manifest = json.load(open(man_path, encoding="utf-8"))
		for rel, want in _manifest_blob_digests(manifest, wp_root).items():
			full = os.path.join(wp_root, rel)
			if not os.path.isfile(full):
				errors.append(f"wp-{wp} missing {rel} referenced by manifest")
				continue
			got = sha256_file(full)
			if got != want:
				errors.append(f"wp-{wp} {rel} digest mismatch manifest: want {want[:12]} got {got[:12]}")


POST_CUTOFF_INVENTORY_ID_REMAP = {
	"D-WP01-RECON-0004": "D-WP01-RECON-0004@post-cutoff-inventory",
	"D-WP01-RECON-0005": "D-WP01-RECON-0005@post-cutoff-inventory",
}


def post_cutoff_inventory() -> list[dict[str, Any]]:
	rows: list[dict[str, Any]] = []
	seed = os.path.join(AUDIT_ROOT, "wp-01/dispatch/post-cutoff-delta.jsonl")
	if os.path.isfile(seed):
		for row in read_jsonl(seed):
			did = str(row.get("delta_id", ""))
			inv_id = POST_CUTOFF_INVENTORY_ID_REMAP.get(did, did)
			rows.append(
				{
					"inventory_id": inv_id,
					"kind": row.get("kind", "WP01_SEED"),
					"source": "wp-01/dispatch/post-cutoff-delta.jsonl",
					"metadata_only": True,
					"record": row,
					"_delta_register_collision_avoidance": did if inv_id != did else "",
				},
			)
	rows.append(
		{
			"inventory_id": "D-WP01-POSTCUTOFF-PR117",
			"kind": "POST_CUTOFF_MERGE",
			"source": "git log first-parent (QA G10-QA-12)",
			"metadata_only": True,
			"record": {
				"delta_id": "D-WP01-POSTCUTOFF-PR117",
				"commit": "c8b3c13495d969da621df49d4135c0ec080cb7b3",
				"subject": "Merge pull request #117 (post-cutoff dev first-parent advance)",
				"cutoff_utc": CUTOFF_UTC,
				"affected": "metadata inventory only; baseline verdicts unchanged",
			},
		},
	)
	rows.sort(key=lambda r: str(r.get("inventory_id", "")))
	return rows


OD09_FINDING_CLASS_LABEL = "Finding class (verdict-derived OD-09 mapping)"
OD09_FINDING_CLASS_CAVEAT = (
	"Derived from the row verdict via the mechanical OD-09 table below; "
	"not a per-finding root-cause analysis."
)


def root_cause_class(verdict: str, gate: str) -> str:
	if verdict in ("UNVERIFIED", "VERIFIED_UNAVAILABLE", "HISTORICAL_PASS_UNVERIFIED"):
		return "evidence_gap"
	if verdict == "FAIL":
		return "unauthorized_regression"
	if verdict == "NOT_COMPARABLE":
		return "authorized_difference"
	if verdict == "NOT_APPLICABLE":
		return "authorized_difference"
	return "gate_gap"


def _evidence_kind_label(wp: str, row: dict[str, Any]) -> str:
	vtype = str(row.get("verification_type", "")).strip()
	if wp == "01" and vtype == "classification":
		return "historical_ci_inventory"
	if wp == "08" and vtype in ("static", "runtime"):
		return "product_criterion"
	if wp == "07" and vtype == "github-actions":
		return "github_actions_run"
	return vtype or "other"


def compute_od09_section_stats() -> dict[str, Any]:
	verdict_od09: dict[str, int] = {}
	per_wp: dict[str, dict[str, int]] = {}
	fail_detail = {"rea_wp01_historical_ci_fail": 0, "rea_wp08_product_fail": 0}
	for wp, row, _rel in iter_upstream_evidence():
		if not is_open_finding_row(wp, row):
			continue
		display, _ = effective_verdict(wp, row)
		if display not in ("FAIL", "UNVERIFIED", "NOT_COMPARABLE"):
			continue
		od09 = root_cause_class(display, str(row.get("audit_gate", "")))
		verdict_od09[od09] = verdict_od09.get(od09, 0) + 1
		wp_label = row.get("audit_wp", f"REA-WP-{wp}")
		kind = _evidence_kind_label(wp, row)
		wp_bucket = per_wp.setdefault(wp_label, {})
		key = f"{display}:{kind}"
		wp_bucket[key] = wp_bucket.get(key, 0) + 1
		if display == "FAIL" and wp == "01" and kind == "historical_ci_inventory":
			fail_detail["rea_wp01_historical_ci_fail"] += 1
		if display == "FAIL" and wp == "08" and kind == "product_criterion":
			fail_detail["rea_wp08_product_fail"] += 1
	finding_gate_gap = 0
	for wp, row, _rel in iter_upstream_evidence():
		display, cls = effective_verdict(wp, row)
		if display == "FINDING" and cls == "open":
			finding_gate_gap += 1
	return {
		"verdict_od09": dict(sorted(verdict_od09.items())),
		"per_wp_kind": per_wp,
		"fail_detail": fail_detail,
		"finding_gate_gap_unclassified": finding_gate_gap,
	}


def audit_diff_summary() -> dict[str, Any]:
	"""Delivered-tree diff for §8: HEAD vs B (stable at Z; regen fixed point on clean checkout)."""
	handoff_rel = f"{AUDIT_REL}/wp-10/handoff-commit.json"
	tip = git("rev-parse", "HEAD")
	worktree_count_shell = (
		f"git -C {REPO_ROOT} diff --name-only {BASELINE_B} {tip} "
		f"| grep -vc '^{handoff_rel}$'"
	)
	count_proc = subprocess.run(
		worktree_count_shell,
		shell=True,
		text=True,
		capture_output=True,
		check=False,
	)
	worktree_path_count = int((count_proc.stdout or "").strip() or "0")
	diff_names = [
		ln.strip()
		for ln in subprocess.check_output(
			["git", "-C", REPO_ROOT, "diff", "--name-only", BASELINE_B, tip],
			text=True,
		).splitlines()
		if ln.strip() and ln.strip() != handoff_rel
	]
	worktree_names = diff_names
	admission_names = [
		ln.strip()
		for ln in subprocess.check_output(
			["git", "-C", REPO_ROOT, "diff", "--name-only", BASELINE_B, ADMISSION_TIP],
			text=True,
		).splitlines()
		if ln.strip()
	]
	worktree_count_cmd = (
		f"git diff --name-only {BASELINE_B} HEAD | grep -vc '^{handoff_rel}$'"
	)
	return {
		"worktree_path_count": worktree_path_count,
		"worktree_count_cmd": worktree_count_cmd,
		"worktree_audit_only": all(n.startswith(AUDIT_REL + "/") for n in worktree_names),
		"admission_path_count": len(admission_names),
	}


def build_remediation() -> tuple[str, dict[str, int]]:
	by_class: dict[str, int] = {v: 0 for v in sorted(REMEDIATION_VERDICTS)}
	count = 0
	entries: list[str] = []
	for wp, row, _rel in iter_upstream_evidence():
		if not is_remediation_row(wp, row):
			continue
		display_verdict, _ = effective_verdict(wp, row)
		by_class[display_verdict] = by_class.get(display_verdict, 0) + 1
		count += 1
		sid = stable_id_from_row(row)
		eid = row.get("evidence_id", "")
		gate = row.get("audit_gate", f"REA-G{wp}")
		wp_label = row.get("audit_wp", f"REA-WP-{wp}")
		summary = str(
			row.get("observed", "") or row.get("claim_quote", "") or row.get("expected", ""),
		).replace("\n", " ")[:300]
		rcc = root_cause_class(display_verdict, gate)
		entries.append(
			"\n".join(
				[
					f"## FIND-{count:04d}: {sid or eid}",
					"",
					f"- Defect: upstream row `{eid}` remains `{display_verdict}` under {gate} — {summary}",
					f"- Upstream evidence: `{eid}` ({wp_label} / {gate})",
					f"- Verdict: {display_verdict}",
					f"- {OD09_FINDING_CLASS_LABEL}: {rcc} ({OD09_FINDING_CLASS_CAVEAT})",
					f"- Required repair: close the criterion with REA_VERIFIED_PASS evidence or an accepted limitation entry on the responsible gate receipt",
					f"- Responsible owner: product maintainer (post-audit remediation WP)",
					"",
				],
			),
		)
	for wp, row, _rel in iter_upstream_evidence():
		if wp != "04":
			continue
		display_verdict, _ = effective_verdict(wp, row)
		if display_verdict != "PRESERVED_UNVERIFIED":
			continue
		count += 1
		by_class["PRESERVED_UNVERIFIED"] = by_class.get("PRESERVED_UNVERIFIED", 0) + 1
		sid = stable_id_from_row(row)
		eid = row.get("evidence_id", "")
		gate = row.get("audit_gate", f"REA-G{wp}")
		wp_label = row.get("audit_wp", f"REA-WP-{wp}")
		entries.append(
			"\n".join(
				[
					f"## FIND-{count:04d}: {sid or eid}",
					"",
					f"- Disclosure (not a WP-04 defect): `{eid}` — {preserved_unverified_summary(wp, row)}",
					f"- Upstream evidence: `{eid}` ({wp_label} / {gate})",
					f"- Verdict: PRESERVED_UNVERIFIED (inherited G03 210 UNVERIFIED anchor; wp-04/qa-receipt-v6 limitation)",
					f"- Required repair: none within WP-04 — preserve read-only cross-gate traceability only",
					f"- Responsible owner: audit documentation (already accepted on G04 receipt)",
					"",
				],
			),
		)
	class_line = ", ".join(f"{k}={v}" for k, v in sorted(by_class.items()) if v)
	lines = [
		"# REA-WP-10 remediation plan",
		"",
		f"Generated from consolidated open findings (FAIL, UNVERIFIED, NOT_COMPARABLE, FINDING). Baseline B=`{BASELINE_B}`, cutoff `{CUTOFF_UTC}`.",
		"Product repairs are out of scope for the audit campaign (REA-OD-09).",
		"",
		f"Open remediation entries: **{count}** ({class_line}).",
		f"Disposition-only rows (e.g. NOT_APPLICABLE) are recorded in `consolidated/findings-index.tsv` but not listed here.",
		"",
		*entries,
	]
	return "\n".join(lines) + "\n", by_class


def build_readme(gate_rows: list[dict[str, Any]], seal_path: str) -> str:
	lines = [
		"# Suntory REA retrospective audit — consolidated index (REA-WP-10)",
		"",
		f"Baseline **B** = `{BASELINE_B}`. Cutoff **UTC** = `{CUTOFF_UTC}`.",
		f"Admission tip (REV-09 receipt) = `{ADMISSION_TIP}`.",
		"",
		"## Reproduce consolidation",
		"",
		"```bash",
		"python3 docs/audit/retrospective-2026-12/scripts/consolidate_all.py",
		"python3 docs/audit/retrospective-2026-12/scripts/validate_wp10.py --require-handoff",
		"```",
		"",
		"## Accepted upstream QA receipts",
		"",
		"| WP | Gate | Verdict | Receipt commit | Path |",
		"|---|---|---|---|---|",
	]
	for g in gate_rows:
		lines.append(
			f"| {g['audit_wp']} | {g['audit_gate']} | {g['verdict']} | `{g['qa_receipt_commit'][:12]}` | `{g['qa_receipt_path']}` |",
		)
	lines.extend(
		[
			"",
			"## Consolidated machine-readable artifacts",
			"",
		],
	)
	for art in CONSOLIDATED_ARTIFACTS:
		lines.append(f"- `{art}`")
	lines.extend(
		[
			"",
			f"Compliance seal: `{seal_path}` (digests of consolidated outputs).",
			"",
			"WP-10 producer handoff lives under `wp-10/` (`manifest.json`, `evidence.jsonl`, `report.md`, `handoff-commit.json`).",
			"",
		],
	)
	return "\n".join(lines) + "\n"


def _one_line(text: str, limit: int = 160) -> str:
	return " ".join(text.split())[:limit]


def build_report(
	errors: list[str],
	partition: dict[str, Any],
	gate_rows: list[dict[str, Any]],
	stats: dict[str, Any],
	coverage_lines: list[str],
	od09: dict[str, Any],
	diff_info: dict[str, Any],
) -> str:
	status = "STOP" if errors else "CONSOLIDATION_COMPLETE"
	lines = [
		"# REA-WP-10 integrated audit report",
		"",
		f"**Status:** {status}",
		f"**Baseline B:** `{BASELINE_B}`",
		f"**Cutoff:** `{CUTOFF_UTC}`",
		f"**Admission tip:** `{ADMISSION_TIP}`",
		"",
		"## 1. Accepted gate receipts",
		"",
	]
	for g in gate_rows:
		lims = g.get("limitations") or []
		lines.append(
			f"- **{g['audit_gate']}** ({g['audit_wp']}): {g['verdict']}; receipt `{g['qa_receipt_path']}` @ `{g['qa_receipt_commit']}`; {len(lims)} limitation entries.",
		)
		if lims:
			for lim in lims[:3]:
				if isinstance(lim, dict):
					lines.append(f"  - {lim.get('id', '')}: {lim.get('summary', lim)}")
	lines.extend(["", "## 2. Accepted upstream evidence (selection)", ""])
	lines.append(
		"Each WP records the acceptance receipt, correction-register delta (if any), git verification, "
		"content digest, and selection rule. Fail-closed: no directory-convention picks.",
	)
	for sel in build_wp_selection_records():
		if sel.get("error"):
			lines.append(f"- **selection error**: {sel['error']}")
			continue
		label = f"REA-WP-{sel['wp']}"
		lines.append(
			f"- **{label}**: receipt `{sel['receipt_path']}` @ `{sel['receipt_commit'][:12]}` "
			f"verdict `{sel['receipt_verdict']}`; git `{sel['git_verify']}` ok={sel['git_verify_ok']}.",
		)
		if sel.get("correction_delta_ids"):
			lines.append(f"  - Correction register: {', '.join(sel['correction_delta_ids'])}.")
		if sel.get("derived_from_field"):
			lines.append(f"  - Derived from: {sel['derived_from_field']}.")
		lines.append(
			f"  - Rule: **{sel['rule']}**"
			+ (
				f" on `{sel['merge_key']}` (overlap {sel['merge_overlap']})"
				if sel["rule"] == "merge"
				else ""
			)
			+ f"; effective evidence rows **{sel['evidence_row_count']}**.",
		)
		for src in sel["sources"]:
			lines.append(
				f"  - `{AUDIT_REL}/{src['rel']}`: {src['row_count']} rows; sha256 `{src['sha256'][:12]}…` "
				f"({src['digest_binding']}).",
			)
	lines.extend(["", "## 2c. Five quantity families (never conflated)", ""])
	for q in FIVE_QUANTITY_REPRO:
		lines.append(f"- **{q['label']}**: {q['definition']} Example: {q['example']}.")
		lines.append(f"  - Reproduce: `{q['command']}`")
	lines.extend(["", "## 2b. Per work package coverage reconciliation", ""])
	wps_in_table: set[str] = set()
	for ln in coverage_lines[1:]:
		parts = ln.split("\t")
		if parts:
			wps_in_table.add(parts[0])
			lines.append(f"- {ln.replace(chr(9), ' | ')}")
	for n in range(1, 10):
		label = f"REA-WP-{n:02d}"
		if label not in wps_in_table:
			lines.append(f"- {label}: **not present** in coverage table (reconciliation defect).")
	lines.extend(
		[
			"",
			f"- G08 runtime criteria ids: {partition['g08_ids']}; G09 scenario ids: {partition['g09_ids']}; overlap: {partition['overlap_count']}.",
			"",
			"## 3. Verdict vocabulary mapping (sources)",
			"",
		],
	)
	for src in VERDICT_MAPPING_SOURCES:
		lines.append(
			f"- WP-{src['wp']}: field `{src['field']}`; pass=[{src['pass']}]; open=[{src['open']}]; source `{src['source']}`.",
		)
	lines.extend(["", "## 4. Verdict distribution (reconciles to criteria index)", ""])
	lines.append(
		"- Distribution column: `consolidated/criteria-evidence-index.tsv` field **`verdict`** "
		"(upstream `verdict` or raw `verification_status` for WP-03/WP-04; compound statuses use separate **`disposition`** column field 6). "
		"Reproduce: `cut -f5 consolidated/criteria-evidence-index.tsv | tail -n +2 | sort | uniq -c`.",
	)
	lines.append(
		"- WP-03: rows with `verification_status=VERIFIED`, `disposition=UNVERIFIED-P2-REGISTER`, "
		"`applicability=research_only` are read-only P2 register inventory — not open findings (`is_open_finding_row` is false).",
	)
	lines.append(f"- Criteria-index rows: **{stats['criteria_rows']}**.")
	lines.append(f"- Schema gaps (empty `verdict` column): **{stats['schema_gap_rows']}**.")
	for wp in sorted(stats["per_wp"]):
		parts = ", ".join(f"{k}={v}" for k, v in sorted(stats["per_wp"][wp].items()))
		lines.append(f"- WP-{wp}: {parts}")
	total_open = sum(stats["open_counts_by_verdict"].values())
	lines.append(
		f"- Open finding index population: **{total_open}** ({', '.join(f'{k}={v}' for k, v in sorted(stats['open_counts_by_verdict'].items()))}).",
	)
	lines.extend(["", "## 5. Open findings and inherited preservation rows", ""])
	for row in stats["highlight_rows"]:
		lines.append(
			f"- `{row['id']}` **{row['verdict']}** ({row['wp']}): {row['summary']} — evidence `{row['evidence_id']}`.",
		)
	lines.extend(["", f"## 6. {OD09_FINDING_CLASS_LABEL}", ""])
	lines.append(f"- {OD09_FINDING_CLASS_CAVEAT}")
	lines.append(
		"- Mechanical map: UNVERIFIED→evidence_gap; FAIL→unauthorized_regression; "
		"NOT_COMPARABLE/NOT_APPLICABLE→authorized_difference.",
	)
	for rcc, cnt in od09["verdict_od09"].items():
		lines.append(f"- {rcc}: {cnt}")
	lines.append(
		f"- FINDING rows left unclassified by OD-09 mechanical map (`gate_gap` default): "
		f"**{od09['finding_gate_gap_unclassified']}** — upstream WP-05..WP-07 `FINDING` verdicts are inventory, not OD-09 root-cause classes.",
	)
	fd = od09["fail_detail"]
	lines.append(
		f"- FAIL breakdown: **{fd['rea_wp01_historical_ci_fail']}** REA-WP-01 historical CI inventory rows "
		f"(feature/dependabot branch runs, `verification_type=classification`); "
		f"**{fd['rea_wp08_product_fail']}** REA-WP-08 product criterion FAILs.",
	)
	lines.append("- Per work package and evidence kind (FAIL / UNVERIFIED / NOT_COMPARABLE rows only):")
	for wp_label in sorted(od09["per_wp_kind"]):
		parts = ", ".join(f"{k}={v}" for k, v in sorted(od09["per_wp_kind"][wp_label].items()))
		lines.append(f"  - {wp_label}: {parts}")
	lines.extend(
		[
			"",
			"## 7. Remediation summary",
			"",
			f"- Remediation-plan entries (open verdict filter FAIL/UNVERIFIED/NOT_COMPARABLE/FINDING; **excludes NOT_APPLICABLE**): "
			f"**{stats['remediation_count']}** ({', '.join(f'{k}={v}' for k, v in sorted(stats['remediation_by_class'].items()) if v)}).",
			"- Full entries: `remediation-plan.md` (defect + required repair per row).",
			"",
			"## 8. Isolation and audit-only diff",
			"",
			f"- Delivered audit tree (HEAD vs baseline B): "
			f"`{diff_info['worktree_count_cmd']}` → **{diff_info['worktree_path_count']}** paths; "
			f"audit-tree-only={diff_info['worktree_audit_only']}.",
			"- G10 producer commit (**P2**) and handoff binding (**Z**) are pinned in `wp-10/handoff-commit.json` "
			"(`producer_output_commit`; Z is the commit that adds that file). Verify pins with "
			"`git ls-remote origin refs/heads/audit/rea-2026-12` — do not rely on SHAs embedded in this report "
			"for isolation (§8 intentionally cites only fixed audit anchors below).",
			f"- Upstream admission scope: `git diff --name-only {BASELINE_B} {ADMISSION_TIP}` → "
			f"**{diff_info['admission_path_count']}** paths (stops at admission tip; excludes WP-10 producer commits).",
			f"- Producer work lives under `{AUDIT_REL}/`.",
			"",
			"## 9. Post-cutoff metadata inventory",
			"",
			f"- Post-cutoff register rows: **{stats['post_cutoff_rows']}** "
			f"(metadata inventory; includes PR #117 `c8b3c134` advance and namespaced IDs for collisions with `delta-register.jsonl`).",
			"- Authoritative post-cutoff product deltas: `post-cutoff-delta-register.jsonl`. In-cutoff reconciliations that mention post-cutoff work also appear in `delta-register.jsonl` with classification POST_CUTOFF.",
			"",
			"## 10. Not verified / limitations",
			"",
		],
	)
	for g in gate_rows:
		lims = g.get("limitations") or []
		lines.append(
			f"- **{g['audit_gate']}**: receipt verdict `{g['verdict']}`; limitation entries on receipt: **{len(lims)}**.",
		)
	lines.append(
		f"- Open UNVERIFIED rows in findings index: **{stats['open_counts_by_verdict'].get('UNVERIFIED', 0)}** "
		f"(includes WP-03 attempt-02 `verification_status=UNVERIFIED` rows).",
	)
	lines.append(
		"- WP-01 G01 receipt documents PASS_WITH_LIMITATIONS; WP-03 G03 receipt documents 210/303 UNVERIFIED — not zero-limitation gates.",
	)
	lines.append("")
	if errors:
		lines.extend(["## Consolidation STOP / rejection findings", ""])
		for e in errors:
			lines.append(f"- {e}")
		lines.append("")
	return "\n".join(lines) + "\n"


def build_report_stats(
	findings_line_count: int,
	remediation_by_class: dict[str, int],
	remediation_count: int,
	post_cutoff_rows: int,
) -> dict[str, Any]:
	vstats = compute_verdict_stats()
	open_counts: dict[str, int] = {v: 0 for v in sorted(OPEN_FINDING_VERDICTS)}
	root_cause_counts: dict[str, int] = {}
	highlight_rows: list[dict[str, str]] = []
	for wp, row, _rel in iter_upstream_evidence():
		if not is_findings_index_row(wp, row):
			continue
		display, _ = effective_verdict(wp, row)
		open_counts[display] = open_counts.get(display, 0) + 1
		if display == "PRESERVED_UNVERIFIED":
			summary = _one_line(preserved_unverified_summary(wp, row))
		else:
			summary = _one_line(
				str(row.get("observed", "") or row.get("claim_quote", "") or row.get("expected", "")),
			)
		if display in ("FAIL", "UNVERIFIED", "NOT_COMPARABLE"):
			gate = row.get("audit_gate", f"REA-G{wp}")
			root_cause_counts[root_cause_class(display, gate)] = (
				root_cause_counts.get(root_cause_class(display, gate), 0) + 1
			)
		if display in ("FAIL", "UNVERIFIED", "NOT_COMPARABLE", "PRESERVED_UNVERIFIED"):
			highlight_rows.append(
				{
					"id": stable_id_from_row(row) or row.get("evidence_id", ""),
					"verdict": display,
					"wp": f"REA-WP-{wp}",
					"evidence_id": str(row.get("evidence_id", "")),
					"summary": summary,
				},
			)
	highlight_rows.sort(key=lambda r: (r["wp"], r["id"]))
	return {
		**vstats,
		"open_finding_rows": findings_line_count,
		"open_counts_by_verdict": open_counts,
		"remediation_count": remediation_count,
		"remediation_by_class": remediation_by_class,
		"root_cause_counts": root_cause_counts,
		"highlight_rows": highlight_rows,
		"post_cutoff_rows": post_cutoff_rows,
	}


def build_wp10_evidence(
	errors: list[str],
	partition: dict[str, Any],
	gate_rows: list[dict[str, Any]],
) -> list[dict[str, Any]]:
	rows: list[dict[str, Any]] = []
	n = 0

	def add(**kw: Any) -> None:
		nonlocal n
		n += 1
		rows.append(
			{
				"evidence_id": f"EV-WP10-CONS-{n:04d}",
				"audit_wp": "REA-WP-10",
				"audit_gate": "REA-G10",
				"source_repository": SOURCE_REPO,
				"source_commit": ADMISSION_TIP,
				"verification_type": kw.pop("verification_type", "aggregation"),
				**kw,
			},
		)

	add(
		requirement_id="G10:receipts",
		expected="nine PASS or PASS_WITH_LIMITATIONS receipts at pinned commits",
		observed=f"verified={len(gate_rows)} errors={len([e for e in errors if 'receipt' in e])}",
		verdict="REA_VERIFIED_PASS" if len(gate_rows) == 9 and not any("receipt" in e for e in errors) else "FAIL",
		command="consolidate_all.verify_receipts",
	)
	add(
		requirement_id="G10:partition",
		expected="G08 and G09 stable IDs disjoint",
		observed=json.dumps(partition, sort_keys=True),
		verdict="REA_VERIFIED_PASS" if partition["overlap_count"] == 0 else "FAIL",
		command="consolidate_all.verify_g08_g09_partition",
	)
	diff_names = [
		ln.strip()
		for ln in subprocess.check_output(
			["git", "-C", REPO_ROOT, "diff", "--name-only", BASELINE_B, ADMISSION_TIP],
			text=True,
		).splitlines()
		if ln.strip()
	]
	diff_ok = all(ln.startswith(AUDIT_REL + "/") for ln in diff_names)
	add(
		requirement_id="G10:audit_diff",
		expected="B..REV-09 only under audit tree",
		observed=f"path_count={len(diff_names)} audit_only={diff_ok}",
		verdict="REA_VERIFIED_PASS" if diff_ok else "FAIL",
		command=f"git diff --name-only {BASELINE_B} {ADMISSION_TIP}",
	)
	for rec in ACCEPTED_RECEIPTS:
		add(
			requirement_id=f"G10:upstream:{rec['gate']}",
			expected=rec["receipt_commit"],
			observed=rec["path"],
			verdict="REA_VERIFIED_PASS",
			verification_type="receipt_chain",
			upstream_evidence_id=rec["path"],
		)
	return rows


def compute_seal_denominator_block() -> dict[str, Any]:
	a02 = json.load(
		open(os.path.join(AUDIT_ROOT, "wp-01/attempt-02/manifest.json"), encoding="utf-8"),
	)
	dispositions: dict[str, int] = {}
	for wp, row, _rel in iter_upstream_evidence():
		if wp != "01":
			continue
		v = str(row.get("verdict") or criteria_index_verdict(wp, row) or "UNKNOWN")
		dispositions[v] = dispositions.get(v, 0) + 1
	return {
		"denominator_semantics": a02.get("denominator_semantics", {}),
		"frozen_denominator": a02.get("denominators", {}),
		"wp01_effective_evidence_dispositions": dict(sorted(dispositions.items())),
		"dwp01_a2_0003_assignment": "fulfilled via union wp-01/evidence.jsonl + wp-01/attempt-02/evidence.jsonl and corrected denominator_semantics in this seal",
	}


def build_compliance_seal(
	artifact_digests: dict[str, str],
	partition: dict[str, Any],
	diff_info: dict[str, Any],
) -> dict[str, Any]:
	return {
		"seal_version": "2.0.0",
		"audit_wp": "REA-WP-10",
		"audit_gate": "REA-G10",
		"baseline_B": BASELINE_B,
		"cutoff_utc": CUTOFF_UTC,
		"admission_tip": ADMISSION_TIP,
		"accepted_receipts": ACCEPTED_RECEIPTS,
		"partition": partition,
		"frozen_denominator_and_dispositions": compute_seal_denominator_block(),
		"isolation": {
			"worktree_audit_only": diff_info["worktree_audit_only"],
			"path_count": diff_info["worktree_path_count"],
			"count_command": diff_info["worktree_count_cmd"],
			"admission_path_count": diff_info["admission_path_count"],
		},
		"consolidated_artifact_sha256": dict(sorted(artifact_digests.items())),
	}


def verify_selection_derivation(errors: list[str]) -> None:
	from wp10_selection import validate_selection_config_matches_derived  # noqa: E402
	from wp10_derive import derive_selection  # noqa: E402

	sel = derive_selection()
	errors.extend(sel.errors)
	res: dict = {"checks": [], "failures": []}

	def fail(_r: dict, check: str, msg: str) -> None:
		errors.append(f"{check}: {msg}")

	def ok(_r: dict, _check: str, _msg: str = "") -> None:
		pass

	validate_selection_config_matches_derived(res, fail=fail, ok=ok)
	for f in res["failures"]:
		errors.append(f"{f['check']}: {f['message']}")


def main() -> int:
	errors: list[str] = []
	verify_selection_derivation(errors)
	gate_rows = verify_receipts(errors)
	verify_wp01_evidence_union(errors)
	verify_handoff_digests(errors)
	partition = verify_g08_g09_partition(errors)
	deltas = merge_deltas(errors)
	post_cutoff = post_cutoff_inventory()

	criteria_lines = build_criteria_index()
	findings_lines = build_findings_index()
	findings_count = max(0, len(findings_lines) - 1)
	coverage_lines = build_coverage_table()

	gate_tsv = ["gate\twp\treceipt_path\treceipt_commit\tverdict"]
	for g in sorted(gate_rows, key=lambda x: x["audit_wp"]):
		gate_tsv.append(
			tsv_row(
				[g["audit_gate"], g["audit_wp"], g["qa_receipt_path"], g["qa_receipt_commit"], g["verdict"]],
			),
		)

	os.makedirs(os.path.join(AUDIT_ROOT, "consolidated"), exist_ok=True)
	write_text(os.path.join(AUDIT_ROOT, "consolidated/criteria-evidence-index.tsv"), "\n".join(criteria_lines) + "\n")
	write_text(os.path.join(AUDIT_ROOT, "consolidated/findings-index.tsv"), "\n".join(findings_lines) + "\n")
	write_text(os.path.join(AUDIT_ROOT, "consolidated/coverage-table.tsv"), "\n".join(coverage_lines) + "\n")
	write_text(os.path.join(AUDIT_ROOT, "consolidated/gate-index.tsv"), "\n".join(gate_tsv) + "\n")
	write_jsonl(os.path.join(AUDIT_ROOT, "delta-register.jsonl"), deltas)
	write_jsonl(os.path.join(AUDIT_ROOT, "post-cutoff-delta-register.jsonl"), post_cutoff)

	remediation_md, remediation_by_class = build_remediation()
	remediation_count = sum(remediation_by_class.values())
	stats = build_report_stats(findings_count, remediation_by_class, remediation_count, len(post_cutoff))
	od09 = compute_od09_section_stats()
	diff_info = audit_diff_summary()
	write_text(os.path.join(AUDIT_ROOT, "remediation-plan.md"), remediation_md)
	report_md = build_report(errors, partition, gate_rows, stats, coverage_lines, od09, diff_info)
	write_text(os.path.join(AUDIT_ROOT, "report.md"), report_md)

	artifact_digests: dict[str, str] = {}
	for rel in CONSOLIDATED_ARTIFACTS:
		full = os.path.join(AUDIT_ROOT, rel)
		if os.path.isfile(full):
			artifact_digests[rel] = sha256_file(full)

	readme = build_readme(gate_rows, "compliance-seal.json")
	write_text(os.path.join(AUDIT_ROOT, "README.md"), readme)
	artifact_digests["README.md"] = sha256_file(os.path.join(AUDIT_ROOT, "README.md"))
	artifact_digests["report.md"] = sha256_file(os.path.join(AUDIT_ROOT, "report.md"))
	artifact_digests["remediation-plan.md"] = sha256_file(os.path.join(AUDIT_ROOT, "remediation-plan.md"))

	seal_path = "compliance-seal.json"
	seal_input = {k: v for k, v in artifact_digests.items() if k != seal_path}
	seal = build_compliance_seal(seal_input, partition, diff_info)
	write_text(os.path.join(AUDIT_ROOT, seal_path), json.dumps(seal, indent=2, sort_keys=True) + "\n")

	# wp-10 handoff payloads
	os.makedirs(os.path.join(AUDIT_ROOT, "wp-10"), exist_ok=True)
	evidence_rows = build_wp10_evidence(errors, partition, gate_rows)
	ev_path = os.path.join(AUDIT_ROOT, "wp-10/evidence.jsonl")
	write_jsonl(ev_path, evidence_rows)
	ev_sha = sha256_file(ev_path)
	findings_count = max(
		0,
		len(open(os.path.join(AUDIT_ROOT, "consolidated/findings-index.tsv"), encoding="utf-8").readlines()) - 1,
	)

	manifest = {
		"audit_wp": "REA-WP-10",
		"audit_gate": "REA-G10",
		"manifest_version": "1.0.0",
		"baseline_B": BASELINE_B,
		"cutoff_utc": CUTOFF_UTC,
		"admission_tip": ADMISSION_TIP,
		"upstream_receipts": ACCEPTED_RECEIPTS,
		"consolidation_errors": errors,
		"partition": partition,
		"artifacts": [
			{"path": "evidence.jsonl", "sha256": ev_sha},
			{"path": "report.md", "sha256": sha256_file(os.path.join(AUDIT_ROOT, "wp-10/report.md")) if os.path.isfile(os.path.join(AUDIT_ROOT, "wp-10/report.md")) else ""},
		],
		"coverage": {
			"upstream_gates": 9,
			"open_finding_rows": findings_count,
			"remediation_rows": remediation_count,
			"criteria_rows": stats["criteria_rows"],
			"schema_gap_rows": stats["schema_gap_rows"],
			"delta_rows": len(deltas),
			"post_cutoff_rows": len(post_cutoff),
		},
		"verdict_mapping_sources": VERDICT_MAPPING_SOURCES,
	}
	write_text(os.path.join(AUDIT_ROOT, "wp-10/report.md"), report_md)
	manifest["artifacts"] = [
		{"path": "evidence.jsonl", "sha256": ev_sha},
		{"path": "report.md", "sha256": sha256_file(os.path.join(AUDIT_ROOT, "wp-10/report.md"))},
	]
	man_path = os.path.join(AUDIT_ROOT, "wp-10/manifest.json")
	write_text(man_path, json.dumps(manifest, indent=2, sort_keys=True) + "\n")
	man_sha = sha256_file(man_path)

	if errors:
		write_text(
			os.path.join(AUDIT_ROOT, "wp-10/consolidation-stop.json"),
			json.dumps({"errors": errors}, indent=2) + "\n",
		)
		print("CONSOLIDATION STOP:", file=sys.stderr)
		for e in errors:
			print(f"  - {e}", file=sys.stderr)
		return 2
	print("consolidation ok")
	print(f"manifest_sha256={man_sha}")
	print(f"evidence_sha256={ev_sha}")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())