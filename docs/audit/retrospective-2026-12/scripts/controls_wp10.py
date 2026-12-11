#!/usr/bin/env python3
"""Negative controls for validate_wp10.py."""
from __future__ import annotations

import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile

SCRIPT_DIR = os.path.dirname(__file__)
AUDIT_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
REPO_ROOT = os.path.abspath(os.path.join(AUDIT_ROOT, "..", "..", ".."))


def run_validate(tmp_root: str, commit: str) -> dict:
	out = os.path.join(tmp_root, "validation.json")
	env = os.environ.copy()
	proc = subprocess.run(
		[
			"python3",
			os.path.join(SCRIPT_DIR, "validate_wp10.py"),
			"--git-commit",
			commit,
			"--json-out",
			out,
		],
		cwd=REPO_ROOT,
		env=env,
		capture_output=True,
		text=True,
	)
	payload = json.load(open(out)) if os.path.isfile(out) else {"ok": False, "failures": []}
	return {
		"exit_code": proc.returncode,
		"ok": payload.get("ok"),
		"failed_checks": [f["check"] for f in payload.get("failures", [])],
	}


def main() -> int:
	p = argparse.ArgumentParser()
	p.add_argument("--git-commit", default="HEAD")
	args = p.parse_args()
	results = []
	with tempfile.TemporaryDirectory() as td:
		# Control 1: remove a consolidated findings row
		work = os.path.join(td, "w1")
		shutil.copytree(AUDIT_ROOT, work)
		fpath = os.path.join(work, "consolidated/findings-index.tsv")
		lines = open(fpath, encoding="utf-8").readlines()
		if len(lines) > 2:
			open(fpath, "w", encoding="utf-8").writelines([lines[0], *lines[2:]])
		# validate_tree reads AUDIT_ROOT not work — run inline check
		from validate_wp10 import validate_tree  # noqa: E402

		r1 = validate_tree(work, args.git_commit, require_handoff=False)
		results.append(
			{
				"control": "remove_findings_row",
				"fired": not r1["ok"],
				"failed_checks": [f["check"] for f in r1["failures"]],
				"expect_check": "open_finding_rows_reconciles",
			},
		)

		work2 = os.path.join(td, "w2")
		shutil.copytree(AUDIT_ROOT, work2)
		gpath = os.path.join(work2, "consolidated/gate-index.tsv")
		glines = open(gpath, encoding="utf-8").readlines()
		if len(glines) > 1:
			parts = glines[1].strip().split("\t")
			parts[2] = "docs/audit/retrospective-2026-12/wp-99/missing-receipt.json"
			glines[1] = "\t".join(parts) + "\n"
			open(gpath, "w", encoding="utf-8").writelines(glines)
		r2 = validate_tree(work2, args.git_commit, require_handoff=False)
		results.append(
			{
				"control": "corrupt_cross_wp_receipt_path",
				"fired": not r2["ok"],
				"failed_checks": [f["check"] for f in r2["failures"]],
			},
		)

		work3 = os.path.join(td, "w3")
		shutil.copytree(AUDIT_ROOT, work3)
		fpath3 = os.path.join(work3, "consolidated/findings-index.tsv")
		lines3 = open(fpath3, encoding="utf-8").readlines()
		if len(lines3) > 1:
			parts = lines3[1].split("\t")
			if len(parts) >= 7:
				parts[6] = parts[6].rstrip("\n") + "\nembedded newline"
				lines3[1] = "\t".join(parts) + "\n"
				open(fpath3, "w", encoding="utf-8").writelines(lines3)
		r3 = validate_tree(work3, args.git_commit, require_handoff=False)
		results.append(
			{
				"control": "findings_tsv_raw_newline",
				"fired": not r3["ok"],
				"failed_checks": [f["check"] for f in r3["failures"]],
			},
		)

		work4 = os.path.join(td, "w4")
		shutil.copytree(AUDIT_ROOT, work4)
		cov4 = os.path.join(work4, "consolidated/coverage-table.tsv")
		clines = open(cov4, encoding="utf-8").readlines()
		clines = [clines[0]] + [ln for ln in clines[1:] if not ln.startswith("REA-WP-01\t")]
		open(cov4, "w", encoding="utf-8").writelines(clines)
		r4 = validate_tree(work4, args.git_commit, require_handoff=False)
		results.append(
			{
				"control": "remove_coverage_wp01",
				"fired": not r4["ok"],
				"failed_checks": [f["check"] for f in r4["failures"]],
			},
		)

		work5 = os.path.join(td, "w5")
		shutil.copytree(AUDIT_ROOT, work5)
		rpath = os.path.join(work5, "report.md")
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
			open(os.path.join(work5, "wp-10/report.md"), "w", encoding="utf-8").write(rbody)
		r5 = validate_tree(work5, args.git_commit, require_handoff=False)
		results.append(
			{
				"control": "fabricated_report_audit_sha",
				"fired": not r5["ok"],
				"failed_checks": [f["check"] for f in r5["failures"]],
				"expect_check": "cited_audit_anchors_resolve",
			},
		)

	out_path = os.path.join(AUDIT_ROOT, "wp-10/validation/controls-results.json")
	os.makedirs(os.path.dirname(out_path), exist_ok=True)
	json.dump({"controls": results}, open(out_path, "w"), indent=2)
	for c in results:
		print(c["control"], "fired=", c["fired"], c["failed_checks"])
	return 0 if all(c["fired"] for c in results) else 1


if __name__ == "__main__":
	raise SystemExit(main())