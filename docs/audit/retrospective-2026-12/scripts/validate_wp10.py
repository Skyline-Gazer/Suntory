#!/usr/bin/env python3
"""Fail-closed validator for REA-WP-10 consolidation artifacts."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile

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
from wp10_io import sha256_file  # noqa: E402


def fail(res: dict, check: str, msg: str) -> None:
	res["failures"].append({"check": check, "message": msg})
	res["checks"].append({"check": check, "ok": False, "message": msg})


def ok(res: dict, check: str, msg: str = "") -> None:
	res["checks"].append({"check": check, "ok": True, "message": msg})


def validate_tree(root: str, git_commit: str, *, require_handoff: bool) -> dict:
	res: dict = {"checks": [], "failures": [], "skipped_checks": []}
	wp10 = os.path.join(root, "wp-10")

	# Consolidated rows must cite upstream evidence ids
	findex = os.path.join(root, "consolidated/findings-index.tsv")
	if os.path.isfile(findex):
		for i, ln in enumerate(open(findex, encoding="utf-8")):
			if i == 0 or not ln.strip():
				continue
			parts = ln.strip().split("\t")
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
			parts = ln.strip().split("\t")
			if len(parts) >= 4 and not parts[3]:
				fail(res, "criteria_upstream_evidence", f"line {i+1}")
		ok(res, "criteria_index_present")
	else:
		fail(res, "criteria_index_present", "missing")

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
		want_findings = int((manifest.get("coverage") or {}).get("non_pass_findings", -1))
		have_findings = max(0, sum(1 for _ in open(findex, encoding="utf-8")) - 1) if os.path.isfile(findex) else -1
		if want_findings >= 0 and have_findings != want_findings:
			fail(res, "findings_count_reconciles", f"want {want_findings} got {have_findings}")
		else:
			ok(res, "findings_count_reconciles", str(have_findings))

	# Cross-WP references in gate index
	gate_index = os.path.join(root, "consolidated/gate-index.tsv")
	if os.path.isfile(gate_index):
		body = [ln for ln in open(gate_index, encoding="utf-8") if ln.strip()][1:]
		if len(body) != 9:
			fail(res, "gate_index_nine_rows", str(len(body)))
		else:
			ok(res, "gate_index_nine_rows")
		for ln in body:
			parts = ln.strip().split("\t")
			path = parts[2] if len(parts) > 2 else ""
			if path and not os.path.isfile(os.path.join(REPO_ROOT, path)):
				fail(res, "gate_receipt_path_resolves", path)
		ok(res, "gate_receipt_paths")

	# Compliance seal digests
	seal_path = os.path.join(root, "compliance-seal.json")
	if os.path.isfile(seal_path):
		seal = json.load(open(seal_path, encoding="utf-8"))
		for rel, want in (seal.get("consolidated_artifact_sha256") or {}).items():
			if rel == "compliance-seal.json":
				continue
			full = os.path.join(root, rel)
			if os.path.isfile(full):
				got = sha256_file(full)
				if got != want:
					fail(res, "seal_digest_match", rel)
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

	hand = os.path.join(wp10, "handoff-commit.json")
	if require_handoff:
		if not os.path.isfile(hand):
			fail(res, "handoff_present", "missing")
		else:
			payload = json.load(open(hand, encoding="utf-8"))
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

	# B..commit audit-only diff
	names = subprocess.check_output(
		["git", "-C", REPO_ROOT, "diff", "--name-only", BASELINE_B, git_commit],
		text=True,
	).splitlines()
	bad = [n for n in names if n.strip() and not n.startswith(AUDIT_REL + "/")]
	if bad:
		fail(res, "audit_only_diff", bad[0])
	else:
		ok(res, "audit_only_diff", str(len(names)))

	res["ok"] = not res["failures"]
	return res


def main() -> int:
	p = argparse.ArgumentParser()
	p.add_argument("--git-commit", default="HEAD")
	p.add_argument("--require-handoff", action="store_true")
	p.add_argument("--json-out")
	args = p.parse_args()
	res = validate_tree(AUDIT_ROOT, args.git_commit, require_handoff=args.require_handoff)
	if args.json_out:
		json.dump(res, open(args.json_out, "w"), indent=2)
	print(json.dumps({"ok": res["ok"], "failures": len(res["failures"])}, indent=2))
	return 0 if res["ok"] else 1


if __name__ == "__main__":
	raise SystemExit(main())