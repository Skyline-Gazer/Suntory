#!/usr/bin/env python3
"""Regenerate WP-06 handoff and assert byte-identical output (R1)."""
from __future__ import annotations

import hashlib
import json
import os
import subprocess
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
WP06_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
REPO_ROOT = os.path.abspath(os.path.join(WP06_ROOT, "..", "..", "..", ".."))


def sha_lf(path: str) -> str:
	data = open(path, "rb").read().replace(b"\r\n", b"\n").replace(b"\r", b"\n")
	return hashlib.sha256(data).hexdigest()


def run(cmd: list[str]) -> None:
	print("+", " ".join(cmd))
	subprocess.check_call(cmd, cwd=SCRIPT_DIR)


def snapshot() -> dict[str, str]:
	digests: dict[str, str] = {}
	for dirpath, _, names in os.walk(WP06_ROOT):
		if "handoff-commit.json" in names and dirpath == WP06_ROOT:
			names = [n for n in names if n != "handoff-commit.json"]
		for name in names:
			if name.endswith(".pyc"):
				continue
			full = os.path.join(dirpath, name)
			rel = os.path.relpath(full, WP06_ROOT).replace("\\", "/")
			if rel in ("validation.json",) and not os.path.isfile(full):
				continue
			digests[rel] = sha_lf(full)
	return digests


def build_producer() -> None:
	run(["python3", "freeze_denominators.py"])
	for sid in ("T1", "T2", "T3", "T4", "T5"):
		run(["python3", "run_shard.py", sid])
	run(["python3", "merge_shards.py"])
	manifest = json.load(open(os.path.join(WP06_ROOT, "manifest.json"), encoding="utf-8"))
	reg = json.load(open(os.path.join(WP06_ROOT, "registers", "expected-ids.json"), encoding="utf-8"))
	report = f"""# REA-WP-06 — Audit-05 test contracts and gate integrity

## Coverage

Total rows: {reg['total_coverage_rows']}

| Family | Denominator |
| --- | ---: |
"""
	for k, v in reg["denominator_families"].items():
		report += f"| {k} | {v} |\n"
	report += f"""
## Method

Frozen denominators from product commit inventory (WP-01 product set), CI workflows at **B**, and G02/G03/G04 requirement registers (read-only).

## Limitations

- Assertion mapping for G03/G04 planning rows uses explicit N/A_BY_DESIGN for non-product gates; remaining gaps recorded as ASSERTION_GAP.
- Historical CI success is HISTORICAL_PASS only (OD-07).
- Independent QA owns gate verdict.

TDD classification is derived in validation/controls-results.json.
"""
	open(os.path.join(WP06_ROOT, "report.md"), "w", encoding="utf-8").write(report)
	json.dump(
		{"node": subprocess.check_output(["node", "-v"], text=True).strip(), "cwd": WP06_ROOT},
		open(os.path.join(WP06_ROOT, "runtime-facts.json"), "w"),
		indent=2,
	)
	print(f"producer manifest coverage_total={manifest.get('coverage_total')}")


def main() -> int:
	before = snapshot()
	build_producer()
	after1 = snapshot()
	build_producer()
	after2 = snapshot()
	if after1 != after2:
		diff = set(after1) ^ set(after2)
		raise SystemExit(f"idempotence failed: {sorted(diff)[:8]}")
	print("FINISH_OK: double build byte-identical")
	print(json.dumps({"files": len(after2), "match_prior": after1 == before or before == {}}))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())