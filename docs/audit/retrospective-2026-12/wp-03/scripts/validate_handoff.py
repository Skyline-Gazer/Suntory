#!/usr/bin/env python3
"""Mechanical validator for REA-WP-03 handoff (coverage, digests, duplicate keys)."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from wp03_config import REPO_ROOT, WP03_ROOT  # noqa: E402

REQUIRED_EVIDENCE_KEYS = (
	"evidence_id",
	"stable_id",
	"verification_status",
	"applicability",
	"disposition",
	"source_ref",
	"evidence_anchor_quote",
)


def fail(result: dict, check: str, msg: str) -> None:
	result["failures"].append({"check": check, "message": msg})
	result["checks"].append({"check": check, "ok": False, "message": msg})


def ok(result: dict, check: str, msg: str = "") -> None:
	result["checks"].append({"check": check, "ok": True, "message": msg})


def sha_file(path: str) -> str:
	h = hashlib.sha256()
	with open(path, "rb") as f:
		for chunk in iter(lambda: f.read(1 << 20), b""):
			h.update(chunk)
	return h.hexdigest()


def git_blob_sha(commit: str, tree_path: str) -> str | None:
	try:
		return (
			subprocess.check_output(
				["git", "rev-parse", f"{commit}:{tree_path}"],
				cwd=REPO_ROOT,
				stderr=subprocess.DEVNULL,
			)
			.decode()
			.strip()
		)
	except subprocess.CalledProcessError:
		return None


def validate(root: str, git_commit: str | None) -> dict:
	result: dict = {"checks": [], "failures": []}
	reg = json.load(open(os.path.join(root, "registers", "expected-ids.json"), encoding="utf-8"))
	expected = set()
	for ids in reg["shards"].values():
		expected.update(ids)

	evidence_path = os.path.join(root, "evidence.jsonl")
	rows = [json.loads(line) for line in open(evidence_path, encoding="utf-8") if line.strip()]
	seen_ids: set[str] = set()
	seen_stable: set[str] = set()
	for row in rows:
		for key in REQUIRED_EVIDENCE_KEYS:
			if key not in row or row[key] in ("", None):
				fail(result, "evidence_required_fields", f"{row.get('evidence_id')}: missing {key}")
		if row["stable_id"] in seen_stable:
			fail(result, "duplicate_stable_id", row["stable_id"])
		seen_stable.add(row["stable_id"])
		if row["evidence_id"] in seen_ids:
			fail(result, "duplicate_evidence_id", row["evidence_id"])
		seen_ids.add(row["evidence_id"])

	if seen_stable == expected:
		ok(result, "coverage_exact", f"{len(seen_stable)} ids")
	else:
		fail(
			result,
			"coverage_exact",
			f"missing={len(expected-seen_stable)} extra={len(seen_stable-expected)}",
		)

	manifest_path = os.path.join(root, "manifest.json")
	if not os.path.isfile(manifest_path):
		fail(result, "manifest_present", "missing manifest.json")
	else:
		ok(result, "manifest_present")
		manifest = json.load(open(manifest_path, encoding="utf-8"))
		if "manifest.json" in {a.get("path") for a in manifest.get("artifacts", [])}:
			fail(result, "manifest_self_digest", "manifest must not list itself")

	if git_commit:
		prefix = "docs/audit/retrospective-2026-12/wp-03/"
		for rel in ["evidence.jsonl", "registers/expected-ids.json"]:
			want = git_blob_sha(git_commit, prefix + rel)
			if want is None:
				fail(result, "git_blob_exists", rel)
			else:
				ok(result, f"git_blob_exists_{rel}", want[:12])

	result["exit_ok"] = len(result["failures"]) == 0
	return result


def main() -> int:
	ap = argparse.ArgumentParser()
	ap.add_argument("--root", default=WP03_ROOT)
	ap.add_argument("--git-commit", default="")
	ap.add_argument("--json-out", default="")
	args = ap.parse_args()
	result = validate(args.root, args.git_commit or None)
	if args.json_out:
		with open(args.json_out, "w", encoding="utf-8") as f:
			json.dump(result, f, indent=2)
			f.write("\n")
	print(json.dumps({"ok": result["exit_ok"], "failures": len(result["failures"])}, indent=2))
	return 0 if result["exit_ok"] else 1


if __name__ == "__main__":
	raise SystemExit(main())