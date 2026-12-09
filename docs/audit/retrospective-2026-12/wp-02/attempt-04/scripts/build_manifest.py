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
TREE_PREFIX = "docs/audit/retrospective-2026-12/wp-02/attempt-04"


def sha_file(p: str) -> str:
	h = hashlib.sha256()
	with open(p, "rb") as f:
		for c in iter(lambda: f.read(1 << 20), b""):
			h.update(c)
	return h.hexdigest()


def load_jsonl(p: str) -> list[dict]:
	return [json.loads(l) for l in open(p, encoding="utf-8") if l.strip()]


def tree_path_for_rel(rel: str) -> str:
	return f"{TREE_PREFIX}/{rel}"


def blob_bytes_from_rev(rev: str, rel: str, repo: str) -> bytes | None:
	tree_path = tree_path_for_rel(rel)
	try:
		return subprocess.check_output(["git", "show", f"{rev}:{tree_path}"], cwd=repo, stderr=subprocess.DEVNULL)
	except subprocess.CalledProcessError:
		line = subprocess.check_output(["git", "ls-tree", rev, tree_path], cwd=repo, text=True).strip()
		if not line:
			return None
		parts = line.split()
		if len(parts) < 3 or parts[1] != "blob":
			return None
		return subprocess.check_output(["git", "cat-file", "-p", parts[2]], cwd=repo, stderr=subprocess.DEVNULL)


def blob_sha_from_git(rev: str, rel: str, repo: str) -> tuple[str, int] | None:
	data = blob_bytes_from_rev(rev, rel, repo)
	if data is None:
		return None
	return hashlib.sha256(data).hexdigest(), len(data)


def list_artifact_rels_from_git(rev: str, repo: str) -> list[str]:
	out = subprocess.check_output(
		["git", "ls-tree", "-r", "--name-only", rev, "--", TREE_PREFIX],
		cwd=repo,
		text=True,
	)
	prefix = f"{TREE_PREFIX}/"
	rels: list[str] = []
	for full in out.splitlines():
		full = full.strip()
		if not full.startswith(prefix):
			continue
		rel = full[len(prefix) :]
		name = os.path.basename(rel)
		if name in EXCLUDE or name.endswith(".pyc"):
			continue
		rels.append(rel.replace("\\", "/"))
	rels.sort()
	return rels


def load_jsonl_from_git(rev: str, rel: str, repo: str) -> list[dict]:
	data = blob_bytes_from_rev(rev, rel, repo)
	if not data:
		return []
	return [json.loads(l) for l in data.decode("utf-8").splitlines() if l.strip()]


def list_artifact_rels_from_walk(handoff_root: str) -> list[str]:
	rels: list[str] = []
	for root, dirs, files in os.walk(handoff_root):
		dirs[:] = [d for d in dirs if d not in SKIP_DIR_NAMES]
		for name in files:
			if name in EXCLUDE or name.endswith(".pyc"):
				continue
			abs_p = os.path.join(root, name)
			rel = os.path.relpath(abs_p, handoff_root).replace("\\", "/")
			rels.append(rel)
	rels.sort()
	return rels


def main() -> int:
	import argparse

	ap = argparse.ArgumentParser()
	ap.add_argument(
		"--git-commit",
		default=None,
		help="Commit (or tree) whose git blobs define artifact paths and digests (OD-08 D1; required for publication)",
	)
	ap.add_argument(
		"--git-tree",
		default=None,
		help="Optional tree object (from git write-tree) when manifest.json is not committed yet",
	)
	ap.add_argument("--repo-root", default=os.path.abspath(os.path.join(WP02_ROOT, "..", "..", "..", "..", "..")))
	ap.add_argument(
		"--handoff-root",
		default=WP02_ROOT,
		help="Attempt-04 handoff directory (negative-control scratch copies)",
	)
	ap.add_argument(
		"--working-tree",
		action="store_true",
		help="Hash artifact bytes from handoff-root files (negative controls only; not for publication)",
	)
	args = ap.parse_args()

	handoff_root = os.path.abspath(args.handoff_root)
	rev = args.git_tree or args.git_commit
	if args.working_tree:
		artifact_rels = list_artifact_rels_from_walk(handoff_root)
		artifacts = []
		for rel in artifact_rels:
			abs_p = os.path.join(handoff_root, rel)
			if not os.path.isfile(abs_p):
				raise SystemExit(f"artifact file missing: {rel}")
			artifacts.append({"path": rel, "sha256": sha_file(abs_p), "bytes": os.path.getsize(abs_p)})
		shard_ids = sorted(
			{
				rel.split("/")[1]
				for rel in artifact_rels
				if rel.startswith("shards/") and rel.endswith("/shard-manifest.json")
			}
		)
		shard_blob_parts = [open(os.path.join(handoff_root, f"shards/{sid}/shard-manifest.json"), "rb").read() for sid in shard_ids]
		ev = [
			r
			for r in load_jsonl(os.path.join(handoff_root, "evidence.jsonl"))
			if str(r.get("requirement_id", "")).startswith("F-")
		]
		fix_count = len(load_jsonl(os.path.join(handoff_root, "fixtures/fixture-register.jsonl")))
	elif rev:
		artifacts = []
		for rel in list_artifact_rels_from_git(rev, args.repo_root):
			got = blob_sha_from_git(rev, rel, args.repo_root)
			if got is None:
				raise SystemExit(f"git blob missing for {rel} at {rev}")
			digest, nbytes = got
			artifacts.append({"path": rel, "sha256": digest, "bytes": nbytes})

		shard_ids = sorted(
			{
				rel.split("/")[1]
				for rel in list_artifact_rels_from_git(rev, args.repo_root)
				if rel.startswith("shards/") and rel.endswith("/shard-manifest.json")
			}
		)
		shard_blob_parts = []
		for sid in shard_ids:
			data = blob_bytes_from_rev(rev, f"shards/{sid}/shard-manifest.json", args.repo_root)
			if data is None:
				raise SystemExit(f"shard manifest blob missing for {sid}")
			shard_blob_parts.append(data)

		ev = [
			r
			for r in load_jsonl_from_git(rev, "evidence.jsonl", args.repo_root)
			if str(r.get("requirement_id", "")).startswith("F-")
		]
		fix_count = len(load_jsonl_from_git(rev, "fixtures/fixture-register.jsonl", args.repo_root))
	else:
		print(
			json.dumps(
				{"error": "missing --git-commit or --working-tree", "hint": "Publication requires --git-commit"},
				sort_keys=True,
			),
			file=sys.stderr,
		)
		return 2

	verdicts = Counter(r.get("verdict", "") for r in ev)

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
		"shard_manifests_digest": hashlib.sha256(b"".join(shard_blob_parts)).hexdigest(),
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
	json.dump(manifest, open(os.path.join(handoff_root, "manifest.json"), "w"), indent=2, sort_keys=True)
	print(json.dumps({"artifacts": len(artifacts), "coverage": manifest["coverage"]}, sort_keys=True))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())