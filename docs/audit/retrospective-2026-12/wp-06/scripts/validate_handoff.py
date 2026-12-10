#!/usr/bin/env python3
"""Fail-closed mechanical validator for REA-WP-06 handoff."""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from git_evidence import blob_exists, committed_blob_sha256, file_lines, verify_anchor  # noqa: E402
from wp06_config import REL_PREFIX, REPO_ROOT, VERDICT_SEMANTICS, WP06_ROOT

REACH_ANCESTOR_TYPES = frozenset(
	{"test-anchor", "static", "ci-wiring", "gate-script", "control-registry"},
)

COMMIT_FIELD_NAMES = frozenset(
	{
		"output_commit_ref",
		"producer_output_commit",
		"receipt_commit",
		"commit_ref",
		"git_commit",
	}
)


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


def skip(res: dict, check: str, reason: str, *, blocks_ok: bool = False) -> None:
	res["checks"].append({"check": check, "ok": None, "skipped": True, "reason": reason})
	res.setdefault("skipped_checks", []).append(check)
	if blocks_ok:
		res.setdefault("blocked_ok", []).append(check)


def list_files(root: str) -> list[str]:
	out = []
	for dirpath, _, names in os.walk(root):
		if "/__pycache__" in dirpath:
			continue
		for name in names:
			rel = os.path.relpath(os.path.join(dirpath, name), root).replace("\\", "/")
			out.append(rel)
	return sorted(out)


def cat_file_e(commit: str, path: str) -> bool:
	if not path or not commit:
		return False
	return (
		subprocess.run(
			["git", "-C", REPO_ROOT, "cat-file", "-e", f"{commit}:{path}"],
			capture_output=True,
		).returncode
		== 0
	)


def _looks_like_commit_ref(val: object) -> bool:
	if not isinstance(val, str):
		return False
	s = val.strip()
	if len(s) == 40 and all(c in "0123456789abcdef" for c in s):
		return True
	return s.endswith("_PENDING")


def _manifest_has_commit_fields(obj: object, prefix: str = "") -> list[str]:
	hits: list[str] = []
	if isinstance(obj, dict):
		for k, v in obj.items():
			path = f"{prefix}.{k}" if prefix else k
			if k in COMMIT_FIELD_NAMES or (
				(k.endswith("_commit") or k.endswith("_commit_ref")) and k != "base_commit"
			):
				hits.append(path)
			elif _looks_like_commit_ref(v) and k not in (
				"baseline_B",
				"baseline_tree",
				"product_origin_sha",
				"audited_product_tip",
				"base_commit",
				"sha256",
			):
				hits.append(f"{path}={v!r}")
			else:
				hits.extend(_manifest_has_commit_fields(v, path))
	elif isinstance(obj, list):
		for i, item in enumerate(obj):
			hits.extend(_manifest_has_commit_fields(item, f"{prefix}[{i}]"))
	return hits


def _invocation_token_in_range(commit: str, path: str, line_range: str, token: str) -> bool:
	if not token:
		return False
	if line_range and verify_anchor(commit, path, line_range, token):
		return True
	for line in file_lines(commit, path):
		if token in line:
			return True
	return False


def validate(
	root: str,
	git_commit: str | None,
	*,
	p1_commit: str | None = None,
	require_handoff: bool = False,
	require_p1_bound: bool = False,
) -> dict:
	res: dict = {"checks": [], "failures": [], "skipped_checks": []}
	if not git_commit:
		fail(res, "git_commit_required", "missing --git-commit")
		res["ok"] = False
		res["failure_count"] = len(res["failures"])
		return res

	reg = json.load(open(os.path.join(root, "registers", "expected-ids.json"), encoding="utf-8"))
	expected = set()
	for fam in reg["families_detail"].values():
		expected.update(fam["ids"])

	evidence = [json.loads(line) for line in open(os.path.join(root, "evidence.jsonl"), encoding="utf-8") if line.strip()]
	got = {e["stable_id"] for e in evidence}
	if got != expected:
		fail(res, "coverage_set_equality", f"expected {len(expected)} got {len(got)}")
	else:
		ok(res, "coverage_set_equality", str(len(expected)))

	ids = [e["evidence_id"] for e in evidence]
	if len(ids) != len(set(ids)):
		fail(res, "evidence_id_unique", "duplicate evidence_id")
	else:
		ok(res, "evidence_id_unique")

	# Shard concatenation order
	concat: list[dict] = []
	for shard_id in sorted(reg["shard_assignments"]):
		sp = os.path.join(root, "shards", shard_id, "shard-evidence.jsonl")
		rows = [json.loads(l) for l in open(sp, encoding="utf-8") if l.strip()]
		concat.extend(sorted(rows, key=lambda r: r["evidence_id"]))
	ids_concat = [e["evidence_id"] for e in concat]
	ids_file = [e["evidence_id"] for e in evidence]
	if ids_concat != ids_file:
		fail(res, "evidence_shard_concat_order", "evidence.jsonl != sorted shard concatenation")
	else:
		ok(res, "evidence_shard_concat_order", str(len(ids_concat)))

	manifest = json.load(open(os.path.join(root, "manifest.json"), encoding="utf-8"))
	bad_commit_fields = _manifest_has_commit_fields(manifest)
	if bad_commit_fields:
		fail(
			res,
			"manifest_no_commit_fields",
			f"forbidden commit fields: {bad_commit_fields[:6]}",
		)
	else:
		ok(res, "manifest_no_commit_fields", "ok")

	listed = {a["path"]: a["sha256"] for a in manifest.get("artifacts", [])}
	on_disk = [f for f in list_files(root) if f not in MANIFEST_EXCLUSIONS and not f.endswith(".pyc")]
	unlisted = [p for p in on_disk if p not in listed]
	if unlisted:
		fail(res, "manifest_tree_complete", f"unlisted count={len(unlisted)}")
	else:
		ok(res, "manifest_tree_complete", f"listed={len(listed)}")

	pyc = [p for p in list_files(root) if p.endswith(".pyc") or "/__pycache__/" in p]
	if pyc:
		fail(res, "no_build_artifacts", f"pyc tracked count={len(pyc)}")
	else:
		ok(res, "no_build_artifacts", "ok")

	for rel, digest in listed.items():
		blob = committed_blob_sha256(git_commit, REL_PREFIX + rel)
		if blob is None:
			fail(res, "manifest_digest_blob", f"missing blob {rel}")
		elif blob != digest:
			fail(res, "manifest_digest_match", rel)

	commit_fail = 0
	for e in evidence:
		commit = e.get("source_commit", "")
		if len(commit) != 40:
			commit_fail += 1
			continue
		if (
			subprocess.run(
				["git", "-C", REPO_ROOT, "cat-file", "-e", f"{commit}^{{commit}}"],
				capture_output=True,
			).returncode
			!= 0
		):
			commit_fail += 1
			continue
		path = e.get("evidence_path") or ""
		if path and not path.startswith("REQ:") and e.get("disposition") != "DELETED":
			if not cat_file_e(commit, path):
				commit_fail += 1
	if commit_fail:
		fail(res, "source_commit_resolves", f"failures={commit_fail}")
	else:
		ok(res, "source_commit_resolves", str(len(evidence)))

	reach_fail = 0
	reach_checked = 0
	for e in evidence:
		if e.get("verification_type") not in REACH_ANCESTOR_TYPES:
			continue
		commit = (e.get("source_commit") or "").strip()
		if len(commit) != 40:
			reach_fail += 1
			continue
		reach_checked += 1
		if (
			subprocess.run(
				["git", "-C", REPO_ROOT, "merge-base", "--is-ancestor", commit, git_commit],
				capture_output=True,
			).returncode
			!= 0
		):
			reach_fail += 1
	if reach_fail:
		fail(res, "source_commit_reachable", f"failures={reach_fail} checked={reach_checked}")
	else:
		ok(res, "source_commit_reachable", f"checked={reach_checked}")

	anchor_checked = anchor_fail = 0
	for e in evidence:
		path = e.get("evidence_path") or ""
		lr = e.get("evidence_line_range") or ""
		quote = e.get("evidence_anchor_quote") or ""
		commit = e.get("source_commit") or ""
		if not path or not lr or not quote:
			continue
		if not cat_file_e(commit, path):
			anchor_fail += 1
			continue
		anchor_checked += 1
		if not verify_anchor(commit, path, lr, quote):
			anchor_fail += 1
	if anchor_fail:
		fail(res, "evidence_anchor_literal", f"failures={anchor_fail} checked={anchor_checked}")
	else:
		ok(res, "evidence_anchor_literal", f"checked={anchor_checked}")

	inv_fail = 0
	inv_checked = 0
	for e in evidence:
		if e.get("verification_type") not in ("test-anchor", "gate-script"):
			continue
		if e.get("disposition") == "DELETED":
			continue
		token = (e.get("invocation_token") or "").strip()
		if not token:
			continue
		inv_path = (e.get("invocation_file") or "").strip()
		inv_lr = (e.get("invocation_line_range") or "").strip()
		inv_commit = (e.get("invocation_source_commit") or e.get("source_commit") or "").strip()
		if not inv_path or len(inv_commit) != 40:
			inv_fail += 1
			continue
		inv_checked += 1
		if not cat_file_e(inv_commit, inv_path):
			inv_fail += 1
			continue
		if not _invocation_token_in_range(inv_commit, inv_path, inv_lr, token):
			inv_fail += 1
	if inv_fail:
		fail(res, "invocation_literal", f"failures={inv_fail} checked={inv_checked}")
	else:
		ok(res, "invocation_literal", f"checked={inv_checked}")

	if p1_commit and len(p1_commit) == 40:
		bound_fail = 0
		for e in evidence:
			commit = (e.get("source_commit") or "").strip()
			if len(commit) != 40:
				bound_fail += 1
				continue
			if commit == p1_commit:
				continue
			if (
				subprocess.run(
					["git", "-C", REPO_ROOT, "merge-base", "--is-ancestor", p1_commit, commit],
					capture_output=True,
				).returncode
				== 0
			):
				bound_fail += 1
		if bound_fail:
			fail(res, "source_commit_bound_p1", f"failures={bound_fail}")
		else:
			ok(res, "source_commit_bound_p1", str(len(evidence)))
	else:
		skip(res, "source_commit_bound_p1", "p1 not supplied", blocks_ok=require_p1_bound)

	pair_fail = 0
	for e in evidence:
		fid = e.get("finding_id") or ""
		ver = e.get("verdict", "")
		if fid and ver != "FINDING":
			pair_fail += 1
		if not fid and ver == "FINDING":
			pair_fail += 1
	if pair_fail:
		fail(res, "verdict_finding_pairing", f"failures={pair_fail}")
	else:
		ok(res, "verdict_finding_pairing", VERDICT_SEMANTICS[:40])

	handoff_path = os.path.join(root, "handoff-commit.json")
	if os.path.isfile(handoff_path):
		h = json.load(open(handoff_path, encoding="utf-8"))
		prod = h.get("producer_output_commit", "")
		ms = h.get("manifest_sha256", "")
		es = h.get("evidence_sha256", "")
		if len(prod) != 40 or not cat_file_e(prod, f"{REL_PREFIX}manifest.json"):
			fail(res, "handoff_digest_binding", "producer_output_commit missing or unresolved")
		elif h.get("output_commit_ref") or h.get("receipt_commit"):
			fail(res, "handoff_digest_binding", "stale handoff commit-ref fields")
		else:
			live_m = committed_blob_sha256(prod, REL_PREFIX + "manifest.json")
			live_e = committed_blob_sha256(prod, REL_PREFIX + "evidence.jsonl")
			if not live_m or live_m != ms:
				fail(res, "handoff_digest_binding", "manifest_sha256 mismatch vs producer commit")
			elif not live_e or live_e != es:
				fail(res, "handoff_digest_binding", "evidence_sha256 mismatch vs producer commit")
			else:
				ok(res, "handoff_digest_binding", prod[:12])
	else:
		if require_handoff:
			fail(res, "handoff_digest_binding", "handoff required but absent at validate root")
		else:
			skip(res, "handoff_digest_binding", "no handoff at validate root")

	res["ok"] = len(res["failures"]) == 0 and not res.get("blocked_ok")
	res["failure_count"] = len(res["failures"])
	res["check_count"] = len(res["checks"])
	return res


def main() -> int:
	ap = argparse.ArgumentParser()
	ap.add_argument("--root", default=WP06_ROOT)
	ap.add_argument("--git-commit", required=True)
	ap.add_argument("--json-out", required=True)
	ap.add_argument("--p1-commit", default="")
	ap.add_argument("--require-handoff", action="store_true")
	ap.add_argument("--require-p1-bound", action="store_true")
	args = ap.parse_args()
	p1 = args.p1_commit.strip() or None
	out = validate(
		args.root,
		args.git_commit,
		p1_commit=p1,
		require_handoff=args.require_handoff,
		require_p1_bound=args.require_p1_bound,
	)
	out["checks"].sort(key=lambda r: (r.get("check") or "", r.get("message") or ""))
	with open(args.json_out, "w", encoding="utf-8") as f:
		json.dump(out, f, indent=2)
		f.write("\n")
	print(
		json.dumps(
			{
				"ok": out["ok"],
				"failures": out["failure_count"],
				"checks": out["check_count"],
			}
		)
	)
	return 0 if out["ok"] else 1


if __name__ == "__main__":
	raise SystemExit(main())