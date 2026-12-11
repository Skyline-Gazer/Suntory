"""Accepted upstream evidence selection — pinned rules, validator hooks (WP-10 r6 addendum)."""
from __future__ import annotations

import json
import os
import subprocess
from typing import Any

from wp10_config import (
	ACCEPTED_RECEIPTS,
	ADMISSION_TIP,
	AUDIT_REL,
	AUDIT_ROOT,
	DELTA_SOURCES,
	REPO_ROOT,
	UPSTREAM_EVIDENCE,
)
from wp10_io import sha256_file, tsv_split_line

ALLOWED_UPSTREAM_REL = frozenset(spec["rel"] for spec in UPSTREAM_EVIDENCE)

# Paths that must never appear as consolidation inputs (rejected / superseded attempts).
REJECTED_UPSTREAM_REL = frozenset(
	{
		"wp-03/evidence.jsonl",
		"wp-02/evidence.jsonl",
		"wp-02/qa-receipt.json",
	},
)

CORRECTION_DELTA_BY_WP: dict[str, list[str]] = {
	"01": [
		"D-WP01-A2-0003",
	],
	"02": [
		"WP02-DELTA-A04-0001",
	],
}

NEXT_GATE_GIT_PIN: dict[str, tuple[str, str]] = {
	"02": (
		"immutable_inputs.g03_base_commit",
		"62f8e318e3831bc37795073829d5b6193f72c145",
	),
}


def _git(*args: str) -> str:
	return subprocess.check_output(["git", "-C", REPO_ROOT, *args], text=True).strip()


def git_ancestor(ancestor: str, descendant: str) -> bool:
	if not ancestor or not descendant:
		return False
	return (
		subprocess.run(
			["git", "-C", REPO_ROOT, "merge-base", "--is-ancestor", ancestor, descendant],
			capture_output=True,
		).returncode
		== 0
	)


def upstream_delta_ids_from_sources() -> set[str]:
	ids: set[str] = set()
	for rel in DELTA_SOURCES:
		path = os.path.join(AUDIT_ROOT, rel)
		if not os.path.isfile(path):
			continue
		for ln in open(path, encoding="utf-8"):
			if not ln.strip():
				continue
			row = json.loads(ln)
			did = row.get("delta_id") or row.get("id")
			if did:
				ids.add(str(did))
	return ids


def merged_delta_ids(root: str) -> set[str]:
	path = os.path.join(root, "delta-register.jsonl")
	if not os.path.isfile(path):
		return set()
	ids: set[str] = set()
	for ln in open(path, encoding="utf-8"):
		if not ln.strip():
			continue
		row = json.loads(ln)
		did = row.get("delta_id") or row.get("id")
		if did:
			ids.add(str(did))
	return ids


def evidence_digest_bindings(wp: str, rel: str) -> tuple[str, str]:
	"""Return (sha256, binding_source) for an evidence file."""
	full = os.path.join(AUDIT_ROOT, rel)
	digest = sha256_file(full) if os.path.isfile(full) else ""
	binding = ""
	if wp == "01" and rel == "wp-01/attempt-02/evidence.jsonl":
		rpath = os.path.join(AUDIT_ROOT, "wp-01/attempt-02/qa-receipt-v2.json")
		if os.path.isfile(rpath):
			r = json.load(open(rpath, encoding="utf-8"))
			want = str((r.get("immutable_inputs") or {}).get("evidence_jsonl_sha256", ""))
			if want:
				binding = f"wp-01/attempt-02/qa-receipt-v2.json immutable_inputs.evidence_jsonl_sha256"
				if digest and digest != want:
					return digest, f"MISMATCH want {want[:12]}"
	elif wp == "01" and rel == "wp-01/evidence.jsonl":
		mp = os.path.join(AUDIT_ROOT, "wp-01/manifest.json")
		if os.path.isfile(mp):
			m = json.load(open(mp, encoding="utf-8"))
			for art in m.get("artifacts") or []:
				if isinstance(art, dict) and art.get("path") == "evidence.jsonl" and art.get("sha256"):
					want = str(art["sha256"])
					binding = "wp-01/manifest.json artifacts.evidence.jsonl.sha256"
					if digest and digest != want:
						return digest, f"MISMATCH want {want[:12]}"
					break
	return digest, binding or "local sha256 only"


def build_wp_selection_records() -> list[dict[str, Any]]:
	"""Per-WP selection row for report §2 (verified at consolidation time)."""
	by_wp: dict[str, list[dict[str, str]]] = {}
	for spec in UPSTREAM_EVIDENCE:
		by_wp.setdefault(spec["wp"], []).append(spec)
	records: list[dict[str, Any]] = []
	for rec in ACCEPTED_RECEIPTS:
		wp = rec["wp"]
		sources = by_wp.get(wp, [])
		src_rows: list[dict[str, Any]] = []
		row_count = 0
		for spec in sources:
			rel = spec["rel"]
			n = sum(1 for ln in open(os.path.join(AUDIT_ROOT, rel), encoding="utf-8") if ln.strip())
			row_count += n
			dig, bind = evidence_digest_bindings(wp, rel)
			src_rows.append(
				{
					"rel": rel,
					"row_count": n,
					"sha256": dig,
					"digest_binding": bind,
					"selection_rule": spec.get("selection_rule", ""),
				},
			)
		if wp == "01":
			rule = "merge"
			merge_key = "evidence_id"
			merge_overlap = "zero"
			effective_rows = row_count
		else:
			rule = "replace"
			merge_key = ""
			merge_overlap = ""
			effective_rows = row_count if len(sources) == 1 else row_count
		git_rel = f"merge-base --is-ancestor {rec['receipt_commit'][:12]}… {ADMISSION_TIP[:12]}…"
		git_ok = git_ancestor(rec["receipt_commit"], ADMISSION_TIP)
		pin = NEXT_GATE_GIT_PIN.get(wp)
		pin_line = ""
		if pin:
			pin_line = f"{pin[0]}={pin[1][:12]}…"
		records.append(
			{
				"wp": wp,
				"receipt_path": rec["path"],
				"receipt_commit": rec["receipt_commit"],
				"receipt_verdict": _receipt_verdict(rec["path"]),
				"correction_delta_ids": CORRECTION_DELTA_BY_WP.get(wp, []),
				"git_verify": git_rel,
				"git_verify_ok": git_ok,
				"next_gate_pin": pin_line,
				"rule": rule,
				"merge_key": merge_key,
				"merge_overlap": merge_overlap,
				"sources": src_rows,
				"evidence_row_count": effective_rows,
			},
		)
	return records


def _receipt_verdict(path: str) -> str:
	full = os.path.join(REPO_ROOT, path)
	if not os.path.isfile(full):
		return ""
	return str(json.load(open(full, encoding="utf-8")).get("verdict", ""))


def validate_upstream_rel_in_criteria(root: str, res: dict, *, fail, ok) -> None:
	"""Fail if criteria index cites a rejected or non-allowed evidence path."""
	path = os.path.join(root, "consolidated/criteria-evidence-index.tsv")
	if not os.path.isfile(path):
		return
	bad: list[str] = []
	for i, ln in enumerate(open(path, encoding="utf-8")):
		if i == 0 or not ln.strip():
			continue
		parts = tsv_split_line(ln.rstrip("\n"))
		if len(parts) < 8:
			continue
		rel = parts[7].strip()
		if rel in REJECTED_UPSTREAM_REL or rel not in ALLOWED_UPSTREAM_REL:
			bad.append(f"L{i+1}:{rel}")
	if bad:
		fail(res, "upstream_evidence_path_accepted", ",".join(bad[:5]))
	else:
		ok(res, "upstream_evidence_path_accepted", str(len(ALLOWED_UPSTREAM_REL)))


def validate_accepted_receipt_pins(root: str, res: dict, *, fail, ok) -> None:
	gate_path = os.path.join(root, "consolidated/gate-index.tsv")
	seal_path = os.path.join(root, "compliance-seal.json")
	if not os.path.isfile(gate_path):
		fail(res, "accepted_receipt_pins", "missing gate-index")
		return
	rows: dict[str, tuple[str, str]] = {}
	for i, ln in enumerate(open(gate_path, encoding="utf-8")):
		if i == 0 or not ln.strip():
			continue
		parts = tsv_split_line(ln.rstrip("\n"))
		if len(parts) < 5:
			continue
		wp_label = parts[1]
		rows[wp_label] = (parts[2], parts[3])
	for rec in ACCEPTED_RECEIPTS:
		label = f"REA-WP-{rec['wp']}"
		got = rows.get(label)
		if not got or got[0] != rec["path"] or got[1] != rec["receipt_commit"]:
			fail(
				res,
				"accepted_receipt_pins",
				f"{label} want {rec['path']}@{rec['receipt_commit'][:8]}",
			)
			return
	if os.path.isfile(seal_path):
		seal = json.load(open(seal_path, encoding="utf-8"))
		for srec in seal.get("accepted_receipts") or []:
			wp = str(srec.get("wp", "")).zfill(2)
			want = next((r for r in ACCEPTED_RECEIPTS if r["wp"] == wp), None)
			if not want:
				continue
			if srec.get("path") != want["path"] or srec.get("receipt_commit") != want["receipt_commit"]:
				fail(res, "accepted_receipt_pins", f"seal G{want['gate'][1:]}")
				return
	ok(res, "accepted_receipt_pins", "gate-index+seal")


def validate_upstream_deltas_merged(root: str, res: dict, *, fail, ok) -> None:
	want = upstream_delta_ids_from_sources()
	have = merged_delta_ids(root)
	missing = sorted(want - have)
	if missing:
		fail(res, "upstream_delta_register_closure", missing[0])
	else:
		ok(res, "upstream_delta_register_closure", str(len(want)))


def validate_wp01_coverage_denominator(root: str, res: dict, *, fail, ok) -> None:
	manifest = json.load(
		open(os.path.join(AUDIT_ROOT, "wp-01/attempt-02/manifest.json"), encoding="utf-8"),
	)
	d = manifest.get("denominators") or {}
	want_assigned = str(d.get("frozen_assigned_total", ""))
	want_effective = str(d.get("total_effective_evidence_rows", ""))
	cov_path = os.path.join(root, "consolidated/coverage-table.tsv")
	if not cov_path or not os.path.isfile(cov_path):
		fail(res, "coverage_wp01_denominator", "missing coverage")
		return
	metrics: dict[str, tuple[str, str]] = {}
	for i, ln in enumerate(open(cov_path, encoding="utf-8")):
		if i == 0 or not ln.strip() or not ln.startswith("REA-WP-01"):
			continue
		parts = tsv_split_line(ln.rstrip("\n"))
		if len(parts) >= 5:
			metrics[parts[2]] = (parts[3], parts[4])
	fa = metrics.get("frozen_assigned_total")
	eff = metrics.get("effective_evidence_rows")
	if not fa or fa[0] != want_assigned or fa[1] != want_assigned:
		fail(res, "coverage_wp01_denominator", f"frozen_assigned want {want_assigned}")
	elif not eff or eff[0] != want_effective or eff[1] != want_effective:
		fail(res, "coverage_wp01_denominator", f"effective want {want_effective}")
	else:
		ok(res, "coverage_wp01_denominator", want_assigned)


FIVE_QUANTITY_REPRO: list[dict[str, str]] = [
	{
		"label": "evidence row count",
		"definition": "Rows in the effective upstream evidence set consolidated into the criteria index.",
		"example": "WP-01 effective 10,064",
		"command": f"jq '.denominators.total_effective_evidence_rows' {AUDIT_REL}/wp-01/attempt-02/manifest.json",
	},
	{
		"label": "coverage denominator",
		"definition": "Assigned source IDs (auxiliary and process evidence reported separately, never folded in).",
		"example": "WP-01 frozen_assigned_total 10,017; auxiliary 29; process 18",
		"command": f"grep '^REA-WP-01' {AUDIT_REL}/consolidated/coverage-table.tsv | grep -E 'frozen_assigned|auxiliary|process'",
	},
	{
		"label": "criterion verdict",
		"definition": "Per-row verdict in criteria-evidence-index.tsv field 5.",
		"example": "WP-03 UNVERIFIED / VERIFIED counts",
		"command": f"cut -f5 {AUDIT_REL}/consolidated/criteria-evidence-index.tsv | tail -n +2 | sort | uniq -c",
	},
	{
		"label": "disposition count",
		"definition": "Per-disposition tallies from upstream manifests (not the criteria verdict column).",
		"example": "WP-03 disposition_counts in attempt-02 manifest",
		"command": f"jq '.disposition_counts' {AUDIT_REL}/wp-03/attempt-02/manifest.json",
	},
	{
		"label": "gate verdict",
		"definition": "PASS / PASS_WITH_LIMITATIONS / FAIL from the accepted QA receipt per gate.",
		"example": "Nine rows in gate-index.tsv",
		"command": f"cut -f5 {AUDIT_REL}/consolidated/gate-index.tsv | tail -n +2 | sort | uniq -c",
	},
]