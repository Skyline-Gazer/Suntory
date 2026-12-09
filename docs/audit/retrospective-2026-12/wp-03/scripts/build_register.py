#!/usr/bin/env python3
"""Build frozen expected-ID register and denominators for REA-WP-03."""
from __future__ import annotations

import csv
import hashlib
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from wp03_config import (  # noqa: E402
	P2_CLOSEOUT_SHA,
	P4_SHARED_POC_REG_SHA,
	ROUND2_CLOSEOUT_SHA,
	WP01_INVENTORY,
	WP03_ROOT,
)


def sha_file(path: str) -> str:
	h = hashlib.sha256()
	with open(path, "rb") as f:
		for chunk in iter(lambda: f.read(1 << 20), b""):
			h.update(chunk)
	return h.hexdigest()


def git_blob(commit: str, path: str) -> bytes:
	return subprocess.check_output(["git", "show", f"{commit}:{path}"], stderr=subprocess.DEVNULL)


def git_blob_sha(commit: str, path: str) -> str:
	return (
		subprocess.check_output(
			["git", "rev-parse", f"{commit}:{path}"],
			stderr=subprocess.DEVNULL,
		)
		.decode()
		.strip()
	)


def parse_tsv_blob(blob: bytes) -> list[dict[str, str]]:
	text = blob.decode("utf-8")
	reader = csv.DictReader(text.splitlines(), delimiter="\t")
	return list(reader)


def inventory_ids(id_class: str) -> list[str]:
	rows = list(csv.DictReader(open(WP01_INVENTORY, encoding="utf-8"), delimiter="\t"))
	return sorted(r["stable_id"] for r in rows if r["id_class"] == id_class)


def blk_ids_from_ledger() -> list[str]:
	blob = git_blob(
		ROUND2_CLOSEOUT_SHA,
		"docs/analysis/2026-12-02-round2-neon-planning-closeout/07-residual-blocker-ledger.md",
	)
	text = blob.decode("utf-8")
	return sorted(set(re.findall(r"BLK-\d+[a-z]?", text)))


def main() -> int:
	reg_dir = os.path.join(WP03_ROOT, "registers")
	os.makedirs(reg_dir, exist_ok=True)

	p2_prefix = f"docs/evidence/2026-11-30-scope-closeout-p2"
	gate_rows = parse_tsv_blob(git_blob(P2_CLOSEOUT_SHA, f"{p2_prefix}/security-gate-applicability.tsv"))
	res_rows = parse_tsv_blob(git_blob(P2_CLOSEOUT_SHA, f"{p2_prefix}/residual-handoff.tsv"))
	poc_map_rows = parse_tsv_blob(git_blob(P2_CLOSEOUT_SHA, f"{p2_prefix}/shared-poc-scope-mapping.tsv"))
	icr_od_rows = parse_tsv_blob(git_blob(P2_CLOSEOUT_SHA, f"{p2_prefix}/icr-decision-applicability.tsv"))
	sp_reg_rows = parse_tsv_blob(
		git_blob(P4_SHARED_POC_REG_SHA, "docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv")
	)

	r_ids = [f"R{i}" for i in range(1, 12)]
	p_ids = [f"P{i}" for i in range(0, 12)]
	rh_ids = [f"RH-{i:02d}" for i in range(1, 34)]
	icr_ids = [f"ICR-OD-{i:02d}" for i in range(1, 18)]
	n_ids = [f"N{i}" for i in range(1, 8)]
	sec_r11_ids = sorted(
		r["stable_id"]
		for r in csv.DictReader(open(WP01_INVENTORY, encoding="utf-8"), delimiter="\t")
		if r["id_class"] == "SEC-R"
	)

	gate_ids = [r["gate_id"] for r in gate_rows]
	p2_res_ids = [f"P2-RES-{i:04d}" for i in range(1, len(res_rows) + 1)]
	p2_poc_map_ids = [f"P2-POC-MAP-{r['gate_id']}" for r in poc_map_rows]
	p2_icr_decision_ids = [r["decision_id"] for r in icr_od_rows]

	sp_canonical = [f"SP-{i:02d}" for i in range(1, 13)]
	q_ids = ["Q-FIXTURE", "Q-PKG", "Q-SP"]
	c_ids = ["C1", "C2", "C3"]
	sp_reg_ids = [r["gate_id"] for r in sp_reg_rows]

	blk_ids = blk_ids_from_ledger()

	shards: dict[str, list[str]] = {
		"SHARD-RP": r_ids + p_ids,
		"SHARD-P2-GATE": gate_ids + p2_poc_map_ids,
		"SHARD-P2-RES": p2_res_ids,
		"SHARD-SPOC": sorted(set(sp_canonical + q_ids + c_ids + sp_reg_ids)),
		"SHARD-AUTH": p2_icr_decision_ids,
		"SHARD-HANDOFF": rh_ids + sec_r11_ids + n_ids + blk_ids,
	}

	all_ids: list[str] = []
	for ids in shards.values():
		all_ids.extend(ids)
	if len(all_ids) != len(set(all_ids)):
		dupes = {x for x in all_ids if all_ids.count(x) > 1}
		raise SystemExit(f"duplicate stable IDs across shards: {sorted(dupes)[:20]}")

	denominators = {
		"R": len(r_ids),
		"P": len(p_ids),
		"G-P11": len(gate_ids),
		"P2-RESIDUAL": len(p2_res_ids),
		"P2-POC-MAP": len(p2_poc_map_ids),
		"P2-OD-ICR-REGISTER": len(p2_icr_decision_ids),
		"SP-CANONICAL": len(sp_canonical),
		"SP-REGISTER": len(sp_reg_ids),
		"Q": len(q_ids),
		"C": len(c_ids),
		"ICR-OD": len(icr_ids),
		"RH": len(rh_ids),
		"SEC-R11": len(sec_r11_ids),
		"N": len(n_ids),
		"BLK": len(blk_ids),
		"TOTAL_COVERAGE_ROWS": len(all_ids),
	}

	input_digests = {
		"wp01_decision_inventory_sha256": sha_file(WP01_INVENTORY),
		"p2_security_gate_blob": git_blob_sha(P2_CLOSEOUT_SHA, f"{p2_prefix}/security-gate-applicability.tsv"),
		"p2_residual_handoff_blob": git_blob_sha(P2_CLOSEOUT_SHA, f"{p2_prefix}/residual-handoff.tsv"),
		"p2_shared_poc_mapping_blob": git_blob_sha(P2_CLOSEOUT_SHA, f"{p2_prefix}/shared-poc-scope-mapping.tsv"),
		"p2_icr_decision_blob": git_blob_sha(P2_CLOSEOUT_SHA, f"{p2_prefix}/icr-decision-applicability.tsv"),
		"p4_shared_poc_register_blob": git_blob_sha(
			P4_SHARED_POC_REG_SHA,
			"docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv",
		),
		"round2_blk_ledger_blob": git_blob_sha(
			ROUND2_CLOSEOUT_SHA,
			"docs/analysis/2026-12-02-round2-neon-planning-closeout/07-residual-blocker-ledger.md",
		),
	}

	payload = {
		"audit_wp": "REA-WP-03",
		"register_version": "1.0.0",
		"denominators": denominators,
		"shards": shards,
		"input_digests": input_digests,
		"p2_residual_row_map": {
			pid: {
				"residual_id": res_rows[i]["residual_id"],
				"source_row": i + 2,
			}
			for i, pid in enumerate(p2_res_ids)
		},
	}

	out = os.path.join(reg_dir, "expected-ids.json")
	with open(out, "w", encoding="utf-8") as f:
		json.dump(payload, f, indent=2)
		f.write("\n")
	print(json.dumps({"expected_ids": out, "denominators": denominators, "shard_counts": {k: len(v) for k, v in shards.items()}}, indent=2))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())