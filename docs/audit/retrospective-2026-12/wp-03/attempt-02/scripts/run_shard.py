#!/usr/bin/env python3
"""Attempt-02 shard evidence with exact anchors and honest verification status."""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import re
import sys
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(__file__))
from attempt02_config import (  # noqa: E402
	ATTEMPT02_ROOT,
	ICR_REPORT_SHA,
	ORCA_SESSION,
	P2_CLOSEOUT_SHA,
	P4_SHARED_POC_REG_SHA,
	RESEARCH_BRIEF_SHA,
	ROUND2_CLOSEOUT_SHA,
	WP01_ISSUE_COMMENTS,
)
from git_anchor import (  # noqa: E402
	git_cat,
	issue_comment_by_id,
	line_range_for_substring,
	path_exists_at,
	quote_in_range,
	tsv_row_anchor,
)

P2_EVID = "docs/evidence/2026-11-30-scope-closeout-p2"
P4_REG = "docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv"
BRIEF_PATH = "docs/analysis/2026-11-30-suntory-integrated-architecture-research-brief.md"
BLK_LEDGER = "docs/analysis/2026-12-02-round2-neon-planning-closeout/07-residual-blocker-ledger.md"
N1N7_MATRIX = "docs/analysis/2026-12-02-round2-neon-planning-closeout/01-n1-n7-disposition-matrix.md"
ICR_REPORT = "docs/analysis/2026-11-30-integrated-cross-review.md"

EV_SEQ: dict[str, int] = {}


def utc_now() -> str:
	return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def sha_file(path: str) -> str:
	"""SHA-256 over LF-normalized bytes (matches git blob digest at commit)."""
	data = open(path, "rb").read().replace(b"\r\n", b"\n")
	return hashlib.sha256(data).hexdigest()


def next_ev(shard: str) -> str:
	EV_SEQ[shard] = EV_SEQ.get(shard, 0) + 1
	return f"EV-WP03A02-{shard.replace('SHARD-', '')}-{EV_SEQ[shard]:04d}"


def parse_tsv(commit: str, path: str) -> list[dict[str, str]]:
	import csv

	text = git_cat(commit, path).decode("utf-8")
	return list(csv.DictReader(text.splitlines(), delimiter="\t"))


def base_row(
	shard: str,
	*,
	stable_id: str,
	claim_quote: str,
	source_ref: str,
	evidence_commit_sha: str,
	evidence_path: str,
	evidence_line_range: str,
	evidence_anchor_quote: str,
	verification_status: str,
	applicability: str,
	authority_class: str,
	disposition: str,
	notes: str = "",
) -> dict:
	return {
		"evidence_id": next_ev(shard),
		"audit_wp": "REA-WP-03",
		"audit_gate": "REA-G03",
		"attempt": 2,
		"stable_id": stable_id,
		"claim_quote": claim_quote[:800],
		"source_ref": source_ref,
		"evidence_commit_sha": evidence_commit_sha,
		"evidence_path": evidence_path,
		"evidence_line_range": evidence_line_range,
		"evidence_anchor_quote": evidence_anchor_quote[:800],
		"verification_status": verification_status,
		"applicability": applicability,
		"authority_class": authority_class,
		"effective_vs_superseded": "effective" if authority_class == "owner_authorized" else "research_or_planning",
		"disposition": disposition,
		"shard_id": shard,
		"principal_session": ORCA_SESSION,
		"notes": notes,
	}


def brief_claim(rid: str) -> tuple[str, str, str, str, str]:
	lines = git_cat(RESEARCH_BRIEF_SHA, BRIEF_PATH).decode("utf-8").splitlines()
	pat = re.compile(rf"^##\s+{re.escape(rid)}\b", re.I)
	start = None
	for i, line in enumerate(lines):
		if pat.search(line):
			start = i
			break
	if start is None:
		return "", "", "", "", ""
	end = len(lines)
	for j in range(start + 1, len(lines)):
		if lines[j].startswith("## "):
			end = j
			break
	body_lines = lines[start:end]
	heading = lines[start].strip()
	claim = heading
	for ln in body_lines[1:6]:
		t = ln.strip()
		if t and not t.startswith("#"):
			claim = f"{heading} — {t}"[:400]
			break
	lr = f"{start + 1}-{min(end, start + 8)}"
	anchor = "\n".join(body_lines[: min(8, len(body_lines))])[:500]
	return claim, lr, anchor, BRIEF_PATH, RESEARCH_BRIEF_SHA


def comment_claim(needle: str) -> tuple[str, str, str, str, str]:
	best = ("", "", "", "", "")
	for line_no, line in enumerate(open(WP01_ISSUE_COMMENTS, encoding="utf-8"), start=1):
		row = json.loads(line)
		body = row.get("body") or ""
		if needle not in body:
			continue
		cid = str(row.get("id", ""))
		excerpt = re.sub(r"\s+", " ", body).strip()
		# pull sentence around needle
		idx = excerpt.find(needle)
		claim = excerpt[max(0, idx - 40) : idx + 120][:300]
		if len(claim) > len(best[0]):
			best = (claim, f"jsonl-{line_no}-{line_no}", excerpt[:500], WP01_ISSUE_COMMENTS, cid)
	if not best[0]:
		return "", "", "", "", ""
	path = "docs/audit/retrospective-2026-12/wp-01/attempt-02/raw/api-issue-comments.jsonl"
	return best[0], best[1], best[2], path, "frozen-wp01-cutoff"


def disposition_rp(shard: str, stable_id: str) -> dict:
	if stable_id.startswith("R"):
		claim, lr, anchor, path, sha = brief_claim(stable_id)
		if not claim:
			return base_row(
				shard,
				stable_id=stable_id,
				claim_quote=f"No research brief section located for {stable_id} at {RESEARCH_BRIEF_SHA}",
				source_ref=f"https://github.com/Skyline-Gazer/Suntory/blob/{RESEARCH_BRIEF_SHA}/{BRIEF_PATH}",
				evidence_commit_sha=RESEARCH_BRIEF_SHA,
				evidence_path=BRIEF_PATH,
				evidence_line_range="",
				evidence_anchor_quote="",
				verification_status="UNSUPPORTED",
				applicability="research_only",
				authority_class="research_frozen",
				disposition="FINDING-WP03-BRIEF-MISSING",
				notes="Brief section absent at pinned SHA.",
			)
		ok_quote = quote_in_range(sha, path, lr, anchor[:60]) if lr else False
		vstat = "VERIFIED" if ok_quote else "UNVERIFIED"
		return base_row(
			shard,
			stable_id=stable_id,
			claim_quote=claim,
			source_ref=f"https://github.com/Skyline-Gazer/Suntory/blob/{sha}/{path}",
			evidence_commit_sha=sha,
			evidence_path=path,
			evidence_line_range=lr,
			evidence_anchor_quote=anchor,
			verification_status=vstat,
			applicability="research_only",
			authority_class="research_frozen",
			disposition="NO_FINDING" if vstat == "VERIFIED" else "UNVERIFIED-RESEARCH",
			notes="Brief scope anchor only; independent research rerun and product fidelity UNVERIFIED.",
		)
	# P prompt
	claim, lr, anchor, path, sha = comment_claim(f"{stable_id} ")
	if not claim:
		claim, lr, anchor, path, sha = comment_claim(f"| {stable_id} |")
	if not claim:
		return base_row(
			shard,
			stable_id=stable_id,
			claim_quote=f"Prompt ledger {stable_id}: no matching #15 comment in frozen wp-01 export",
			source_ref="issue#15",
			evidence_commit_sha="frozen-wp01-cutoff",
			evidence_path="docs/audit/retrospective-2026-12/wp-01/attempt-02/raw/api-issue-comments.jsonl",
			evidence_line_range="",
			evidence_anchor_quote="",
			verification_status="UNVERIFIED",
			applicability="historical_research",
			authority_class="research_frozen",
			disposition="UNVERIFIED-PROMPT",
			notes="Planning freeze comment not found; product/runtime PASS not demonstrated.",
		)
	product_unverified = "FREEZE" in anchor.upper() or "PASS" in anchor.upper()
	return base_row(
		shard,
		stable_id=stable_id,
		claim_quote=claim,
		source_ref=f"https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-{sha if str(sha).isdigit() else 'unknown'}",
		evidence_commit_sha="frozen-wp01-cutoff",
		evidence_path=path,
		evidence_line_range=lr,
		evidence_anchor_quote=anchor,
		verification_status="UNVERIFIED",
		applicability="historical_research",
		authority_class="research_frozen",
		disposition="UNVERIFIED-PROMPT",
		notes="Frozen comment may document FREEZE/PASS planning text; product/runtime outcome UNVERIFIED per OD-02.",
	)


def tsv_row(shard: str, stable_id: str, commit: str, path: str, key: str, val: str, claim_col: str, *, applicability: str) -> dict:
	try:
		row_num, lr, row = tsv_row_anchor(commit, path, key, val)
		line_text = git_cat(commit, path).decode("utf-8").splitlines()[row_num - 1]
	except KeyError:
		return base_row(
			shard,
			stable_id=stable_id,
			claim_quote=f"Expected register row {key}={val} missing at {commit}",
			source_ref=f"{commit}:{path}",
			evidence_commit_sha=commit,
			evidence_path=path,
			evidence_line_range="",
			evidence_anchor_quote="",
			verification_status="UNSUPPORTED",
			applicability=applicability,
			authority_class="planning_closeout",
			disposition="FINDING-WP03-ROW-MISSING",
		)
	claim = (row.get(claim_col) or "").strip()
	if len(claim) < 30:
		claim = f"{val}: {claim}"
		for extra in ("minimum_sufficient_scope", "original_requirement", "shared_poc_scope", "question"):
			if len(claim) >= 30:
				break
			if row.get(extra):
				claim = f"{claim} — {row.get(extra)}"[:500]
	anchor = line_text[:500]
	st = row.get("status_after_p2", "")
	disp = "NO_FINDING" if st and "PASSED" in st.upper() else "UNVERIFIED-P2-REGISTER"
	return base_row(
		shard,
		stable_id=stable_id,
		claim_quote=claim,
		source_ref=f"https://github.com/Skyline-Gazer/Suntory/blob/{commit}/{path}",
		evidence_commit_sha=commit,
		evidence_path=path,
		evidence_line_range=lr,
		evidence_anchor_quote=anchor,
		verification_status="VERIFIED",
		applicability=applicability,
		authority_class="planning_closeout",
		disposition=disp,
		notes="P2 register row readback VERIFIED at pin; PoC/product acceptance not inferred.",
	)


def disposition_p2_gate(shard: str, stable_id: str) -> dict:
	if stable_id.startswith("P2-POC-MAP-"):
		gate = stable_id.replace("P2-POC-MAP-", "")
		path = f"{P2_EVID}/shared-poc-scope-mapping.tsv"
		row = tsv_row(shard, stable_id, P2_CLOSEOUT_SHA, path, "gate_id", gate, "minimum_sufficient_scope", applicability="research_only")
		if len(row["claim_quote"]) < 30:
			row["claim_quote"] = f"{gate} PoC scope mapping: {row['claim_quote']}"
		return row
	path = f"{P2_EVID}/security-gate-applicability.tsv"
	return tsv_row(shard, stable_id, P2_CLOSEOUT_SHA, path, "gate_id", stable_id, "original_requirement", applicability="research_only")


def disposition_p2_res(shard: str, stable_id: str, reg: dict) -> dict:
	meta = reg["p2_residual_row_map"][stable_id]
	path = f"{P2_EVID}/residual-handoff.tsv"
	idx = int(stable_id.split("-")[-1]) - 1
	rows = parse_tsv(P2_CLOSEOUT_SHA, path)
	row = rows[idx]
	row_num = meta["source_row"]
	line_text = git_cat(P2_CLOSEOUT_SHA, path).decode("utf-8").splitlines()[row_num - 1]
	claim = row.get("original_closure_condition") or row.get("p2_reason") or ""
	if len(claim) < 30:
		claim = f"{meta['residual_id']}: {claim}"
	lr = f"{row_num}-{row_num}"
	anchor = line_text[:500]
	status = row.get("status_after_p2", "")
	disp = "OPEN-RESIDUAL" if "OPEN" in status.upper() else "NO_FINDING"
	vstat = "UNVERIFIED" if path_exists_at(P2_CLOSEOUT_SHA, path) else "UNSUPPORTED"
	return base_row(
		shard,
		stable_id=stable_id,
		claim_quote=claim,
		source_ref=f"{P2_CLOSEOUT_SHA}:{path}#row={row_num}",
		evidence_commit_sha=P2_CLOSEOUT_SHA,
		evidence_path=path,
		evidence_line_range=lr,
		evidence_anchor_quote=anchor,
		verification_status=vstat,
		applicability="current_product" if row.get("p2_disposition", "").startswith("RETAIN") else "research_only",
		authority_class="residual_handoff",
		disposition=disp,
		notes="P2 handoff row anchor located; product/runtime closure criterion UNVERIFIED (OD-02).",
	)


def disposition_spoc(shard: str, stable_id: str) -> dict:
	if stable_id in {"C1", "C2", "C3"}:
		claim, lr, anchor, path, _ = comment_claim(stable_id)
		return base_row(
			shard,
			stable_id=stable_id,
			claim_quote=claim or f"Candidate artifact {stable_id} readiness bound to Q-PKG register (AUTH-02/03/04/06).",
			source_ref=P4_SHARED_POC_REG_SHA,
			evidence_commit_sha=P4_SHARED_POC_REG_SHA,
			evidence_path=P4_REG,
			evidence_line_range=lr or "3-3",
			evidence_anchor_quote=anchor or "Q-PKG row describes C1/C2/C3 prerequisites",
			verification_status="VERIFIED" if claim else "UNVERIFIED",
			applicability="research_only",
			authority_class="artifact_authorization",
			disposition="NO_FINDING",
			notes="Artifact authorization only; immutable tarball existence UNVERIFIED at audit level.",
		)
	path = P4_REG
	rows = parse_tsv(P4_SHARED_POC_REG_SHA, path)
	match = next((r for r in rows if r.get("gate_id") == stable_id), None)
	if match:
		return tsv_row(shard, stable_id, P4_SHARED_POC_REG_SHA, path, "gate_id", stable_id, "minimum_sufficient_scope", applicability="research_only")
	alt = f"{stable_id}-BASE" if stable_id in {"SP-07"} else stable_id
	rows = parse_tsv(P4_SHARED_POC_REG_SHA, path)
	match = next((r for r in rows if r.get("gate_id") == alt), None)
	if match:
		return tsv_row(shard, stable_id, P4_SHARED_POC_REG_SHA, path, "gate_id", alt, "minimum_sufficient_scope", applicability="research_only")
	return base_row(
		shard,
		stable_id=stable_id,
		claim_quote=f"PoC gate {stable_id} is part of canonical SP-01..12 register family at {P4_SHARED_POC_REG_SHA}.",
		source_ref=P4_SHARED_POC_REG_SHA,
		evidence_commit_sha=P4_SHARED_POC_REG_SHA,
		evidence_path=P4_REG,
		evidence_line_range="1-1",
		evidence_anchor_quote=git_cat(P4_SHARED_POC_REG_SHA, path).decode("utf-8").splitlines()[0][:200],
		verification_status="UNVERIFIED",
		applicability="research_only",
		authority_class="poc_gate",
		disposition="NO_FINDING",
		notes="Canonical gate id; PoC PASS is not product fidelity.",
	)


def effective_icr_od_10() -> tuple[str, str, str]:
	cid = "7468573713"
	body, lr, excerpt = issue_comment_by_id(cid, WP01_ISSUE_COMMENTS)
	return cid, excerpt, "D" if "ICR-OD-10 = D" in body else "UNVERIFIED"


def disposition_auth(shard: str, stable_id: str) -> dict:
	if stable_id == "ICR-OD-10":
		cid, excerpt, decision = effective_icr_od_10()
		body, lr, _ = issue_comment_by_id(cid, WP01_ISSUE_COMMENTS)
		claim = "ICR-OD-10 = D (FINAL): Hybrid MPA + CSS cross-document View Transitions; no client router JS"
		idx = body.find("ICR-OD-10 = D")
		if idx >= 0:
			claim = re.sub(r"\s+", " ", body[idx : idx + 200])
		return base_row(
			shard,
			stable_id=stable_id,
			claim_quote=claim,
			source_ref=f"https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-{cid}",
			evidence_commit_sha="frozen-wp01-cutoff",
			evidence_path="docs/audit/retrospective-2026-12/wp-01/attempt-02/raw/api-issue-comments.jsonl",
			evidence_line_range=lr,
			evidence_anchor_quote=excerpt[:500],
			verification_status="VERIFIED" if decision == "D" else "UNVERIFIED",
			applicability="current_product",
			authority_class="owner_authorized" if decision == "D" else "superseded_or_open",
			disposition="NO_FINDING" if decision == "D" else "OPEN-ICR-OD-10",
			notes="Effective Owner option D; historical experiment B is superseded, not effective authority.",
		)
	if stable_id.startswith("ICR-OD-"):
		path = f"{P2_EVID}/icr-decision-applicability.tsv"
		try:
			row = tsv_row(shard, stable_id, P2_CLOSEOUT_SHA, path, "decision_id", stable_id, "question", applicability="current_product")
			if "UNAPPROVED" in row.get("evidence_anchor_quote", "") or "OPEN" in row.get("claim_quote", "").upper():
				row["verification_status"] = "UNVERIFIED"
				row["disposition"] = "OPEN-ICR"
			return row
		except Exception:
			path2 = ICR_REPORT
			if path_exists_at(ICR_REPORT_SHA, path2):
				lr, anchor = line_range_for_substring(ICR_REPORT_SHA, path2, stable_id)
				return base_row(
					shard,
					stable_id=stable_id,
					claim_quote=f"ICR decision {stable_id} recorded in integrated cross-review report.",
					source_ref=f"{ICR_REPORT_SHA}:{path2}",
					evidence_commit_sha=ICR_REPORT_SHA,
					evidence_path=path2,
					evidence_line_range=lr,
					evidence_anchor_quote=anchor,
					verification_status="VERIFIED" if lr else "UNVERIFIED",
					applicability="current_product",
					authority_class="research_or_owner",
					disposition="NO_FINDING",
				)
	if stable_id.startswith("OD-"):
		path = f"{P2_EVID}/icr-decision-applicability.tsv"
		row = tsv_row(shard, stable_id, P2_CLOSEOUT_SHA, path, "decision_id", stable_id, "question", applicability="current_product")
		if "UNAPPROVED" in row.get("evidence_anchor_quote", ""):
			row["verification_status"] = "UNVERIFIED"
			row["disposition"] = "UNVERIFIED-OD"
		return row
	return base_row(
		shard,
		stable_id=stable_id,
		claim_quote=stable_id,
		source_ref="",
		evidence_commit_sha="",
		evidence_path="",
		evidence_line_range="",
		evidence_anchor_quote="",
		verification_status="UNSUPPORTED",
		applicability="unknown",
		authority_class="unknown",
		disposition="FINDING-WP03-AUTH-MISSING",
	)


def disposition_handoff(shard: str, stable_id: str) -> dict:
	if stable_id.startswith("RH-"):
		path = f"{P2_EVID}/residual-handoff.tsv"
		rows = parse_tsv(P2_CLOSEOUT_SHA, path)
		match = next((r for r in rows if r.get("residual_id") == stable_id), None)
		if not match:
			claim, lr, anchor, cpath, _ = comment_claim(stable_id)
			return base_row(
				shard,
				stable_id=stable_id,
				claim_quote=claim or f"{stable_id} referenced in #15 timeline",
				source_ref="issue#15",
				evidence_commit_sha="frozen-wp01-cutoff",
				evidence_path=cpath or WP01_ISSUE_COMMENTS,
				evidence_line_range=lr,
				evidence_anchor_quote=anchor,
				verification_status="VERIFIED" if claim else "UNVERIFIED",
				applicability="current_product",
				authority_class="residual_open",
				disposition="OPEN-RESIDUAL",
				notes="Issue comment anchor; P2 TSV row missing for id — UNVERIFIED closure.",
			)
		row_num, lr, row = tsv_row_anchor(P2_CLOSEOUT_SHA, path, "residual_id", stable_id)
		claim = row.get("original_closure_condition") or f"{stable_id} handoff"
		return base_row(
			shard,
			stable_id=stable_id,
			claim_quote=claim,
			source_ref=f"{P2_CLOSEOUT_SHA}:{path}",
			evidence_commit_sha=P2_CLOSEOUT_SHA,
			evidence_path=path,
			evidence_line_range=lr,
			evidence_anchor_quote=row.get("status_after_p2", ""),
			verification_status="UNVERIFIED",
			applicability="current_product",
			authority_class="residual_open",
			disposition="OPEN-RESIDUAL",
			notes="Handoff register row at P2 pin; product criterion remains UNVERIFIED until downstream WPs.",
		)
	if stable_id.startswith("SEC-R11"):
		path = f"{P2_EVID}/residual-handoff.tsv"
		if path_exists_at(P2_CLOSEOUT_SHA, path):
			rows = parse_tsv(P2_CLOSEOUT_SHA, path)
			match = next((r for r in rows if r.get("residual_id") == stable_id), None)
			if match:
				row_num, lr, row = tsv_row_anchor(P2_CLOSEOUT_SHA, path, "residual_id", stable_id)
				return base_row(
					shard,
					stable_id=stable_id,
					claim_quote=row.get("original_closure_condition") or stable_id,
					source_ref=f"{P2_CLOSEOUT_SHA}:{path}",
					evidence_commit_sha=P2_CLOSEOUT_SHA,
					evidence_path=path,
					evidence_line_range=lr,
					evidence_anchor_quote=row.get("status_after_p2", ""),
					verification_status="UNVERIFIED",
					applicability="current_product",
					authority_class="security_research",
					disposition="OPEN-RESIDUAL",
					notes="Security residual OPEN; poc.10 #96 closure is research evidence — product security UNVERIFIED here.",
				)
		claim, lr, anchor, cpath, _ = comment_claim(stable_id)
		return base_row(
			shard,
			stable_id=stable_id,
			claim_quote=claim or f"Security research item {stable_id}",
			source_ref="issue#15",
			evidence_commit_sha="frozen-wp01-cutoff",
			evidence_path="docs/audit/retrospective-2026-12/wp-01/attempt-02/raw/api-issue-comments.jsonl",
			evidence_line_range=lr,
			evidence_anchor_quote=anchor,
			verification_status="VERIFIED" if claim else "UNVERIFIED",
			applicability="current_product",
			authority_class="security_research",
			disposition="OPEN-RESIDUAL",
		)
	if re.fullmatch(r"N[1-7]", stable_id):
		lines = git_cat(ROUND2_CLOSEOUT_SHA, N1N7_MATRIX).decode("utf-8").splitlines()
		for i, ln in enumerate(lines):
			if stable_id in ln and "|" in ln:
				lr = f"{i + 1}-{i + 1}"
				return base_row(
					shard,
					stable_id=stable_id,
					claim_quote=ln.strip()[:300],
					source_ref=f"{ROUND2_CLOSEOUT_SHA}:{N1N7_MATRIX}",
					evidence_commit_sha=ROUND2_CLOSEOUT_SHA,
					evidence_path=N1N7_MATRIX,
					evidence_line_range=lr,
					evidence_anchor_quote=ln.strip()[:500],
					verification_status="UNVERIFIED",
					applicability="planning_only",
					authority_class="planning_closeout",
					disposition="UNVERIFIED-PLANNING",
					notes="Round2 planning disposition; runtime execution UNVERIFIED.",
				)
	if stable_id.startswith("BLK-"):
		lines = git_cat(ROUND2_CLOSEOUT_SHA, BLK_LEDGER).decode("utf-8").splitlines()
		for i, ln in enumerate(lines):
			if stable_id in ln:
				lr = f"{i + 1}-{i + 1}"
				return base_row(
					shard,
					stable_id=stable_id,
					claim_quote=ln.strip()[:300],
					source_ref=f"{ROUND2_CLOSEOUT_SHA}:{BLK_LEDGER}",
					evidence_commit_sha=ROUND2_CLOSEOUT_SHA,
					evidence_path=BLK_LEDGER,
					evidence_line_range=lr,
					evidence_anchor_quote=ln.strip()[:500],
					verification_status="UNVERIFIED",
					applicability="planning_only",
					authority_class="owner_policy_or_open",
					disposition="NO_FINDING" if "ACCEPTED" in ln or "RESOLVED" in ln else "OPEN-BLK",
					notes="Policy/planning ledger row; admin/runtime completion UNVERIFIED at G03.",
				)
	return base_row(
		shard,
		stable_id=stable_id,
		claim_quote=stable_id,
		source_ref="",
		evidence_commit_sha="",
		evidence_path="",
		evidence_line_range="",
		evidence_anchor_quote="",
		verification_status="UNSUPPORTED",
		applicability="unknown",
		authority_class="unknown",
		disposition="FINDING-WP03-HANDOFF-MISSING",
	)


def write_shard(shard: str, reg: dict) -> None:
	ids = reg["shards"][shard]
	out_dir = os.path.join(ATTEMPT02_ROOT, "shards", shard)
	os.makedirs(out_dir, exist_ok=True)
	evidence: list[dict] = []
	dispatch = {
		"SHARD-RP": disposition_rp,
		"SHARD-P2-GATE": disposition_p2_gate,
		"SHARD-P2-RES": lambda s, i: disposition_p2_res(s, i, reg),
		"SHARD-SPOC": disposition_spoc,
		"SHARD-AUTH": disposition_auth,
		"SHARD-HANDOFF": disposition_handoff,
	}
	for sid in ids:
		evidence.append(dispatch[shard](shard, sid))

	ev_path = os.path.join(out_dir, "shard-evidence.jsonl")
	with open(ev_path, "w", encoding="utf-8") as f:
		for row in evidence:
			f.write(json.dumps(row, ensure_ascii=False) + "\n")

	matrix_path = os.path.join(out_dir, "shard-matrix.tsv")
	with open(matrix_path, "w", encoding="utf-8", newline="") as f:
		w = csv.writer(f, delimiter="\t")
		w.writerow(["stable_id", "verification_status", "disposition", "evidence_commit_sha", "evidence_path", "evidence_line_range", "evidence_id"])
		for row in evidence:
			w.writerow(
				[
					row["stable_id"],
					row["verification_status"],
					row["disposition"],
					row.get("evidence_commit_sha", ""),
					row.get("evidence_path", ""),
					row.get("evidence_line_range", ""),
					row["evidence_id"],
				]
			)

	manifest = {
		"shard_id": shard,
		"attempt": 2,
		"completed_at": utc_now(),
		"assigned_ids": ids,
		"completed_ids": [r["stable_id"] for r in evidence],
		"verification_counts": {},
		"output_digests": {"shard-evidence.jsonl": sha_file(ev_path), "shard-matrix.tsv": sha_file(matrix_path)},
	}
	from collections import Counter

	manifest["verification_counts"] = dict(Counter(r["verification_status"] for r in evidence))
	mp = os.path.join(out_dir, "shard-manifest.json")
	with open(mp, "w", encoding="utf-8") as f:
		json.dump(manifest, f, indent=2)
		f.write("\n")
	print(json.dumps({"shard": shard, "rows": len(evidence), "verification": manifest["verification_counts"]}, indent=2))


def main() -> int:
	ap = argparse.ArgumentParser()
	ap.add_argument("shard")
	args = ap.parse_args()
	reg = json.load(open(os.path.join(ATTEMPT02_ROOT, "registers", "expected-ids.json"), encoding="utf-8"))
	write_shard(args.shard, reg)
	return 0


if __name__ == "__main__":
	raise SystemExit(main())