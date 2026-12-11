#!/usr/bin/env python3
"""Merge WP-07 shards into handoff artifacts."""
from __future__ import annotations

import hashlib
import json
import os
import re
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


def report_checkout_from_disk() -> str:
	path = os.path.join(WP07_ROOT, "report.md")
	if not os.path.isfile(path):
		return ""
	text = open(path, encoding="utf-8").read()
	m = re.search(r"^git checkout (\S+)$", text, flags=re.MULTILINE)
	return m.group(1) if m else ""


def write_report(
	counts: dict,
	hist: Counter,
	present: Counter,
	etypes: Counter,
	log_stats: dict,
	tree_match: Counter,
) -> None:
	checkout_z = os.environ.get("WP07_CHECKOUT_Z", "").strip()
	if not checkout_z:
		checkout_z = report_checkout_from_disk() or "<Z>"
	lines = [
		"# REA-WP-07 — Audit-06 historical CI/QA evidence forensics (G07-r2)",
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
		*(f"- {k}: {v}" for k, v in sorted(etypes.items(), key=lambda kv: (kv[0] is None, str(kv[0])))),
		"",
		"## Static verification (not reruns)",
		"",
		"Three static checks: wp-01 CI raw digest, gh run count (326), G06 qa-receipt digest at G07 base.",
		"",
		"## Log retrieval status",
		"",
		*(f"- {k}: {v}" for k, v in sorted(log_stats.items())),
		"",
		"## Tree matches criterion (RUN+JOB)",
		"",
		*(f"- {k}: {v}" for k, v in sorted(tree_match.items(), key=lambda kv: str(kv[0]))),
		"",
		"## Delivery chain incident (G6 / Attempt-03)",
		"",
		"Attempt-02 moved `audit/rea-2026-12` from `54ddebb7` to `13da6f78` with `git push --force-with-lease`.",
		"The superseded tip remains on `archive/rea-wp07-r0` and in the object store.",
		"GitHub ruleset `29173983` did not cover this ref at push time; it does before Attempt-03.",
		"This handoff fast-forwards from `13da6f7873248c037ed8303202727a06d43a36b5` only.",
		"",
		"## Manifest generators (P0 freeze)",
		"",
		"`scripts/` are frozen in the P0 commit before producer output; the manifest artifact digests match the tip.",
		"",
		"## Reproduction (no `WP07_*` env)",
		"",
		"```sh",
		f"git checkout {checkout_z}",
		"python3 docs/audit/retrospective-2026-12/wp-07/scripts/freeze_denominators.py",
		"for s in E1 E2 E3 E4; do python3 docs/audit/retrospective-2026-12/wp-07/scripts/run_shard.py $s; done",
		"python3 docs/audit/retrospective-2026-12/wp-07/scripts/merge_shards.py",
		"python3 docs/audit/retrospective-2026-12/wp-07/scripts/run_controls.py \"$(git rev-parse HEAD)\"",
		"python3 docs/audit/retrospective-2026-12/wp-07/scripts/validate_handoff.py --root docs/audit/retrospective-2026-12/wp-07 --git-commit \"$(git rev-parse HEAD)\" --json-out docs/audit/retrospective-2026-12/wp-07/validation.json --require-handoff",
		"git status --porcelain  # must be empty",
		"```",
		"",
		"## TDD classification",
		"",
		"`NOT_VERIFIED_ORDER` for audit-only generators; §14 historical exception does not extend to REA WP-07.",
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
	log_stats = {"runs_http_200": 0, "runs_other": 0}
	tree_match: Counter = Counter()
	for row in all_ev:
		if row["stable_id"].startswith(("RUN:", "JOB:")):
			obs = json.loads(row.get("observed", "{}"))
			tree_match[obs.get("tree_matches_criterion")] += 1
		if not row["stable_id"].startswith("RUN:"):
			continue
		obs = json.loads(row.get("observed", "{}"))
		if obs.get("log_available") is True:
			log_stats["runs_http_200"] += 1
		else:
			log_stats["runs_other"] += 1
	write_report(counts, hist, present, etypes, log_stats, tree_match)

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
		"findings": [
			{"id": "F1", "disposition": "FIXED", "note": "run logs zip + job log digests retrieved per run"},
			{"id": "F2", "disposition": "FIXED", "note": "lineage/tested_tree/criterion_tree/G06 row per CI row"},
			{"id": "F3", "disposition": "FIXED", "note": "208 issue-15 comments dispositioned"},
			{"id": "F4", "disposition": "FIXED", "note": "QA receipts vs producer outputs split"},
			{"id": "F5", "disposition": "FIXED", "note": "control_anchor in registers/control-anchor.json"},
			{"id": "F6", "disposition": "FIXED", "note": "expanded validator + controls"},
			{"id": "F7", "disposition": "FIXED", "note": "HISTORICAL_FAIL / HISTORICAL_NOT_RUN"},
			{"id": "F8", "disposition": "FIXED", "note": "STATIC_VERIFY replaces rerun label"},
			{"id": "F9", "disposition": "FIXED", "note": "CTRL rows cite mutations + failure digests"},
			{"id": "G1", "disposition": "FIXED", "note": "control_anchor tracks delivered P1; validator control_anchor_on_branch"},
			{"id": "G2", "disposition": "FIXED", "note": "step3 regen includes controls + validation.json"},
			{"id": "G3", "disposition": "FIXED", "note": "criterion_tree NOT_APPLICABLE when requirement_id NONE"},
			{"id": "G4", "disposition": "FIXED", "note": "source_commit_path examines RUN/JOB head_sha rows"},
			{"id": "G5", "disposition": "FIXED", "note": "report.md reproduction uses literal Z SHA"},
		],
		"blockers": [],
		"principal_session": ORCA_SESSION,
		"tdd_classification": "NOT_VERIFIED_ORDER",
		"revision": "G07-Attempt-03",
		"generator_freeze": "scripts/ committed at P0 before manifest; not modified in P1/P1b/P2/Z",
	}
	mpath = os.path.join(WP07_ROOT, "manifest.json")
	with open(mpath, "w", encoding="utf-8") as mf:
		json.dump(manifest, mf, indent=2)
		mf.write("\n")
	delta = os.path.join(WP07_ROOT, "registers", "delta-register.jsonl")
	prior_lines: list[str] = []
	if os.path.isfile(delta):
		for ln in open(delta, encoding="utf-8"):
			if not ln.strip():
				continue
			if json.loads(ln).get("delta_id") == "DELTA-G07-r2":
				continue
			prior_lines.append(ln.strip())
	r2_line = json.dumps(
		{
			"delta_id": "DELTA-G07-r2",
			"prior_total": 1182,
			"new_total": reg["total_coverage_rows"],
			"g3_verdict_reclass": True,
			"tree_not_applicable_rows": tree_match.get("NOT_APPLICABLE", 0),
		}
	)
	with open(delta, "w", encoding="utf-8") as d:
		for ln in prior_lines:
			d.write(ln + "\n")
		d.write(r2_line + "\n")
	print(f"merged {len(all_ev)} rows")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())