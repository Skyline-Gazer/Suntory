#!/usr/bin/env python3
"""Build frozen WP-07 evidence inventory from retrieved GitHub surface + in-repo receipts."""
from __future__ import annotations

import csv
import hashlib
import json
import os
import re
import subprocess
from dataclasses import dataclass, field

from g06_applicability import applicability_for_run, load_pr_trees
from git_evidence import blob_sha256, git_tree_sha
from owner_classify import classify_comment
from qa_parse import parse_producer_output, parse_qa_receipt
from wp07_config import (
	CUTOFF_UTC,
	LOGS_ARTIFACTS_INDEX,
	RAW_JOBS_DIR,
	RAW_RUNS,
	REPO_ROOT,
	WP01_CI_RAW,
	WP01_CI_TSV,
	WP01_PRS_TSV,
	WP07_BASE_COMMIT,
	WP07_ROOT,
)

QA_RECEIPT_RE = re.compile(
	r"docs/audit/retrospective-2026-12/wp-0[1-6]/.*qa-receipt\.json$"
)
PRODUCER_RE = re.compile(
	r"docs/audit/retrospective-2026-12/wp-0[1-6]/(?:validation|handoff-commit)\.json$"
)


@dataclass
class Row:
	stable_id: str
	kind: str
	shard: str
	payload: dict = field(default_factory=dict)


def pr_batch_maps() -> tuple[set[int], set[int]]:
	e1: set[int] = set()
	e2: set[int] = set()
	with open(WP01_PRS_TSV, newline="", encoding="utf-8") as f:
		for row in csv.DictReader(f, delimiter="\t"):
			n = int(row["pr"])
			t = row["title"].upper()
			ref = row["head_ref"]
			if re.search(r"WP0[1-6]\b|L5-WP0[1-6]|R2-|ROUND 2|CI/R2", t) or re.search(
				r"feat/l5-wp-0[1-6]", ref
			):
				e1.add(n)
			elif re.search(
				r"WP(07|08|09|10|11)|L5-WP(07|08|09|10|11)|feat/l5-wp-(07|08|09|10|11)", t + ref
			):
				e2.add(n)
	return e1, e2


def head_sha_to_pr() -> dict[str, int]:
	out: dict[str, int] = {}
	with open(WP01_PRS_TSV, newline="", encoding="utf-8") as f:
		for row in csv.DictReader(f, delimiter="\t"):
			out[row["head_sha"]] = int(row["pr"])
	return out


def wp01_run_ids() -> set[str]:
	ids: set[str] = set()
	with open(WP01_CI_TSV, newline="", encoding="utf-8") as f:
		for row in csv.DictReader(f, delimiter="\t"):
			ids.add(row["run_id"])
	return ids


def run_shard(run: dict, e1_prs: set[int], sha_pr: dict[str, int]) -> str:
	head = run.get("head_sha") or ""
	pr = sha_pr.get(head)
	if pr in e1_prs:
		return "E1"
	return "E2"


def list_audit_paths(pattern: re.Pattern[str]) -> list[str]:
	out = subprocess.check_output(
		[
			"git",
			"-C",
			REPO_ROOT,
			"ls-tree",
			"-r",
			"--name-only",
			WP07_BASE_COMMIT,
			"docs/audit/retrospective-2026-12/",
		],
		text=True,
	)
	return sorted(line for line in out.splitlines() if pattern.search(line))


def load_log_index() -> dict[str, dict]:
	if not os.path.isfile(LOGS_ARTIFACTS_INDEX):
		return {}
	out: dict[str, dict] = {}
	for line in open(LOGS_ARTIFACTS_INDEX, encoding="utf-8"):
		if line.strip():
			obj = json.loads(line)
			out[str(obj["run_id"])] = obj
	return out


def stable_path_id(prefix: str, rel_path: str) -> str:
	digest = hashlib.sha256(rel_path.encode()).hexdigest()[:12]
	return f"{prefix}:{digest}"


def owner_comment_rows() -> list[Row]:
	raw = subprocess.check_output(
		[
			"gh",
			"api",
			"repos/Skyline-Gazer/Suntory/issues/15/comments",
			"--paginate",
		],
		text=True,
	)
	comments = json.loads(raw)
	rows: list[Row] = []
	for c in comments:
		if c.get("created_at", "") > CUTOFF_UTC:
			continue
		cid = str(c["id"])
		body = c.get("body") or ""
		author = c.get("user", {}).get("login", "UNATTRIBUTED")
		disp, reason, accepted_object = classify_comment(body, author)
		rows.append(
			Row(
				f"OWN:{cid}",
				"OWNER_COMMENT",
				"E3",
				{
					"comment_id": cid,
					"author": author,
					"created_at": c.get("created_at"),
					"body_sha256": hashlib.sha256(body.encode()).hexdigest(),
					"endpoint": "repos/Skyline-Gazer/Suntory/issues/15/comments",
					"disposition": disp,
					"disposition_reason": reason,
					"accepted_object": accepted_object if disp == "ACCEPTANCE" else "",
				},
			)
		)
	return rows


def load_runs() -> list[dict]:
	if not os.path.isfile(RAW_RUNS):
		raise SystemExit(f"missing retrieved runs at {RAW_RUNS}")
	return json.load(open(RAW_RUNS, encoding="utf-8"))


def log_fields(log_rec: dict | None, *, jid: str | None = None) -> dict:
	if not log_rec:
		return {
			"log_available": "VERIFIED_UNAVAILABLE(missing_index)",
			"log_sha256": "VERIFIED_UNAVAILABLE(missing_index)",
		}
	status = log_rec.get("log_http_status")
	if status != 200:
		return {
			"log_available": f"VERIFIED_UNAVAILABLE({status})",
			"log_sha256": f"VERIFIED_UNAVAILABLE({status})",
		}
	if jid:
		jd = (log_rec.get("job_log_sha256") or {}).get(jid)
		if jd:
			return {"log_available": True, "log_sha256": jd}
		return {
			"log_available": f"VERIFIED_UNAVAILABLE(no_job_log)",
			"log_sha256": f"VERIFIED_UNAVAILABLE(no_job_log)",
		}
	z = log_rec.get("log_zip_sha256") or ""
	return {
		"log_available": True,
		"log_sha256": z if z else f"VERIFIED_UNAVAILABLE(empty_zip)",
	}


def artifact_fields(log_rec: dict | None) -> dict:
	if not log_rec:
		return {
			"artifact_total_count": "VERIFIED_UNAVAILABLE(missing_index)",
			"artifacts_json_sha256": "VERIFIED_UNAVAILABLE(missing_index)",
		}
	tc = log_rec.get("artifacts_total_count", 0)
	return {
		"artifact_total_count": tc,
		"artifacts_json_sha256": log_rec.get("artifacts_json_sha256", ""),
		"artifacts_http_status": log_rec.get("artifacts_http_status"),
	}


def build_inventory(*, include_controls: bool = True) -> tuple[list[Row], dict]:
	e1_prs, _e2_prs = pr_batch_maps()
	sha_pr = head_sha_to_pr()
	pr_trees = load_pr_trees()
	wp01_ids = wp01_run_ids()
	log_index = load_log_index()
	if len(log_index) != 326:
		raise SystemExit(f"logs index must have 326 runs, got {len(log_index)}")
	rows: list[Row] = []

	runs = load_runs()
	if len(runs) != 326:
		raise SystemExit(f"expected 326 cutoff runs, got {len(runs)}")
	if wp01_ids != {str(r["id"]) for r in runs}:
		raise SystemExit("wp01 run set mismatch")

	job_count = 0
	for run in runs:
		rid = str(run["id"])
		shard = run_shard(run, e1_prs, sha_pr)
		head_sha = run.get("head_sha") or ""
		pr_info = pr_trees.get(head_sha)
		app = applicability_for_run(
			event=run.get("event") or "",
			head_sha=head_sha,
			workflow=run.get("name") or "",
			pr_info=pr_info,
		)
		lf = log_fields(log_index.get(rid))
		af = artifact_fields(log_index.get(rid))
		pr = sha_pr.get(head_sha, "")
		payload = {
			"run_id": rid,
			"workflow": run.get("name"),
			"event": run.get("event"),
			"attempt": run.get("run_attempt"),
			"head_sha": head_sha,
			"source_commit": head_sha,
			"conclusion": run.get("conclusion"),
			"created_at": run.get("created_at"),
			"mapped_pr": f"PR#{pr}" if pr else "",
			**app,
			**lf,
			**af,
		}
		rows.append(Row(f"RUN:{rid}", "RUN", shard, payload))
		jpath = os.path.join(RAW_JOBS_DIR, f"{rid}.json")
		jobs = json.load(open(jpath, encoding="utf-8")).get("jobs", [])
		for job in jobs:
			jid = str(job["id"])
			job_count += 1
			jlf = log_fields(log_index.get(rid), jid=jid)
			rows.append(
				Row(
					f"JOB:{jid}",
					"JOB",
					shard,
					{
						"run_id": rid,
						"job_id": jid,
						"job_name": job.get("name"),
						"head_sha": head_sha,
						"source_commit": head_sha,
						"conclusion": job.get("conclusion"),
						**app,
						**jlf,
					},
				)
			)

	for path in list_audit_paths(QA_RECEIPT_RE):
		meta = parse_qa_receipt(WP07_BASE_COMMIT, path)
		rows.append(
			Row(
				stable_path_id("QA", path),
				"QA_RECEIPT",
				"E3",
				{
					"path": path,
					"source_commit": WP07_BASE_COMMIT,
					"blob_sha256": blob_sha256(WP07_BASE_COMMIT, path) or "NOT_RETRIEVED",
					**meta,
				},
			)
		)

	for path in list_audit_paths(PRODUCER_RE):
		rows.append(
			Row(
				stable_path_id("PROD", path),
				"PRODUCER",
				"E3",
				{
					"path": path,
					"source_commit": WP07_BASE_COMMIT,
					"blob_sha256": blob_sha256(WP07_BASE_COMMIT, path) or "NOT_RETRIEVED",
					**parse_producer_output(WP07_BASE_COMMIT, path),
				},
			)
		)

	rows.extend(owner_comment_rows())
	if len([r for r in rows if r.kind == "OWNER_COMMENT"]) != 208:
		raise SystemExit("OWNER_COMMENT denominator must be 208 in-cutoff comments")

	static_checks = [
		("STATIC:wp01-ci-digest", "wp-01 ci-runs.raw.jsonl digest vs frozen pin"),
		("STATIC:gh-run-count", "gh api pagination count vs 326 denominator"),
		("STATIC:g06-qa-receipt-digest", "wp-06 qa-receipt.json blob at G07 base"),
	]
	for sid, note in static_checks:
		rows.append(
			Row(
				sid,
				"STATIC_VERIFY",
				"E4",
				{
					"note": note,
					"rerun_judgement": "not_high_risk; digest reconciliation at audit time",
				},
			)
		)

	if include_controls:
		for n in (1, 2, 3, 4, 5):
			rows.append(Row(f"CTRL:{n:03d}", "CONTROL", "E4", {}))

	meta = {
		"job_count": job_count,
		"run_count": len(runs),
		"log_index_runs": len(log_index),
	}
	return rows, meta


def build_register(rows: list[Row]) -> dict:
	families: dict[str, list[str]] = {}
	shard_assignments: dict[str, list[str]] = {s: [] for s in ("E1", "E2", "E3", "E4")}
	for r in rows:
		families.setdefault(r.kind, []).append(r.stable_id)
		shard_assignments[r.shard].append(r.stable_id)
	for k in families:
		families[k] = sorted(families[k])
	for s in shard_assignments:
		shard_assignments[s] = sorted(shard_assignments[s])
	fam_map = {
		"RUN": "RUN",
		"JOB": "JOB",
		"QA_RECEIPT": "QA_RECEIPT",
		"PRODUCER": "PRODUCER_OUTPUT",
		"OWNER_COMMENT": "OWNER_COMMENT",
		"STATIC_VERIFY": "STATIC_VERIFY",
		"CONTROL": "CONTROL",
	}
	denom_clean = {v: len(families.get(k, [])) for k, v in fam_map.items()}
	anchor = os.environ.get("WP07_DELIVERED_P1", "").strip()
	if not anchor and os.path.isfile(os.path.join(WP07_ROOT, "registers", "control-anchor.json")):
		anchor = json.load(open(os.path.join(WP07_ROOT, "registers", "control-anchor.json"))).get("producer_p1", "")
	return {
		"audit_wp": "REA-WP-07",
		"revision": "G07-r2",
		"frozen_at_commit": "FIRST_EVIDENCE_COMMIT",
		"control_anchor_commit": anchor,
		"denominator_families": denom_clean,
		"total_coverage_rows": len(rows),
		"families_detail": {
			fam_map[k]: {"count": len(families.get(k, [])), "ids": families.get(k, [])}
			for k in fam_map
		},
		"shard_assignments": shard_assignments,
		"wp01_ci_raw_sha256": hashlib.sha256(open(WP01_CI_RAW, "rb").read()).hexdigest(),
		"cutoff_utc": CUTOFF_UTC,
	}