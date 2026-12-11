"""Selection validation: derive from receipt chain, compare config and artifacts."""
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
from wp10_derive import (
	_receipt_json_at_commit,
	allowed_upstream_rel,
	bound_digest_for_evidence,
	delta_ids_from_derived,
	derive_selection,
)
from wp10_io import sha256_file, tsv_split_line

CORRECTION_DELTA_BY_WP: dict[str, list[str]] = {
	"01": ["D-WP01-A2-0003"],
	"02": ["WP02-DELTA-A04-0001"],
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


def get_derived_selection() -> Any:
	sel = derive_selection()
	return sel


def validate_selection_config_matches_derived(res: dict, *, fail, ok) -> Any:
	sel = derive_selection()
	if sel.errors:
		fail(res, "selection_config_matches_derived", sel.errors[0])
		return sel
	for rec in sel.receipts:
		cfg = next((r for r in ACCEPTED_RECEIPTS if r["wp"] == rec.wp), None)
		if not cfg:
			fail(res, "selection_config_matches_derived", f"WP-{rec.wp}:missing config receipt")
			return sel
		if cfg["path"] != rec.receipt_path or cfg["receipt_commit"] != rec.receipt_commit:
			fail(
				res,
				"selection_config_matches_derived",
				f"WP-{rec.wp}:config {cfg['receipt_commit'][:8]} derived {rec.receipt_commit[:8]} ({rec.derived_from_field})",
			)
			return sel
		der_ev = sorted(sel.evidence_by_wp.get(rec.wp, []))
		cfg_ev = sorted(x["rel"] for x in UPSTREAM_EVIDENCE if x["wp"] == rec.wp)
		if der_ev != cfg_ev:
			fail(
				res,
				"selection_config_matches_derived",
				f"WP-{rec.wp}:evidence config={cfg_ev} derived={der_ev}",
			)
			return sel
	der_d = sorted(sel.delta_register_paths)
	cfg_d = sorted(DELTA_SOURCES)
	missing_cfg = sorted(set(der_d) - set(cfg_d))
	extra_cfg = sorted(set(cfg_d) - set(der_d))
	if missing_cfg:
		fail(res, "selection_config_matches_derived", f"DELTA_SOURCES missing {missing_cfg[0]}")
		return sel
	if extra_cfg:
		fail(res, "selection_config_matches_derived", f"DELTA_SOURCES extra {extra_cfg[0]}")
		return sel
	ok(res, "selection_config_matches_derived", "9 receipts")
	return sel


def validate_derived_delta_registers_present(res: dict, sel: Any, *, fail, ok) -> None:
	if sel.errors:
		fail(res, "derived_delta_registers_present", sel.errors[0])
		return
	for rel in sel.delta_register_paths:
		if not os.path.isfile(os.path.join(AUDIT_ROOT, rel)):
			fail(res, "derived_delta_registers_present", rel)
			return
	ok(res, "derived_delta_registers_present", str(len(sel.delta_register_paths)))


def validate_accepted_evidence_digest(res: dict, sel: Any, *, fail, ok) -> None:
	if sel.errors:
		fail(res, "accepted_evidence_digest", sel.errors[0])
		return
	for wp, rels in sorted(sel.evidence_by_wp.items()):
		for rel in rels:
			full = os.path.join(AUDIT_ROOT, rel)
			want, bind = bound_digest_for_evidence(wp, rel, sel)
			if not want:
				fail(res, "accepted_evidence_digest", f"WP-{wp}:{rel}:unbound")
				return
			if not os.path.isfile(full):
				fail(res, "accepted_evidence_digest", f"WP-{wp}:{rel}:missing")
				return
			got = sha256_file(full)
			if got != want:
				fail(
					res,
					"accepted_evidence_digest",
					f"WP-{wp}:{rel}:want {want[:12]} got {got[:12]} ({bind})",
				)
				return
	ok(res, "accepted_evidence_digest", "10 files")


def validate_selection_provenance_resolves(res: dict, sel: Any, *, fail, ok) -> None:
	if sel.errors:
		fail(res, "selection_provenance_resolves", sel.errors[0])
		return
	g09 = sel.receipt_for_wp("09")
	g02 = sel.receipt_for_wp("02")
	for rec in sel.receipts:
		if rec.wp == "09":
			continue
		if rec.wp == "08":
			if not g09:
				fail(res, "selection_provenance_resolves", "WP-08:no G09")
				return
			try:
				payload = _receipt_json_at_commit(g09.receipt_commit, g09.receipt_path)
			except subprocess.CalledProcessError:
				fail(res, "selection_provenance_resolves", "WP-08:G09 git show")
				return
			pin = str((payload.get("immutable_inputs") or {}).get("admission_base", "")).strip()
			if pin != rec.derived_from_commit:
				fail(res, "selection_provenance_resolves", f"WP-08:pin {pin[:8]}")
				return
			if not _is_ancestor(pin, rec.receipt_commit) or not _is_ancestor(rec.receipt_commit, g09.receipt_commit):
				fail(res, "selection_provenance_resolves", "WP-08:ancestry")
				return
			continue
		if rec.wp == "01":
			if not g02 or not rec.provenance_read_path:
				fail(res, "selection_provenance_resolves", "WP-01:missing anchor")
				return
			try:
				payload = _receipt_json_at_commit(rec.provenance_read_commit, rec.provenance_read_path)
			except subprocess.CalledProcessError:
				fail(res, "selection_provenance_resolves", "WP-01:G03 git show")
				return
			got = str((payload.get("immutable_inputs") or {}).get("g03_base_commit", "")).strip()
			if got != g02.receipt_commit:
				fail(
					res,
					"selection_provenance_resolves",
					f"WP-01:g03_base {got[:8]} want G02 {g02.receipt_commit[:8]}",
				)
				return
			if not _is_ancestor(rec.receipt_commit, g02.receipt_commit):
				fail(res, "selection_provenance_resolves", "WP-01:not ancestor of G02")
				return
			continue
		if not rec.provenance_read_path or not rec.provenance_field:
			fail(res, "selection_provenance_resolves", f"WP-{rec.wp}:no provenance")
			return
		try:
			payload = _receipt_json_at_commit(rec.provenance_read_commit, rec.provenance_read_path)
		except subprocess.CalledProcessError:
			fail(res, "selection_provenance_resolves", f"WP-{rec.wp}:git show")
			return
		prov_field = rec.provenance_field  # control:provenance_field
		got = str((payload.get("immutable_inputs") or {}).get(prov_field, "")).strip()
		if got != rec.receipt_commit:
			fail(
				res,
				"selection_provenance_resolves",
				f"WP-{rec.wp}:{prov_field} {got[:8]} want {rec.receipt_commit[:8]}",
			)
			return
	ok(res, "selection_provenance_resolves", "9 receipts")


def _is_ancestor(ancestor: str, descendant: str) -> bool:
	return git_ancestor(ancestor, descendant)


def validate_derived_receipt_pins(root: str, res: dict, sel: Any, *, fail, ok) -> None:
	if sel.errors:
		fail(res, "accepted_receipt_pins", sel.errors[0])
		return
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
		if len(parts) >= 4:
			rows[parts[1]] = (parts[2], parts[3])
	for rec in sel.receipts:
		label = f"REA-WP-{rec.wp}"
		got = rows.get(label)
		if not got or got[0] != rec.receipt_path or got[1] != rec.receipt_commit:
			fail(
				res,
				"accepted_receipt_pins",
				f"{label}:artifact {got} derived {rec.receipt_path}@{rec.receipt_commit[:8]}",
			)
			return
	if os.path.isfile(seal_path):
		seal = json.load(open(seal_path, encoding="utf-8"))
		for rec in sel.receipts:
			srec = next((s for s in seal.get("accepted_receipts") or [] if str(s.get("wp")) == rec.wp), None)
			if not srec:
				fail(res, "accepted_receipt_pins", f"seal WP-{rec.wp} missing")
				return
			if srec.get("path") != rec.receipt_path or srec.get("receipt_commit") != rec.receipt_commit:
				fail(res, "accepted_receipt_pins", f"seal WP-{rec.wp} mismatch derived")
				return
	ok(res, "accepted_receipt_pins", "gate-index+seal vs derivation")


def validate_derived_evidence_paths(root: str, res: dict, sel: Any, *, fail, ok) -> None:
	if sel.errors:
		fail(res, "upstream_evidence_path_accepted", sel.errors[0])
		return
	allowed = allowed_upstream_rel(sel)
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
		if rel not in allowed:
			wp = parts[1].replace("REA-WP-", "")
			bad.append(f"WP-{wp}:{rel}")
	if bad:
		fail(res, "upstream_evidence_path_accepted", bad[0])
	else:
		ok(res, "upstream_evidence_path_accepted", str(len(allowed)))


def validate_upstream_rel_in_criteria(root: str, res: dict, *, fail, ok) -> None:
	sel = derive_selection()
	validate_derived_evidence_paths(root, res, sel, fail=fail, ok=ok)


def validate_accepted_receipt_pins(root: str, res: dict, *, fail, ok) -> None:
	sel = derive_selection()
	validate_derived_receipt_pins(root, res, sel, fail=fail, ok=ok)


def validate_upstream_deltas_merged(root: str, res: dict, *, fail, ok) -> None:
	sel = derive_selection()
	validate_derived_delta_registers_present(res, sel, fail=fail, ok=ok)
	if any(f.get("check") == "derived_delta_registers_present" for f in res["failures"]):
		return
	if sel.errors:
		fail(res, "upstream_delta_register_closure", sel.errors[0])
		return
	want = delta_ids_from_derived(sel)
	have: set[str] = set()
	dpath = os.path.join(root, "delta-register.jsonl")
	if os.path.isfile(dpath):
		for ln in open(dpath, encoding="utf-8"):
			if not ln.strip():
				continue
			row = json.loads(ln)
			did = row.get("delta_id") or row.get("id")
			if did:
				have.add(str(did))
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
	if not os.path.isfile(cov_path):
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


def evidence_digest_bindings(wp: str, rel: str) -> tuple[str, str]:
	sel = derive_selection()
	want, bind = bound_digest_for_evidence(wp, rel, sel)
	full = os.path.join(AUDIT_ROOT, rel)
	if not os.path.isfile(full):
		return "", bind or "missing file"
	digest = sha256_file(full)
	if want and digest != want:
		return digest, f"MISMATCH {bind}"
	return digest, bind


def build_wp_selection_records() -> list[dict[str, Any]]:
	sel = derive_selection()
	if sel.errors:
		return [{"wp": "ERR", "error": e} for e in sel.errors]
	records: list[dict[str, Any]] = []
	for rec in sel.receipts:
		src_rows: list[dict[str, Any]] = []
		row_count = 0
		for rel in sel.evidence_by_wp.get(rec.wp, []):
			n = sum(1 for ln in open(os.path.join(AUDIT_ROOT, rel), encoding="utf-8") if ln.strip())
			row_count += n
			dig, bind = evidence_digest_bindings(rec.wp, rel)
			src_rows.append({"rel": rel, "row_count": n, "sha256": dig, "digest_binding": bind})
		if rec.wp == "01":
			rule, merge_key, merge_overlap = "merge", "evidence_id", "zero"
		else:
			rule, merge_key, merge_overlap = "replace", "", ""
		records.append(
			{
				"wp": rec.wp,
				"receipt_path": rec.receipt_path,
				"receipt_commit": rec.receipt_commit,
				"receipt_verdict": _receipt_verdict(rec.receipt_path),
				"correction_delta_ids": CORRECTION_DELTA_BY_WP.get(rec.wp, []),
				"derived_from_field": rec.derived_from_field,
				"git_verify": f"merge-base --is-ancestor {rec.receipt_commit[:12]}… {ADMISSION_TIP[:12]}…",
				"git_verify_ok": git_ancestor(rec.receipt_commit, ADMISSION_TIP),
				"rule": rule,
				"merge_key": merge_key,
				"merge_overlap": merge_overlap,
				"sources": src_rows,
				"evidence_row_count": row_count,
			},
		)
	return records


def _receipt_verdict(path: str) -> str:
	full = os.path.join(REPO_ROOT, path)
	if not os.path.isfile(full):
		return ""
	return str(json.load(open(full, encoding="utf-8")).get("verdict", ""))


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