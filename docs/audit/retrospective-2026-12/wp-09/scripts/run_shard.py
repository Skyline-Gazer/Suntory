#!/usr/bin/env python3
"""Execute REA-WP-09 shard S1|S2|S3|S4."""
from __future__ import annotations

import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from motion_runtime import (  # noqa: E402
	compare_verdict,
	run_motion_probe,
	static_probe,
)
from wp09_config import (  # noqa: E402
	BASELINE_B,
	CANDIDATE_PORT,
	FIREFLY_PORT,
	FIREFLY_SHA,
	FIREFLY_TREE,
	FROZEN_EXPECTED,
	FROZEN_REGISTER,
	PRODUCT_SOURCE,
	SCRATCH_ROOT,
	WP09_ROOT,
	regen_derived_only,
)

SPEC = json.load(open(FROZEN_EXPECTED, encoding="utf-8"))


def load_register(shard: str) -> list[dict]:
	rows = []
	for ln in open(FROZEN_REGISTER, encoding="utf-8"):
		row = json.loads(ln)
		if row["shard"] == shard:
			rows.append(row)
	return rows


def evidence_row(shard: str, n: int, sid: str, scenario: dict, verdict: str, observed: str, vtype: str, **extra) -> dict:
	row = {
		"evidence_id": f"EV-WP09-{shard}-{n:04d}",
		"audit_wp": "REA-WP-09",
		"audit_gate": "REA-G09",
		"scenario_id": sid,
		"criterion_id": sid,
		"dimension": scenario.get("dimension", ""),
		"stable_refs": scenario.get("stable_refs", []),
		"source_repository": "Skyline-Gazer/Suntory",
		"source_commit": BASELINE_B,
		"baseline_firefly_sha": FIREFLY_SHA,
		"evidence_path": extra.get("evidence_path", ""),
		"line_range": extra.get("line_range", ""),
		"expected": json.dumps(scenario.get("tolerance", scenario.get("probe"))),
		"observed": observed[:4000],
		"verdict": verdict,
		"verification_type": vtype,
	}
	for k, v in extra.items():
		if k not in row and not k.startswith("_"):
			row[k] = v
	return row


def run_shard(shard: str) -> None:
	raw_dir = os.path.join(WP09_ROOT, "shards", shard, "raw")
	os.makedirs(raw_dir, exist_ok=True)
	rows = load_register(shard)
	evidence: list[dict] = []
	matrix = ["scenario_id\tshard\tdimension\tverdict\tevidence_id"]

	procs = []
	if not regen_derived_only():
		from motion_runtime import run_preview  # noqa: E402

		log_b = os.path.join(raw_dir, "preview-firefly.log")
		log_c = os.path.join(raw_dir, "preview-candidate.log")
		procs = [
			run_preview(FIREFLY_TREE, FIREFLY_PORT, log_b),
			run_preview(PRODUCT_SOURCE, CANDIDATE_PORT, log_c),
		]

	try:
		for i, reg in enumerate(rows, start=1):
			sid = reg["scenario_id"]
			scenario = SPEC["scenarios"][sid]
			probe = scenario["probe"]
			cap_rel = f"shards/{shard}/raw/capture-{sid.replace(':', '_')}.json"

			if regen_derived_only() and os.path.isfile(os.path.join(WP09_ROOT, cap_rel)):
				cap = json.load(open(os.path.join(WP09_ROOT, cap_rel)))
			elif probe.startswith("static_"):
				b_obs = static_probe(FIREFLY_TREE, scenario)
				c_obs = static_probe(PRODUCT_SOURCE, scenario)
				if probe == "static_absence" and sid == "G09:D5:0003":
					c_obs = static_probe(PRODUCT_SOURCE, scenario)
					# also scan dist
					dist = os.path.join(PRODUCT_SOURCE, "dist")
					c_obs_dist = static_probe(dist, scenario)
					c_obs["dist_pattern_counts"] = c_obs_dist.get("pattern_counts")
				cap = {
					"baseline": b_obs,
					"candidate": c_obs,
					"observation": c_obs,
				}
				json.dump(cap, open(os.path.join(WP09_ROOT, cap_rel), "w"), indent=2)
			else:
				base_url_f = f"http://127.0.0.1:{FIREFLY_PORT}/"
				base_url_c = f"http://127.0.0.1:{CANDIDATE_PORT}/"
				b_cap = run_motion_probe(base_url_f, sid, raw_dir, role="baseline")
				c_cap = run_motion_probe(base_url_c, sid, raw_dir, role="candidate")
				cap = {
					"baseline_capture": b_cap.get("_relpath"),
					"candidate_capture": c_cap.get("_relpath"),
					"baseline": b_cap,
					"candidate": c_cap,
				}
				json.dump(cap, open(os.path.join(WP09_ROOT, cap_rel), "w"), indent=2)

			if probe.startswith("static_"):
				verdict, observed = compare_verdict(
					sid, scenario, cap.get("baseline", {}), cap.get("candidate", cap)
				)
				vtype = "static"
			else:
				verdict, observed = compare_verdict(
					sid,
					scenario,
					cap.get("baseline", {}),
					cap.get("candidate", {}),
				)
				vtype = "runtime-playwright"

			er = evidence_row(
				shard,
				i,
				sid,
				scenario,
				verdict,
				observed,
				vtype,
				evidence_path=cap_rel,
				command=cap.get("candidate", {}).get("command", ""),
				exit_code=cap.get("candidate", {}).get("exit_code"),
				raw_log_path=cap.get("candidate", {}).get("raw_log", ""),
			)
			evidence.append(er)
			matrix.append(f"{sid}\t{shard}\t{reg['dimension']}\t{verdict}\t{er['evidence_id']}")
	finally:
		for p in procs:
			p.terminate()

	sh_dir = os.path.join(WP09_ROOT, "shards", shard)
	open(os.path.join(sh_dir, "shard-evidence.jsonl"), "w").write(
		"".join(json.dumps(r) + "\n" for r in evidence)
	)
	open(os.path.join(sh_dir, "shard-matrix.tsv"), "w").write("\n".join(matrix) + "\n")
	manifest = {
		"shard": shard,
		"scenario_ids": [r["scenario_id"] for r in rows],
		"evidence_count": len(evidence),
		"expected_count": len(rows),
	}
	json.dump(manifest, open(os.path.join(sh_dir, "shard-manifest.json"), "w"), indent=2)
	if len(evidence) != len(rows):
		raise SystemExit(f"shard {shard} incomplete: {len(evidence)}/{len(rows)}")


def main() -> int:
	if len(sys.argv) != 2 or sys.argv[1] not in ("S1", "S2", "S3", "S4"):
		print("usage: run_shard.py S1|S2|S3|S4")
		return 2
	run_shard(sys.argv[1])
	return 0


if __name__ == "__main__":
	raise SystemExit(main())