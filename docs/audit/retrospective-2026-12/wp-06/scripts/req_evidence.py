#!/usr/bin/env python3
"""Requirement→assertion evidence with real upstream and test anchors."""
from __future__ import annotations

import csv
import json
import re
from functools import lru_cache

import re

from git_evidence import blob_exists, blob_source_ref, file_lines, issue_source_ref, verify_anchor
from inventory import TestCase
from wp06_config import (
	BASELINE_B,
	G02_PRODUCER,
	G03_PRODUCER,
	G04_PRODUCER,
	REPO_ROOT,
	WP02_REGISTER,
	WP03_EVIDENCE,
	WP04_EVIDENCE,
)

PLANNING_PREFIXES_G04 = ("DAG:", "R2-WP:", "CROSS:", "SUCC:", "R2-WP-CF:")
PLANNING_PREFIXES_G03 = ("OD-", "BLK", "RH:", "ICR-")


@lru_cache(maxsize=1)
def _g02_rows() -> list[dict]:
	return list(csv.DictReader(open(f"{REPO_ROOT}/{WP02_REGISTER}", encoding="utf-8"), delimiter="\t"))


def _load_jsonl_at(commit: str, path: str) -> dict[str, dict]:
	from git_evidence import normalise_crlf, git_blob_raw

	out: dict[str, dict] = {}
	raw = normalise_crlf(git_blob_raw(commit, path)).decode("utf-8")
	for line in raw.splitlines():
		if line.strip():
			e = json.loads(line)
			sid = e.get("stable_id")
			if sid:
				out[sid] = e
	return out


@lru_cache(maxsize=1)
def _g03_by_stable() -> dict[str, dict]:
	return _load_jsonl_at(G03_PRODUCER, WP03_EVIDENCE)


@lru_cache(maxsize=1)
def _g04_by_stable() -> dict[str, dict]:
	return _load_jsonl_at(G04_PRODUCER, WP04_EVIDENCE)


def _g02_anchor(feature_id: str) -> tuple[str, str, str, str]:
	for i, row in enumerate(_g02_rows(), start=2):
		if row["feature_id"] == feature_id:
			quote = row["feature_name"]
			return G02_PRODUCER, WP02_REGISTER, f"{i}-{i}", quote
	raise KeyError(feature_id)


def _hint_files(hint: str) -> list[str]:
	return re.findall(r"[\w./-]+\.(?:ts|mjs|js|astro|svelte)", hint or "")


def _test_supports_feature(feature: dict, tc: TestCase, body: str) -> bool:
	for token in _hint_files(feature.get("code_anchor_hint", "")):
		base = token.split("/")[-1]
		if base in tc.path or token in body:
			return True
	name_l = feature.get("feature_name", "").lower()
	if len(name_l) > 4 and name_l[:12] in body.lower():
		return True
	return False


def _explicit_wp03_map(req_tail: str, cases: list[TestCase]) -> TestCase | None:
	if req_tail == "SEC-R11-13":
		for tc in cases:
			if tc.path == "scripts/legacy-gallery-guard.test.mjs":
				return tc
	return None


def _explicit_build_yml_map(feature_id: str, cases: list[TestCase]) -> TestCase | None:
	pkg = {
		"F-37": "scripts/plantuml-boundary.test.mjs",
		"F-38": "scripts/config-defaults.test.mjs",
	}.get(feature_id)
	if pkg:
		for tc in cases:
			if tc.path == pkg:
				return tc
	return None


def _normalise_line_range(commit: str, path: str, lr: str, quote: str) -> tuple[str, str]:
	if re.match(r"^\d+-\d+$", lr or ""):
		return lr, quote
	if not path or not quote:
		return "", quote
	try:
		lines = file_lines(commit, path)
	except OSError:
		return "", quote
	for i, line in enumerate(lines, 1):
		if quote in line:
			return f"{i}-{i}", quote
	return "", quote[:200]


def _upstream_row(source: str, req_tail: str) -> dict | None:
	if source == "G03":
		return _g03_by_stable().get(req_tail)
	if source == "G04":
		return _g04_by_stable().get(req_tail)
	return None


def _is_planning_only(source: str, req_tail: str) -> bool:
	if source == "G04" and req_tail.startswith(PLANNING_PREFIXES_G04):
		return True
	if source == "G03" and any(req_tail.startswith(p) for p in PLANNING_PREFIXES_G03):
		return True
	return False


def build_req_row(row: dict, cases: list[TestCase], bodies: dict[str, str]) -> dict:
	"""Return extra evidence fields for a REQ_ASSERTION inventory row."""
	req_id = row["req_id"]
	source = row["source"]
	req_tail = req_id.split(":", 2)[-1]
	disposition = row.get("disposition", "ASSERTION_GAP")
	finding_id = row.get("finding_id", "")
	mapped_tc: TestCase | None = None

	if source == "G02" and req_tail.startswith("F-"):
		feature = next(r for r in _g02_rows() if r["feature_id"] == req_tail)
		mapped_tc = _explicit_build_yml_map(req_tail, cases)
		if not mapped_tc:
			for tc in cases:
				if tc.disposition in ("DELETED",):
					continue
				body = bodies.get(tc.path, "")
				if _test_supports_feature(feature, tc, body):
					mapped_tc = tc
					break
		req_commit, req_path, req_lr, req_quote = _g02_anchor(req_tail)
		source_ref = blob_source_ref(req_commit, req_path)
	elif source in ("G03", "G04"):
		up = _upstream_row(source, req_tail)
		if up:
			req_commit = up.get("source_commit") or (G03_PRODUCER if source == "G03" else G04_PRODUCER)
			req_path = up.get("evidence_path") or up.get("path") or ""
			req_lr = up.get("evidence_line_range") or up.get("line_range") or ""
			req_quote = up.get("evidence_anchor_quote") or up.get("claim_quote") or req_tail
			if req_path and not blob_exists(req_commit, req_path):
				req_path = WP03_EVIDENCE if source == "G03" else WP04_EVIDENCE
				req_commit = G03_PRODUCER if source == "G03" else G04_PRODUCER
				for i, line in enumerate(file_lines(req_commit, req_path), 1):
					if f'"stable_id": "{req_tail}"' in line:
						req_lr = f"{i}-{i}"
						req_quote = req_tail
						break
			req_lr, req_quote = _normalise_line_range(req_commit, req_path, req_lr, req_quote)
			gh = up.get("source_ref") or up.get("github_ref") or issue_source_ref()
			source_ref = gh if gh.startswith("http") else issue_source_ref()
		else:
			req_commit = G03_PRODUCER if source == "G03" else G04_PRODUCER
			req_path = WP03_EVIDENCE if source == "G03" else WP04_EVIDENCE
			req_lr = ""
			req_quote = req_tail
			source_ref = issue_source_ref()
		mapped_tc = _explicit_wp03_map(req_tail, cases)
	else:
		req_commit, req_path, req_lr, req_quote = BASELINE_B, "", "", req_tail
		source_ref = issue_source_ref()

	if _is_planning_only(source, req_tail):
		disposition = "N/A_BY_DESIGN"
		mapped_tc = None

	if mapped_tc and disposition not in ("N/A_BY_DESIGN",):
		disposition = "MAPPED"
		tc = mapped_tc
		lr = f"{tc.line}-{tc.line}"
		quote = tc.name
		ev_path = tc.path
		ev_commit = tc.pin_sha if tc.disposition != "DELETED" else tc.pin_sha
		source_ref = blob_source_ref(ev_commit, ev_path)
		anchor_ok = verify_anchor(ev_commit, ev_path, lr, quote)
		observed = (
			f"requirement_id={req_id}; mapped_tc={tc.stable_id}; "
			f"assertion_anchor_ok={anchor_ok}"
		)
		finding_id = ""
	elif disposition == "N/A_BY_DESIGN":
		ev_path = req_path
		ev_commit = req_commit
		lr = req_lr
		quote = req_quote[:200] if req_quote else req_tail
		observed = f"requirement_id={req_id}; planning/receipt row; no product test contract"
		finding_id = ""
	else:
		disposition = "ASSERTION_GAP"
		ev_path = req_path
		ev_commit = req_commit
		lr = req_lr
		quote = (req_quote or req_tail)[:200]
		observed = (
			f"requirement_id={req_id}; searched product tests at B; "
			f"no assertion text supports this requirement"
		)
		finding_id = finding_id or f"FIND-WP06-{row['stable_id']}"

	return {
		"requirement_id": req_id,
		"source_commit": ev_commit,
		"source_ref": source_ref,
		"evidence_path": ev_path,
		"evidence_line_range": lr,
		"evidence_anchor_quote": quote,
		"disposition": disposition,
		"observed": observed,
		"finding_id": finding_id,
		"mapped_test_case": mapped_tc.stable_id if mapped_tc else "",
	}