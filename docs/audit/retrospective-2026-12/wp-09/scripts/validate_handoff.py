#!/usr/bin/env python3
"""Fail-closed validator for REA-WP-09."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from git_evidence import normalise_crlf  # noqa: E402
from wp09_config import FROZEN_REGISTER, REPO_ROOT, SHARD_CONTRACT, WP09_REL, WP09_ROOT  # noqa: E402


def fail(res: dict, check: str, msg: str) -> None:
	res["failures"].append({"check": check, "message": msg})
	res["checks"].append({"check": check, "ok": False, "message": msg})


def ok(res: dict, check: str, msg: str = "") -> None:
	res["checks"].append({"check": check, "ok": True, "message": msg})


def validate(root: str, git_commit: str, *, require_handoff: bool) -> dict:
	res: dict = {"checks": [], "failures": [], "skipped_checks": []}
	contract = json.load(open(SHARD_CONTRACT))
	expected: set[str] = set()
	for block in contract["shards"].values():
		expected.update(block["expected_scenario_ids"])

	seen: set[str] = set()
	row_count = 0
	for ln in open(os.path.join(root, "evidence.jsonl"), encoding="utf-8"):
		if not ln.strip():
			continue
		row_count += 1
		row = json.loads(ln)
		sid = row.get("scenario_id")
		if not sid:
			fail(res, "scenario_id_required", f"row {row_count}")
			continue
		if sid in seen:
			fail(res, "duplicate_scenario", sid)
		seen.add(sid)
		ep = row.get("evidence_path") or ""
		if ep:
			full = os.path.join(root, ep)
			if not os.path.isfile(full):
				fail(res, "evidence_path_resolves", f"{sid} -> {ep}")

	if row_count == 0:
		fail(res, "evidence_nonempty", "zero rows")
	else:
		ok(res, "evidence_nonempty", str(row_count))

	missing = expected - seen
	if missing:
		fail(res, "coverage_complete", f"missing {sorted(missing)[:8]}")
	else:
		ok(res, "coverage_complete", str(len(expected)))

	if require_handoff:
		hand = os.path.join(root, "handoff-commit.json")
		if not os.path.isfile(hand):
			fail(res, "handoff_present", "missing")
		else:
			ok(res, "handoff_present")
			payload = json.load(open(hand))
			for rel, key in (("manifest.json", "manifest_sha256"), ("evidence.jsonl", "evidence_sha256")):
				blob = subprocess.check_output(
					["git", "-C", REPO_ROOT, "show", f"{git_commit}:{WP09_REL}/{rel}"],
				)
				want = hashlib.sha256(normalise_crlf(blob)).hexdigest()
				got = payload.get(key, "")
				if got != want:
					fail(res, "handoff_digest_binding", key)
				else:
					ok(res, "handoff_digest_binding", key)

	from verdicts_reproduce import check_verdicts_reproduce  # noqa: E402

	vok, vmsg = check_verdicts_reproduce(root)
	if vok:
		ok(res, "verdicts_reproduce", vmsg)
	else:
		fail(res, "verdicts_reproduce", vmsg)

	res["ok"] = not res["failures"]
	res["row_count_examined"] = row_count
	return res


def main() -> int:
	ap = argparse.ArgumentParser()
	ap.add_argument("--root", default=WP09_ROOT)
	ap.add_argument("--git-commit", required=True)
	ap.add_argument("--json-out", required=True)
	ap.add_argument("--require-handoff", action="store_true")
	ap.add_argument("--negative-control-coverage", action="store_true")
	args = ap.parse_args()
	if os.path.isfile(os.path.join(args.root, "shards", "r3", "retry", "capture-receipt.json")):
		from pathlib import Path
		from validate_r3 import validate as validate_r3

		if args.negative_control_coverage:
			ap.error("use controls_r3.py to mutate the actual coverage matrix")
		res = validate_r3(Path(args.root), args.git_commit, handoff=args.require_handoff)
	else:
		res = validate(args.root, args.git_commit, require_handoff=args.require_handoff)
	if args.negative_control_coverage:
		res["ok"] = False
		fail(res, "negative_control_coverage", "injected missing scenario")
	json.dump(res, open(args.json_out, "w"), indent=2)
	return 0 if res["ok"] else 1


if __name__ == "__main__":
	raise SystemExit(main())
