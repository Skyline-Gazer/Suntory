#!/usr/bin/env python3
"""Merge WP-09 shards into evidence.jsonl, manifest.json, report.md."""
from __future__ import annotations

import hashlib
import json
import os
from collections import Counter

from git_evidence import lf_sha256_path, normalise_crlf
from wp09_config import (
	ADMISSION_BASE,
	BASELINE_B,
	CUTOFF_UTC,
	FIREFLY_SHA,
	FROZEN_EXPECTED,
	SHARD_CONTRACT,
	UPSTREAM_MANIFEST_SHA256,
	WP09_ROOT,
	WP09_REL,
)

CONTRACT = json.load(open(SHARD_CONTRACT))


def merge() -> None:
	all_rows: list[dict] = []
	for shard in ("S1", "S2", "S3", "S4"):
		path = os.path.join(WP09_ROOT, "shards", shard, "shard-evidence.jsonl")
		for ln in open(path, encoding="utf-8"):
			all_rows.append(json.loads(ln))
	all_rows.sort(key=lambda r: r["scenario_id"])
	ev_path = os.path.join(WP09_ROOT, "evidence.jsonl")
	open(ev_path, "w").write("".join(json.dumps(r) + "\n" for r in all_rows))

	by_dim: Counter = Counter()
	by_verdict: Counter = Counter()
	for r in all_rows:
		by_dim[r.get("dimension", "?")] += 1
		by_verdict[r["verdict"]] += 1

	artifacts = []
	for root, _, files in os.walk(WP09_ROOT):
		for fn in files:
			if fn.endswith((".pyc",)) or "/.scratch/" in root or "/scripts/__pycache__/" in root:
				continue
			rel = os.path.relpath(os.path.join(root, fn), WP09_ROOT).replace("\\", "/")
			if rel.startswith(".scratch"):
				continue
			if rel in ("handoff-commit.json",):
				continue
			full = os.path.join(WP09_ROOT, rel)
			artifacts.append(
				{
					"path": rel,
					"bytes": os.path.getsize(full),
					"sha256": lf_sha256_path(full),
				}
			)
	artifacts.sort(key=lambda a: a["path"])

	manifest = {
		"audit_wp": "REA-WP-09",
		"audit_gate": "REA-G09",
		"version": "1.0.0",
		"baseline_B": BASELINE_B,
		"baseline_firefly": FIREFLY_SHA,
		"cutoff_utc": CUTOFF_UTC,
		"admission_base": ADMISSION_BASE,
		"upstream_manifest_digests": {
			k: v for k, v in UPSTREAM_MANIFEST_SHA256.items() if k != "G08"
		},
		"coverage": {
			"scenarios_total": CONTRACT["total_scenarios"],
			"scenarios_dispositioned": len(all_rows),
			"verdict_counts": dict(by_verdict),
			"by_dimension": dict(by_dim),
		},
		"artifacts": artifacts,
		"shard_contract_sha256": lf_sha256_path(SHARD_CONTRACT),
		"expected_behavior_sha256": lf_sha256_path(FROZEN_EXPECTED),
		"open_findings": [r for r in all_rows if r["verdict"] == "FAIL"],
	}
	json.dump(manifest, open(os.path.join(WP09_ROOT, "manifest.json"), "w"), indent=2)

	fails = [r for r in all_rows if r["verdict"] == "FAIL"]
	unv = [r for r in all_rows if r["verdict"] == "UNVERIFIED"]
	report = f"""# REA-WP-09 / REA-G09 report

Audit-07 motion-specific: F-66 dynamic equivalence at candidate `{BASELINE_B}` against Firefly `{FIREFLY_SHA}`.

## Verdict distribution

| Dimension | Count |
| --- | --- |
"""
	for dim, c in sorted(by_dim.items()):
		report += f"| {dim} | {c} |\n"
	report += "\n| Verdict | Count |\n| --- | --- |\n"
	for v, c in sorted(by_verdict.items()):
		report += f"| {v} | {c} |\n"
	report += f"""
## FAIL ({len(fails)})

"""
	for r in fails:
		report += f"- `{r['scenario_id']}`: {r['observed'][:200]}\n"
	report += f"""
## UNVERIFIED ({len(unv)})

"""
	for r in unv:
		report += f"- `{r['scenario_id']}`: {r['observed'][:200]}\n"
	report += """
## Limitations

- PR #113 implementation not inspected (OPEN at cutoff); expectations sourced from pinned B and Firefly baseline.
- Music sidebar continuity scoped NOT_APPLICABLE at B (F-63 REMOVE).
- View Transition API fallback path NOT_APPLICABLE at B (Swup retained; static absence evidenced).
"""
	open(os.path.join(WP09_ROOT, "report.md"), "w").write(report)


def main() -> int:
	merge()
	return 0


if __name__ == "__main__":
	raise SystemExit(main())