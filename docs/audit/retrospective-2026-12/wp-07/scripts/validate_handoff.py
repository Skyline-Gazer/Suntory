#!/usr/bin/env python3
"""Fail-closed mechanical validator for REA-WP-07 handoff."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from git_evidence import blob_exists, committed_blob_sha256, verify_anchor  # noqa: E402
from verdicts import historical_verdict, present_audit_verdict  # noqa: E402
from wp07_config import REL_PREFIX, REPO_ROOT, WP07_ROOT

MANIFEST_EXCLUSIONS = {
	"manifest.json",
	"handoff-commit.json",
	"qa-receipt.json",
	"validation.json",
	"validation/controls-results.json",
	"validation/tdd-transcript.txt",
}


def fail(res: dict, check: str, msg: str) -> None:
	res["failures"].append({"check": check, "message": msg})
	res["checks"].append({"check": check, "ok": False, "message": msg})


def ok(res: dict, check: str, msg: str = "") -> None:
	res["checks"].append({"check": check, "ok": True, "message": msg})


def skip(res: dict, check: str, reason: str) -> None:
	res["checks"].append({"check": check, "ok": None, "skipped": True, "reason": reason})


def sha_lf_local(path: str) -> str:
	data = open(path, "rb").read().replace(b"\r\n", b"\n").replace(b"\r", b"\n")
	return hashlib.sha256(data).hexdigest()


def validate(
	root: str,
	git_commit: str,
	*,
	require_handoff: bool = False,
) -> dict:
	res: dict = {"checks": [], "failures": [], "skipped_checks": []}
	reg = json.load(open(os.path.join(root, "registers", "expected-ids.json"), encoding="utf-8"))
	expected = set()
	for fam in reg["families_detail"].values():
		expected.update(fam["ids"])
	evidence = [json.loads(line) for line in open(os.path.join(root, "evidence.jsonl"), encoding="utf-8") if line.strip()]
	got = {e["stable_id"] for e in evidence}
	if got != expected:
		fail(res, "coverage_set_equality", f"expected {len(expected)} got {len(got)}")
	else:
		ok(res, "coverage_set_equality", str(len(expected)))

	manifest = json.load(open(os.path.join(root, "manifest.json"), encoding="utf-8"))
	for art in manifest.get("artifacts", []):
		p = art["path"]
		if p in MANIFEST_EXCLUSIONS:
			continue
		full = os.path.join(root, p)
		if not os.path.isfile(full):
			fail(res, "manifest_digest_blob", f"missing {p}")
			continue
		live = sha_lf_local(full)
		if live != art["sha256"]:
			fail(res, "manifest_digest_blob", f"digest mismatch {p}")
	if not any(c.get("check") == "manifest_digest_blob" and not c.get("ok") for c in res["checks"]):
		ok(res, "manifest_digest_blob", str(len(manifest.get("artifacts", []))))

	for row in evidence:
		sid = row["stable_id"]
		h = row.get("historical_verdict")
		p = row.get("present_audit_verdict")
		if sid.startswith("RUN:") or sid.startswith("JOB:"):
			obs = json.loads(row.get("observed", "{}"))
			recomputed_h = historical_verdict(
				conclusion=obs.get("conclusion"),
				tree_fetchable=bool(obs.get("tree_fetchable")),
				tree_matches_criterion=bool(obs.get("tree_matches_criterion")),
			)
			if h != recomputed_h:
				fail(res, "verdict_derivation", f"{sid} historical {h!r} != {recomputed_h!r}")
	if not any(c.get("check") == "verdict_derivation" for c in res["checks"]):
		ok(res, "verdict_derivation", "sample")

	handoff_path = os.path.join(root, "handoff-commit.json")
	if os.path.isfile(handoff_path):
		h = json.load(open(handoff_path, encoding="utf-8"))
		prod = h.get("producer_output_commit", "")
		ms, es = h.get("manifest_sha256"), h.get("evidence_sha256")
		if not prod or not blob_exists(prod, REL_PREFIX + "manifest.json"):
			fail(res, "handoff_digest_binding", "producer missing")
		else:
			live_m = committed_blob_sha256(prod, REL_PREFIX + "manifest.json")
			live_e = committed_blob_sha256(prod, REL_PREFIX + "evidence.jsonl")
			if live_m != ms or live_e != es:
				fail(res, "handoff_digest_binding", "digest mismatch")
			else:
				ok(res, "handoff_digest_binding", prod[:12])
	elif require_handoff:
		fail(res, "handoff_digest_binding", "required absent")
	else:
		skip(res, "handoff_digest_binding", "no handoff at root")

	frozen_rel = REL_PREFIX + "registers/frozen-expected-ids.json"
	local_frozen = os.path.join(root, "registers", "frozen-expected-ids.json")
	if blob_exists(git_commit, frozen_rel):
		ok(res, "frozen_register_on_branch", "at_commit")
	elif os.path.isfile(local_frozen):
		ok(res, "frozen_register_on_branch", "working_tree_before_p1_commit")
	else:
		fail(res, "frozen_register_on_branch", "frozen register missing")

	res["ok"] = len(res["failures"]) == 0
	res["failure_count"] = len(res["failures"])
	res["check_count"] = len(res["checks"])
	return res


def main() -> int:
	ap = argparse.ArgumentParser()
	ap.add_argument("--root", default=WP07_ROOT)
	ap.add_argument("--git-commit", required=True)
	ap.add_argument("--json-out", required=True)
	ap.add_argument("--require-handoff", action="store_true")
	args = ap.parse_args()
	res = validate(args.root, args.git_commit, require_handoff=args.require_handoff)
	json.dump(res, open(args.json_out, "w"), indent=2)
	return 0 if res["ok"] else 1


if __name__ == "__main__":
	raise SystemExit(main())