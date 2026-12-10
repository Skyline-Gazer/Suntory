#!/usr/bin/env python3
"""Mechanical validator for REA-WP-05 handoff (R8)."""
from __future__ import annotations

import argparse
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from git_evidence import blob_exists, committed_blob_sha256  # noqa: E402
from wp05_config import REL_PREFIX, WP05_ROOT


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
		res["failure_count"] = len(res["failures"])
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
	listed = {a["path"]: a["sha256"] for a in manifest.get("artifacts", [])}
	on_disk = [f for f in list_files(root) if f not in MANIFEST_EXCLUSIONS]
	unlisted = [p for p in on_disk if p not in listed]
	if unlisted:
		fail(res, "manifest_tree_complete", f"unlisted={unlisted[:8]} count={len(unlisted)}")
	else:
		ok(res, "manifest_tree_complete", f"listed={len(listed)} total={len(on_disk)}")

	missing_on_disk = [p for p in listed if p not in on_disk]
	if missing_on_disk:
		fail(res, "manifest_entry_missing_file", f"missing={missing_on_disk[:8]}")

	for rel, digest in listed.items():
		blob = committed_blob_sha256(git_commit, REL_PREFIX + rel)
		if blob is None:
			fail(res, "manifest_digest_blob", f"missing blob {rel}")
		elif blob != digest:
			fail(res, "manifest_digest_match", rel)

	d_git = committed_blob_sha256(git_commit, REL_PREFIX + "manifest.json")
	if d_git:
		ok(res, "reads_committed_blob", d_git[:16])

	res["ok"] = len(res["failures"]) == 0
	res["failure_count"] = len(res["failures"])
	return res


def main() -> int:
	ap = argparse.ArgumentParser()
	ap.add_argument("--root", default=WP05_ROOT)
	ap.add_argument("--git-commit", required=True)
	ap.add_argument("--json-out", required=True)
	args = ap.parse_args()
	out = validate(args.root, args.git_commit)
	out["checks"].sort(key=lambda r: (r.get("check") or "", r.get("message") or ""))
	with open(args.json_out, "w", encoding="utf-8") as f:
		json.dump(out, f, indent=2)
		f.write("\n")
	print(json.dumps({"ok": out["ok"], "failures": out["failure_count"], "checks": len(out["checks"])}))
	return 0 if out["ok"] else 1


if __name__ == "__main__":
	raise SystemExit(main())