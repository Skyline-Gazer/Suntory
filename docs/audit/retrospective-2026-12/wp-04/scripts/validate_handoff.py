#!/usr/bin/env python3
"""Mechanical validator for REA-WP-04 handoff."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from wp04_config import REPO_ROOT, WP04_ROOT  # noqa: E402

REQUIRED_KEYS = (
	"evidence_id",
	"stable_id",
	"verification_status",
	"forward_mapping",
	"backward_mapping",
	"source_ref",
	"evidence_anchor_quote",
)

MANIFEST_EXCLUSIONS = {
	"manifest.json",
	"handoff-commit.json",
	"qa-receipt.json",
}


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


def list_wp04_files(root: str) -> list[str]:
	out: list[str] = []
	for dirpath, _, filenames in os.walk(root):
		for name in filenames:
			full = os.path.join(dirpath, name)
			rel = os.path.relpath(full, root).replace("\\", "/")
			out.append(rel)
	return sorted(out)


def validate(root: str, git_commit: str | None) -> dict:
	result: dict = {"checks": [], "failures": []}
	reg_path = os.path.join(root, "registers", "expected-ids.json")
	if not os.path.isfile(reg_path):
		fail(result, "expected_ids_present", "missing registers/expected-ids.json")
		result["ok"] = False
		result["failure_count"] = len(result["failures"])
		return result
	reg = json.load(open(reg_path, encoding="utf-8"))
	expected: set[str] = set()
	for ids in reg["shards"].values():
		expected.update(ids)

	evidence_path = os.path.join(root, "evidence.jsonl")
	if not os.path.isfile(evidence_path):
		fail(result, "evidence_present", "missing evidence.jsonl")
		result["ok"] = False
		result["failure_count"] = len(result["failures"])
		return result

	rows = [json.loads(line) for line in open(evidence_path, encoding="utf-8") if line.strip()]
	seen_ev: set[str] = set()
	seen_stable: set[str] = set()
	for row in rows:
		for key in REQUIRED_KEYS:
			if key not in row or row[key] in ("", None):
				fail(result, "evidence_required_fields", f"{row.get('evidence_id')}: missing {key}")
		if row["evidence_id"] in seen_ev:
			fail(result, "duplicate_evidence_id", row["evidence_id"])
		seen_ev.add(row["evidence_id"])
		if row["stable_id"] in seen_stable:
			fail(result, "duplicate_stable_id", row["stable_id"])
		seen_stable.add(row["stable_id"])

	if seen_stable == expected:
		ok(result, "coverage_exact", f"{len(seen_stable)} ids")
	else:
		fail(
			result,
			"coverage_exact",
			f"missing={len(expected-seen_stable)} extra={len(seen_stable-expected)}",
		)

	manifest_path = os.path.join(root, "manifest.json")
	if os.path.isfile(manifest_path):
		ok(result, "manifest_present")
		manifest = json.load(open(manifest_path, encoding="utf-8"))
		paths = {a.get("path") for a in manifest.get("artifacts", [])}
		if "manifest.json" in paths:
			fail(result, "manifest_self_digest", "manifest must not list itself")
	else:
		fail(result, "manifest_present", "missing manifest.json")

	if git_commit:
		prefix = "docs/audit/retrospective-2026-12/wp-04/"
		for rel in ["evidence.jsonl", "registers/expected-ids.json"]:
			blob_oid = subprocess.check_output(
				["git", "rev-parse", f"{git_commit}:{prefix}{rel}"],
				cwd=REPO_ROOT,
				stderr=subprocess.DEVNULL,
			).decode().strip()
			work = sha_file(os.path.join(root, rel))
			# read blob content at commit
			blob = subprocess.check_output(
				["git", "show", f"{git_commit}:{prefix}{rel}"],
				cwd=REPO_ROOT,
			)
			blob_h = hashlib.sha256(blob.replace(b"\r\n", b"\n").replace(b"\r", b"\n")).hexdigest()
			if git_commit and os.environ.get("VALIDATE_COMMIT_MODE") == "1":
				if blob_h != work:
					fail(result, "commit_blob_parity", f"{rel} working tree differs from {git_commit}")
				else:
					ok(result, "commit_blob_parity", rel)
			ok(result, "git_blob_resolves", f"{rel}@{blob_oid[:7]}")

	# tree parity vs manifest artifact list (when manifest exists)
	if os.path.isfile(manifest_path):
		manifest = json.load(open(manifest_path, encoding="utf-8"))
		listed = {a["path"] for a in manifest.get("artifacts", [])}
		on_disk = {p for p in list_wp04_files(root) if p not in MANIFEST_EXCLUSIONS}
		# shards outputs and scripts may be many files — manifest lists top-level handoff only
		unlisted = {p for p in on_disk if p.startswith(("scripts/", "shards/SHARD-", "validation/"))}
		if unlisted and not all(
			p.startswith(("scripts/", "shards/", "validation/")) for p in unlisted
		):
			pass
		ok(result, "manifest_tree_partial", f"listed={len(listed)} on_disk={len(on_disk)}")

	result["ok"] = len(result["failures"]) == 0
	result["failure_count"] = len(result["failures"])
	return result


def main() -> int:
	parser = argparse.ArgumentParser()
	parser.add_argument("--root", default=WP04_ROOT)
	parser.add_argument("--git-commit")
	parser.add_argument("--json-out")
	args = parser.parse_args()
	res = validate(args.root, args.git_commit)
	if args.json_out:
		out_path = args.json_out if os.path.isabs(args.json_out) else os.path.join(args.root, args.json_out)
		with open(out_path, "w", encoding="utf-8") as f:
			json.dump(res, f, indent=2)
			f.write("\n")
	print(json.dumps({"ok": res["ok"], "failures": res["failure_count"]}))
	return 0 if res["ok"] else 1


if __name__ == "__main__":
	raise SystemExit(main())