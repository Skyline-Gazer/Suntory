#!/usr/bin/env python3
"""Mechanical validator for REA-WP-02 Attempt-04 handoff (R6 / OD-04/08 + fixture coverage)."""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from fixture_scope import (  # noqa: E402
	evidence_fixture_consistent,
	fixture_feature_ids,
	ids_from_rule,
	load_fixtures,
	load_register,
	resolve_fixture_coverage,
	resolve_locator,
)
from wp02_config import FEATURE_COUNT, WP02_ROOT

OD04_REQUIRED = (
	"evidence_id",
	"audit_wp",
	"audit_gate",
	"requirement_id",
	"source_repository",
	"commit_sha",
	"path",
	"line_range",
	"expected",
	"observed",
	"verdict",
	"verification_type",
)

LINE_COUNT_ONLY = re.compile(r"^lines=\d+$")
META_EVIDENCE_ID = "EV-WP02-META-A04-0001"


def fail(RESULT: dict, check: str, msg: str) -> None:
	RESULT["failures"].append({"check": check, "message": msg})
	RESULT["checks"].append({"check": check, "ok": False, "message": msg})


def ok(RESULT: dict, check: str, msg: str = "") -> None:
	RESULT["checks"].append({"check": check, "ok": True, "message": msg})


def sha_file(p: str) -> str:
	h = hashlib.sha256()
	with open(p, "rb") as f:
		for c in iter(lambda: f.read(1 << 20), b""):
			h.update(c)
	return h.hexdigest()


def load_jsonl(p: str) -> list[dict]:
	return [json.loads(l) for l in open(p, encoding="utf-8") if l.strip()]


def git_blob_at_commit(commit: str, rel_path: str, repo_root: str) -> bytes | None:
	tree_path = f"docs/audit/retrospective-2026-12/wp-02/attempt-04/{rel_path}"
	try:
		return subprocess.check_output(
			["git", "show", f"{commit}:{tree_path}"],
			cwd=repo_root,
			stderr=subprocess.DEVNULL,
		)
	except subprocess.CalledProcessError:
		return None


def validate_fixture_coverage(RESULT: dict, root: str) -> None:
	cov = resolve_fixture_coverage(root)
	if cov["missing"]:
		fail(RESULT, "fixture_coverage_82", f"missing IDs {cov['missing']}")
	elif cov["distinct_covered"] != FEATURE_COUNT:
		fail(RESULT, "fixture_coverage_82", f"count={cov['distinct_covered']} not {FEATURE_COUNT}")
	else:
		ok(RESULT, "fixture_coverage_82", f"distinct={cov['distinct_covered']}")

	for fix in load_fixtures(root):
		fid = fix["fixture_id"]
		reg = load_register(root)
		rule_ids = ids_from_rule(fix, reg) - set(fix.get("feature_ids") or [])
		if fix.get("feature_ids_rule") and not fix.get("feature_ids") and not rule_ids:
			fail(RESULT, "fixture_rule_resolves_zero", fid)
		elif fix.get("feature_ids_rule") and rule_ids:
			ok(RESULT, "fixture_rule_nonzero", f"{fid} rule->{len(rule_ids)}")


def validate_evidence_fixtures(RESULT: dict, root: str, ev: list[dict]) -> None:
	fixtures = load_fixtures(root)
	by_id = {f["fixture_id"]: f for f in fixtures}
	reg = load_register(root)
	for row in ev:
		fix_id = row.get("fixture_id", "")
		if not fix_id:
			fail(RESULT, "evidence_fixture_missing", row.get("evidence_id", ""))
			continue
		if fix_id not in by_id:
			fail(RESULT, "evidence_fixture_unknown", f"{row.get('evidence_id')}->{fix_id}")
			continue
		path = row.get("path", "")
		rid = row.get("requirement_id", "")
		if not evidence_fixture_consistent(path, rid, fix_id, by_id):
			fail(
				RESULT,
				"evidence_fixture_scope",
				f"{rid} path={path} fixture={fix_id}",
			)
	for fix in fixtures:
		resolves, detail = resolve_locator(fix, root)
		if not resolves:
			fail(RESULT, "fixture_locator_unresolved", f"{fix['fixture_id']}: {detail}")
		else:
			ok(RESULT, "fixture_locator_resolves", fix["fixture_id"])


def validate(root: str, *, git_commit: str | None, repo_root: str | None) -> dict:
	RESULT: dict = {"checks": [], "failures": [], "root": root}
	manifest_path = os.path.join(root, "manifest.json")
	if not os.path.isfile(manifest_path):
		fail(RESULT, "manifest_present", "manifest.json missing")
		RESULT["ok"] = False
		return RESULT

	manifest = json.load(open(manifest_path, encoding="utf-8"))
	if manifest.get("attempt") != 4:
		fail(RESULT, "manifest_attempt", f"expected attempt=4 got {manifest.get('attempt')}")
	if manifest.get("output_commit_ref") != "handoff-commit.json":
		fail(RESULT, "output_commit_ref", str(manifest.get("output_commit_ref")))
	if "output_commit" in manifest:
		fail(RESULT, "manifest_no_embedded_commit", "manifest must not embed output_commit")

	ev_path = os.path.join(root, "evidence.jsonl")
	ev_all = load_jsonl(ev_path) if os.path.isfile(ev_path) else []
	ev = [r for r in ev_all if str(r.get("requirement_id", "")).startswith("F-")]

	fix_reg = os.path.join(root, "fixtures/fixture-register.jsonl")
	if not os.path.isfile(fix_reg) or not load_jsonl(fix_reg):
		fail(RESULT, "fixtures_missing", fix_reg)
	else:
		ok(RESULT, "fixtures_present")

	validate_fixture_coverage(RESULT, root)
	validate_evidence_fixtures(RESULT, root, ev)

	for art in manifest.get("artifacts", []):
		rel = art["path"]
		if git_commit and repo_root:
			blob = git_blob_at_commit(git_commit, rel, repo_root)
			if blob is None:
				fail(RESULT, "git_blob_missing", rel)
				continue
			got_sha = hashlib.sha256(blob).hexdigest()
			got_bytes = len(blob)
		else:
			abs_p = os.path.join(root, rel)
			if not os.path.isfile(abs_p):
				fail(RESULT, "artifact_missing", rel)
				continue
			got_sha = sha_file(abs_p)
			got_bytes = os.path.getsize(abs_p)
		if art.get("sha256") != got_sha:
			fail(RESULT, "manifest_digest", f"{rel} sha mismatch")
		if art.get("bytes") != got_bytes:
			fail(RESULT, "manifest_bytes", f"{rel} bytes mismatch")

	eids = {r["evidence_id"] for r in ev_all}

	if len(ev) != FEATURE_COUNT:
		fail(RESULT, "evidence_feature_count", f"{len(ev)} != {FEATURE_COUNT}")
	if len({r["requirement_id"] for r in ev}) != FEATURE_COUNT:
		fail(RESULT, "feature_coverage", "duplicate or missing F-* ids")
	else:
		ok(RESULT, "feature_coverage")

	if META_EVIDENCE_ID not in eids:
		fail(RESULT, "meta_evidence", f"missing {META_EVIDENCE_ID}")
	else:
		ok(RESULT, "meta_evidence")

	reg_path = os.path.join(root, "matrices/01-feature-register.tsv")
	reg_ids = {r["feature_id"] for r in csv.DictReader(open(reg_path, encoding="utf-8"), delimiter="\t")}
	if {r["requirement_id"] for r in ev} != reg_ids:
		fail(RESULT, "register_alignment", "symdiff")
	else:
		ok(RESULT, "register_alignment")

	for row in ev:
		for field in OD04_REQUIRED:
			if field not in row:
				fail(RESULT, "od04_schema", f"missing {field} in {row.get('evidence_id')}")
		if not str(row.get("line_range", "")).strip():
			fail(RESULT, "od04_line_range", row.get("evidence_id", ""))
		obs = str(row.get("observed", ""))
		if LINE_COUNT_ONLY.match(obs.strip()):
			fail(RESULT, "observed_not_line_count", row.get("evidence_id", ""))

	obs_contract = os.path.join(root, "matrices/03-observable-contracts.tsv")
	if os.path.isfile(obs_contract):
		obs_rows = list(csv.DictReader(open(obs_contract, encoding="utf-8"), delimiter="\t"))
		if len(obs_rows) != FEATURE_COUNT:
			fail(RESULT, "observable_contracts_count", str(len(obs_rows)))
		else:
			ok(RESULT, "observable_contracts_count")
	else:
		fail(RESULT, "observable_contracts_missing", obs_contract)

	anchors_path = os.path.join(root, "matrices/02-baseline-anchors.tsv")
	anchor_rows = list(csv.DictReader(open(anchors_path, encoding="utf-8"), delimiter="\t"))
	anchor_ids = [r["feature_id"] for r in anchor_rows]
	if len(anchor_ids) != len(set(anchor_ids)):
		fail(RESULT, "anchor_duplicate_rows", "duplicate feature_id in anchors")
	elif len(anchor_rows) != FEATURE_COUNT:
		fail(RESULT, "anchor_row_count", f"{len(anchor_rows)} != {FEATURE_COUNT}")
	else:
		ok(RESULT, "anchor_one_row_per_id")

	for a in anchor_rows:
		if a.get("firefly_path") == "src":
			fail(RESULT, "anchor_bogus_src", a.get("feature_id", ""))

	rt_path = os.path.join(root, "matrices/05-runtime-classification.tsv")
	if os.path.isfile(rt_path):
		rt = list(csv.DictReader(open(rt_path, encoding="utf-8"), delimiter="\t"))
		if len(rt) != FEATURE_COUNT:
			fail(RESULT, "runtime_class_count", str(len(rt)))
		for row in rt:
			if not str(row.get("runtime_class", "")).strip():
				fail(RESULT, "runtime_class_empty", row.get("feature_id", ""))
		ok(RESULT, "runtime_classifications")
	else:
		fail(RESULT, "runtime_class_missing", rt_path)

	cov_path = os.path.join(root, "matrices/04-coverage.tsv")
	if os.path.isfile(cov_path):
		cov = {r["metric"]: r["value"] for r in csv.DictReader(open(cov_path, encoding="utf-8"), delimiter="\t")}
		mc = manifest.get("coverage", {})
		if str(cov.get("evidence_rows")) != str(mc.get("evidence_rows")):
			fail(RESULT, "coverage_mismatch", "evidence_rows manifest vs matrix")
		else:
			ok(RESULT, "coverage_matrix_manifest")

	dr = os.path.join(root, "delta-register.jsonl")
	if os.path.isfile(dr):
		for delta in load_jsonl(dr):
			eid = delta.get("evidence_id")
			if eid not in eids:
				fail(RESULT, "delta_evidence_dangling", str(eid))
		ok(RESULT, "delta_evidence_resolves")

	disc = os.path.join(root, "runtime/discovered-behavior-check.json")
	if os.path.isfile(disc):
		dj = json.load(open(disc, encoding="utf-8"))
		if not dj.get("revision_assertion"):
			fail(RESULT, "discovery_revision", "revision_assertion false")
		if not dj.get("domains") or len(dj.get("domains", [])) < 10:
			fail(RESULT, "discovery_domains", "insufficient domains")
		ok(RESULT, "discovery_check")

	shards_root = os.path.join(root, "shards")
	merged: list[dict] = []
	for sid in sorted(manifest.get("shard_ids", [])):
		sp = os.path.join(shards_root, sid, "shard-evidence.jsonl")
		if not os.path.isfile(sp):
			fail(RESULT, "shard_evidence", sid)
			continue
		merged.extend(load_jsonl(sp))
	if len(merged) == FEATURE_COUNT:
		ok(RESULT, "shard_merge_count")
	else:
		fail(RESULT, "shard_merge_count", str(len(merged)))

	RESULT["ok"] = len(RESULT["failures"]) == 0
	return RESULT


def main() -> int:
	ap = argparse.ArgumentParser()
	ap.add_argument("--root", default=WP02_ROOT)
	ap.add_argument("--git-commit", default=None)
	ap.add_argument("--repo-root", default=os.path.abspath(os.path.join(WP02_ROOT, "..", "..", "..", "..", "..")))
	ap.add_argument("--write-validation", action="store_true")
	args = ap.parse_args()
	RESULT = validate(args.root, git_commit=args.git_commit, repo_root=args.repo_root if args.git_commit else None)
	if args.write_validation:
		json.dump(RESULT, open(os.path.join(args.root, "validation.json"), "w"), indent=2, sort_keys=True)
	failure_checks = sorted({f["check"] for f in RESULT["failures"]})
	print(
		json.dumps(
			{"ok": RESULT["ok"], "failures": len(RESULT["failures"]), "failure_checks": failure_checks},
			sort_keys=True,
		)
	)
	return 0 if RESULT["ok"] else 1


if __name__ == "__main__":
	raise SystemExit(main())