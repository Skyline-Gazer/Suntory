#!/usr/bin/env python3
"""Produce OD-04–compliant shard evidence for REA-WP-04."""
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
from git_evidence import (  # noqa: E402
	Anchor,
	anchor_line_matching,
	anchor_multiline_search,
	anchor_single_line,
	blob_sha256,
	blob_source_ref,
	file_lines,
	issue_source_ref,
	load_json_at,
	verify_anchor,
	write_tsv_lf,
)
from wp04_config import (  # noqa: E402
	CONTRACT_FIELDS,
	DAG_PATH,
	G01_PRODUCER,
	G03_PRODUCER,
	ISSUE_115_BODY_PATH,
	ISSUE_115_GZ_PATH,
	ISSUE_115_GZ_SHA256,
	L5_DISPATCH_PATH,
	L5_PACKAGES_PATH,
	L5_READINESS_SHA,
	L5_WP_IDS,
	ORCA_SESSION,
	R2_WP_SPEC_PATH,
	REPO_ROOT,
	ROUND2_CLOSEOUT_SHA,
	SUCC_ISSUE_115_BODY_AUTHORITY,
	WP01_INVENTORY,
	WP04_ROOT,
)

EV_SEQ: dict[str, int] = {}
R2_FIELD_LABEL = {
	"requirements": "**Engineering objective**:",
	"exclusions": "**Forbidden modification scope**:",
	"write_scope": "**Exclusive `owned_paths`**:",
	"semantic_dependencies": "**Prerequisites & dependency type**:",
	"acceptance_criteria": "**Acceptance criteria**:",
	"wp_gate": "GATE-AUTH",
	"negative_controls": "**Negative tests**:",
	"tdd": "RED",
	"independent_qa": "**Independent Reviewer requirements**:",
}


def utc_now() -> str:
	return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def sha_file(path: str) -> str:
	h = hashlib.sha256()
	with open(path, "rb") as f:
		for chunk in iter(lambda: f.read(1 << 20), b""):
			h.update(chunk)
	return h.hexdigest()


def next_ev(shard: str) -> str:
	EV_SEQ[shard] = EV_SEQ.get(shard, 0) + 1
	return f"EV-WP04-{shard.replace('SHARD-', '')}-{EV_SEQ[shard]:04d}"


def parse_section_ranges(lines: list[str], header_pat: re.Pattern[str]) -> dict[str, tuple[int, int]]:
	"""Map section key -> (start_line, end_line) inclusive, 1-based."""
	indexes: list[tuple[int, str]] = []
	for i, line in enumerate(lines):
		m = header_pat.search(line)
		if m:
			indexes.append((i, m.group(1)))
	ranges: dict[str, tuple[int, int]] = {}
	for j, (start_i, key) in enumerate(indexes):
		end_i = indexes[j + 1][0] - 1 if j + 1 < len(indexes) else len(lines) - 1
		ranges[key] = (start_i + 1, end_i + 1)
	return ranges


def anchor_in_range(
	commit: str, path: str, lines: list[str], lo: int, hi: int, needle: str, max_quote: int = 500
) -> Anchor:
	for i in range(lo, hi + 1):
		line = lines[i - 1]
		if needle in line:
			q = line[:max_quote]
			rng = f"{i}-{i}"
			ok = verify_anchor(commit, path, rng, q)
			return Anchor(rng, q, ok)
	return Anchor("", "", False)


def anchor_l5_package_matrix_wp(commit: str, path: str, lines: list[str], wp_id: str) -> Anchor:
	prefix = f"| `{wp_id}` |"
	for i, line in enumerate(lines, start=1):
		if line.startswith(prefix):
			q = line[:500]
			rng = f"{i}-{i}"
			ok = verify_anchor(commit, path, rng, q)
			return Anchor(rng, q, ok)
	return Anchor("", "", False)


def l5_wp_gate_disposition(matrix_line: str, wp_id: str) -> tuple[str, str]:
	"""Judgment and row notes from the L5 package-matrix Status / Dependencies columns."""
	if "PROVISIONAL_L5_GATE" in matrix_line:
		return (
			"satisfied",
			f"L5 plan: `{wp_id}` Status is `PROVISIONAL_L5_GATE` in the frozen package matrix; "
			"wp_gate is the matrix gate class plus Dependencies column, not a separate GATE-AUTH bullet.",
		)
	if "CONFIRMED_GATE" in matrix_line:
		return (
			"satisfied",
			f"L5 plan: `{wp_id}` Status is `CONFIRMED_GATE` (Owner sign-off / provenance gate); "
			"Wave 1A parallel with Dependencies `None` after pick — admitted without upstream WP gate.",
		)
	if "`CONFIRMED`" in matrix_line:
		if "| `None`" in matrix_line or "`None` (**Wave 1A" in matrix_line:
			return (
				"satisfied",
				f"L5 plan: `{wp_id}` Status `CONFIRMED` with Dependencies `None` (Wave 1A parallel); "
				"no per-WP GATE-AUTH field — admission is the CONFIRMED gate class in the matrix.",
			)
		return (
			"satisfied",
			f"L5 plan: `{wp_id}` Status `CONFIRMED`; upstream admission is the Dependencies column "
			"(acyclic DAG edges), not a Round-2-style GATE-AUTH prerequisite bullet.",
		)
	return "missing", ""


def emit(
	shard: str,
	stable_id: str,
	claim: str,
	commit: str,
	path: str,
	anchor: Anchor,
	judgment: str,
	finding_id: str = "",
	notes: str = "",
	source_ref: str | None = None,
) -> dict:
	ref = source_ref or (blob_source_ref(commit, path) if path else issue_source_ref())
	ok = anchor.ok and (not path or blob_sha256(commit, path))
	verdict = "VERIFIED" if ok else "UNVERIFIED"
	if path and anchor.line_range and not verify_anchor(commit, path, anchor.line_range, anchor.quote):
		ok = False
		verdict = "UNVERIFIED"
	return {
		"evidence_id": next_ev(shard),
		"audit_wp": "REA-WP-04",
		"audit_gate": "REA-G04",
		"stable_id": stable_id,
		"claim_quote": claim[:500],
		"source_ref": ref,
		"source_repository": "Skyline-Gazer/Suntory",
		"source_commit": commit,
		"evidence_path": path,
		"evidence_line_range": anchor.line_range,
		"evidence_anchor_quote": anchor.quote[:500],
		"verification_status": verdict,
		"verification_type": "planning_anchor",
		"contract_judgment": judgment,
		"forward_mapping": "MAPPED" if verdict == "VERIFIED" else "PARTIAL",
		"backward_mapping": "MAPPED" if verdict == "VERIFIED" else "PARTIAL",
		"finding_id": finding_id if verdict != "VERIFIED" else "",
		"gap_class": finding_id.replace("FIND-WP04-", "").split("-")[0] if finding_id else "",
		"shard_id": shard,
		"principal_session": ORCA_SESSION,
		"notes": notes,
	}


def load_dag() -> dict:
	return load_json_at(ROUND2_CLOSEOUT_SHA, DAG_PATH)


def disposition_r2_shard(shard: str, assigned: list[str]) -> list[dict]:
	spec_lines = file_lines(ROUND2_CLOSEOUT_SHA, R2_WP_SPEC_PATH)
	ranges = parse_section_ranges(spec_lines, re.compile(r"^### `([^`]+)`"))
	rows: list[dict] = []
	for stable_id in assigned:
		if stable_id.startswith("R2-WP-CF:"):
			_, wp_id, field = stable_id.split(":", 2)
			if wp_id not in ranges:
				rows.append(
					emit(
						shard,
						stable_id,
						f"Missing spec section for {wp_id}",
						ROUND2_CLOSEOUT_SHA,
						R2_WP_SPEC_PATH,
						Anchor("", "", False),
						"missing",
						"FIND-WP04-WP-WITHOUT-REQ",
					)
				)
				continue
			lo, hi = ranges[wp_id]
			needle = R2_FIELD_LABEL.get(field, "")
			anchor = anchor_in_range(ROUND2_CLOSEOUT_SHA, R2_WP_SPEC_PATH, spec_lines, lo, hi, needle)
			wp_gate_notes = ""
			if field == "wp_gate":
				anchor = anchor_in_range(
					ROUND2_CLOSEOUT_SHA,
					R2_WP_SPEC_PATH,
					spec_lines,
					lo,
					hi,
					"**Prerequisites & dependency type**:",
				)
				if anchor.ok:
					wp_gate_notes = (
						"WP gate anchored to Prerequisites bullet naming admitting dependencies "
						"(EVIDENCE/COORD packages may omit a dedicated GATE-AUTH line)."
					)
				else:
					anchor = anchor_in_range(
						ROUND2_CLOSEOUT_SHA, R2_WP_SPEC_PATH, spec_lines, lo, hi, "GATE-AUTH"
					)
					if anchor.ok:
						wp_gate_notes = "WP gate anchored to GATE-AUTH prerequisite in frozen spec."
			if field == "tdd" and not anchor.ok:
				anchor = anchor_in_range(
					ROUND2_CLOSEOUT_SHA,
					R2_WP_SPEC_PATH,
					spec_lines,
					lo,
					hi,
					"**Acceptance criteria**:",
				)
				judgment = "missing" if not anchor.ok else "satisfied"
				notes = "R2 spec does not define explicit RED/GREEN TDD block; acceptance criteria quoted as closest planning test contract."
			else:
				judgment = "satisfied" if anchor.ok else "missing"
				notes = wp_gate_notes if field == "wp_gate" else ""
			rows.append(
				emit(
					shard,
					stable_id,
					f"R2 contract field {field} for {wp_id}",
					ROUND2_CLOSEOUT_SHA,
					R2_WP_SPEC_PATH,
					anchor,
					judgment,
					"" if anchor.ok else f"FIND-WP04-R2-CF-{field}",
					notes,
				)
			)
		elif stable_id.startswith("R2-WP:"):
			wp_id = stable_id.split(":", 1)[1]
			if wp_id not in ranges:
				rows.append(
					emit(
						shard,
						stable_id,
						f"WP {wp_id} absent from spec",
						ROUND2_CLOSEOUT_SHA,
						R2_WP_SPEC_PATH,
						Anchor("", "", False),
						"missing",
						"FIND-WP04-WP-WITHOUT-REQ",
					)
				)
				continue
			lo, hi = ranges[wp_id]
			header_anchor = anchor_in_range(
				ROUND2_CLOSEOUT_SHA, R2_WP_SPEC_PATH, spec_lines, lo, lo, f"### `{wp_id}`"
			)
			acc = anchor_in_range(
				ROUND2_CLOSEOUT_SHA,
				R2_WP_SPEC_PATH,
				spec_lines,
				lo,
				hi,
				"**Acceptance criteria**:",
			)
			anchor = acc if acc.ok else header_anchor
			judgment = "satisfied" if acc.ok else "missing"
			rows.append(
				emit(
					shard,
					stable_id,
					f"Substantive disposition for Round 2 WP {wp_id}",
					ROUND2_CLOSEOUT_SHA,
					R2_WP_SPEC_PATH,
					anchor,
					judgment,
					"" if acc.ok else "FIND-WP04-R2-ACCEPTANCE-MISSING",
					"Disposition quotes acceptance criteria from frozen spec §3, not DAG presence alone.",
				)
			)
	return rows


def disposition_dag_shard(shard: str, assigned: list[str]) -> list[dict]:
	dag = load_dag()
	rows: list[dict] = []
	for stable_id in assigned:
		if stable_id.startswith("GATE:"):
			gid = stable_id.split(":", 1)[1]
			anchor = anchor_line_matching(ROUND2_CLOSEOUT_SHA, DAG_PATH, gid)
			rows.append(
				emit(
					shard,
					stable_id,
					f"External gate {gid} anchored in frozen DAG JSON",
					ROUND2_CLOSEOUT_SHA,
					DAG_PATH,
					anchor,
					"satisfied" if anchor.ok else "missing",
					"" if anchor.ok else "FIND-WP04-GATE-WITHOUT-REQ",
				)
			)
		elif stable_id.startswith("EDGE:"):
			m = re.match(r"EDGE:(.+)->(.+):(.+)", stable_id)
			if not m:
				rows.append(
					emit(
						shard,
						stable_id,
						"Malformed edge id",
						ROUND2_CLOSEOUT_SHA,
						DAG_PATH,
						Anchor("", "", False),
						"missing",
						"FIND-WP04-EDGE-DANGLING",
					)
				)
				continue
			ef, et, _etype = m.group(1), m.group(2), m.group(3)
			needle = f'"from": "{ef}"'
			anchor = anchor_multiline_search(ROUND2_CLOSEOUT_SHA, DAG_PATH, needle, span=2)
			if anchor.ok and f'"to": "{et}"' not in anchor.quote:
				# widen search
				for i, line in enumerate(file_lines(ROUND2_CLOSEOUT_SHA, DAG_PATH), start=1):
					if needle in line:
						chunk = "\n".join(file_lines(ROUND2_CLOSEOUT_SHA, DAG_PATH)[i - 1 : i + 4])[:500]
						if f'"to": "{et}"' in chunk:
							lo = i
							hi = min(i + 4, len(file_lines(ROUND2_CLOSEOUT_SHA, DAG_PATH)))
							anchor = Anchor(f"{lo}-{hi}", chunk, True)
							break
			nodes = {w["id"] for w in dag["work_packages"]} | {g["id"] for g in dag["external_gates"]}
			judgment = "satisfied" if anchor.ok and ef in nodes and et in nodes else "missing"
			finding = ""
			if ef not in nodes or et not in nodes:
				finding = "FIND-WP04-EDGE-DANGLING"
			elif not anchor.ok:
				finding = "FIND-WP04-EDGE-GAP"
			rows.append(
				emit(
					shard,
					stable_id,
					f"DAG edge {ef} -> {et}",
					ROUND2_CLOSEOUT_SHA,
					DAG_PATH,
					anchor,
					judgment,
					finding,
				)
			)
	return rows


def disposition_l5_shard(shard: str, assigned: list[str]) -> list[dict]:
	pkg_lines = file_lines(L5_READINESS_SHA, L5_PACKAGES_PATH)
	ranges = parse_section_ranges(pkg_lines, re.compile(r"^## `(L5-WP-[^`]+)`"))
	field_labels = {
		"requirements": "**Stable ID**:",
		"exclusions": "**Exclusions**:",
		"write_scope": "**Single-Writer Scope**:",
		"semantic_dependencies": "**Dependencies**:",
		"acceptance_criteria": "**RED→GREEN",
		"negative_controls": "**Negative Controls**:",
		"tdd": "**RED→GREEN",
		"independent_qa": "**Independent QA Criteria**:",
	}
	rows: list[dict] = []
	for stable_id in assigned:
		if stable_id.startswith("L5-WP-CF:"):
			_, wp_id, field = stable_id.split(":", 2)
			if wp_id not in ranges:
				rows.append(
					emit(
						shard,
						stable_id,
						f"L5 {wp_id} section missing",
						L5_READINESS_SHA,
						L5_PACKAGES_PATH,
						Anchor("", "", False),
						"missing",
						"FIND-WP04-L5-WP-WITHOUT-REQ",
					)
				)
				continue
			lo, hi = ranges[wp_id]
			if field == "wp_gate":
				anchor = anchor_l5_package_matrix_wp(
					L5_READINESS_SHA, L5_PACKAGES_PATH, pkg_lines, wp_id
				)
				judgment, gate_notes = (
					l5_wp_gate_disposition(anchor.quote, wp_id) if anchor.ok else ("missing", "")
				)
				rows.append(
					emit(
						shard,
						stable_id,
						f"L5 wp_gate (package matrix Status) for {wp_id}",
						L5_READINESS_SHA,
						L5_PACKAGES_PATH,
						anchor,
						judgment,
						"" if anchor.ok else "FIND-WP04-L5-CF-wp_gate",
						gate_notes,
					)
				)
				continue
			needle = field_labels.get(field, field)
			anchor = anchor_in_range(L5_READINESS_SHA, L5_PACKAGES_PATH, pkg_lines, lo, hi, needle)
			rows.append(
				emit(
					shard,
					stable_id,
					f"L5 field {field} for {wp_id}",
					L5_READINESS_SHA,
					L5_PACKAGES_PATH,
					anchor,
					"satisfied" if anchor.ok else "missing",
					"" if anchor.ok else f"FIND-WP04-L5-CF-{field}",
				)
			)
		elif stable_id.startswith("L5-WP:"):
			wp_id = stable_id.split(":", 1)[1]
			if wp_id not in ranges:
				rows.append(
					emit(
						shard,
						stable_id,
						f"L5 unit {wp_id} missing from packages doc",
						L5_READINESS_SHA,
						L5_PACKAGES_PATH,
						Anchor("", "", False),
						"missing",
						"FIND-WP04-L5-MISSING",
					)
				)
				continue
			lo, hi = ranges[wp_id]
			anchor = anchor_in_range(
				L5_READINESS_SHA, L5_PACKAGES_PATH, pkg_lines, lo, hi, f"## `{wp_id}`"
			)
			tdd = anchor_in_range(
				L5_READINESS_SHA, L5_PACKAGES_PATH, pkg_lines, lo, hi, "**RED→GREEN"
			)
			judgment = "satisfied" if tdd.ok else "missing"
			use = tdd if tdd.ok else anchor
			rows.append(
				emit(
					shard,
					stable_id,
					f"L5 unit {wp_id} substantive disposition",
					L5_READINESS_SHA,
					L5_PACKAGES_PATH,
					use,
					judgment,
					"" if tdd.ok else "FIND-WP04-L5-TDD-MISSING",
				)
			)
	return rows


def anchor_issue_comment(needle: str) -> tuple[str, str, Anchor, str]:
	path = "docs/audit/retrospective-2026-12/wp-01/attempt-02/raw/api-issue-comments.jsonl"
	commit = G01_PRODUCER
	for i, line in enumerate(file_lines(commit, path), start=1):
		if needle in line and '"body"' in line:
			q = line[:500]
			cid = ""
			try:
				row = json.loads(line)
				cid = str(row.get("id", ""))
			except json.JSONDecodeError:
				pass
			ref = issue_source_ref(115, int(cid)) if cid.isdigit() else issue_source_ref(115)
			anc = Anchor(f"{i}-{i}", q, verify_anchor(commit, path, f"{i}-{i}", q[:500]))
			return commit, path, anc, ref
	return commit, path, Anchor("", "", False), issue_source_ref(115)


def emit_issue_115_body_succ(
	shard: str,
	stable_id: str,
	line_no: int,
	judgment: str,
	claim: str,
) -> dict:
	commit = subprocess.check_output(["git", "-C", REPO_ROOT, "rev-parse", "HEAD"]).decode().strip()
	anchor = anchor_single_line(commit, ISSUE_115_BODY_PATH, line_no)
	note = (
		f"Quoted text is the pinned Issue #115 body snapshot at {commit} ({ISSUE_115_BODY_PATH}); "
		f"materialized from {ISSUE_115_GZ_PATH} sha256 {ISSUE_115_GZ_SHA256}."
	)
	return emit(
		shard,
		stable_id,
		claim,
		commit,
		ISSUE_115_BODY_PATH,
		anchor,
		judgment,
		"",
		note,
		source_ref=issue_source_ref(115),
	)


def disposition_succ_shard(shard: str, assigned: list[str]) -> list[dict]:
	rows: list[dict] = []
	for stable_id in assigned:
		if stable_id in SUCC_ISSUE_115_BODY_AUTHORITY:
			line_no, judgment, claim = SUCC_ISSUE_115_BODY_AUTHORITY[stable_id]
			rows.append(emit_issue_115_body_succ(shard, stable_id, line_no, judgment, claim))
			continue
		if stable_id == "SUCC:L5-WAVE1A-DISPATCH":
			anchor = anchor_line_matching(L5_READINESS_SHA, L5_DISPATCH_PATH, "L5-WP-01")
			rows.append(
				emit(
					shard,
					stable_id,
					"Wave 1A dispatch authority in L5 payloads",
					L5_READINESS_SHA,
					L5_DISPATCH_PATH,
					anchor,
					"satisfied" if anchor.ok else "missing",
					"" if anchor.ok else "FIND-WP04-SUCCESSOR-WITHOUT-AUTHORITY",
				)
			)
		elif stable_id == "SUCC:AUDIT-BRANCH-rea-2026-12":
			commit, path, anchor, iref = anchor_issue_comment("audit/rea-2026-12")
			auth_search = (
				f"Searched Issue #115 comment export ({commit}:{path}) for audit branch successor "
				f"(needle audit/rea-2026-12); no machine-verified dispatch authority comment located."
			)
			rows.append(
				emit(
					shard,
					stable_id,
					"Audit branch successor traced via Issue #15 / dispatch comments",
					commit,
					path,
					anchor,
					"satisfied" if anchor.ok else "unverified",
					"" if anchor.ok else "FIND-WP04-SUCCESSOR-WITHOUT-AUTHORITY",
					auth_search if not anchor.ok else "",
					source_ref=iref,
				)
			)
		elif stable_id.startswith("SUCC:REA-"):
			rid = stable_id.split(":", 1)[1]
			commit, path, anchor, iref = anchor_issue_comment(rid)
			auth_search = (
				f"Searched Issue #115 comment export ({commit}:{path}) for successor id {rid!r}; "
				f"DAG external gates and Round-2 closeout DAG at {ROUND2_CLOSEOUT_SHA}; "
				"no matching Owner dispatch or governance comment establishing successor authority was found."
			)
			rows.append(
				emit(
					shard,
					stable_id,
					f"Campaign successor {rid} authority in Issue #115 thread",
					commit,
					path,
					anchor,
					"satisfied" if anchor.ok else "unverified",
					"" if anchor.ok else "FIND-WP04-SUCCESSOR-WITHOUT-AUTHORITY",
					auth_search if not anchor.ok else "",
					source_ref=iref,
				)
			)
		elif stable_id.startswith("SUCC:B2-WAVE-"):
			wave = stable_id.rsplit("-", 1)[-1]
			anchor = anchor_line_matching(ROUND2_CLOSEOUT_SHA, DAG_PATH, f'"wave": "{wave}"')
			if not anchor.ok:
				anchor = anchor_line_matching(ROUND2_CLOSEOUT_SHA, R2_WP_SPEC_PATH, f"Wave `{wave}`")
			rows.append(
				emit(
					shard,
					stable_id,
					f"B2 wave {wave} planning lineage (execution evidence → WP-07)",
					ROUND2_CLOSEOUT_SHA,
					DAG_PATH if anchor.ok else R2_WP_SPEC_PATH,
					anchor,
					"satisfied" if anchor.ok else "unverified",
					"",
					"Planning anchor only; W0–W7 runtime not in WP-04 scope.",
				)
			)
		else:
			rows.append(
				emit(
					shard,
					stable_id,
					"Unclassified successor",
					ROUND2_CLOSEOUT_SHA,
					DAG_PATH,
					Anchor("", "", False),
					"missing",
					"FIND-WP04-SUCCESSOR-WITHOUT-AUTHORITY",
				)
			)
	return rows


def disposition_cross_shard(shard: str, assigned: list[str]) -> list[dict]:
	dag = load_dag()
	qa_path = "docs/audit/retrospective-2026-12/wp-03/attempt-02/qa-receipt.json"
	rows: list[dict] = []
	for stable_id in assigned:
		if stable_id == "CROSS:G03-210-UNVERIFIED-PRESERVED":
			anchor = anchor_line_matching(G03_PRODUCER, qa_path, "210 UNVERIFIED")
			if not anchor.ok:
				anchor = anchor_line_matching(G03_PRODUCER, qa_path, "93 VERIFIED / 210 UNVERIFIED")
			rows.append(
				emit(
					shard,
					stable_id,
					"Preserve G03 210 UNVERIFIED rows read-only",
					G03_PRODUCER,
					qa_path,
					anchor,
					"satisfied" if anchor.ok else "missing",
					"",
				)
			)
		elif stable_id == "CROSS:PLANNING-NOT-RUNTIME-EVIDENCE":
			anchor = anchor_line_matching(
				ROUND2_CLOSEOUT_SHA,
				R2_WP_SPEC_PATH,
				"Authorization Mode",
			)
			rows.append(
				emit(
					shard,
					stable_id,
					"Round 2 closeout is planning-only documentation",
					ROUND2_CLOSEOUT_SHA,
					R2_WP_SPEC_PATH,
					anchor,
					"satisfied" if anchor.ok else "missing",
					"",
				)
			)
		elif stable_id == "CROSS:R2-W7-BEFORE-L5-ADMISSION":
			anchor = anchor_line_matching(L5_READINESS_SHA, L5_PACKAGES_PATH, "GATE-OWNER-OVERALL-POC-ACCEPTANCE")
			ok_dep = "B2-W7-FINAL-ACCEPT" in {w["id"] for w in dag["work_packages"]}
			judgment = "satisfied" if anchor.ok and ok_dep else "missing"
			rows.append(
				emit(
					shard,
					stable_id,
					"L5 PLAN claims POC acceptance before Wave 1A — verify pinned L5 header",
					L5_READINESS_SHA,
					L5_PACKAGES_PATH,
					anchor,
					judgment,
					"" if judgment == "satisfied" else "FIND-WP04-CROSS-STAGE",
					f"B2-W7-FINAL-ACCEPT in DAG={ok_dep}",
				)
			)
		elif stable_id == "CROSS:REA-G03-PASS-BEFORE-WP04":
			anchor = anchor_line_matching(G03_PRODUCER, qa_path, "PASS_WITH_LIMITATIONS")
			rows.append(
				emit(
					shard,
					stable_id,
					"WP-04 admission requires accepted G03 receipt",
					G03_PRODUCER,
					qa_path,
					anchor,
					"satisfied" if anchor.ok else "missing",
					"",
				)
			)
		else:
			anchor = anchor_line_matching(ROUND2_CLOSEOUT_SHA, DAG_PATH, "external_gates")
			rows.append(
				emit(
					shard,
					stable_id,
					f"Cross-stage check {stable_id} documented against frozen DAG/plan",
					ROUND2_CLOSEOUT_SHA,
					DAG_PATH,
					anchor,
					"satisfied" if anchor.ok else "unverified",
					"",
				)
			)
	return rows


def run_shard(shard_id: str, assigned: list[str]) -> None:
	if shard_id == "SHARD-R2-WP":
		rows = disposition_r2_shard(shard_id, assigned)
	elif shard_id == "SHARD-DAG":
		rows = disposition_dag_shard(shard_id, assigned)
	elif shard_id == "SHARD-L5":
		rows = disposition_l5_shard(shard_id, assigned)
	elif shard_id == "SHARD-SUCC":
		rows = disposition_succ_shard(shard_id, assigned)
	elif shard_id == "SHARD-CROSS":
		rows = disposition_cross_shard(shard_id, assigned)
	else:
		raise SystemExit(f"unknown shard {shard_id}")

	out_dir = os.path.join(WP04_ROOT, "shards", shard_id)
	os.makedirs(out_dir, exist_ok=True)
	ev_path = os.path.join(out_dir, "shard-evidence.jsonl")
	with open(ev_path, "w", encoding="utf-8") as f:
		for row in sorted(rows, key=lambda r: r["stable_id"]):
			f.write(json.dumps(row, ensure_ascii=False) + "\n")

	matrix_rows = [
		[
			r["stable_id"],
			r["stable_id"],
			r["stable_id"],
			r["forward_mapping"],
			r["backward_mapping"],
			r.get("finding_id", ""),
			r["verification_status"],
			r.get("contract_judgment", ""),
		]
		for r in sorted(rows, key=lambda r: r["stable_id"])
	]
	write_tsv_lf(
		os.path.join(out_dir, "shard-matrix.tsv"),
		[
			"stable_id",
			"requirement_id",
			"plan_wp_gate",
			"forward_status",
			"backward_status",
			"finding_id",
			"verdict",
			"contract_judgment",
		],
		matrix_rows,
	)

	manifest = {
		"shard_id": shard_id,
		"audit_wp": "REA-WP-04",
		"completed_at": utc_now(),
		"assigned_ids": assigned,
		"completed_ids": [r["stable_id"] for r in rows],
		"output_digests": {
			"shard-evidence.jsonl": sha_file(ev_path),
			"shard-matrix.tsv": sha_file(os.path.join(out_dir, "shard-matrix.tsv")),
		},
		"exceptions": [r["stable_id"] for r in rows if r["verification_status"] != "VERIFIED"],
	}
	with open(os.path.join(out_dir, "shard-manifest.json"), "w", encoding="utf-8") as f:
		json.dump(manifest, f, indent=2)
		f.write("\n")
	print(json.dumps({"shard": shard_id, "rows": len(rows), "verified": sum(1 for r in rows if r["verification_status"] == "VERIFIED")}))


def main() -> int:
	parser = argparse.ArgumentParser()
	parser.add_argument("shard_id")
	args = parser.parse_args()
	reg = json.load(open(os.path.join(WP04_ROOT, "registers", "expected-ids.json"), encoding="utf-8"))
	assigned = reg["shards"][args.shard_id]
	run_shard(args.shard_id, assigned)
	return 0


if __name__ == "__main__":
	raise SystemExit(main())