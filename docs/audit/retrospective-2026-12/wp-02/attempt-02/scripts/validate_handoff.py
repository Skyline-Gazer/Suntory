#!/usr/bin/env python3
"""Mechanical validator for REA-WP-02 Attempt-02 handoff (OD-04/08, Audit-05)."""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from wp02_config import FEATURE_COUNT, FIREFLY_SHA, WP02_ROOT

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
	git_path = os.path.join(
		repo_root,
		"docs/audit/retrospective-2026-12/wp-02/attempt-02",
		rel_path,
	)
	# path inside tree at commit
	tree_path = f"docs/audit/retrospective-2026-12/wp-02/attempt-02/{rel_path}"
	try:
		out = subprocess.check_output(
			["git", "show", f"{commit}:{tree_path}"],
			cwd=repo_root,
			stderr=subprocess.DEVNULL,
		)
		return out
	except subprocess.CalledProcessError:
		return None


def validate(root: str, *, git_commit: str | None, repo_root: str | None) -> dict:
	RESULT: dict = {"checks": [], "failures": [], "root": root}
	manifest_path = os.path.join(root, "manifest.json")
	if not os.path.isfile(manifest_path):
		fail(RESULT, "manifest_present", "manifest.json missing")
		RESULT["ok"] = False
		return RESULT

	manifest = json.load(open(manifest_path, encoding="utf-8"))
	for key in (
		"attempt",
		"output_commit_ref",
		"supersedes_attempt01_producer_commit",
		"supersedes_rejected_qa_receipt_commit",
		"qa_receipt_path",
		"shard_ids",
		"artifacts",
	):
		if key not in manifest:
			fail(RESULT, "manifest_schema", f"missing {key}")

	if manifest.get("attempt") != 2:
		fail(RESULT, "manifest_attempt", f"expected attempt=2 got {manifest.get('attempt')}")
	if manifest.get("output_commit_ref") != "handoff-commit.json":
		fail(RESULT, "output_commit_ref", manifest.get("output_commit_ref", ""))
	if "output_commit" in manifest:
		fail(RESULT, "manifest_no_embedded_commit", "manifest must not embed output_commit")

	# artifact digests
	for art in manifest.get("artifacts", []):
		rel = art["path"]
		abs_p = os.path.join(root, rel)
		if git_commit and repo_root:
			blob = git_blob_at_commit(git_commit, rel, repo_root)
			if blob is None:
				fail(RESULT, "git_blob_missing", rel)
				continue
			got_sha = hashlib.sha256(blob).hexdigest()
			got_bytes = len(blob)
		else:
			if not os.path.isfile(abs_p):
				fail(RESULT, "artifact_missing", rel)
				continue
			got_sha = sha_file(abs_p)
			got_bytes = os.path.getsize(abs_p)
		if art.get("sha256") != got_sha:
			fail(RESULT, "manifest_digest", f"{rel} sha mismatch")
		if art.get("bytes") != got_bytes:
			fail(RESULT, "manifest_bytes", f"{rel} bytes mismatch")

	ev_path = os.path.join(root, "evidence.jsonl")
	if not os.path.isfile(ev_path):
		fail(RESULT, "evidence_missing", ev_path)
	else:
		ev = load_jsonl(ev_path)
		req_ids = {r.get("requirement_id") for r in ev}
		if len(ev) != FEATURE_COUNT:
			fail(RESULT, "evidence_count", f"{len(ev)} != {FEATURE_COUNT}")
		if len(req_ids) != FEATURE_COUNT:
			fail(RESULT, "feature_coverage", f"unique ids {len(req_ids)}")
		eids = [r["evidence_id"] for r in ev]
		if len(eids) != len(set(eids)):
			fail(RESULT, "evidence_id_unique", "duplicate evidence_id")

		reg_path = os.path.join(root, "matrices/01-feature-register.tsv")
		reg_ids = {r["feature_id"] for r in csv.DictReader(open(reg_path, encoding="utf-8"), delimiter="\t")}
		if req_ids != reg_ids:
			fail(RESULT, "register_alignment", f"symdiff={req_ids.symmetric_difference(reg_ids)}")
		else:
			ok(RESULT, "register_alignment")

		for row in ev:
			for field in OD04_REQUIRED:
				if field not in row:
					fail(RESULT, "od04_schema", f"missing {field} in {row.get('evidence_id')}")
			if not str(row.get("line_range", "")).strip():
				fail(RESULT, "od04_line_range", row.get("evidence_id", ""))
			if row.get("commit_sha") != FIREFLY_SHA and row.get("verification_type") == "source-static":
				fail(RESULT, "firefly_sha", row.get("evidence_id", ""))

		# coverage.tsv vs manifest
		cov_path = os.path.join(root, "matrices/04-coverage.tsv")
		if os.path.isfile(cov_path):
			cov = {r["metric"]: r["value"] for r in csv.DictReader(open(cov_path, encoding="utf-8"), delimiter="\t")}
			mc = manifest.get("coverage", {})
			if str(cov.get("evidence_rows")) != str(mc.get("evidence_rows")):
				fail(RESULT, "coverage_mismatch", "evidence_rows")

		# shard merge
		shards_root = os.path.join(root, "shards")
		merged: list[dict] = []
		for sid in sorted(manifest.get("shard_ids", [])):
			sp = os.path.join(shards_root, sid, "shard-evidence.jsonl")
			if not os.path.isfile(sp):
				fail(RESULT, "shard_evidence", sid)
				continue
			merged.extend(load_jsonl(sp))
		if len(merged) == FEATURE_COUNT:
			merged_sorted = sorted(merged, key=lambda r: r["evidence_id"])
			ev_sorted = sorted(ev, key=lambda r: r["evidence_id"])
			for a, b in zip(merged_sorted, ev_sorted, strict=True):
				if a != b:
					fail(RESULT, "shard_merge_equality", a["evidence_id"])
					break
			else:
				ok(RESULT, "shard_merge_equality")
		else:
			fail(RESULT, "shard_merge_count", str(len(merged)))

	# delta register
	dr = os.path.join(root, "delta-register.jsonl")
	if os.path.isfile(dr):
		deltas = load_jsonl(dr)
		if not deltas:
			fail(RESULT, "delta_register", "empty")
		else:
			ok(RESULT, "delta_register_nonempty")

	RESULT["ok"] = len(RESULT["failures"]) == 0
	return RESULT


def main() -> int:
	ap = argparse.ArgumentParser()
	ap.add_argument("--root", default=WP02_ROOT)
	ap.add_argument("--git-commit", default=None, help="Verify manifest digests against git blobs at this commit")
	ap.add_argument("--repo-root", default=os.path.abspath(os.path.join(WP02_ROOT, "..", "..", "..", "..", "..")))
	ap.add_argument("--write-validation", action="store_true")
	args = ap.parse_args()
	RESULT = validate(args.root, git_commit=args.git_commit, repo_root=args.repo_root if args.git_commit else None)
	if args.write_validation:
		json.dump(RESULT, open(os.path.join(args.root, "validation.json"), "w"), indent=2, sort_keys=True)
	print(json.dumps({"ok": RESULT["ok"], "failures": len(RESULT["failures"])}, sort_keys=True))
	return 0 if RESULT["ok"] else 1


if __name__ == "__main__":
	raise SystemExit(main())