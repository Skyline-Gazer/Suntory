"""Recompute shard verdicts from committed raw observations (R2)."""
from __future__ import annotations

import json
import os

from wp08_config import WP08_ROOT  # noqa: E402

os.environ.setdefault("WP08_REGEN_DERIVED", "1")

import run_shard as run_shard_mod  # noqa: E402


def baseline_rows(root: str) -> dict[str, dict]:
	out: dict[str, dict] = {}
	for ln in open(os.path.join(root, "evidence.jsonl"), encoding="utf-8"):
		if not ln.strip():
			continue
		row = json.loads(ln)
		cid = row["criterion_id"]
		out[cid] = row
	return out


def recomputed_rows() -> dict[str, dict]:
	run_shard_mod.BUILD_METRICS = None
	rows: list[dict] = []
	for shard in ("E3", "E2", "E1"):
		if shard == "E3":
			rows.extend(run_shard_mod.run_e3())
		elif shard == "E2":
			rows.extend(run_shard_mod.run_e2())
		else:
			rows.extend(run_shard_mod.run_e1())
	return {r["criterion_id"]: r for r in rows}


def observed_class(row: dict) -> str:
	vtype = row.get("verification_type", "")
	verdict = row.get("verdict", "")
	if verdict == "NOT_COMPARABLE":
		return "NOT_COMPARABLE"
	if verdict == "NOT_APPLICABLE":
		return "NOT_APPLICABLE"
	if vtype == "runtime":
		return "runtime"
	if vtype == "static":
		return "static"
	return vtype or verdict


def check_verdicts_reproduce(root: str) -> tuple[bool, str]:
	base = baseline_rows(root)
	recomp = recomputed_rows()
	mismatches: list[str] = []
	for cid, brow in base.items():
		rrow = recomp.get(cid)
		if not rrow:
			mismatches.append(f"{cid}: missing from recompute")
			continue
		if brow["verdict"] != rrow["verdict"]:
			mismatches.append(f"{cid}: verdict {brow['verdict']!r} != {rrow['verdict']!r}")
			continue
		if observed_class(brow) != observed_class(rrow):
			mismatches.append(
				f"{cid}: class {observed_class(brow)!r} != {observed_class(rrow)!r}"
			)
	if len(recomp) != len(base):
		extra = set(recomp) - set(base)
		missing = set(base) - set(recomp)
		if extra:
			mismatches.append(f"extra recomputed: {sorted(extra)[:5]}")
		if missing:
			mismatches.append(f"missing recomputed: {sorted(missing)[:5]}")
	if mismatches:
		return False, "; ".join(mismatches[:8])
	return True, f"{len(base)} criteria match"


if __name__ == "__main__":
	ok, msg = check_verdicts_reproduce(WP08_ROOT)
	print("verdicts_reproduce", "OK" if ok else "FAIL", msg)
	raise SystemExit(0 if ok else 1)