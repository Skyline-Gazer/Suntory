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

from git_evidence import blob_sha256, git_tree_sha
from wp07_config import (
	CUTOFF_UTC,
	RAW_JOBS_DIR,
	RAW_RUNS,
	REPO_ROOT,
	SOURCE_REPO,
	WP01_CI_RAW,
	WP01_CI_TSV,
	WP01_PRS_TSV,
	BASELINE_B,
	WP07_BASE_COMMIT,
	WP07_ROOT,
)

QA_PATH_RE = re.compile(
	r"docs/audit/retrospective-2026-12/wp-0[1-6]/.*(?:qa-receipt|handoff-commit|validation)\.json$"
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


def list_qa_paths() -> list[str]:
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
	paths = []
	for line in out.splitlines():
		if QA_PATH_RE.search(line):
			paths.append(line)
	return sorted(paths)


def stable_qa_id(rel_path: str) -> str:
	digest = hashlib.sha256(rel_path.encode()).hexdigest()[:12]
	return f"QA:{digest}"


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
		cid = str(c["id"])
		body = c.get("body") or ""
		if "approve" not in body.lower() and "OD-ALPHA" not in body and "amendment" not in body.lower():
			continue
		if c.get("created_at", "") > CUTOFF_UTC:
			continue
		stable = f"OWN:{cid}"
		rows.append(
			Row(
				stable,
				"OWNER",
				"E3",
				{
					"comment_id": cid,
					"author": c.get("user", {}).get("login", "UNATTRIBUTED"),
					"created_at": c.get("created_at"),
					"body_sha256": hashlib.sha256(body.encode()).hexdigest(),
					"endpoint": "repos/Skyline-Gazer/Suntory/issues/15/comments",
				},
			)
		)
	return rows


def load_runs() -> list[dict]:
	if not os.path.isfile(RAW_RUNS):
		raise SystemExit(f"missing retrieved runs at {RAW_RUNS}")
	return json.load(open(RAW_RUNS, encoding="utf-8"))


def sha_is_ancestor(descendant: str, ancestor: str) -> bool:
	import subprocess

	try:
		subprocess.check_output(
			["git", "-C", REPO_ROOT, "merge-base", "--is-ancestor", descendant, ancestor],
			stderr=subprocess.DEVNULL,
		)
		return True
	except subprocess.CalledProcessError:
		return False


def build_inventory(*, include_controls: bool = True) -> tuple[list[Row], dict]:
	e1_prs, _e2_prs = pr_batch_maps()
	sha_pr = head_sha_to_pr()
	wp01_ids = wp01_run_ids()
	rows: list[Row] = []

	runs = load_runs()
	if len(runs) != 326:
		raise SystemExit(f"expected 326 cutoff runs, got {len(runs)}")
	if wp01_ids != {str(r["id"]) for r in runs}:
		missing = wp01_ids - {str(r["id"]) for r in runs}
		extra = {str(r["id"]) for r in runs} - wp01_ids
		raise SystemExit(f"wp01 run set mismatch missing={len(missing)} extra={len(extra)}")

	job_count = 0
	for run in runs:
		rid = str(run["id"])
		shard = run_shard(run, e1_prs, sha_pr)
		head_sha = run.get("head_sha") or ""
		tree = git_tree_sha(head_sha) if head_sha else None
		fetchable = tree is not None
		tree_match = fetchable and sha_is_ancestor(head_sha, BASELINE_B) if head_sha else False
		pr = sha_pr.get(head_sha, "")
		rows.append(
			Row(
				f"RUN:{rid}",
				"RUN",
				shard,
				{
					"run_id": rid,
					"workflow": run.get("name"),
					"event": run.get("event"),
					"attempt": run.get("run_attempt"),
					"head_sha": head_sha,
					"head_tree": tree or "NOT_RETRIEVED",
					"tree_fetchable": fetchable,
					"tree_matches_criterion": tree_match,
					"conclusion": run.get("conclusion"),
					"created_at": run.get("created_at"),
					"updated_at": run.get("updated_at"),
					"mapped_pr": f"PR#{pr}" if pr else "",
					"log_available": "NOT_RETRIEVED",
					"log_sha256": "NOT_RETRIEVED",
					"artifact_name": "NOT_RETRIEVED",
					"artifact_sha256": "NOT_RETRIEVED",
				},
			)
		)
		jpath = os.path.join(RAW_JOBS_DIR, f"{rid}.json")
		if not os.path.isfile(jpath):
			raise SystemExit(f"missing jobs payload for run {rid}")
		jobs = json.load(open(jpath, encoding="utf-8")).get("jobs", [])
		for job in jobs:
			jid = str(job["id"])
			job_count += 1
			rows.append(
				Row(
					f"JOB:{jid}",
					"JOB",
					shard,
					{
						"run_id": rid,
						"job_id": jid,
						"job_name": job.get("name"),
						"attempt": run.get("run_attempt"),
						"event": run.get("event"),
						"head_sha": head_sha,
						"head_tree": tree or "NOT_RETRIEVED",
						"tree_fetchable": fetchable,
						"tree_matches_criterion": tree_match,
						"conclusion": job.get("conclusion"),
						"log_available": "NOT_RETRIEVED",
						"log_sha256": "NOT_RETRIEVED",
						"artifact_name": "NOT_RETRIEVED",
						"artifact_sha256": "NOT_RETRIEVED",
					},
				)
			)

	for path in list_qa_paths():
		sid = stable_qa_id(path)
		rows.append(
			Row(
				sid,
				"QA",
				"E3",
				{
					"path": path,
					"blob_sha256": blob_sha256(WP07_BASE_COMMIT, path) or "NOT_RETRIEVED",
					"source_commit": WP07_BASE_COMMIT,
				},
			)
		)

	rows.extend(owner_comment_rows())

	reruns = [
		(
			"RERUN:wp01-ci-digest",
			"Replay SHA-256 of wp-01 ci-runs.raw.jsonl against pinned file at G06 base",
		),
		(
			"RERUN:gh-run-count",
			"Re-count workflow runs via gh api pagination at present audit time",
		),
		(
			"RERUN:g06-qa-receipt-digest",
			"Verify wp-06 qa-receipt.json blob digest at WP07_BASE_COMMIT",
		),
	]
	for sid, why in reruns:
		rows.append(Row(sid, "RERUN", "E4", {"reason": why}))

	if include_controls:
		for n in (1, 2, 3):
			rows.append(Row(f"CTRL:{n:03d}", "CONTROL", "E4", {}))

	counts = {
		"RUN": sum(1 for r in rows if r.kind == "RUN"),
		"JOB": sum(1 for r in rows if r.kind == "JOB"),
		"QA_RECEIPT": sum(1 for r in rows if r.kind == "QA"),
		"OWNER_ACCEPT": sum(1 for r in rows if r.kind == "OWNER"),
		"RERUN": sum(1 for r in rows if r.kind == "RERUN"),
		"CONTROL": sum(1 for r in rows if r.kind == "CONTROL"),
	}
	meta = {"job_count": job_count, "run_count": len(runs), "counts": counts}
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
	denom = {k.replace("QA", "QA_RECEIPT").replace("OWNER", "OWNER_ACCEPT"): len(v) for k, v in families.items()}
	if "QA" in families:
		denom["QA_RECEIPT"] = len(families["QA"])
	if "OWNER" in families:
		denom["OWNER_ACCEPT"] = len(families["OWNER"])
	denom_clean = {
		"RUN": denom.get("RUN", 0),
		"JOB": denom.get("JOB", 0),
		"QA_RECEIPT": denom.get("QA_RECEIPT", 0),
		"OWNER_ACCEPT": denom.get("OWNER_ACCEPT", 0),
		"RERUN": denom.get("RERUN", 0),
		"CONTROL": denom.get("CONTROL", 0),
	}
	return {
		"audit_wp": "REA-WP-07",
		"frozen_at_commit": "FIRST_EVIDENCE_COMMIT",
		"denominator_families": denom_clean,
		"total_coverage_rows": len(rows),
		"families_detail": {
			k: {"count": len(v), "ids": v}
			for k, v in {
				"RUN": families.get("RUN", []),
				"JOB": families.get("JOB", []),
				"QA_RECEIPT": families.get("QA", []),
				"OWNER_ACCEPT": families.get("OWNER", []),
				"RERUN": families.get("RERUN", []),
				"CONTROL": families.get("CONTROL", []),
			}.items()
		},
		"shard_assignments": shard_assignments,
		"wp01_ci_raw_sha256": hashlib.sha256(open(WP01_CI_RAW, "rb").read()).hexdigest(),
		"cutoff_utc": CUTOFF_UTC,
	}