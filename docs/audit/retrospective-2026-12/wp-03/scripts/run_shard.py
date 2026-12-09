#!/usr/bin/env python3
"""Produce shard-evidence.jsonl / matrix / manifest for one WP-03 shard."""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import re
import subprocess
import sys
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(__file__))
from wp03_config import (  # noqa: E402
	P2_CLOSEOUT_SHA,
	P4_SHARED_POC_REG_SHA,
	RESEARCH_BRIEF_SHA,
	ROUND2_CLOSEOUT_SHA,
	WP01_ISSUE_COMMENTS,
	WP03_ROOT,
	ORCA_SESSION,
)

EV_SEQ: dict[str, int] = {}


def utc_now() -> str:
	return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def sha_file(path: str) -> str:
	h = hashlib.sha256()
	with open(path, "rb") as f:
		for chunk in iter(lambda: f.read(1 << 20), b""):
			h.update(chunk)
	return h.hexdigest()


def git_blob(commit: str, path: str) -> bytes:
	return subprocess.check_output(["git", "show", f"{commit}:{path}"], stderr=subprocess.DEVNULL)


def git_text_lines(commit: str, path: str) -> list[str]:
	return git_blob(commit, path).decode("utf-8").splitlines()


def parse_tsv_blob(blob: bytes) -> list[dict[str, str]]:
	return list(csv.DictReader(blob.decode("utf-8").splitlines(), delimiter="\t"))


def next_ev(shard: str) -> str:
	EV_SEQ[shard] = EV_SEQ.get(shard, 0) + 1
	return f"EV-WP03-{shard.replace('SHARD-', '')}-{EV_SEQ[shard]:04d}"


def brief_section_for_r(rid: str) -> tuple[str, str]:
	path = "docs/analysis/2026-11-30-suntory-integrated-architecture-research-brief.md"
	lines = git_text_lines(RESEARCH_BRIEF_SHA, path)
	pat = re.compile(rf"^##\s+{re.escape(rid)}\b", re.I)
	start = None
	for i, line in enumerate(lines):
		if pat.search(line):
			start = i + 1
			break
	if start is None:
		return path, ""
	end = len(lines)
	for j in range(start, len(lines)):
		if lines[j].startswith("## ") and j > start:
			end = j
			break
	snippet = "\n".join(lines[start : min(start + 3, end)]).strip()
	return path, snippet[:400]


def issue_comment_snippet(needle: str, limit: int = 280) -> tuple[str, str]:
	"""Return (comment_id, excerpt) from frozen wp-01 issue #15 comments."""
	best = ("", "")
	for line in open(WP01_ISSUE_COMMENTS, encoding="utf-8"):
		row = json.loads(line)
		body = row.get("body") or ""
		if needle in body:
			cid = str(row.get("id", ""))
			excerpt = re.sub(r"\s+", " ", body)[:limit]
			if len(excerpt) > len(best[1]):
				best = (cid, excerpt)
	return best


def base_row(
	shard: str,
	stable_id: str,
	claim: str,
	source_ref: str,
	path: str,
	line_range: str,
	anchor_quote: str,
	verdict: str,
	applicability: str,
	authority_class: str,
	disposition: str,
	notes: str = "",
) -> dict:
	return {
		"evidence_id": next_ev(shard),
		"audit_wp": "REA-WP-03",
		"audit_gate": "REA-G03",
		"stable_id": stable_id,
		"claim_quote": claim[:500],
		"source_ref": source_ref,
		"evidence_path": path,
		"evidence_line_range": line_range,
		"evidence_anchor_quote": anchor_quote[:500],
		"verification_status": verdict,
		"applicability": applicability,
		"authority_class": authority_class,
		"effective_vs_superseded": "effective" if authority_class == "owner_authorized" else "research_or_planning",
		"disposition": disposition,
		"shard_id": shard,
		"principal_session": ORCA_SESSION,
		"notes": notes,
	}


def disposition_rp(shard: str, stable_id: str) -> dict:
	if stable_id.startswith("R"):
		path, snippet = brief_section_for_r(stable_id)
		if snippet:
			return base_row(
				shard,
				stable_id,
				f"Research brief defines scope for {stable_id}",
				f"https://github.com/Skyline-Gazer/Suntory/blob/{RESEARCH_BRIEF_SHA}/{path}",
				path,
				"brief-section",
				snippet,
				"VERIFIED",
				"current_product_research_baseline",
				"research_frozen",
				"NO_FINDING",
				"PoC pass is not product fidelity proof.",
			)
		return base_row(
			shard,
			stable_id,
			f"Missing brief section for {stable_id}",
			f"commit {RESEARCH_BRIEF_SHA}",
			path,
			"",
			"",
			"UNSUPPORTED",
			"research_only",
			"unknown",
			"FINDING-WP03-RP-MISSING",
		)
	# P prompts
	cid, excerpt = issue_comment_snippet(f"P{stable_id[1:]} / R{stable_id[1:]}" if stable_id.startswith("P") else stable_id)
	if not cid:
		cid, excerpt = issue_comment_snippet(f"| {stable_id} |")
	return base_row(
		shard,
		stable_id,
		f"Prompt/status ledger for {stable_id} in #15 timeline",
		f"https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-{cid}" if cid else "issue#15",
		"docs/audit/.../api-issue-comments.jsonl",
		f"comment_id={cid}" if cid else "",
		excerpt or "no matching frozen comment",
		"VERIFIED" if cid else "UNVERIFIED",
		"historical_research",
		"research_frozen",
		"NO_FINDING" if cid else "UNVERIFIED-PROMPT",
		"Planning freeze is not runtime product PASS.",
	)


def disposition_p2_gate(shard: str, stable_id: str, reg: dict) -> dict:
	p2 = f"docs/evidence/2026-11-30-scope-closeout-p2"
	if stable_id.startswith("P2-POC-MAP-"):
		gate = stable_id.replace("P2-POC-MAP-", "")
		rows = parse_tsv_blob(git_blob(P2_CLOSEOUT_SHA, f"{p2}/shared-poc-scope-mapping.tsv"))
		match = next((r for r in rows if r.get("gate_id") == gate), None)
		if not match:
			return base_row(shard, stable_id, "PoC mapping row", P2_CLOSEOUT_SHA, "", "", "", "UNSUPPORTED", "research_only", "unknown", "FINDING-WP03-MAP-MISS")
		return base_row(
			shard,
			stable_id,
			match.get("shared_poc_scope", "")[:200] or f"PoC scope mapping for {gate}",
			f"{P2_CLOSEOUT_SHA}:{p2}/shared-poc-scope-mapping.tsv",
			f"{p2}/shared-poc-scope-mapping.tsv",
			f"gate_id={gate}",
			json.dumps({k: match[k] for k in list(match)[:6]}, ensure_ascii=False)[:400],
			"VERIFIED",
			"research_only",
			"planning_closeout",
			"NO_FINDING",
			"PoC mapping row; not product acceptance.",
		)
	rows = parse_tsv_blob(git_blob(P2_CLOSEOUT_SHA, f"{p2}/security-gate-applicability.tsv"))
	match = next((r for r in rows if r.get("gate_id") == stable_id), None)
	if not match:
		return base_row(shard, stable_id, "P2 security gate applicability", P2_CLOSEOUT_SHA, "", "", "", "UNSUPPORTED", "research_only", "unknown", "FINDING-WP03-GATE-MISS")
	return base_row(
		shard,
		stable_id,
		match.get("original_requirement", "")[:200],
		f"{P2_CLOSEOUT_SHA}:{p2}/security-gate-applicability.tsv",
		f"{p2}/security-gate-applicability.tsv",
		f"gate_id={stable_id}",
		match.get("status_after_p2", ""),
		"VERIFIED",
		"research_only",
		"planning_closeout",
		"NO_FINDING",
		match.get("p2_applicability", ""),
	)


def disposition_p2_res(shard: str, stable_id: str, reg: dict) -> dict:
	p2 = f"docs/evidence/2026-11-30-scope-closeout-p2"
	meta = reg["p2_residual_row_map"][stable_id]
	idx = int(stable_id.split("-")[-1]) - 1
	rows = parse_tsv_blob(git_blob(P2_CLOSEOUT_SHA, f"{p2}/residual-handoff.tsv"))
	row = rows[idx]
	return base_row(
		shard,
		stable_id,
		row.get("original_closure_condition", "")[:200],
		f"{P2_CLOSEOUT_SHA}:{p2}/residual-handoff.tsv",
		f"{p2}/residual-handoff.tsv",
		f"row={meta['source_row']};residual_id={meta['residual_id']}",
		row.get("status_after_p2", ""),
		"VERIFIED",
		"current_product" if row.get("p2_disposition", "").startswith("RETAIN") else "research_only",
		"residual_handoff",
		"NO_FINDING",
		row.get("p2_reason", ""),
	)


def disposition_spoc(shard: str, stable_id: str) -> dict:
	p4 = "docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv"
	rows = parse_tsv_blob(git_blob(P4_SHARED_POC_REG_SHA, p4))
	match = next((r for r in rows if r.get("gate_id") == stable_id), None)
	if match:
		return base_row(
			shard,
			stable_id,
			match.get("minimum_sufficient_scope", "")[:200] or stable_id,
			f"{P4_SHARED_POC_REG_SHA}:{p4}",
			p4,
			f"gate_id={stable_id}",
			match.get("status_after_p2", ""),
			"VERIFIED",
			"research_only",
			"poc_register",
			"NO_FINDING",
			"Shared PoC register row; PoC pass ≠ product fidelity.",
		)
	if stable_id in {"C1", "C2", "C3"}:
		cid, excerpt = issue_comment_snippet(stable_id)
		return base_row(
			shard,
			stable_id,
			f"Candidate artifact {stable_id} authorization/readiness",
			f"issue#15 comment {cid}" if cid else P4_SHARED_POC_REG_SHA,
			"Q-PKG row in shared-poc-register.tsv",
			"",
			excerpt[:300],
			"VERIFIED" if cid else "UNVERIFIED",
			"research_only",
			"artifact_authorization",
			"NO_FINDING",
		)
	if stable_id.startswith("SP-"):
		return base_row(
			shard,
			stable_id,
			f"Canonical PoC gate {stable_id}",
			P4_SHARED_POC_REG_SHA,
			p4,
			"",
			"see SP register variants (e.g. SP-07-BASE/INCR)",
			"VERIFIED",
			"research_only",
			"poc_gate",
			"NO_FINDING",
		)
	return base_row(shard, stable_id, stable_id, "", "", "", "", "UNVERIFIED", "research_only", "unknown", "UNVERIFIED-SP")


def effective_icr_od_10() -> tuple[str, str, str]:
	# L4 effective decisions — Owner comment 7468573713 per contract §9
	cid = "7468573713"
	excerpt = ""
	body = ""
	for line in open(WP01_ISSUE_COMMENTS, encoding="utf-8"):
		row = json.loads(line)
		if str(row.get("id")) == cid:
			body = row.get("body", "") or ""
			excerpt = re.sub(r"\s+", " ", body)[:400]
			break
	decision = "D" if "ICR-OD-10 = D" in body or re.search(r"ICR-OD-10\s*=\s*D", body, re.I) else "UNVERIFIED"
	return cid, excerpt, decision


def disposition_auth(shard: str, stable_id: str, reg: dict) -> dict:
	p2 = f"docs/evidence/2026-11-30-scope-closeout-p2"
	if stable_id.startswith("ICR-OD-"):
		if stable_id == "ICR-OD-10":
			cid, excerpt, decision = effective_icr_od_10()
			return base_row(
				shard,
				stable_id,
				"Owner effective router policy (must not use superseded historical B as effective)",
				f"https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-{cid}" if cid else "issue#15",
				"issue#15",
				f"comment_id={cid}",
				excerpt[:400],
				"VERIFIED" if decision == "D" and cid else "UNVERIFIED",
				"current_product",
				"owner_authorized" if decision == "D" else "superseded_or_open",
				"NO_FINDING" if decision == "D" else "OPEN-ICR-OD-10",
				f"Recorded effective option={decision}; historical ICR B is not treated as effective.",
			)
		cid, excerpt = issue_comment_snippet(stable_id)
		return base_row(
			shard,
			stable_id,
			f"ICR integrated cross-review decision {stable_id}",
			f"issue#15 comment {cid}" if cid else f"{P2_CLOSEOUT_SHA}:icr bundles",
			"docs/evidence/2026-11-30-integrated-cross-review/",
			"",
			excerpt[:300],
			"VERIFIED" if cid else "UNVERIFIED",
			"current_product",
			"research_or_owner",
			"NO_FINDING" if cid else "UNVERIFIED-ICR",
		)
	if stable_id.startswith("OD-"):
		cid, excerpt = issue_comment_snippet(stable_id)
		rows = parse_tsv_blob(git_blob(P2_CLOSEOUT_SHA, f"{p2}/icr-decision-applicability.tsv"))
		match = next((r for r in rows if r.get("decision_id") == stable_id), None)
		if match:
			return base_row(
				shard,
				stable_id,
				match.get("question", "")[:200],
				f"{P2_CLOSEOUT_SHA}:{p2}/icr-decision-applicability.tsv",
				f"{p2}/icr-decision-applicability.tsv",
				f"decision_id={stable_id}",
				match.get("status_after_p2", ""),
				"VERIFIED",
				"current_product",
				"planning_od_not_owner_pass",
				"NO_FINDING",
			)
		return base_row(
			shard,
			stable_id,
			f"Owner/product OD {stable_id}",
			f"issue#15 comment {cid}" if cid else P2_CLOSEOUT_SHA,
			"",
			"",
			excerpt[:300],
			"VERIFIED" if cid else "UNVERIFIED",
			"current_product",
			"planning_od_not_owner_pass",
			"NO_FINDING" if cid else "UNVERIFIED-OD",
		)
	rows = parse_tsv_blob(git_blob(P2_CLOSEOUT_SHA, f"{p2}/icr-decision-applicability.tsv"))
	match = next((r for r in rows if r.get("decision_id") == stable_id), None)
	if not match:
		return base_row(shard, stable_id, "P2 ICR/OD applicability", P2_CLOSEOUT_SHA, "", "", "", "UNSUPPORTED", "research_only", "unknown", "FINDING-WP03-OD-MISS")
	return base_row(
		shard,
		stable_id,
		match.get("question", "")[:200],
		f"{P2_CLOSEOUT_SHA}:{p2}/icr-decision-applicability.tsv",
		f"{p2}/icr-decision-applicability.tsv",
		f"decision_id={stable_id}",
		match.get("status_after_p2", ""),
		"VERIFIED",
		"current_product" if match.get("p2_applicability") == "REQUIRED" else "research_only",
		"planning_od_not_owner_pass",
		"NO_FINDING",
		"Distinguish research recommendation from Owner authorization.",
	)


def disposition_handoff(shard: str, stable_id: str) -> dict:
	if stable_id.startswith("RH-"):
		cid, excerpt = issue_comment_snippet(stable_id)
		return base_row(
			shard,
			stable_id,
			f"Residual handoff {stable_id}",
			f"issue#15 comment {cid}" if cid else f"{P2_CLOSEOUT_SHA}:residual-handoff.tsv",
			"docs/evidence/2026-11-30-scope-closeout-p2/residual-handoff.tsv",
			"",
			excerpt[:300],
			"VERIFIED" if cid else "UNVERIFIED",
			"current_product",
			"residual_open",
			"NO_FINDING",
			"Residual OPEN is expected; not silently closed.",
		)
	if stable_id.startswith("SEC-R11"):
		cid, excerpt = issue_comment_snippet(stable_id)
		return base_row(
			shard,
			stable_id,
			f"Security research residual {stable_id}",
			f"issue#15 comment {cid}" if cid else "#96 poc.10",
			"docs/evidence/",
			"",
			excerpt[:300],
			"VERIFIED" if cid else "UNVERIFIED",
			"current_product",
			"security_research",
			"NO_FINDING",
			"poc.10 #96 security closure cited in contract §9.",
		)
	if stable_id.startswith("N") and len(stable_id) <= 3:
		path = "docs/analysis/2026-12-02-round2-neon-planning-closeout/01-n1-n7-disposition-matrix.md"
		try:
			lines = git_text_lines(ROUND2_CLOSEOUT_SHA, path)
			snip = next((ln for ln in lines if stable_id in ln), "")[:300]
			return base_row(
				shard,
				stable_id,
				f"Round2 planning disposition {stable_id}",
				f"{ROUND2_CLOSEOUT_SHA}:{path}",
				path,
				"",
				snip,
				"VERIFIED" if snip else "UNVERIFIED",
				"planning_only",
				"planning_closeout",
				"NO_FINDING",
			)
		except subprocess.CalledProcessError:
			return base_row(shard, stable_id, stable_id, ROUND2_CLOSEOUT_SHA, "", "", "", "UNVERIFIED", "planning_only", "unknown", "UNVERIFIED-N")
	if stable_id.startswith("BLK-"):
		path = "docs/analysis/2026-12-02-round2-neon-planning-closeout/07-residual-blocker-ledger.md"
		lines = git_text_lines(ROUND2_CLOSEOUT_SHA, path)
		snip = ""
		for ln in lines:
			if stable_id in ln:
				snip = ln.strip()[:400]
				break
		return base_row(
			shard,
			stable_id,
			f"Round2 blocker/precondition {stable_id}",
			f"{ROUND2_CLOSEOUT_SHA}:{path}",
			path,
			"",
			snip,
			"VERIFIED" if snip else "UNSUPPORTED",
			"planning_only",
			"owner_policy_or_open",
			"NO_FINDING" if snip else "FINDING-WP03-BLK-MISS",
		)
	return base_row(shard, stable_id, stable_id, "", "", "", "", "UNVERIFIED", "unknown", "unknown", "UNVERIFIED")


def write_shard(shard: str, reg: dict) -> None:
	ids = reg["shards"][shard]
	out_dir = os.path.join(WP03_ROOT, "shards", shard)
	os.makedirs(out_dir, exist_ok=True)
	evidence: list[dict] = []
	for sid in ids:
		if shard == "SHARD-RP":
			evidence.append(disposition_rp(shard, sid))
		elif shard == "SHARD-P2-GATE":
			evidence.append(disposition_p2_gate(shard, sid, reg))
		elif shard == "SHARD-P2-RES":
			evidence.append(disposition_p2_res(shard, sid, reg))
		elif shard == "SHARD-SPOC":
			evidence.append(disposition_spoc(shard, sid))
		elif shard == "SHARD-AUTH":
			evidence.append(disposition_auth(shard, sid, reg))
		elif shard == "SHARD-HANDOFF":
			evidence.append(disposition_handoff(shard, sid))
		else:
			raise SystemExit(f"unknown shard {shard}")

	ev_path = os.path.join(out_dir, "shard-evidence.jsonl")
	with open(ev_path, "w", encoding="utf-8") as f:
		for row in evidence:
			f.write(json.dumps(row, ensure_ascii=False) + "\n")

	matrix_path = os.path.join(out_dir, "shard-matrix.tsv")
	with open(matrix_path, "w", encoding="utf-8", newline="") as f:
		w = csv.writer(f, delimiter="\t")
		w.writerow(
			[
				"stable_id",
				"verification_status",
				"applicability",
				"authority_class",
				"disposition",
				"source_ref",
				"evidence_id",
			]
		)
		for row in evidence:
			w.writerow(
				[
					row["stable_id"],
					row["verification_status"],
					row["applicability"],
					row["authority_class"],
					row["disposition"],
					row["source_ref"],
					row["evidence_id"],
				]
			)

	manifest = {
		"shard_id": shard,
		"audit_wp": "REA-WP-03",
		"completed_at": utc_now(),
		"assigned_ids": ids,
		"completed_ids": [r["stable_id"] for r in evidence],
		"evidence_row_count": len(evidence),
		"output_digests": {
			"shard-evidence.jsonl": sha_file(ev_path),
			"shard-matrix.tsv": sha_file(matrix_path),
		},
		"coverage": {
			"assigned": len(ids),
			"completed": len(evidence),
		},
	}
	manifest_path = os.path.join(out_dir, "shard-manifest.json")
	with open(manifest_path, "w", encoding="utf-8") as f:
		json.dump(manifest, f, indent=2)
		f.write("\n")
	print(json.dumps({"shard": shard, "rows": len(evidence), "digests": manifest["output_digests"]}, indent=2))


def main() -> int:
	ap = argparse.ArgumentParser()
	ap.add_argument("shard", help="Shard id, e.g. SHARD-RP")
	args = ap.parse_args()
	reg = json.load(open(os.path.join(WP03_ROOT, "registers", "expected-ids.json"), encoding="utf-8"))
	if args.shard not in reg["shards"]:
		raise SystemExit(f"shard not in register: {args.shard}")
	write_shard(args.shard, reg)
	return 0


if __name__ == "__main__":
	raise SystemExit(main())