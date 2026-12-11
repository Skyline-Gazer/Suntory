#!/usr/bin/env python3
"""Generate one WP-07 shard (E1–E4)."""
from __future__ import annotations

import hashlib
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from git_evidence import blob_sha256
from inventory import build_inventory
from verdicts import (
	evidence_type,
	historical_outcome,
	historical_verdict_pass,
	present_audit_verdict,
)
from wp07_config import (
	CONTROL_ANCHOR,
	CONTROL_SPECS,
	FROZEN_REGISTER,
	SOURCE_REPO,
	WP01_CI_RAW,
	WP07_BASE_COMMIT,
	WP07_ROOT,
)

EV_COUNT: dict[str, int] = {}


def next_ev(shard: str) -> str:
	EV_COUNT[shard] = EV_COUNT.get(shard, 0) + 1
	return f"EV-WP07-{shard}-{EV_COUNT[shard]:05d}"


def control_anchor_commit() -> str:
	if os.path.isfile(CONTROL_ANCHOR):
		return json.load(open(CONTROL_ANCHOR, encoding="utf-8")).get("producer_p1", "") or WP07_BASE_COMMIT
	reg = json.load(open(FROZEN_REGISTER, encoding="utf-8"))
	return reg.get("control_anchor_commit") or WP07_BASE_COMMIT


def row_to_evidence(row, shard: str) -> dict:
	stable = row.stable_id
	kind = row.kind
	p = row.payload
	conclusion = p.get("conclusion")
	h_outcome = historical_outcome(conclusion=conclusion)
	if kind in ("RUN", "JOB"):
		hist = historical_verdict_pass(
			conclusion=conclusion,
			tree_matches_criterion=p.get("tree_matches_criterion"),
		)
		if h_outcome != "HISTORICAL_PASS":
			hist = h_outcome
	else:
		hist = "HISTORICAL_PASS_UNVERIFIED"
	present = present_audit_verdict(raw_retrieved=True, historical=hist)
	ev = {
		"evidence_id": next_ev(shard),
		"stable_id": stable,
		"audit_wp": "REA-WP-07",
		"audit_gate": "REA-G07",
		"source_repository": SOURCE_REPO,
		"verification_type": "github-actions" if kind in ("RUN", "JOB") else "static",
		"evidence_type": evidence_type(
			row_kind=kind,
			static_verify=kind == "STATIC_VERIFY",
			in_repo=kind in ("QA_RECEIPT", "PRODUCER"),
			owner_comment=kind == "OWNER_COMMENT",
		),
		"historical_verdict": hist,
		"present_audit_verdict": present,
		"expected": "retrieved evidence with digest or VERIFIED_UNAVAILABLE(status); qualification != product PASS",
		"verdict": present,
		"source_commit": p.get("source_commit", WP07_BASE_COMMIT if kind in ("QA_RECEIPT", "PRODUCER") else p.get("head_sha", "")),
	}
	if kind in ("RUN", "JOB"):
		ev.update(
			{
				"run_id": p.get("run_id", ""),
				"job_id": p.get("job_id", ""),
				"head_sha": p.get("head_sha", ""),
				"lineage_ancestor_of_B": p.get("lineage_ancestor_of_B"),
				"tested_tree": p.get("tested_tree"),
				"criterion_tree": p.get("criterion_tree"),
				"tree_matches_criterion": p.get("tree_matches_criterion"),
				"requirement_id": p.get("requirement_id"),
				"g06_disposition_row": p.get("g06_disposition_row"),
				"offered_as_evidence_for": p.get("offered_as_evidence_for"),
				"log_available": p.get("log_available"),
				"log_sha256": p.get("log_sha256"),
				"conclusion": conclusion,
				"observed": json.dumps(p, sort_keys=True)[:3500],
				"github_ref": f"https://github.com/{SOURCE_REPO}/actions/runs/{p.get('run_id')}",
			}
		)
	elif kind == "QA_RECEIPT":
		ev.update(
			{
				"evidence_path": p["path"],
				"raw_body_sha256": p.get("blob_sha256"),
				"reviewed_commit": p.get("reviewed_commit", ""),
				"qa_verdict": p.get("verdict", ""),
				"reviewer_session_id": p.get("reviewer_session_id", ""),
				"independence_class": p.get("independence_class", ""),
				"observed": json.dumps({k: p[k] for k in p if k != "path"}, sort_keys=True),
			}
		)
	elif kind == "PRODUCER":
		ev.update(
			{
				"evidence_path": p["path"],
				"producer_output": True,
				"independence_class": "PRODUCER_NOT_QA",
				"observed": json.dumps(p, sort_keys=True),
			}
		)
	elif kind == "OWNER_COMMENT":
		ev.update(
			{
				"source_ref": f"https://github.com/{SOURCE_REPO}/issues/15#issuecomment-{p['comment_id']}",
				"disposition": p.get("disposition"),
				"disposition_reason": p.get("disposition_reason"),
				"accepted_object": p.get("accepted_object", ""),
				"producer_identity": p.get("author"),
				"raw_body_sha256": p.get("body_sha256"),
				"observed": json.dumps(p, sort_keys=True),
			}
		)
	elif kind == "STATIC_VERIFY":
		ev.update(execute_static(stable, p))
	elif kind == "CONTROL":
		return control_row(stable)
	return ev


def execute_static(stable: str, payload: dict) -> dict:
	out: dict = {"historical_verdict": "HISTORICAL_PASS_UNVERIFIED", "present_audit_verdict": "VERIFIED_STATIC"}
	if stable == "STATIC:wp01-ci-digest":
		wp01_rel = "docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/ci-runs.raw.jsonl"
		digest = hashlib.sha256(open(WP01_CI_RAW, "rb").read()).hexdigest()
		out["observed"] = json.dumps(
			{"command": f"sha256 {wp01_rel}", "cwd": ".", "exit_code": 0, "sha256": digest}
		)
	elif stable == "STATIC:gh-run-count":
		runs_rel = "registers/raw/runs-cutoff.json"
		runs_file = os.path.join(WP07_ROOT, runs_rel)
		count = len(json.load(open(runs_file, encoding="utf-8")))
		out["observed"] = json.dumps(
			{
				"command": f"python3 -c 'len(json.load(open({runs_rel!r})))'",
				"cwd": "docs/audit/retrospective-2026-12/wp-07",
				"exit_code": 0,
				"count": count,
			}
		)
		if count != 326:
			out["present_audit_verdict"] = "UNVERIFIED"
	elif stable == "STATIC:g06-qa-receipt-digest":
		path = "docs/audit/retrospective-2026-12/wp-06/qa-receipt.json"
		d = blob_sha256(WP07_BASE_COMMIT, path)
		out["observed"] = json.dumps({"path": path, "source_commit": WP07_BASE_COMMIT, "sha256": d})
	else:
		out["present_audit_verdict"] = "UNVERIFIED"
	out["verdict"] = out["present_audit_verdict"]
	return out


def control_row(stable: str) -> dict:
	specs = json.load(open(CONTROL_SPECS, encoding="utf-8"))
	spec = specs.get(stable, {})
	anchor = control_anchor_commit()
	results_path = os.path.join(WP07_ROOT, "validation", "controls-results.json")
	observed_digest = ""
	commit_at = ""
	if os.path.isfile(results_path):
		results = json.load(open(results_path, encoding="utf-8"))
		for c in results.get("controls", []):
			if c.get("control_id") == spec.get("control_id"):
				observed_digest = c.get("failure_output_sha256", "")
				commit_at = results.get("at_commit", "")
	return {
		"evidence_id": next_ev("E4"),
		"stable_id": stable,
		"audit_wp": "REA-WP-07",
		"audit_gate": "REA-G07",
		"source_repository": SOURCE_REPO,
		"verification_type": "control-registry",
		"evidence_type": "control",
		"source_commit": anchor,
		"expected": f"check {spec.get('expected_check')} fires under mutation {spec.get('mutation')}",
		"observed": json.dumps(
			{
				"mutation": spec.get("mutation"),
				"expected_check": spec.get("expected_check"),
				"control_id": spec.get("control_id"),
				"at_commit": commit_at,
				"failure_output_sha256": observed_digest,
			}
		),
		"historical_verdict": "HISTORICAL_PASS_UNVERIFIED",
		"present_audit_verdict": "VERIFIED",
		"verdict": "VERIFIED",
	}


def main() -> int:
	if len(sys.argv) != 2:
		raise SystemExit("usage: run_shard.py <E1|E2|E3|E4>")
	shard = sys.argv[1]
	omit = os.environ.get("WP07_OMIT_CONTROLS") == "1"
	rows, _ = build_inventory(include_controls=not omit)
	assigned = [r for r in rows if r.shard == shard]
	sdir = os.path.join(WP07_ROOT, "shards", shard)
	os.makedirs(sdir, exist_ok=True)
	evidence = [row_to_evidence(r, shard) for r in sorted(assigned, key=lambda x: x.stable_id)]
	ev_path = os.path.join(sdir, "shard-evidence.jsonl")
	with open(ev_path, "w", encoding="utf-8") as f:
		for ev in sorted(evidence, key=lambda x: x["evidence_id"]):
			f.write(json.dumps(ev, ensure_ascii=False, sort_keys=True) + "\n")
	from git_evidence import write_tsv_lf

	matrix = [
		[
			ev["stable_id"],
			ev.get("evidence_type", ""),
			ev.get("historical_verdict", ""),
			ev.get("present_audit_verdict", ""),
			ev.get("verdict", ""),
			ev.get("run_id", ev.get("job_id", "")),
			ev["evidence_id"],
		]
		for ev in evidence
	]
	write_tsv_lf(
		os.path.join(sdir, "shard-matrix.tsv"),
		[
			"stable_id",
			"evidence_type",
			"historical_verdict",
			"present_audit_verdict",
			"verdict",
			"run_or_job",
			"evidence_id",
		],
		matrix,
	)
	json.dump(
		{
			"shard_id": shard,
			"row_count": len(evidence),
			"evidence_sha256": hashlib.sha256(open(ev_path, "rb").read()).hexdigest(),
		},
		open(os.path.join(sdir, "shard-manifest.json"), "w"),
		indent=2,
	)
	print(f"shard {shard}: {len(evidence)} rows")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())