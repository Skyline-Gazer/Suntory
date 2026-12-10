#!/usr/bin/env python3
"""Mechanical validator for REA-WP-05 handoff (R8)."""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from git_evidence import blob_sha256  # noqa: E402
from wp05_config import REPO_ROOT, REL_PREFIX, WP05_ROOT


MANIFEST_EXCLUSIONS = {
	"manifest.json",
	"handoff-commit.json",
	"qa-receipt.json",
	"validation.json",
	"validation/controls-results.json",
}


def fail(res: dict, check: str, msg: str) -> None:
	res["failures"].append({"check": check, "message": msg})
	res["checks"].append({"check": check, "ok": False, "message": msg})


def ok(res: dict, check: str, msg: str = "") -> None:
	res["checks"].append({"check": check, "ok": True, "message": msg})


def list_files(root: str) -> list[str]:
	out = []
	for dirpath, _, names in os.walk(root):
		if "/__pycache__" in dirpath:
			continue
		for name in names:
			if name.endswith(".pyc"):
				continue
			rel = os.path.relpath(os.path.join(dirpath, name), root).replace("\\", "/")
			out.append(rel)
	return sorted(out)


def validate(root: str, git_commit: str | None) -> dict:
	res: dict = {"checks": [], "failures": []}
	if not git_commit:
		fail(res, "git_commit_required", "missing --git-commit")
		res["ok"] = False
		return res

	reg = json.load(open(os.path.join(root, "registers", "expected-ids.json"), encoding="utf-8"))
	expected = set()
	for fam in reg["families_detail"].values():
		expected.update(fam["ids"])

	ev_path = os.path.join(root, "evidence.jsonl")
	if not os.path.isfile(ev_path):
		fail(res, "evidence_jsonl_present", "missing evidence.jsonl")
		res["ok"] = False
		res["failure_count"] = len(res["failures"])
		return res
	evidence = [json.loads(line) for line in open(ev_path, encoding="utf-8") if line.strip()]
	got = {e["stable_id"] for e in evidence}
	if got != expected:
		fail(res, "coverage_set_equality", f"expected {len(expected)} got {len(got)} symmetric_diff={len(expected ^ got)}")
	else:
		ok(res, "coverage_set_equality", str(len(expected)))

	ids = [e["evidence_id"] for e in evidence]
	if len(ids) != len(set(ids)):
		fail(res, "evidence_id_unique", "duplicate evidence_id")
	else:
		ok(res, "evidence_id_unique")

	manifest = json.load(open(os.path.join(root, "manifest.json"), encoding="utf-8"))
	on_disk = set(list_files(root))
	manifest_paths = {a["path"] for a in manifest.get("artifacts", [])}
	excluded = set(MANIFEST_EXCLUSIONS)
	unlisted = on_disk - manifest_paths - excluded
	if unlisted:
		fail(res, "manifest_tree_parity", f"unlisted: {sorted(unlisted)[:5]}")
	else:
		ok(res, "manifest_tree_parity")

	for art in manifest.get("artifacts", []):
		tree_path = REL_PREFIX + art["path"]
		digest = blob_sha256(git_commit, tree_path)
		if digest and digest != art["sha256"]:
			fail(res, "artifact_digest", art["path"])
	if not any(f["check"] == "artifact_digest" for f in res["failures"]):
		ok(res, "artifact_digest", "spot-check via committed blobs at P")

	d_git = blob_sha256(git_commit, REL_PREFIX + "manifest.json")
	if d_git:
		ok(res, "reads_committed_blob", d_git[:16])

	res["ok"] = len(res["failures"]) == 0
	res["failure_count"] = len(res["failures"])
	return res


def main() -> int:
	ap = argparse.ArgumentParser()
	ap.add_argument("--root", default=WP05_ROOT)
	ap.add_argument("--git-commit", required=True)
	ap.add_argument("--json-out")
	args = ap.parse_args()
	out = validate(args.root, args.git_commit)
	if args.json_out:
		json.dump(out, open(args.json_out, "w"), indent=2)
	print("ok" if out["ok"] else f"fail {out['failure_count']}")
	return 0 if out["ok"] else 1


if __name__ == "__main__":
	raise SystemExit(main())