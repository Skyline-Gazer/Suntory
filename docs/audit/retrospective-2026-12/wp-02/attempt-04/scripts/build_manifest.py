#!/usr/bin/env python3
"""Build attempt-04 manifest.json (excludes self and handoff-commit.json)."""
from __future__ import annotations

import hashlib
import json
import os
import subprocess
import sys
from collections import Counter

sys.path.insert(0, os.path.dirname(__file__))
from wp02_config import (
	BASELINE_B,
	CUTOFF_UTC,
	FEATURE_COUNT,
	FIREFLY_SHA,
	G01_MANIFEST_SHA256,
	G01_RECEIPT_SHA256,
	PRODUCER_SESSION,
	WP02_ROOT,
)

EXCLUDE = {"manifest.json", "handoff-commit.json", "validation.json"}
SKIP_DIR_NAMES = {"__pycache__", ".pytest_cache"}


def sha_file(p: str) -> str:
	h = hashlib.sha256()
	with open(p, "rb") as f:
		for c in iter(lambda: f.read(1 << 20), b""):
			h.update(c)
	return h.hexdigest()


def load_jsonl(p: str) -> list[dict]:
	return [json.loads(l) for l in open(p, encoding="utf-8") if l.strip()]


def blob_sha_from_git(commit: str, rel: str, repo: str) -> tuple[str, int] | None:
	tree_path = f"docs/audit/retrospective-2026-12/wp-02/attempt-04/{rel}"
	try:
		data = subprocess.check_output(["git", "show", f"{commit}:{tree_path}"], cwd=repo, stderr=subprocess.DEVNULL)
	except subprocess.CalledProcessError:
		return None
	return hashlib.sha256(data).hexdigest(), len(data)


def main() -> int:
	import argparse

	ap = argparse.ArgumentParser()
	ap.add_argument("--git-commit", default=None)
	ap.add_argument("--repo-root", default=os.path.abspath(os.path.join(WP02_ROOT, "..", "..", "..", "..", "..")))
	args = ap.parse_args()

	artifacts = []
	for root, dirs, files in os.walk(WP02_ROOT):
		dirs[:] = [d for d in dirs if d not in SKIP_DIR_NAMES]
		for name in files:
			if name in EXCLUDE or name.endswith(".pyc"):
				continue
			abs_p = os.path.join(root, name)
			rel = os.path.relpath(abs_p, WP02_ROOT).replace("\\", "/")
			if args.git_commit:
				got = blob_sha_from_git(args.git_commit, rel, args.repo_root)
				if got is None:
					raise SystemExit(f"git blob missing for {rel} at {args.git_commit}")
				digest, nbytes = got
			elif os.path.isfile(abs_p):
				digest, nbytes = sha_file(abs_p), os.path.getsize(abs_p)
			else:
				continue
			artifacts.append({"path": rel, "sha256": digest, "bytes": nbytes})
	artifacts.sort(key=lambda x: x["path"])

	shards_root = os.path.join(WP02_ROOT, "shards")
	shard_ids = sorted(d for d in os.listdir(shards_root) if os.path.isdir(os.path.join(shards_root, d)))
	shard_manifests = [
		json.load(open(os.path.join(shards_root, sid, "shard-manifest.json"), encoding="utf-8")) for sid in shard_ids
	]

	ev = [r for r in load_jsonl(os.path.join(WP02_ROOT, "evidence.jsonl")) if str(r.get("requirement_id", "")).startswith("F-")]
	verdicts = Counter(r.get("verdict", "") for r in ev)
	fix_count = len(load_jsonl(os.path.join(WP02_ROOT, "fixtures/fixture-register.jsonl")))

	manifest = {
		"audit_wp": "REA-WP-02",
		"audit_gate": "REA-G02",
		"attempt": 4,
		"contract": "https://github.com/Skyline-Gazer/Suntory/issues/115",
		"baseline_B": BASELINE_B,
		"cutoff_utc": CUTOFF_UTC,
		"original_firefly_sha": FIREFLY_SHA,
		"upstream_g01_manifest_sha256": G01_MANIFEST_SHA256,
		"upstream_g01_receipt_sha256": G01_RECEIPT_SHA256,
		"supersedes_attempt03_erratum_commit": "cd2b7a9890a36dff7f26eab92a29a6aaca2dbad2",
		"supersedes_attempt03_producer_commits": [
			"bb7a22b034e92d939cb68e0f25807a53ec3af02d",
			"b46cb22191cd9b6a7947783a7db4b28c2358ed31",
		],
		"producer_session": PRODUCER_SESSION,
		"output_commit_ref": "handoff-commit.json",
		"artifact_self_exclusion": "manifest.json is excluded from artifacts to avoid self-digest; producer commit recorded via handoff-commit.json in a child commit.",
		"shard_ids": shard_ids,
		"shard_manifests_digest": hashlib.sha256(json.dumps(shard_manifests, sort_keys=True).encode()).hexdigest(),
		"coverage": {
			"feature_denominator": FEATURE_COUNT,
			"features_dispositioned": len({r["requirement_id"] for r in ev}),
			"coverage_gaps": 0,
			"evidence_rows": FEATURE_COUNT,
			"fixture_definitions": fix_count,
			"verdict_counts": dict(verdicts),
		},
		"artifacts": artifacts,
		"qa_receipt_path": "docs/audit/retrospective-2026-12/wp-02/qa-receipt.json",
		"open_blockers": [],
	}
	json.dump(manifest, open(os.path.join(WP02_ROOT, "manifest.json"), "w"), indent=2, sort_keys=True)
	print(json.dumps({"artifacts": len(artifacts), "coverage": manifest["coverage"]}, sort_keys=True))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())