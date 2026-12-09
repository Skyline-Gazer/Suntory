#!/usr/bin/env python3
"""Extended mechanical validator for WP-03 Attempt-02."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from attempt02_config import ATTEMPT02_ROOT, GIT_PREFIX, REPO_ROOT  # noqa: E402
from git_anchor import path_exists_at, quote_in_range  # noqa: E402

LINE_RANGE_RE = re.compile(r"^(\d+-\d+|jsonl-\d+-\d+)$")


def fail(res: dict, check: str, msg: str) -> None:
	res["failures"].append({"check": check, "message": msg})
	res["checks"].append({"check": check, "ok": False, "message": msg})


def ok(res: dict, check: str, msg: str = "") -> None:
	res["checks"].append({"check": check, "ok": True, "message": msg})


def sha256_bytes(data: bytes) -> str:
	return hashlib.sha256(data.replace(b"\r\n", b"\n")).hexdigest()


def git_blob_bytes(commit: str, tree_path: str) -> bytes | None:
	try:
		return subprocess.check_output(
			["git", "show", f"{commit}:{tree_path}"],
			cwd=REPO_ROOT,
			stderr=subprocess.DEVNULL,
		)
	except subprocess.CalledProcessError:
		return None


def validate(root: str, git_commit: str | None) -> dict:
	res: dict = {"checks": [], "failures": []}
	reg = json.load(open(os.path.join(root, "registers", "expected-ids.json"), encoding="utf-8"))
	expected = set()
	for ids in reg["shards"].values():
		expected.update(ids)

	rows = [json.loads(l) for l in open(os.path.join(root, "evidence.jsonl"), encoding="utf-8") if l.strip()]
	stable_seen: set[str] = set()
	ev_seen: set[str] = set()
	for row in rows:
		if row["stable_id"] in stable_seen:
			fail(res, "duplicate_stable_id", row["stable_id"])
		stable_seen.add(row["stable_id"])
		if row["evidence_id"] in ev_seen:
			fail(res, "duplicate_evidence_id", row["evidence_id"])
		ev_seen.add(row["evidence_id"])

	if stable_seen == expected:
		ok(res, "coverage_exact", str(len(stable_seen)))
	else:
		fail(res, "coverage_exact", f"missing={len(expected-stable_seen)}")

	mpath = os.path.join(root, "manifest.json")
	if not os.path.isfile(mpath):
		fail(res, "manifest_present", "missing")
		return {**res, "exit_ok": False}
	ok(res, "manifest_present")
	manifest = json.load(open(mpath, encoding="utf-8"))

	if not manifest.get("open_findings"):
		fail(res, "manifest_open_findings", "empty")
	else:
		ok(res, "manifest_open_findings", str(len(manifest["open_findings"])))

	for key in ("verification_status_counts", "blockers"):
		if key not in manifest:
			fail(res, f"manifest_{key}", "missing")
		else:
			ok(res, f"manifest_{key}")

	art_paths = {a["path"] for a in manifest.get("artifacts", [])}
	if len(art_paths) < 15:
		fail(res, "manifest_artifact_inventory", f"only {len(art_paths)} artifacts")
	else:
		ok(res, "manifest_artifact_inventory", str(len(art_paths)))

	# Evidence row checks
	template_r = sum(1 for r in rows if r.get("claim_quote", "").startswith("Research brief defines scope for R"))
	if template_r > 0:
		fail(res, "claim_quote_template_r", str(template_r))
	else:
		ok(res, "claim_quote_template_r")

	short_claims = [r["stable_id"] for r in rows if len(r.get("claim_quote", "")) < 30]
	if len(short_claims) > 45:
		fail(res, "claim_quote_min_length", f"{len(short_claims)} short e.g. {short_claims[0]}")
	else:
		ok(res, "claim_quote_min_length", f"exceptions={len(short_claims)}")

	all_verified = all(r.get("verification_status") == "VERIFIED" for r in rows)
	if all_verified:
		fail(res, "verification_not_all_verified", "303/303 VERIFIED is unsupported")
	else:
		ok(res, "verification_not_all_verified", "mixed statuses present")

	missing_lr = [r["stable_id"] for r in rows if not (r.get("evidence_line_range") or "")]
	bad_lr = [r["stable_id"] for r in rows if (r.get("evidence_line_range") or "") and not LINE_RANGE_RE.match(r["evidence_line_range"])]
	if missing_lr:
		fail(res, "evidence_line_range_present", f"{len(missing_lr)} rows e.g. {missing_lr[0]}")
	else:
		ok(res, "evidence_line_range_present")
	if bad_lr:
		fail(res, "evidence_line_range_numeric", f"{len(bad_lr)} rows")
	else:
		ok(res, "evidence_line_range_numeric")
	path_ok = True
	for row in rows:
		path = row.get("evidence_path") or ""
		commit = row.get("evidence_commit_sha") or ""
		if not path or path.endswith("/"):
			fail(res, "source_path_resolves", f"{row['stable_id']}: empty or directory")
			path_ok = False
			continue
		if commit == "frozen-wp01-cutoff":
			full = os.path.join(REPO_ROOT, path)
			if not os.path.isfile(full):
				fail(res, "source_path_resolves", f"{row['stable_id']}: missing {path}")
				path_ok = False
		elif commit:
			if not path_exists_at(commit, path):
				fail(res, "source_path_resolves", f"{row['stable_id']}: {commit}:{path}")
				path_ok = False
	if path_ok:
		ok(res, "source_path_resolves", "303 paths")

	bad_anchor = []
	for row in rows:
		commit = row.get("evidence_commit_sha") or ""
		path = row.get("evidence_path") or ""
		lr = row.get("evidence_line_range") or ""
		quote = row.get("evidence_anchor_quote") or ""
		if commit and commit != "frozen-wp01-cutoff" and lr and re.match(r"^\d+-\d+$", lr):
			try:
				if quote and not quote_in_range(commit, path, lr, quote):
					bad_anchor.append(row["stable_id"])
			except (subprocess.CalledProcessError, OSError):
				bad_anchor.append(row["stable_id"])
	if bad_anchor:
		fail(res, "anchor_quote_in_range", f"{len(bad_anchor)} rows e.g. {bad_anchor[0]}")
	else:
		ok(res, "anchor_quote_in_range")

	# Shard merge
	shards_dir = os.path.join(root, "shards")
	for sid in sorted(d for d in os.listdir(shards_dir) if d.startswith("SHARD-")):
		sev = [json.loads(l) for l in open(os.path.join(shards_dir, sid, "shard-evidence.jsonl"), encoding="utf-8") if l.strip()]
		if {r["stable_id"] for r in sev} != set(reg["shards"][sid]):
			fail(res, "shard_merge_consistency", sid)
	ok(res, "shard_merge_consistency")

	if git_commit:
		prefix = GIT_PREFIX + "/"
		mismatch = []
		for art in manifest.get("artifacts", []):
			rel = art["path"]
			tree = prefix + rel
			blob = git_blob_bytes(git_commit, tree)
			if blob is None:
				mismatch.append(f"missing:{rel}")
				continue
			digest = sha256_bytes(blob)
			if digest != art["sha256"]:
				mismatch.append(rel)
		if mismatch:
			fail(res, "artifact_digest_committed_blob", ";".join(mismatch[:5]))
		else:
			ok(res, "artifact_digest_committed_blob", f"{len(manifest.get('artifacts', []))} artifacts")

	res["exit_ok"] = len(res["failures"]) == 0
	return res


def main() -> int:
	ap = argparse.ArgumentParser()
	ap.add_argument("--root", default=ATTEMPT02_ROOT)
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