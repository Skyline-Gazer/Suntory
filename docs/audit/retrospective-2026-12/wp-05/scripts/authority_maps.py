#!/usr/bin/env python3
"""Build commit/path authority indexes from accepted WP-01 inventories (read-only)."""
from __future__ import annotations

import csv
import gzip
import json
import os
import re
import subprocess
from collections import defaultdict

from wp05_config import (
	REPO_ROOT,
	WP01_CHANGE_PATHS,
	WP01_GIT_MATRIX,
	WP01_PR_EVIDENCE,
	WP01_PRS,
)

PR_SUBJ = re.compile(r"Merge pull request #(\d+)", re.I)
L5_HEAD = re.compile(r"(?:feat|qualification)/l5-wp-(\d+[a-z]?)", re.I)
R2_SUBJ = re.compile(r"\b(B2-W\d[A-Z0-9-]+|WP-\d+[A-Z]?)\b", re.I)


def _git(*args: str) -> str:
	return subprocess.check_output(["git", "-C", REPO_ROOT, *args], stderr=subprocess.DEVNULL).decode()


def authority_label_from_notes(notes: str) -> str | None:
	"""Parse authority=… from PR notes, including balanced parentheses."""
	marker = "authority="
	idx = notes.find(marker)
	if idx < 0:
		return None
	rest = notes[idx + len(marker) :]
	buf: list[str] = []
	depth = 0
	for ch in rest:
		if ch == "(":
			depth += 1
		elif ch == ")":
			depth -= 1
		elif ch in ";," and depth == 0:
			break
		buf.append(ch)
	label = "".join(buf).strip()
	return label or None


def pr_authority_from_notes() -> dict[str, str]:
	"""merge_commit_sha -> authority label."""
	out: dict[str, str] = {}
	for line in open(WP01_PR_EVIDENCE, encoding="utf-8"):
		if not line.strip():
			continue
		e = json.loads(line)
		sha = e.get("commit_sha") or ""
		notes = e.get("notes") or ""
		label = authority_label_from_notes(notes)
		if sha and label:
			out[sha] = label
	return out


def pr_by_merge() -> dict[str, dict[str, str]]:
	out: dict[str, dict[str, str]] = {}
	for row in csv.DictReader(open(WP01_PRS, encoding="utf-8"), delimiter="\t"):
		mc = row.get("merge_commit_sha") or ""
		if mc:
			out[mc] = row
	return out


def head_ref_authority(head_ref: str) -> str | None:
	m = L5_HEAD.search(head_ref or "")
	if m:
		slug = m.group(1).upper().replace("11A", "11A").replace("11B", "11B").replace("11C", "11C")
		if slug.isdigit():
			slug = slug.zfill(2)
		return f"L5-WP-{slug}"
	return None


def subject_authority(subject: str) -> str | None:
	m = R2_SUBJ.search(subject or "")
	if m:
		return m.group(1).upper()
	if "WP-11A" in (subject or "").upper():
		return "L5-WP-11A"
	if "WP-11B" in (subject or "").upper():
		return "L5-WP-11B"
	if "WP-11C" in (subject or "").upper():
		return "L5-WP-11C"
	return None


def load_commit_rows() -> list[dict[str, str]]:
	return list(csv.DictReader(open(WP01_GIT_MATRIX, encoding="utf-8"), delimiter="\t"))


def load_path_occurrences() -> list[tuple[str, str, str]]:
	"""(commit_sha, status, path)."""
	root = os.path.join(REPO_ROOT, "docs/audit/retrospective-2026-12/wp-01/evidence/git-canonical")
	out: list[tuple[str, str, str]] = []
	for fn in ("paths-suntory-window.tsv.gz", "paths-post-import-window.tsv.gz"):
		p = os.path.join(root, fn)
		if not os.path.isfile(p):
			continue
		with gzip.open(p, "rt", encoding="utf-8") as f:
			for line in f:
				parts = line.rstrip("\n").split("\t")
				if len(parts) >= 3:
					out.append((parts[0], parts[1], parts[2]))
	return out


def build_maps() -> dict:
	pr_auth = pr_authority_from_notes()
	pr_merge = pr_by_merge()
	commits = load_commit_rows()
	sha_to_cid = {r["sha"]: r["commit_id"] for r in commits}
	lineage = {r["sha"]: r.get("lineage", "") for r in commits}
	subject = {r["sha"]: r.get("subject", "") for r in commits}

	commit_authority: dict[str, str] = {}
	commit_gap: dict[str, str] = {}
	commit_pr: dict[str, str] = {}

	for row in commits:
		sha = row["sha"]
		subj = row.get("subject", "")
		lin = row.get("lineage", "")
		auth: str | None = None
		gap = ""
		pr_num = ""
		m = PR_SUBJ.search(subj)
		if m:
			pr_num = m.group(1)
		if sha in pr_auth:
			auth = pr_auth[sha]
		elif sha in pr_merge:
			hr = pr_merge[sha].get("head_ref", "")
			auth = head_ref_authority(hr) or auth
		if not auth:
			auth = subject_authority(subj)
		if not auth:
			if lin in ("orphan-legacy",):
				auth = "HISTORICAL_ORPHAN_LINEAGE"
			elif lin == "research-candidate":
				auth = "RESEARCH_CANDIDATE_LINEAGE"
				gap = "UNMERGED_CANDIDATE_IN_HISTORY"
			elif lin == "product":
				auth = "NON_WP_EDIT"
				gap = "CHANGE_WITHOUT_AUTHORITY"
			else:
				auth = "NON_WP_EDIT"
				gap = "NON_WP_EDIT"
		commit_authority[sha] = auth
		if gap:
			commit_gap[sha] = gap
		if pr_num:
			commit_pr[sha] = pr_num

	path_auths: dict[str, set[str]] = defaultdict(set)
	for c_sha, _st, path in load_path_occurrences():
		path_auths[path].add(commit_authority.get(c_sha, "UNKNOWN"))

	cumulative_paths = sorted(p for p, auths in path_auths.items() if len({a for a in auths if a}) > 1)

	return {
		"commit_authority": commit_authority,
		"commit_gap": commit_gap,
		"commit_pr": commit_pr,
		"sha_to_cid": sha_to_cid,
		"lineage": lineage,
		"subject": subject,
		"path_authorities": {k: sorted(v) for k, v in path_auths.items()},
		"cumulative_paths": cumulative_paths,
	}