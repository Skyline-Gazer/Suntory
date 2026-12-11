#!/usr/bin/env python3
"""Fail-closed mechanical validator for REA-WP-07 handoff (F6)."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from git_evidence import (  # noqa: E402
	blob_exists,
	committed_blob_sha256,
	report_manifest_digest_bytes,
	verify_anchor,
)
from verdicts import historical_outcome, historical_verdict_pass  # noqa: E402
from wp07_config import FROZEN_REGISTER, REL_PREFIX, REPO_ROOT, WP07_ROOT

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


def skip(res: dict, check: str, reason: str, *, blocks: bool = False) -> None:
	res["checks"].append({"check": check, "ok": None, "skipped": True, "reason": reason})
	res.setdefault("skipped_checks", []).append(check)
	if blocks:
		res.setdefault("blocked_ok", []).append(check)


def sha_lf_bytes(data: bytes) -> str:
	return hashlib.sha256(data.replace(b"\r\n", b"\n").replace(b"\r", b"\n")).hexdigest()


def commit_reachable(commit: str) -> bool:
	try:
		subprocess.check_output(
			["git", "-C", REPO_ROOT, "rev-parse", "--verify", f"{commit}^{{commit}}"],
			stderr=subprocess.DEVNULL,
		)
		return True
	except subprocess.CalledProcessError:
		return False


def is_ancestor(ancestor: str, descendant: str) -> bool:
	try:
		subprocess.check_output(
			["git", "-C", REPO_ROOT, "merge-base", "--is-ancestor", ancestor, descendant],
			stderr=subprocess.DEVNULL,
		)
		return True
	except subprocess.CalledProcessError:
		return False


def git_show(commit: str, path: str) -> bytes | None:
	try:
		return subprocess.check_output(
			["git", "-C", REPO_ROOT, "show", f"{commit}:{path}"],
			stderr=subprocess.DEVNULL,
		)
	except subprocess.CalledProcessError:
		return None


def validate(
	root: str,
	git_commit: str,
	*,
	require_handoff: bool = False,
) -> dict:
	res: dict = {"checks": [], "failures": [], "skipped_checks": []}
	reg_work = json.load(open(os.path.join(root, "registers", "expected-ids.json"), encoding="utf-8"))
	reg_frozen = json.load(open(FROZEN_REGISTER, encoding="utf-8"))
	if reg_work["total_coverage_rows"] != reg_frozen["total_coverage_rows"]:
		fail(res, "frozen_register_equality", "expected-ids drift from frozen")
	else:
		ok(res, "frozen_register_equality", str(reg_work["total_coverage_rows"]))

	expected = set()
	for fam in reg_work["families_detail"].values():
		expected.update(fam["ids"])
	evidence = [json.loads(line) for line in open(os.path.join(root, "evidence.jsonl"), encoding="utf-8") if line.strip()]
	got = {e["stable_id"] for e in evidence}
	if got != expected:
		fail(res, "coverage_set_equality", f"expected {len(expected)} got {len(got)}")
	else:
		ok(res, "coverage_set_equality", str(len(expected)))

	manifest = json.load(open(os.path.join(root, "manifest.json"), encoding="utf-8"))
	bad_manifest = False
	for art in manifest.get("artifacts", []):
		p = art["path"]
		if p in MANIFEST_EXCLUSIONS:
			continue
		full_path = f"{REL_PREFIX}{p}"
		blob = git_show(git_commit, full_path)
		if blob is None:
			fail(res, "manifest_digest_blob_commit", f"missing at commit {p}")
			bad_manifest = True
			continue
		got_digest = report_manifest_digest_bytes(blob) if p == "report.md" else sha_lf_bytes(blob)
		if got_digest != art["sha256"]:
			fail(res, "manifest_digest_blob_commit", f"digest mismatch {p}")
			bad_manifest = True
	if not bad_manifest:
		ok(res, "manifest_digest_blob_commit", str(len(manifest.get("artifacts", []))))

	log_bad = 0
	for row in evidence:
		if row["stable_id"].startswith(("RUN:", "JOB:")):
			ls = str(row.get("log_sha256", ""))
			if not ls or ls == "NOT_RETRIEVED":
				log_bad += 1
				fail(res, "log_sha256_present", row["stable_id"])
	if log_bad == 0:
		ok(res, "log_sha256_present", "all CI rows")

	vd_fail = 0
	for row in evidence:
		if not row["stable_id"].startswith(("RUN:", "JOB:")):
			continue
		p = json.loads(row.get("observed", "{}"))
		recomputed = historical_verdict_pass(
			conclusion=p.get("conclusion"),
			tree_matches_criterion=p.get("tree_matches_criterion"),
		)
		outcome = historical_outcome(conclusion=p.get("conclusion"))
		if outcome not in ("HISTORICAL_PASS",):
			recomputed = outcome
		if row.get("historical_verdict") != recomputed:
			vd_fail += 1
			if vd_fail <= 3:
				fail(res, "verdict_derivation", f"{row['stable_id']} {row.get('historical_verdict')} != {recomputed}")
	if vd_fail == 0:
		ok(res, "verdict_derivation", "all RUN/JOB")

	run_ids = {e["stable_id"] for e in evidence if e["stable_id"].startswith("RUN:")}

	ctrl_bad = 0
	for row in evidence:
		if not row["stable_id"].startswith("CTRL:"):
			continue
		sc = row.get("source_commit", "")
		if not sc or len(sc) != 40 or not is_ancestor(sc, git_commit):
			ctrl_bad += 1
			fail(res, "control_anchor_on_branch", row["stable_id"])
	if ctrl_bad == 0:
		nctrl = len([r for r in evidence if r["stable_id"].startswith("CTRL:")])
		ok(res, "control_anchor_on_branch", f"{nctrl} CTRL rows")

	sc_examined = 0
	sc_fail = 0
	for row in evidence:
		sid = row["stable_id"]
		sc = row.get("source_commit", "")
		if sid.startswith(("RUN:", "JOB:")):
			sc_examined += 1
			if not sc or len(sc) != 40:
				sc_fail += 1
				fail(res, "source_commit_path", f"{sid} missing source_commit")
				continue
			if not commit_reachable(sc):
				sc_fail += 1
				fail(res, "source_commit_path", f"{sid} unreachable {sc[:12]}")
			ep = row.get("evidence_path", "")
			if ep and not blob_exists(sc, ep):
				sc_fail += 1
				fail(res, "source_commit_path", f"{sid} path missing at {sc[:12]}")
		elif row.get("evidence_path"):
			sc_examined += 1
			if not sc or len(sc) != 40:
				sc_fail += 1
				fail(res, "source_commit_path", sid)
				continue
			if not blob_exists(sc, row.get("evidence_path", "")):
				sc_fail += 1
				fail(res, "source_commit_path", sid)

	job_resolved = 0
	job_fail = 0
	for row in evidence:
		if not row["stable_id"].startswith("JOB:"):
			continue
		job_resolved += 1
		rid = row.get("run_id", "")
		if not rid or f"RUN:{rid}" not in run_ids:
			job_fail += 1
			fail(res, "job_run_id_resolvable", row["stable_id"])
	if job_fail == 0:
		ok(res, "job_run_id_resolvable", str(job_resolved))

	anchor_checked = 0
	anchor_fail = 0
	for row in evidence:
		ar = row.get("anchor_line_range", "")
		aq = row.get("anchor_quote", "")
		if not ar or not aq:
			continue
		anchor_checked += 1
		if not verify_anchor(row.get("source_commit", ""), row.get("evidence_path", ""), ar, aq):
			anchor_fail += 1
			fail(res, "anchor_quote_literal", row["stable_id"])
	if anchor_fail:
		pass
	elif anchor_checked == 0:
		ok(res, "anchor_quote_literal", "0 rows carry a line range; nothing to check")
	else:
		ok(res, "anchor_quote_literal", str(anchor_checked))

	if sc_fail == 0 and sc_examined > 0:
		ok(res, "source_commit_path", str(sc_examined))
	elif sc_examined == 0:
		fail(res, "source_commit_path", "no CI rows examined")

	handoff_path = os.path.join(root, "handoff-commit.json")
	if os.path.isfile(handoff_path):
		h = json.load(open(handoff_path, encoding="utf-8"))
		prod = h.get("producer_output_commit", "")
		if not prod or not blob_exists(prod, REL_PREFIX + "manifest.json"):
			fail(res, "handoff_digest_binding", "producer missing")
			if require_handoff:
				skip(res, "handoff_digest_binding_skip", "failed binding", blocks=True)
		else:
			live_m = committed_blob_sha256(prod, REL_PREFIX + "manifest.json")
			live_e = committed_blob_sha256(prod, REL_PREFIX + "evidence.jsonl")
			if live_m != h.get("manifest_sha256") or live_e != h.get("evidence_sha256"):
				fail(res, "handoff_digest_binding", "digest mismatch")
			else:
				ok(res, "handoff_digest_binding", prod[:12])
		tip_m = committed_blob_sha256(git_commit, REL_PREFIX + "manifest.json")
		tip_e = committed_blob_sha256(git_commit, REL_PREFIX + "evidence.jsonl")
		if not tip_m or not tip_e:
			fail(res, "handoff_binds_delivered_tip", "missing blobs at Z")
		elif h.get("manifest_sha256") != tip_m or h.get("evidence_sha256") != tip_e:
			fail(res, "handoff_binds_delivered_tip", "handoff digests != delivered tip")
		else:
			ok(res, "handoff_binds_delivered_tip", git_commit[:12])
	elif require_handoff:
		fail(res, "handoff_digest_binding", "required absent")
	else:
		skip(res, "handoff_digest_binding", "no handoff at root")

	has_skip = bool(res.get("skipped_checks"))
	res["ok"] = len(res["failures"]) == 0 and not res.get("blocked_ok") and not (require_handoff and has_skip)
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