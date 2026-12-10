#!/usr/bin/env python3
"""Freeze WP-04 shard plan and expected stable IDs from pinned sources (R1/OD-05)."""
from __future__ import annotations

import hashlib
import json
import os
import subprocess
import sys
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(__file__))
from wp04_config import (  # noqa: E402
	BASELINE_B,
	BASELINE_TREE,
	CONTRACT_FIELDS,
	CUTOFF_UTC,
	DAG_PATH,
	L5_DISPATCH_PATH,
	L5_PACKAGES_PATH,
	L5_READINESS_SHA,
	L5_WP_IDS,
	R2_WP_SPEC_PATH,
	REPO_ROOT,
	ROUND2_CLOSEOUT_SHA,
	WP04_BASE_COMMIT,
	WP04_ROOT,
)

ROUND2_AUTH_PATH = (
	"docs/analysis/2026-12-02-round2-neon-planning-closeout/04-authorization-and-release-matrix.md"
)


def utc_now() -> str:
	return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def git_blob(commit: str, path: str) -> bytes:
	return subprocess.check_output(
		["git", "-C", REPO_ROOT, "show", f"{commit}:{path}"],
		stderr=subprocess.DEVNULL,
	)


def blob_sha256(commit: str, path: str) -> str:
	data = git_blob(commit, path).replace(b"\r\n", b"\n").replace(b"\r", b"\n")
	return hashlib.sha256(data).hexdigest()


def load_dag() -> dict:
	return json.loads(git_blob(ROUND2_CLOSEOUT_SHA, DAG_PATH))


def r2_wp_ids(dag: dict) -> list[str]:
	return sorted(w["id"] for w in dag["work_packages"])


def gate_ids(dag: dict) -> list[str]:
	return sorted(g["id"] for g in dag["external_gates"])


def edge_ids(dag: dict) -> list[str]:
	ids = []
	for i, e in enumerate(dag["edges"]):
		ids.append(f"EDGE:{e['from']}->{e['to']}:{e.get('type', 'unknown')}")
	# Stable sort; also verify count matches index order
	if len(ids) != len(dag["edges"]):
		raise SystemExit("edge id generation mismatch")
	return sorted(ids)


def r2_contract_ids(wp_ids: list[str]) -> list[str]:
	out: list[str] = []
	for wp in wp_ids:
		out.append(f"R2-WP:{wp}")
		for field in CONTRACT_FIELDS:
			out.append(f"R2-WP-CF:{wp}:{field}")
	return out


def l5_ids() -> list[str]:
	out: list[str] = []
	for wp in L5_WP_IDS:
		out.append(f"L5-WP:{wp}")
		for field in CONTRACT_FIELDS:
			out.append(f"L5-WP-CF:{wp}:{field}")
	return out


def successor_ids() -> list[str]:
	"""Discovered successors/maintenance (ADDITIVE_DELTA denominator v1)."""
	ids: list[str] = []
	for n in range(1, 11):
		ids.append(f"SUCC:REA-WP-{n:02d}")
	for n in range(1, 11):
		ids.append(f"SUCC:REA-G{n:02d}")
	for od in ("01", "02", "03", "04", "05", "06", "07", "08", "09", "10"):
		ids.append(f"SUCC:REA-OD-{od}")
	for wave in ("W0", "W1", "W2", "W3", "W4", "W5", "W6", "W6B", "W7"):
		ids.append(f"SUCC:B2-WAVE-{wave}")
	ids.extend(
		[
			"SUCC:L5-WAVE1A-DISPATCH",
			"SUCC:AUDIT-BRANCH-rea-2026-12",
			"SUCC:ISSUE-115-REA-REVISION-4",
		]
	)
	return ids


def cross_stage_ids() -> list[str]:
	return [
		"CROSS:R2-L1-GATE-BEFORE-W0-EXEC",
		"CROSS:R2-L2-GATE-BEFORE-W1",
		"CROSS:R2-L3-POC7-BEFORE-W4-PARALLEL",
		"CROSS:R2-W7-BEFORE-L5-ADMISSION",
		"CROSS:L5-WAVE1A-AFTER-POC-ACCEPT",
		"CROSS:L5-WP11C-AFTER-11A-11B",
		"CROSS:REA-OD01-WP01-BEFORE-WP02",
		"CROSS:REA-OD01-WP03-BEFORE-WP04",
		"CROSS:REA-G03-PASS-BEFORE-WP04",
		"CROSS:REA-WP04-AFTER-G01-G02-G03",
		"CROSS:G03-210-UNVERIFIED-PRESERVED",
		"CROSS:PLANNING-NOT-RUNTIME-EVIDENCE",
	]


def main() -> int:
	dag = load_dag()
	wp_ids = r2_wp_ids(dag)
	gates = gate_ids(dag)
	edges = edge_ids(dag)

	issue_claimed = {"round2_wp": 36, "external_gate": 9, "dag_edge": 106, "l5_unit": 13}
	parsed = {
		"round2_wp": len(wp_ids),
		"external_gate": len(gates),
		"dag_edge": len(edges),
		"l5_unit": len(L5_WP_IDS),
	}
	discrepancies = {
		k: {"claimed": issue_claimed[k], "parsed": parsed[k], "match": issue_claimed[k] == parsed[k]}
		for k in issue_claimed
	}

	r2_shard = r2_contract_ids(wp_ids)
	dag_shard = [f"GATE:{g}" for g in gates] + edges
	l5_shard = l5_ids()
	succ_shard = successor_ids()
	cross_shard = cross_stage_ids()

	shards = {
		"SHARD-R2-WP": r2_shard,
		"SHARD-DAG": dag_shard,
		"SHARD-L5": l5_shard,
		"SHARD-SUCC": succ_shard,
		"SHARD-CROSS": cross_shard,
	}

	all_ids: list[str] = []
	for ids in shards.values():
		all_ids.extend(ids)
	if len(all_ids) != len(set(all_ids)):
		raise SystemExit("duplicate stable_id across shards")

	input_digests = {
		ROUND2_CLOSEOUT_SHA: {
			DAG_PATH: blob_sha256(ROUND2_CLOSEOUT_SHA, DAG_PATH),
			R2_WP_SPEC_PATH: blob_sha256(ROUND2_CLOSEOUT_SHA, R2_WP_SPEC_PATH),
			ROUND2_AUTH_PATH: blob_sha256(ROUND2_CLOSEOUT_SHA, ROUND2_AUTH_PATH),
		},
		L5_READINESS_SHA: {
			L5_PACKAGES_PATH: blob_sha256(L5_READINESS_SHA, L5_PACKAGES_PATH),
			L5_DISPATCH_PATH: blob_sha256(L5_READINESS_SHA, L5_DISPATCH_PATH),
		},
	}

	denominators = {
		"ROUND2_WP": len(wp_ids),
		"EXTERNAL_GATE": len(gates),
		"DAG_EDGE": len(edges),
		"L5_UNIT": len(L5_WP_IDS),
		"SUCCESSOR_DELTA": len(succ_shard),
		"CROSS_STAGE_CHECK": len(cross_shard),
		"TOTAL_COVERAGE_ROWS": len(all_ids),
	}

	registers_dir = os.path.join(WP04_ROOT, "registers")
	os.makedirs(registers_dir, exist_ok=True)
	expected_path = os.path.join(registers_dir, "expected-ids.json")
	reg = {
		"audit_wp": "REA-WP-04",
		"frozen_at": utc_now(),
		"base_commit": WP04_BASE_COMMIT,
		"baseline_B": BASELINE_B,
		"baseline_tree": BASELINE_TREE,
		"cutoff_utc": CUTOFF_UTC,
		"source_pins": {
			"round2_closeout": ROUND2_CLOSEOUT_SHA,
			"l5_readiness": L5_READINESS_SHA,
		},
		"issue_claim_vs_parsed": discrepancies,
		"denominators": denominators,
		"shards": shards,
		"input_digests": input_digests,
		"r2_wp_ids": wp_ids,
		"gate_ids": gates,
	}
	with open(expected_path, "w", encoding="utf-8") as f:
		json.dump(reg, f, indent=2)
		f.write("\n")

	shard_plan = {
		"audit_wp": "REA-WP-04",
		"plan_version": "1.0.0",
		"frozen_at": utc_now(),
		"base_commit": WP04_BASE_COMMIT,
		"baseline_B": BASELINE_B,
		"cutoff_utc": CUTOFF_UTC,
		"register_source": "docs/audit/retrospective-2026-12/wp-04/registers/expected-ids.json",
		"denominator_families": denominators,
		"issue_claim_discrepancies": [k for k, v in discrepancies.items() if not v["match"]],
		"shards": [
			{
				"shard_id": sid,
				"subagent_type": "generalPurpose",
				"write_dir": f"docs/audit/retrospective-2026-12/wp-04/shards/{sid}/",
				"expected_id_count": len(ids),
			}
			for sid, ids in shards.items()
		],
		"checkpoint_plan": {
			"order": [
				"freeze shard-plan.json and expected-ids.json (this script)",
				"probe Task tool read-only",
				"run SHARD-R2-WP, SHARD-DAG, SHARD-L5 concurrently via Task",
				"run SHARD-SUCC, SHARD-CROSS concurrently",
				"merge_shards.py then validate_handoff.py + run_controls.py",
				"producer commit P; child commit Z with handoff-commit.json only",
			],
			"resume": "Re-run missing shard via run_shard.py; version new attempt dir if retry required.",
		},
		"reconciliation_procedure": {
			"merge_script": "docs/audit/retrospective-2026-12/wp-04/scripts/merge_shards.py",
			"validate_script": "docs/audit/retrospective-2026-12/wp-04/scripts/validate_handoff.py",
			"rules": [
				"stable sort by stable_id",
				"reject duplicate stable_id across shards",
				"exact expected set equality from expected-ids.json",
				"preserve UNVERIFIED/FAIL rows without silent drop",
				"preserve G03 93 VERIFIED / 210 UNVERIFIED without reclassification",
			],
		},
		"input_digests_ref": "registers/expected-ids.json input_digests block",
	}
	shards_dir = os.path.join(WP04_ROOT, "shards")
	os.makedirs(shards_dir, exist_ok=True)
	plan_path = os.path.join(shards_dir, "shard-plan.json")
	with open(plan_path, "w", encoding="utf-8") as f:
		json.dump(shard_plan, f, indent=2)
		f.write("\n")

	print(
		json.dumps(
			{
				"ok": True,
				"denominators": denominators,
				"discrepancies": discrepancies,
				"expected_ids": expected_path,
				"shard_plan": plan_path,
			},
			indent=2,
		)
	)
	return 0


if __name__ == "__main__":
	raise SystemExit(main())