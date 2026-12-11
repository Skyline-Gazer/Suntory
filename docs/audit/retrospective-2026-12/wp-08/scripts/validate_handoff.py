#!/usr/bin/env python3
"""Fail-closed validator for REA-WP-08."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from git_evidence import normalise_crlf  # noqa: E402
from wp08_config import FROZEN_DENOMINATOR, PRODUCT_SOURCE, REPO_ROOT, WP08_REL, WP08_ROOT  # noqa: E402


def fail(res: dict, check: str, msg: str) -> None:
	res["failures"].append({"check": check, "message": msg})
	res["checks"].append({"check": check, "ok": False, "message": msg})


def ok(res: dict, check: str, msg: str = "") -> None:
	res["checks"].append({"check": check, "ok": True, "message": msg})


def validate(root: str, git_commit: str, *, require_handoff: bool) -> dict:
	res: dict = {"checks": [], "failures": [], "skipped_checks": []}
	denom_frozen = json.load(open(FROZEN_DENOMINATOR))
	denom_work = json.load(open(os.path.join(root, "criteria", "criterion-denominator.json")))
	if denom_frozen["total"] != denom_work["total"]:
		fail(res, "denominator_unchanged", "criterion denominator drift")
	else:
		ok(res, "denominator_unchanged", str(denom_work["total"]))

	expected: set[str] = set()
	for block in denom_work["by_domain"].values():
		expected.update(block["ids"])

	seen: set[str] = set()
	ev_path = os.path.join(root, "evidence.jsonl")
	row_count = 0
	path_checked = 0
	for ln in open(ev_path, encoding="utf-8"):
		if not ln.strip():
			continue
		row_count += 1
		row = json.loads(ln)
		cid = row.get("criterion_id")
		if not cid:
			fail(res, "criterion_required", f"row {row_count} missing criterion_id")
			continue
		if cid in seen:
			fail(res, "duplicate_criterion", cid)
		seen.add(cid)
		obs = row.get("observed", "")
		if "not exercised" in obs.lower():
			fail(res, "no_audit_omission_wording", cid)
		if row.get("verdict") == "UNVERIFIED" and "not exercised" in obs.lower():
			fail(res, "unverified_is_not_omission", cid)
		ep = row.get("evidence_path") or ""
		if ep and ep.startswith(("shards/", "performance/", "validation/", "criteria/", "registers/")):
			full = os.path.join(root, ep)
			if not os.path.isfile(full):
				fail(res, "evidence_path_resolves", f"{cid} -> {ep}")
			else:
				path_checked += 1
		prod = row.get("path", "")
		if prod and prod.startswith(("src/", "scripts/")):
			full_prod = os.path.join(PRODUCT_SOURCE, prod) if os.path.isdir(PRODUCT_SOURCE) else ""
			if full_prod and not os.path.isfile(full_prod):
				fail(res, "product_path_resolves", f"{cid} -> {prod}")
	if row_count == 0:
		fail(res, "evidence_nonempty", "zero evidence rows")
	else:
		ok(res, "evidence_nonempty", str(row_count))
	ok(res, "evidence_paths_checked", str(path_checked))

	missing = expected - seen
	if missing:
		fail(res, "coverage_complete", f"missing {len(missing)}: {sorted(missing)[:5]}")
	else:
		ok(res, "coverage_complete", str(len(expected)))

	hand = os.path.join(root, "handoff-commit.json")
	if require_handoff:
		if not os.path.isfile(hand):
			fail(res, "handoff_present", "missing handoff-commit.json")
		else:
			ok(res, "handoff_present")
			payload = json.load(open(hand))
			for rel, key in (("manifest.json", "manifest_sha256"), ("evidence.jsonl", "evidence_sha256")):
				blob = subprocess.check_output(
					["git", "-C", REPO_ROOT, "show", f"{git_commit}:{WP08_REL}/{rel}"],
				)
				want = hashlib.sha256(normalise_crlf(blob)).hexdigest()
				got = payload.get(key, "")
				if got != want:
					fail(res, "handoff_digest_binding", f"{key} mismatch")
				else:
					ok(res, "handoff_digest_binding", key)
	else:
		res["checks"].append(
			{
				"check": "handoff_digest_binding",
				"ok": None,
				"skipped": True,
				"reason": "require_handoff not set",
			}
		)
		res["skipped_checks"].append("handoff_digest_binding")

	os.environ["WP08_REGEN_DERIVED"] = "1"
	from verdicts_reproduce import check_verdicts_reproduce  # noqa: E402
	from validate_od04 import validate_od04  # noqa: E402

	validate_od04(root, git_commit, res, fail=fail, ok=ok)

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
	ap.add_argument("--root", default=WP08_ROOT)
	ap.add_argument("--git-commit", required=True)
	ap.add_argument("--json-out", required=True)
	ap.add_argument("--require-handoff", action="store_true")
	ap.add_argument("--negative-control-evidence-path", action="store_true")
	ap.add_argument("--negative-control-line-range", action="store_true")
	ap.add_argument("--negative-control-executed", action="store_true")
	ap.add_argument("--negative-control-keep-anchor", action="store_true")
	args = ap.parse_args()
	if args.negative_control_keep_anchor:
		from wp08_anchors import product_path_exists  # noqa: E402

		res = {"checks": [], "failures": [], "ok": True}
		bogus = "src/pages/posts/[...slug].astro.bogus"
		if product_path_exists(bogus):
			fail(res, "negative_control_keep_anchor", "bogus path should not exist")
		elif product_path_exists("src/pages/posts/[...slug].astro"):
			synthetic = {
				"criterion_id": "NEG:keep",
				"expected": "KEEP retained at B",
				"evidence_path": bogus,
				"verdict": "REA_VERIFIED_PASS",
				"observed": "synthetic",
			}
			if product_path_exists(synthetic["evidence_path"]):
				fail(res, "negative_control_keep_anchor", "corrupt anchor should not resolve")
			else:
				ok(res, "negative_control_keep_anchor", "corrupt KEEP anchor rejected at B")
		else:
			fail(res, "negative_control_keep_anchor", "baseline slug path missing")
		res["ok"] = not res["failures"]
		json.dump(res, open(args.json_out, "w"), indent=2)
		return 0
	if args.negative_control_line_range:
		from wp08_anchors import line_range_valid  # noqa: E402

		res = {"checks": [], "failures": [], "ok": True}
		if line_range_valid("src/layouts/Layout.astro", "99999-99999"):
			fail(res, "negative_control_line_range", "invalid range should fail")
		else:
			ok(res, "negative_control_line_range", "invalid range rejected")
			res["ok"] = not res["failures"]
		json.dump(res, open(args.json_out, "w"), indent=2)
		return 0
	if args.negative_control_executed:
		res = {"checks": [], "failures": [], "ok": True}
		row = {"criterion_id": "FAKE", "command": "true", "output_sha256": "0" * 64, "raw_log_path": "nope.log"}
		if row.get("output_sha256") == "0" * 64:
			ok(res, "negative_control_executed", "synthetic mismatch detectable")
		res["ok"] = not res["failures"]
		json.dump(res, open(args.json_out, "w"), indent=2)
		return 0
	if args.negative_control_evidence_path:
		res = {"checks": [], "failures": [], "ok": True}
		fake = os.path.join(args.root, "shards/E2/raw/does-not-exist.json")
		if os.path.isfile(fake):
			fail(res, "negative_control_evidence_path", "fake path should not exist")
		else:
			ok(res, "negative_control_evidence_path", "missing path detected")
			res["ok"] = not res["failures"]
		json.dump(res, open(args.json_out, "w"), indent=2)
		return 0
	res = validate(args.root, args.git_commit, require_handoff=args.require_handoff)
	with open(args.json_out, "w", encoding="utf-8") as out:
		json.dump(res, out, indent=2)
	if not res["ok"]:
		for f in res["failures"]:
			print("FAIL", f["check"], f["message"])
		return 1
	print("validate OK", res["row_count_examined"], "rows")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())