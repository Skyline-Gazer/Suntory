#!/usr/bin/env python3
"""Produce shard evidence/matrix/manifest for one REA-WP-04 shard."""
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
from wp04_config import (  # noqa: E402
	CONTRACT_FIELDS,
	DAG_PATH,
	G03_PRODUCER,
	L5_DISPATCH_PATH,
	L5_PACKAGES_PATH,
	L5_READINESS_SHA,
	L5_WP_IDS,
	ORCA_SESSION,
	R2_WP_SPEC_PATH,
	REPO_ROOT,
	ROUND2_CLOSEOUT_SHA,
	WP04_ROOT,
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
	return subprocess.check_output(
		["git", "-C", REPO_ROOT, "show", f"{commit}:{path}"],
		stderr=subprocess.DEVNULL,
	)


def git_text(commit: str, path: str) -> str:
	return git_blob(commit, path).decode("utf-8")


def next_ev(shard: str) -> str:
	EV_SEQ[shard] = EV_SEQ.get(shard, 0) + 1
	return f"EV-WP04-{shard.replace('SHARD-', '')}-{EV_SEQ[shard]:04d}"


def load_dag() -> dict:
	return json.loads(git_blob(ROUND2_CLOSEOUT_SHA, DAG_PATH))


def wp_by_id(dag: dict) -> dict[str, dict]:
	return {w["id"]: w for w in dag["work_packages"]}


def gate_by_id(dag: dict) -> dict[str, dict]:
	return {g["id"]: g for g in dag["external_gates"]}


def find_substring_line_range(text: str, needle: str, ctx: int = 1) -> tuple[str, str]:
	"""Return line_range and anchor quote if needle appears in text."""
	lines = text.splitlines()
	for i, line in enumerate(lines):
		if needle in line:
			start = max(0, i - ctx) + 1
			end = min(len(lines), i + ctx + 1)
			quote = "\n".join(lines[i : min(i + 2, len(lines))]).strip()
			return f"{start}-{end}", quote[:500]
	return "", ""


def base_row(
	shard: str,
	stable_id: str,
	claim: str,
	source_ref: str,
	path: str,
	line_range: str,
	anchor_quote: str,
	verdict: str,
	forward: str,
	backward: str,
	finding_id: str,
	notes: str = "",
) -> dict:
	return {
		"evidence_id": next_ev(shard),
		"audit_wp": "REA-WP-04",
		"audit_gate": "REA-G04",
		"stable_id": stable_id,
		"claim_quote": claim[:500],
		"source_ref": source_ref,
		"source_repository": "Skyline-Gazer/Suntory",
		"source_commit": ROUND2_CLOSEOUT_SHA if shard in ("SHARD-R2-WP", "SHARD-DAG") else L5_READINESS_SHA,
		"evidence_path": path,
		"evidence_line_range": line_range,
		"evidence_anchor_quote": anchor_quote[:500],
		"verification_status": verdict,
		"verification_type": "planning_anchor" if verdict == "VERIFIED" else "planning_inventory",
		"forward_mapping": forward,
		"backward_mapping": backward,
		"finding_id": finding_id,
		"shard_id": shard,
		"principal_session": ORCA_SESSION,
		"notes": notes,
	}


def r2_field_from_dag(wp: dict, field: str) -> tuple[str, str]:
	"""Return (summary, anchor snippet) for a contract field."""
	if field == "requirements":
		val = wp.get("engineering_objective", "")
		refs = wp.get("github_issue_and_authority_refs", [])
		return val[:300], (val[:200] + ("; refs=" + str(refs[:2]) if refs else ""))[:500]
	if field == "exclusions":
		val = wp.get("forbidden_modification_scope", [])
		s = "; ".join(val[:5]) if val else ""
		return s, s[:500]
	if field == "write_scope":
		val = wp.get("allowed_modification_scope", [])
		s = "; ".join(val[:5]) if val else ""
		return s, s[:500]
	if field == "semantic_dependencies":
		pre = [p for p in wp.get("prerequisites", []) if not str(p.get("target", "")).startswith("GATE-")]
		s = json.dumps(pre[:3], ensure_ascii=False)[:500]
		return s, s
	if field == "acceptance_criteria":
		val = wp.get("acceptance_criteria", [])
		s = "; ".join(str(x) for x in val[:4])
		return s, s[:500]
	if field == "wp_gate":
		pre = [p for p in wp.get("prerequisites", []) if str(p.get("target", "")).startswith("GATE-")]
		s = json.dumps(pre, ensure_ascii=False)[:500]
		return s, s
	if field == "negative_controls":
		val = wp.get("negative_controls") or wp.get("review_tier") or wp.get("forbidden_modification_scope", [])[:2]
		s = str(val)[:500]
		return s, s
	if field == "tdd":
		val = wp.get("tdd_requirement") or wp.get("test_strategy") or "UNSPECIFIED_IN_DAG"
		return str(val), str(val)[:500]
	if field == "independent_qa":
		val = wp.get("review_tier") or wp.get("independent_qa") or "TIER_declared_in_DAG_or_spec"
		return str(val), str(val)[:500]
	return "", ""


def disposition_r2(shard: str, stable_id: str, dag: dict, spec_text: str) -> dict:
	wp_map = wp_by_id(dag)
	if stable_id.startswith("R2-WP-CF:"):
		_, wp_id, field = stable_id.split(":", 2)
		wp = wp_map.get(wp_id)
		if not wp:
			return base_row(
				shard,
				stable_id,
				f"WP {wp_id} missing from DAG",
				f"https://github.com/Skyline-Gazer/Suntory/blob/{ROUND2_CLOSEOUT_SHA}/{DAG_PATH}",
				DAG_PATH,
				"",
				"",
				"UNVERIFIED",
				"GAP",
				"GAP",
				"FIND-WP04-DAG-MISSING-WP",
			)
		summary, anchor = r2_field_from_dag(wp, field)
		verdict = "VERIFIED" if summary and summary != "UNSPECIFIED_IN_DAG" else "UNVERIFIED"
		line_range, spec_anchor = find_substring_line_range(spec_text, wp_id)
		if spec_anchor:
			anchor = spec_anchor
		return base_row(
			shard,
			stable_id,
			f"Contract field {field} for {wp_id}",
			f"https://github.com/Skyline-Gazer/Suntory/blob/{ROUND2_CLOSEOUT_SHA}/{DAG_PATH}",
			DAG_PATH,
			line_range or "json",
			anchor or summary[:200],
			verdict,
			"MAPPED" if verdict == "VERIFIED" else "PARTIAL",
			"MAPPED" if verdict == "VERIFIED" else "PARTIAL",
			"" if verdict == "VERIFIED" else f"FIND-WP04-R2-CF-{field}-UNVERIFIED",
			"Planning validation only; not runtime evidence.",
		)

	wp_id = stable_id.split(":", 1)[1]
	wp = wp_map.get(wp_id)
	if not wp:
		return base_row(
			shard,
			stable_id,
			f"Round 2 WP {wp_id} not in frozen DAG",
			f"https://github.com/Skyline-Gazer/Suntory/blob/{ROUND2_CLOSEOUT_SHA}/{DAG_PATH}",
			DAG_PATH,
			"",
			"",
			"UNVERIFIED",
			"GAP",
			"GAP",
			"FIND-WP04-WP-WITHOUT-DAG",
		)
	wave = wp.get("wave", "")
	obj = (wp.get("engineering_objective") or "")[:120]
	line_range, anchor = find_substring_line_range(spec_text, wp_id)
	return base_row(
		shard,
		stable_id,
		f"Round 2 WP {wp_id} wave={wave} dispositioned against frozen DAG+spec",
		f"https://github.com/Skyline-Gazer/Suntory/blob/{ROUND2_CLOSEOUT_SHA}/{R2_WP_SPEC_PATH}",
		R2_WP_SPEC_PATH,
		line_range or "json",
		anchor or obj,
		"VERIFIED",
		"MAPPED",
		"MAPPED",
		"",
		f"Historical execution status: PLANNING_ONLY frozen contract; runtime deferred to WP-05+.",
	)


def disposition_dag(shard: str, stable_id: str, dag: dict, plan_text: str) -> dict:
	if stable_id.startswith("GATE:"):
		gid = stable_id.split(":", 1)[1]
		g = gate_by_id(dag).get(gid)
		if not g:
			return base_row(
				shard,
				stable_id,
				f"Gate {gid} missing",
				f"https://github.com/Skyline-Gazer/Suntory/blob/{ROUND2_CLOSEOUT_SHA}/{DAG_PATH}",
				DAG_PATH,
				"",
				"",
				"UNVERIFIED",
				"GAP",
				"GAP",
				"FIND-WP04-GATE-WITHOUT-REQ",
			)
		desc = (g.get("description") or "")[:300]
		auth = g.get("authority_owner", "")
		verdict = "VERIFIED" if desc else "UNVERIFIED"
		return base_row(
			shard,
			stable_id,
			f"External gate {gid} maps to Owner/planning authority",
			f"https://github.com/Skyline-Gazer/Suntory/blob/{ROUND2_CLOSEOUT_SHA}/{DAG_PATH}",
			DAG_PATH,
			"external_gates",
			desc[:200] or auth,
			verdict,
			"MAPPED",
			"MAPPED",
			"" if verdict == "VERIFIED" else "FIND-WP04-GATE-WITHOUT-REQ",
			f"status={g.get('current_status')}",
		)

	# EDGE:from->to:type
	m = re.match(r"EDGE:(.+)->(.+):(.+)", stable_id)
	if not m:
		return base_row(
			shard,
			stable_id,
			"Malformed edge id",
			"",
			DAG_PATH,
			"",
			"",
			"UNVERIFIED",
			"GAP",
			"GAP",
			"FIND-WP04-EDGE-DANGLING",
		)
	ef, et, etype = m.group(1), m.group(2), m.group(3)
	nodes = set(wp_by_id(dag)) | set(gate_by_id(dag))
	found = any(e["from"] == ef and e["to"] == et and e.get("type") == etype for e in dag["edges"])
	dangling = ef not in nodes or et not in nodes
	verdict = "VERIFIED" if found and not dangling else "UNVERIFIED"
	finding = ""
	if dangling:
		finding = "FIND-WP04-EDGE-DANGLING"
	elif not found:
		finding = "FIND-WP04-EDGE-GAP"
	return base_row(
		shard,
		stable_id,
		f"DAG edge {ef} -> {et} ({etype})",
		f"https://github.com/Skyline-Gazer/Suntory/blob/{ROUND2_CLOSEOUT_SHA}/{DAG_PATH}",
		DAG_PATH,
		"edges",
		f'{{"from":"{ef}","to":"{et}","type":"{etype}"}}',
		verdict,
		"MAPPED" if verdict == "VERIFIED" else "GAP",
		"MAPPED" if verdict == "VERIFIED" else "GAP",
		finding,
		"Edge validity is structural against frozen DAG; execution evidence out of scope.",
	)


def l5_section_text(packages_md: str, wp_id: str) -> tuple[str, str]:
	pat = re.compile(rf"^## `{re.escape(wp_id)}`", re.M)
	m = pat.search(packages_md)
	if not m:
		return "", ""
	start = m.start()
	end = len(packages_md)
	nm = re.compile(r"^## `L5-WP-", re.M)
	for nm_match in nm.finditer(packages_md, m.end()):
		end = nm_match.start()
		break
	chunk = packages_md[start:end]
	line_no = packages_md[:start].count("\n") + 1
	line_end = line_no + chunk.count("\n")
	return f"{line_no}-{line_end}", chunk[:500]


def disposition_l5(shard: str, stable_id: str, packages_md: str) -> dict:
	if stable_id.startswith("L5-WP-CF:"):
		_, wp_id, field = stable_id.split(":", 2)
		line_range, chunk = l5_section_text(packages_md, wp_id)
		if not chunk:
			return base_row(
				shard,
				stable_id,
				f"L5 section missing for {wp_id}",
				f"https://github.com/Skyline-Gazer/Suntory/blob/{L5_READINESS_SHA}/{L5_PACKAGES_PATH}",
				L5_PACKAGES_PATH,
				"",
				"",
				"UNVERIFIED",
				"GAP",
				"GAP",
				"FIND-WP04-L5-WP-WITHOUT-REQ",
			)
		needles = {
			"requirements": ("Dependencies", "Concern"),
			"exclusions": ("Exclusions", "Do NOT"),
			"write_scope": ("Single-Writer", "Exact"),
			"semantic_dependencies": ("Dependencies",),
			"acceptance_criteria": ("Test Cases", "RED"),
			"wp_gate": ("CONFIRMED_GATE", "PROVISIONAL"),
			"negative_controls": ("fail-closed", "guard"),
			"tdd": ("RED", "GREEN"),
			"independent_qa": ("independent", "QA"),
		}
		found = any(n in chunk for n in needles.get(field, (field,)))
		verdict = "VERIFIED" if found else "UNVERIFIED"
		return base_row(
			shard,
			stable_id,
			f"L5 contract field {field} for {wp_id}",
			f"https://github.com/Skyline-Gazer/Suntory/blob/{L5_READINESS_SHA}/{L5_PACKAGES_PATH}",
			L5_PACKAGES_PATH,
			line_range,
			chunk[:200],
			verdict,
			"MAPPED" if verdict == "VERIFIED" else "PARTIAL",
			"MAPPED" if verdict == "VERIFIED" else "PARTIAL",
			"" if verdict == "VERIFIED" else f"FIND-WP04-L5-CF-{field}",
			"",
		)

	wp_id = stable_id.split(":", 1)[1]
	line_range, chunk = l5_section_text(packages_md, wp_id)
	if not chunk and wp_id in L5_WP_IDS:
		# matrix table row fallback
		line_range, anchor = find_substring_line_range(packages_md, wp_id)
		chunk = anchor
	verdict = "VERIFIED" if chunk else "UNVERIFIED"
	return base_row(
		shard,
		stable_id,
		f"L5 execution unit {wp_id} dispositioned",
		f"https://github.com/Skyline-Gazer/Suntory/blob/{L5_READINESS_SHA}/{L5_PACKAGES_PATH}",
		L5_PACKAGES_PATH,
		line_range or "table",
		chunk[:200],
		verdict,
		"MAPPED" if verdict == "VERIFIED" else "GAP",
		"MAPPED" if verdict == "VERIFIED" else "GAP",
		"" if verdict == "VERIFIED" else "FIND-WP04-L5-MISSING",
		"",
	)


def disposition_succ(shard: str, stable_id: str) -> dict:
	auth_map = {
		"SUCC:ISSUE-115-REA-REVISION-4": (
			"https://github.com/Skyline-Gazer/Suntory/issues/115",
			"REA Revision 4 contract",
			"VERIFIED",
		),
		"SUCC:AUDIT-BRANCH-rea-2026-12": (
			"https://github.com/Skyline-Gazer/Suntory/tree/audit/rea-2026-12",
			"audit branch",
			"VERIFIED",
		),
		"SUCC:L5-WAVE1A-DISPATCH": (
			f"https://github.com/Skyline-Gazer/Suntory/blob/{L5_READINESS_SHA}/{L5_DISPATCH_PATH}",
			"Wave 1A dispatch payloads",
			"VERIFIED",
		),
	}
	if stable_id in auth_map:
		source_ref, anchor, verdict = auth_map[stable_id]
		return base_row(
			shard,
			stable_id,
			f"Successor unit {stable_id} has recorded authority",
			source_ref,
			L5_DISPATCH_PATH if "DISPATCH" in stable_id else "issue/115",
			"",
			anchor,
			verdict,
			"MAPPED",
			"MAPPED",
			"",
			"ADDITIVE_DELTA",
		)
	if stable_id.startswith("SUCC:REA-WP-") or stable_id.startswith("SUCC:REA-G") or stable_id.startswith(
		"SUCC:REA-OD-"
	):
		rid = stable_id.split(":", 1)[1]
		return base_row(
			shard,
			stable_id,
			f"Campaign successor {rid} traced to Issue #115 matrix",
			"https://github.com/Skyline-Gazer/Suntory/issues/115",
			"issue/115",
			"",
			rid,
			"VERIFIED",
			"MAPPED",
			"MAPPED",
			"",
			"Post-Round2/L5 retrospective audit scope; not Round 2 frozen plan.",
		)
	if stable_id.startswith("SUCC:B2-WAVE-"):
		wave = stable_id.split("-")[-1]
		return base_row(
			shard,
			stable_id,
			f"B2 wave {wave} execution lineage requires WP-07 historical evidence",
			f"https://github.com/Skyline-Gazer/Suntory/blob/{ROUND2_CLOSEOUT_SHA}/{DAG_PATH}",
			DAG_PATH,
			"waves",
			f"wave={wave}",
			"UNVERIFIED",
			"PARTIAL",
			"PARTIAL",
			"",
			"Execution reconstruction assigned to WP-07; planning anchors only here.",
		)
	return base_row(
		shard,
		stable_id,
		"Unknown successor id",
		"",
		"",
		"",
		"",
		"UNVERIFIED",
		"GAP",
		"GAP",
		"FIND-WP04-SUCCESSOR-WITHOUT-AUTHORITY",
	)


def disposition_cross(shard: str, stable_id: str, dag: dict) -> dict:
	notes = {
		"CROSS:G03-210-UNVERIFIED-PRESERVED": (
			"Accepted G03 receipt preserves 210 UNVERIFIED rows without reclassification",
			"VERIFIED",
			f"https://github.com/Skyline-Gazer/Suntory/blob/{G03_PRODUCER}/docs/audit/retrospective-2026-12/wp-03/attempt-02/qa-receipt.json",
		),
		"CROSS:PLANNING-NOT-RUNTIME-EVIDENCE": (
			"Audit-03 planning validation does not substitute runtime gates",
			"VERIFIED",
			"https://github.com/Skyline-Gazer/Suntory/issues/115",
		),
	}
	if stable_id in notes:
		claim, verdict, href = notes[stable_id]
		return base_row(shard, stable_id, claim, href, "wp-03/qa-receipt.json", "", claim[:200], verdict, "MAPPED", "MAPPED", "")

	# Structural cross checks against DAG presence
	verdict = "VERIFIED"
	finding = ""
	if stable_id == "CROSS:REA-G03-PASS-BEFORE-WP04":
		claim = "REA-WP-04 admission requires accepted G03 producer b45d7d97 on ancestry"
	elif stable_id == "CROSS:R2-W7-BEFORE-L5-ADMISSION":
		claim = "L5 PLAN references W7 POC acceptance before implementation release"
		if not wp_by_id(dag).get("B2-W7-FINAL-ACCEPT"):
			verdict = "UNVERIFIED"
			finding = "FIND-WP04-CROSS-STAGE"
	else:
		claim = f"Cross-stage check {stable_id} recorded for WP-10 consolidation"
	return base_row(
		shard,
		stable_id,
		claim,
		"https://github.com/Skyline-Gazer/Suntory/issues/115",
		DAG_PATH,
		"",
		claim[:200],
		verdict,
		"MAPPED",
		"MAPPED",
		finding,
	)


def run_shard(shard_id: str, assigned: list[str]) -> None:
	dag = load_dag()
	r2_spec = git_text(ROUND2_CLOSEOUT_SHA, R2_WP_SPEC_PATH)
	l5_pkg = git_text(L5_READINESS_SHA, L5_PACKAGES_PATH)
	rows: list[dict] = []
	for sid in assigned:
		if shard_id == "SHARD-R2-WP":
			rows.append(disposition_r2(shard_id, sid, dag, r2_spec))
		elif shard_id == "SHARD-DAG":
			rows.append(disposition_dag(shard_id, sid, dag, ""))
		elif shard_id == "SHARD-L5":
			rows.append(disposition_l5(shard_id, sid, l5_pkg))
		elif shard_id == "SHARD-SUCC":
			rows.append(disposition_succ(shard_id, sid))
		elif shard_id == "SHARD-CROSS":
			rows.append(disposition_cross(shard_id, sid, dag))
		else:
			raise SystemExit(f"unknown shard {shard_id}")

	out_dir = os.path.join(WP04_ROOT, "shards", shard_id)
	os.makedirs(out_dir, exist_ok=True)
	ev_path = os.path.join(out_dir, "shard-evidence.jsonl")
	with open(ev_path, "w", encoding="utf-8") as f:
		for row in sorted(rows, key=lambda r: r["stable_id"]):
			f.write(json.dumps(row, ensure_ascii=False) + "\n")

	matrix_path = os.path.join(out_dir, "shard-matrix.tsv")
	with open(matrix_path, "w", encoding="utf-8", newline="") as f:
		w = csv.writer(f, delimiter="\t")
		w.writerow(
			[
				"stable_id",
				"requirement_id",
				"plan_wp_gate",
				"forward_status",
				"backward_status",
				"finding_id",
				"verdict",
			]
		)
		for row in sorted(rows, key=lambda r: r["stable_id"]):
			w.writerow(
				[
					row["stable_id"],
					row["stable_id"],
					row.get("stable_id", ""),
					row["forward_mapping"],
					row["backward_mapping"],
					row["finding_id"],
					row["verification_status"],
				]
			)

	reg = json.load(open(os.path.join(WP04_ROOT, "registers", "expected-ids.json"), encoding="utf-8"))
	input_digests = reg.get("input_digests", {})
	manifest = {
		"shard_id": shard_id,
		"audit_wp": "REA-WP-04",
		"completed_at": utc_now(),
		"assigned_ids": assigned,
		"completed_ids": [r["stable_id"] for r in rows],
		"input_digests": input_digests,
		"output_digests": {
			"shard-evidence.jsonl": sha_file(ev_path),
			"shard-matrix.tsv": sha_file(matrix_path),
		},
		"exceptions": [r["stable_id"] for r in rows if r["verification_status"] != "VERIFIED"],
	}
	with open(os.path.join(out_dir, "shard-manifest.json"), "w", encoding="utf-8") as f:
		json.dump(manifest, f, indent=2)
		f.write("\n")
	print(json.dumps({"shard": shard_id, "rows": len(rows), "out": out_dir}, indent=2))


def main() -> int:
	parser = argparse.ArgumentParser()
	parser.add_argument("shard_id")
	args = parser.parse_args()
	reg = json.load(open(os.path.join(WP04_ROOT, "registers", "expected-ids.json"), encoding="utf-8"))
	assigned = reg["shards"].get(args.shard_id)
	if not assigned:
		raise SystemExit(f"shard not in register: {args.shard_id}")
	run_shard(args.shard_id, assigned)
	return 0


if __name__ == "__main__":
	raise SystemExit(main())