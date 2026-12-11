#!/usr/bin/env python3
"""Fail-closed validator for REA-WP-10 consolidation artifacts."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from wp10_config import (  # noqa: E402
	ACCEPTED_RECEIPTS,
	ADMISSION_TIP,
	AUDIT_REL,
	AUDIT_ROOT,
	BASELINE_B,
	CONSOLIDATED_ARTIFACTS,
	REPO_ROOT,
	WP10_REL,
)
from wp10_io import sha256_file, tsv_split_line  # noqa: E402
from wp10_selection import (  # noqa: E402
	validate_accepted_receipt_pins,
	validate_accepted_evidence_digest,
	validate_selection_config_matches_derived,
	validate_selection_provenance_resolves,
	validate_upstream_deltas_merged,
	validate_upstream_rel_in_criteria,
	validate_wp01_coverage_denominator,
)

CONSOLIDATED_TSV_SPECS: list[tuple[str, int]] = [
	("consolidated/criteria-evidence-index.tsv", 8),
	("consolidated/findings-index.tsv", 7),
	("consolidated/coverage-table.tsv", 6),
	("consolidated/gate-index.tsv", 5),
]

EXPECTED_COVERAGE_WPS = {f"REA-WP-{n:02d}" for n in range(1, 10)}


def fail(res: dict, check: str, msg: str) -> None:
	res["failures"].append({"check": check, "message": msg})
	res["checks"].append({"check": check, "ok": False, "message": msg})


def ok(res: dict, check: str, msg: str = "") -> None:
	res["checks"].append({"check": check, "ok": True, "message": msg})


SHA40_RE = re.compile(r"\b[0-9a-f]{40}\b")


def _report_section(text: str, heading: str, next_heading: str) -> str:
	start = text.find(heading)
	if start < 0:
		return ""
	end = text.find(next_heading, start + len(heading))
	if end < 0:
		return text[start:]
	return text[start:end]


def cited_audit_shas_by_section(report_path: str) -> tuple[set[str], set[str]]:
	text = open(report_path, encoding="utf-8").read()
	s1 = _report_section(text, "## 1. Accepted gate receipts", "## 2.")
	s8 = _report_section(text, "## 8. Isolation and audit-only diff", "## 9.")
	return set(SHA40_RE.findall(s1)), set(SHA40_RE.findall(s8))


def cited_audit_shas_from_report(report_path: str) -> set[str]:
	shas1, shas8 = cited_audit_shas_by_section(report_path)
	return shas1 | shas8


def cited_audit_anchors_resolve(root: str, git_commit: str, res: dict) -> None:
	report_path = os.path.join(root, "report.md")
	if not os.path.isfile(report_path):
		fail(res, "cited_audit_anchors_resolve", "missing report.md")
		return
	shas1, shas8 = cited_audit_shas_by_section(report_path)
	n1, n8 = len(shas1), len(shas8)
	section_msg = f"§1={n1} §8={n8}"
	if n1 < 9:
		fail(res, "cited_audit_anchors_resolve", f"{section_msg} need §1>=9")
		return
	if n8 < 2:
		fail(res, "cited_audit_anchors_resolve", f"{section_msg} need §8>=2")
		return
	shas = sorted(shas1 | shas8)
	if not shas:
		fail(res, "cited_audit_anchors_resolve", f"{section_msg} no anchors")
		return
	bad: list[str] = []
	for sha in shas:
		exist = subprocess.run(
			["git", "-C", REPO_ROOT, "cat-file", "-e", f"{sha}^{{commit}}"],
			capture_output=True,
		)
		if exist.returncode != 0:
			bad.append(f"{sha}:missing")
			continue
		anc = subprocess.run(
			["git", "-C", REPO_ROOT, "merge-base", "--is-ancestor", sha, git_commit],
		)
		if anc.returncode != 0:
			bad.append(f"{sha}:not_ancestor")
	if bad:
		fail(res, "cited_audit_anchors_resolve", f"{section_msg} " + ",".join(bad[:5]))
	else:
		ok(res, "cited_audit_anchors_resolve", section_msg)


def validate_tree(
	root: str,
	git_commit: str,
	*,
	require_handoff: bool,
	sandbox_diff_paths: list[str] | None = None,
) -> dict:
	res: dict = {"checks": [], "failures": [], "skipped_checks": []}
	wp10 = os.path.join(root, "wp-10")

	for rel, want_fields in CONSOLIDATED_TSV_SPECS:
		full = os.path.join(root, rel)
		if not os.path.isfile(full):
			fail(res, f"tsv_present:{rel}", "missing")
			continue
		bad_lines: list[str] = []
		for i, ln in enumerate(open(full, encoding="utf-8"), 1):
			if not ln.strip():
				continue
			parts = tsv_split_line(ln.rstrip("\n"))
			if len(parts) != want_fields:
				bad_lines.append(str(i))
		check = f"tsv_field_count:{rel}"
		if bad_lines:
			fail(res, check, f"want {want_fields} fields, bad lines {bad_lines[:5]}")
		else:
			ok(res, check, str(want_fields))

	findex = os.path.join(root, "consolidated/findings-index.tsv")
	if os.path.isfile(findex):
		for i, ln in enumerate(open(findex, encoding="utf-8")):
			if i == 0 or not ln.strip():
				continue
			parts = tsv_split_line(ln.rstrip("\n"))
			if len(parts) >= 4 and not parts[3]:
				fail(res, "finding_upstream_evidence", f"line {i+1}")
		ok(res, "findings_index_present")
	else:
		fail(res, "findings_index_present", "missing")

	cindex = os.path.join(root, "consolidated/criteria-evidence-index.tsv")
	if os.path.isfile(cindex):
		for i, ln in enumerate(open(cindex, encoding="utf-8")):
			if i == 0 or not ln.strip():
				continue
			parts = tsv_split_line(ln.rstrip("\n"))
			if len(parts) >= 4 and not parts[3]:
				fail(res, "criteria_upstream_evidence", f"line {i+1}")
		ok(res, "criteria_index_present")
	else:
		fail(res, "criteria_index_present", "missing")

	cov_path = os.path.join(root, "consolidated/coverage-table.tsv")
	if os.path.isfile(cov_path):
		seen_wps: set[str] = set()
		for i, ln in enumerate(open(cov_path, encoding="utf-8")):
			if i == 0 or not ln.strip():
				continue
			parts = tsv_split_line(ln.rstrip("\n"))
			if parts:
				seen_wps.add(parts[0])
		missing = sorted(EXPECTED_COVERAGE_WPS - seen_wps)
		if missing:
			fail(res, "coverage_nine_wps", ",".join(missing))
		else:
			ok(res, "coverage_nine_wps", "9")

	# No duplicate delta_id in merged register
	deltas = os.path.join(root, "delta-register.jsonl")
	seen: set[str] = set()
	if os.path.isfile(deltas):
		for i, ln in enumerate(open(deltas, encoding="utf-8")):
			if not ln.strip():
				continue
			row = json.loads(ln)
			did = str(row.get("delta_id", ""))
			if did in seen:
				fail(res, "delta_unique_ids", did)
			seen.add(did)
		ok(res, "delta_unique_ids", str(len(seen)))
	else:
		fail(res, "delta_register_present", "missing")

	manifest_path = os.path.join(wp10, "manifest.json")
	if os.path.isfile(manifest_path):
		manifest = json.load(open(manifest_path, encoding="utf-8"))
		cov = manifest.get("coverage") or {}
		want_findings = int(cov.get("open_finding_rows", cov.get("non_pass_findings", -1)))
		have_findings = max(0, sum(1 for _ in open(findex, encoding="utf-8")) - 1) if os.path.isfile(findex) else -1
		if want_findings >= 0 and have_findings != want_findings:
			fail(res, "open_finding_rows_reconciles", f"want {want_findings} got {have_findings}")
		else:
			ok(res, "open_finding_rows_reconciles", str(have_findings))

	# Cross-WP references in gate index
	gate_index = os.path.join(root, "consolidated/gate-index.tsv")
	if os.path.isfile(gate_index):
		body = [ln for ln in open(gate_index, encoding="utf-8") if ln.strip()][1:]
		if len(body) != 9:
			fail(res, "gate_index_nine_rows", str(len(body)))
		else:
			ok(res, "gate_index_nine_rows")
		gate_paths_ok = True
		for ln in body:
			parts = tsv_split_line(ln.rstrip("\n"))
			path = parts[2] if len(parts) > 2 else ""
			if path and not os.path.isfile(os.path.join(REPO_ROOT, path)):
				fail(res, "gate_receipt_paths", path)
				gate_paths_ok = False
		if gate_paths_ok:
			ok(res, "gate_receipt_paths")

	# Compliance seal digests
	seal_path = os.path.join(root, "compliance-seal.json")
	if os.path.isfile(seal_path):
		seal = json.load(open(seal_path, encoding="utf-8"))
		seal_digests_ok = True
		for rel, want in (seal.get("consolidated_artifact_sha256") or {}).items():
			if rel == "compliance-seal.json":
				continue
			full = os.path.join(root, rel)
			if not os.path.isfile(full):
				fail(res, "seal_digest_match", f"missing:{rel}")
				seal_digests_ok = False
				continue
			got = sha256_file(full)
			if got != want:
				fail(res, "seal_digest_match", rel)
				seal_digests_ok = False
		if seal_digests_ok and (seal.get("consolidated_artifact_sha256") or {}):
			ok(res, "seal_digest_match")
		ok(res, "compliance_seal_present")
	else:
		fail(res, "compliance_seal_present", "missing")

	# wp-10 handoff
	man = os.path.join(wp10, "manifest.json")
	ev = os.path.join(wp10, "evidence.jsonl")
	if not os.path.isfile(man) or not os.path.isfile(ev):
		fail(res, "wp10_handoff_blobs", "missing manifest or evidence")
	else:
		ok(res, "wp10_handoff_blobs")

	if require_handoff:
		hand_rel = f"{WP10_REL}/handoff-commit.json"
		try:
			payload = json.loads(
				subprocess.check_output(
					["git", "-C", REPO_ROOT, "show", f"{git_commit}:{hand_rel}"],
					text=True,
				),
			)
		except subprocess.CalledProcessError:
			fail(res, "handoff_present", "missing at commit")
			payload = {}
		else:
			ok(res, "handoff_present")
		if payload:
			for rel, key in (("manifest.json", "manifest_sha256"), ("evidence.jsonl", "evidence_sha256")):
				blob = subprocess.check_output(
					["git", "-C", REPO_ROOT, "show", f"{git_commit}:{WP10_REL}/{rel}"],
				)
				want = hashlib.sha256(blob).hexdigest()
				got = payload.get(key, "")
				if got != want:
					fail(res, "handoff_digest_binding", key)
				else:
					ok(res, "handoff_digest_binding", key)
			producer = str(payload.get("producer_output_commit", ""))
			if not producer:
				fail(res, "handoff_only_commit_delta", "missing producer_output_commit")
			else:
				z_names = subprocess.check_output(
					["git", "-C", REPO_ROOT, "diff", "--name-only", producer, git_commit],
					text=True,
				).splitlines()
				z_paths = [n.strip() for n in z_names if n.strip()]
				allowed = {hand_rel}
				if z_paths != [hand_rel]:
					extra = [p for p in z_paths if p not in allowed]
					fail(
						res,
						"handoff_only_commit_delta",
						extra[0] if extra else f"want only {hand_rel} got {z_paths}",
					)
				else:
					ok(res, "handoff_only_commit_delta", hand_rel)

	# B..commit audit-only diff
	if sandbox_diff_paths is not None:
		names = sandbox_diff_paths
	else:
		names = subprocess.check_output(
			["git", "-C", REPO_ROOT, "diff", "--name-only", BASELINE_B, git_commit],
			text=True,
		).splitlines()
	bad = [n for n in names if n.strip() and not n.startswith(AUDIT_REL + "/")]
	if bad:
		fail(res, "audit_only_diff", bad[0])
	else:
		ok(res, "audit_only_diff", str(len(names)))

	cited_audit_anchors_resolve(root, git_commit, res)

	sel = validate_selection_config_matches_derived(res, fail=fail, ok=ok)
	if not sel.errors:
		validate_selection_provenance_resolves(res, sel, fail=fail, ok=ok)
		validate_accepted_evidence_digest(res, sel, fail=fail, ok=ok)
	validate_upstream_rel_in_criteria(root, res, fail=fail, ok=ok)
	validate_accepted_receipt_pins(root, res, fail=fail, ok=ok)
	validate_upstream_deltas_merged(root, res, fail=fail, ok=ok)
	validate_wp01_coverage_denominator(root, res, fail=fail, ok=ok)

	res["ok"] = not res["failures"]
	return res


def main() -> int:
	p = argparse.ArgumentParser()
	p.add_argument("--git-commit", default="HEAD")
	p.add_argument("--require-handoff", action="store_true")
	p.add_argument("--json-out")
	p.add_argument("--record-git-commit", help="Pin receipt to P2 commit (validation.json metadata)")
	args = p.parse_args()
	res = validate_tree(AUDIT_ROOT, args.git_commit, require_handoff=args.require_handoff)
	audit_count = next(
		(c.get("message", "") for c in res["checks"] if c.get("check") == "audit_only_diff" and c.get("ok")),
		"",
	)
	res["git_commit"] = args.record_git_commit or args.git_commit
	res["audit_only_diff_path_count"] = int(audit_count) if str(audit_count).isdigit() else None
	if args.json_out:
		json.dump(res, open(args.json_out, "w"), indent=2)
	print(json.dumps({"ok": res["ok"], "failures": len(res["failures"])}, indent=2))
	return 0 if res["ok"] else 1


if __name__ == "__main__":
	raise SystemExit(main())