#!/usr/bin/env python3
"""Negative controls for validate_wp10.py (one firing control per validator check)."""
from __future__ import annotations

import argparse
import json
import os
import shutil
import sys
import tempfile
from typing import Any

SCRIPT_DIR = os.path.dirname(__file__)
AUDIT_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))

WP10_CONFIG = os.path.join(SCRIPT_DIR, "wp10_config.py")
WP10_DERIVE = os.path.join(SCRIPT_DIR, "wp10_derive.py")
WP10_SELECTION = os.path.join(SCRIPT_DIR, "wp10_selection.py")


def _patch_wp10_config(old: str, new: str) -> str:
	text = open(WP10_CONFIG, encoding="utf-8").read()
	if old not in text:
		raise ValueError(f"patch marker missing: {old[:60]!r}")
	open(WP10_CONFIG, "w", encoding="utf-8").write(text.replace(old, new, 1))
	return text


SANDBOX_PATHS = [
	"consolidated",
	"compliance-seal.json",
	"report.md",
	"remediation-plan.md",
	"delta-register.jsonl",
	"post-cutoff-delta-register.jsonl",
	"README.md",
	"wp-10/manifest.json",
	"wp-10/evidence.jsonl",
	"wp-10/report.md",
]


def new_sandbox(parent: str, name: str) -> str:
	work = os.path.join(parent, name)
	for rel in SANDBOX_PATHS:
		src = os.path.join(AUDIT_ROOT, rel)
		dst = os.path.join(work, rel)
		if os.path.isdir(src):
			shutil.copytree(src, dst, dirs_exist_ok=True)
		elif os.path.isfile(src):
			os.makedirs(os.path.dirname(dst), exist_ok=True)
			shutil.copy2(src, dst)
	return work


def record(
	results: list[dict],
	*,
	control: str,
	expect_check: str,
	res: dict,
) -> None:
	failed = [f["check"] for f in res["failures"]]
	fired = not res["ok"] and expect_check in failed
	results.append(
		{
			"control": control,
			"expect_check": expect_check,
			"fired": fired,
			"failed_checks": failed,
		},
	)


def main() -> int:
	p = argparse.ArgumentParser()
	p.add_argument("--git-commit", default="HEAD")
	args = p.parse_args()
	sys.path.insert(0, SCRIPT_DIR)
	import importlib

	import validate_wp10
	import wp10_config
	import wp10_derive
	import wp10_selection

	def run_validate(work: str, git_commit: str, *, require_handoff: bool = False, **kw: Any) -> dict:
		importlib.reload(wp10_config)
		importlib.reload(wp10_derive)
		importlib.reload(wp10_selection)
		importlib.reload(validate_wp10)
		return validate_wp10.validate_tree(work, git_commit, require_handoff=require_handoff, **kw)

	results: list[dict] = []
	with tempfile.TemporaryDirectory() as td:
		work = new_sandbox(td, "w_criteria_tsv")
		cp = os.path.join(work, "consolidated/criteria-evidence-index.tsv")
		clines = open(cp, encoding="utf-8").readlines()
		if len(clines) > 1:
			clines[1] = clines[1].rstrip("\n") + "\textra\n"
			open(cp, "w", encoding="utf-8").writelines(clines)
		record(
			results,
			control="criteria_tsv_field_count",
			expect_check="tsv_field_count:consolidated/criteria-evidence-index.tsv",
			res=run_validate(work, args.git_commit, require_handoff=False),
		)

		work = new_sandbox(td, "w_findings_tsv")
		fpath = os.path.join(work, "consolidated/findings-index.tsv")
		lines = open(fpath, encoding="utf-8").readlines()
		if len(lines) > 1:
			parts = lines[1].split("\t")
			if len(parts) >= 7:
				parts[6] = parts[6].rstrip("\n") + "\nembedded newline"
				lines[1] = "\t".join(parts) + "\n"
				open(fpath, "w", encoding="utf-8").writelines(lines)
		record(
			results,
			control="findings_tsv_field_count",
			expect_check="tsv_field_count:consolidated/findings-index.tsv",
			res=run_validate(work, args.git_commit, require_handoff=False),
		)

		work = new_sandbox(td, "w_coverage_tsv")
		covp = os.path.join(work, "consolidated/coverage-table.tsv")
		covlines = open(covp, encoding="utf-8").readlines()
		if len(covlines) > 1:
			covlines[1] = covlines[1].rstrip("\n") + "\textra\n"
			open(covp, "w", encoding="utf-8").writelines(covlines)
		record(
			results,
			control="coverage_tsv_field_count",
			expect_check="tsv_field_count:consolidated/coverage-table.tsv",
			res=run_validate(work, args.git_commit, require_handoff=False),
		)

		work = new_sandbox(td, "w_gate_tsv")
		gpath = os.path.join(work, "consolidated/gate-index.tsv")
		glines = open(gpath, encoding="utf-8").readlines()
		if len(glines) > 1:
			glines[1] = glines[1].rstrip("\n") + "\textra\n"
			open(gpath, "w", encoding="utf-8").writelines(glines)
		record(
			results,
			control="gate_tsv_field_count",
			expect_check="tsv_field_count:consolidated/gate-index.tsv",
			res=run_validate(work, args.git_commit, require_handoff=False),
		)

		work = new_sandbox(td, "w_no_findings")
		os.remove(os.path.join(work, "consolidated/findings-index.tsv"))
		record(
			results,
			control="remove_findings_index",
			expect_check="findings_index_present",
			res=run_validate(work, args.git_commit, require_handoff=False),
		)

		work = new_sandbox(td, "w_no_criteria")
		os.remove(os.path.join(work, "consolidated/criteria-evidence-index.tsv"))
		record(
			results,
			control="remove_criteria_index",
			expect_check="criteria_index_present",
			res=run_validate(work, args.git_commit, require_handoff=False),
		)

		work = new_sandbox(td, "w_cov")
		cov4 = os.path.join(work, "consolidated/coverage-table.tsv")
		clines = open(cov4, encoding="utf-8").readlines()
		clines = [clines[0]] + [ln for ln in clines[1:] if not ln.startswith("REA-WP-01\t")]
		open(cov4, "w", encoding="utf-8").writelines(clines)
		record(
			results,
			control="remove_coverage_wp01",
			expect_check="coverage_nine_wps",
			res=run_validate(work, args.git_commit, require_handoff=False),
		)

		work = new_sandbox(td, "w_delta_dup")
		dpath = os.path.join(work, "delta-register.jsonl")
		dlines = open(dpath, encoding="utf-8").readlines()
		if dlines:
			open(dpath, "a", encoding="utf-8").write(dlines[0])
		record(
			results,
			control="duplicate_delta_id",
			expect_check="delta_unique_ids",
			res=run_validate(work, args.git_commit, require_handoff=False),
		)

		work = new_sandbox(td, "w_find_row")
		fpath = os.path.join(work, "consolidated/findings-index.tsv")
		lines = open(fpath, encoding="utf-8").readlines()
		if len(lines) > 2:
			open(fpath, "w", encoding="utf-8").writelines([lines[0], *lines[2:]])
		record(
			results,
			control="remove_findings_row",
			expect_check="open_finding_rows_reconciles",
			res=run_validate(work, args.git_commit, require_handoff=False),
		)

		work = new_sandbox(td, "w_gate_rows")
		gpath = os.path.join(work, "consolidated/gate-index.tsv")
		glines = open(gpath, encoding="utf-8").readlines()
		if len(glines) > 2:
			open(gpath, "w", encoding="utf-8").writelines([glines[0], *glines[2:]])
		record(
			results,
			control="remove_gate_row",
			expect_check="gate_index_nine_rows",
			res=run_validate(work, args.git_commit, require_handoff=False),
		)

		work = new_sandbox(td, "w_gate_path")
		gpath = os.path.join(work, "consolidated/gate-index.tsv")
		glines = open(gpath, encoding="utf-8").readlines()
		if len(glines) > 1:
			parts = glines[1].strip().split("\t")
			parts[2] = "docs/audit/retrospective-2026-12/wp-99/missing-receipt.json"
			glines[1] = "\t".join(parts) + "\n"
			open(gpath, "w", encoding="utf-8").writelines(glines)
		record(
			results,
			control="corrupt_gate_receipt_path",
			expect_check="gate_receipt_paths",
			res=run_validate(work, args.git_commit, require_handoff=False),
		)

		work = new_sandbox(td, "w_no_seal")
		os.remove(os.path.join(work, "compliance-seal.json"))
		record(
			results,
			control="remove_compliance_seal",
			expect_check="compliance_seal_present",
			res=run_validate(work, args.git_commit, require_handoff=False),
		)

		work = new_sandbox(td, "w_no_manifest")
		os.remove(os.path.join(work, "wp-10/manifest.json"))
		record(
			results,
			control="remove_wp10_manifest",
			expect_check="wp10_handoff_blobs",
			res=run_validate(work, args.git_commit, require_handoff=False),
		)

		work = new_sandbox(td, "w_audit_only")
		record(
			results,
			control="inject_product_path_diff",
			expect_check="audit_only_diff",
			res=run_validate(
				work,
				args.git_commit,
				require_handoff=False,
				sandbox_diff_paths=["README.md"],
			),
		)

		work = new_sandbox(td, "w_seal_digest")
		os.remove(os.path.join(work, "README.md"))
		record(
			results,
			control="remove_sealed_readme",
			expect_check="seal_digest_match",
			res=run_validate(work, args.git_commit, require_handoff=False),
		)

		work = new_sandbox(td, "w_fake_sha")
		rpath = os.path.join(work, "report.md")
		rbody = open(rpath, encoding="utf-8").read()
		fake = "deadbeefdeadbeefdeadbeefdeadbeefdeadbeef"
		marker = "## 8. Isolation and audit-only diff"
		if marker in rbody:
			rbody = rbody.replace(
				marker,
				f"{marker}\n\n- Fabricated audit anchor (control): `{fake}`\n",
				1,
			)
			open(rpath, "w", encoding="utf-8").write(rbody)
			open(os.path.join(work, "wp-10/report.md"), "w", encoding="utf-8").write(rbody)
		record(
			results,
			control="fabricated_report_audit_sha",
			expect_check="cited_audit_anchors_resolve",
			res=run_validate(work, args.git_commit, require_handoff=False),
		)

		work = new_sandbox(td, "w_rejected_upstream_rel")
		cfg_saved = _patch_wp10_config(
			'"rel": "wp-03/attempt-02/evidence.jsonl",',
			'"rel": "wp-03/evidence.jsonl",',
		)
		try:
			record(
				results,
				control="reject_superseded_wp03_evidence_path",
				expect_check="selection_config_matches_derived",
				res=run_validate(work, args.git_commit, require_handoff=False),
			)
		finally:
			open(WP10_CONFIG, "w", encoding="utf-8").write(cfg_saved)

		work = new_sandbox(td, "w_superseded_receipt_pin")
		cfg_saved = _patch_wp10_config(
			'"path": "docs/audit/retrospective-2026-12/wp-02/attempt-04/qa-receipt.json",\n\t\t"receipt_commit": "62f8e318e3831bc37795073829d5b6193f72c145",',
			'"path": "docs/audit/retrospective-2026-12/wp-02/qa-receipt.json",\n\t\t"receipt_commit": "51d088fcc3dec8c87eda8b279c9058b78dfaa02e",',
		)
		try:
			record(
				results,
				control="superseded_gate_receipt_pin",
				expect_check="selection_config_matches_derived",
				res=run_validate(work, args.git_commit, require_handoff=False),
			)
		finally:
			open(WP10_CONFIG, "w", encoding="utf-8").write(cfg_saved)

		work = new_sandbox(td, "w_missing_upstream_delta")
		dpath = os.path.join(work, "delta-register.jsonl")
		kept = []
		for ln in open(dpath, encoding="utf-8"):
			if "D-WP01-A2-0003" in ln:
				continue
			kept.append(ln)
		open(dpath, "w", encoding="utf-8").writelines(kept)
		record(
			results,
			control="drop_wp01_correction_delta",
			expect_check="upstream_delta_register_closure",
			res=run_validate(work, args.git_commit, require_handoff=False),
		)

		work = new_sandbox(td, "w_bad_wp01_denominator")
		covp = os.path.join(work, "consolidated/coverage-table.tsv")
		covlines = open(covp, encoding="utf-8").readlines()
		out_cov = []
		for ln in covlines:
			if ln.startswith("REA-WP-01\t") and "\tfrozen_assigned_total\t" in ln:
				parts = ln.rstrip("\n").split("\t")
				if len(parts) >= 5:
					parts[3] = "9623"
					parts[4] = "9623"
				ln = "\t".join(parts) + "\n"
			out_cov.append(ln)
		open(covp, "w", encoding="utf-8").writelines(out_cov)
		record(
			results,
			control="corrupt_wp01_frozen_denominator",
			expect_check="coverage_wp01_denominator",
			res=run_validate(work, args.git_commit, require_handoff=False),
		)

		work = new_sandbox(td, "w_del_evidence")
		ev = os.path.join(AUDIT_ROOT, "wp-03/attempt-02/evidence.jsonl")
		ev_saved = open(ev, "rb").read() if os.path.isfile(ev) else b""
		if ev_saved:
			os.remove(ev)
		try:
			record(
				results,
				control="delete_accepted_evidence_file",
				expect_check="accepted_evidence_digest",
				res=run_validate(work, args.git_commit, require_handoff=False),
			)
		finally:
			if ev_saved:
				open(ev, "wb").write(ev_saved)

		work = new_sandbox(td, "w_corrupt_evidence")
		ev_saved2 = open(ev, "rb").read() if os.path.isfile(ev) else b""
		if ev_saved2:
			open(ev, "ab").write(b"X")
		try:
			record(
				results,
				control="corrupt_accepted_evidence_byte",
				expect_check="accepted_evidence_digest",
				res=run_validate(work, args.git_commit, require_handoff=False),
			)
		finally:
			if ev_saved2:
				open(ev, "wb").write(ev_saved2)

		work = new_sandbox(td, "w_del_delta_reg")
		dreg = os.path.join(AUDIT_ROOT, "wp-01/attempt-02/delta-register.jsonl")
		dreg_saved = open(dreg, "rb").read() if os.path.isfile(dreg) else b""
		if dreg_saved:
			os.remove(dreg)
		try:
			record(
				results,
				control="delete_accepted_delta_register",
				expect_check="derived_delta_registers_present",
				res=run_validate(work, args.git_commit, require_handoff=False),
			)
		finally:
			if dreg_saved:
				open(dreg, "wb").write(dreg_saved)

		work = new_sandbox(td, "w_wrong_provenance_field")
		sel_saved = open(WP10_SELECTION, encoding="utf-8").read()
		open(WP10_SELECTION, "w", encoding="utf-8").write(
			sel_saved.replace(
				"prov_field = rec.provenance_field  # control:provenance_field",
				'prov_field = "g03_base_commit" if rec.wp == "03" else rec.provenance_field  # control:provenance_field',
				1,
			),
		)
		try:
			record(
				results,
				control="wrong_provenance_immutable_field",
				expect_check="selection_provenance_resolves",
				res=run_validate(work, args.git_commit, require_handoff=False),
			)
		finally:
			open(WP10_SELECTION, "w", encoding="utf-8").write(sel_saved)

	out_path = os.path.join(AUDIT_ROOT, "wp-10/validation/controls-results.json")
	os.makedirs(os.path.dirname(out_path), exist_ok=True)
	json.dump({"controls": results}, open(out_path, "w"), indent=2)
	for c in results:
		print(
			c["control"],
			"→",
			c["expect_check"],
			"fired=",
			c["fired"],
			c["failed_checks"],
		)
	ok = all(c["fired"] for c in results)
	return 0 if ok else 1


if __name__ == "__main__":
	raise SystemExit(main())