#!/usr/bin/env python3
"""Mechanical validator for REA-WP-04 handoff (R8)."""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from git_evidence import (  # noqa: E402
	blob_exists,
	blob_sha256,
	blob_source_ref,
	load_json_at,
	parse_line_range,
	verify_anchor,
)
from wp04_config import (  # noqa: E402
	DAG_PATH,
	L5_CF_FIELD_ANCHOR_LABELS,
	R2_CF_FIELD_ANCHOR_LABELS,
	REPO_ROOT,
	ROUND2_CLOSEOUT_SHA,
	WP04_ROOT,
)

REL_PREFIX = "docs/audit/retrospective-2026-12/wp-04/"
MANIFEST_EXCLUSIONS = {
	"manifest.json",
	"handoff-commit.json",
	"qa-receipt.json",
	"qa-receipt-v2.json",
	"validation.json",
}


def fail(result: dict, check: str, msg: str) -> None:
	result["failures"].append({"check": check, "message": msg})
	result["checks"].append({"check": check, "ok": False, "message": msg})


def ok(result: dict, check: str, msg: str = "") -> None:
	result["checks"].append({"check": check, "ok": True, "message": msg})


def list_files(root: str) -> list[str]:
	out: list[str] = []
	for dirpath, _, names in os.walk(root):
		if "/__pycache__" in dirpath.replace("\\", "/"):
			continue
		for name in names:
			if name.endswith(".pyc"):
				continue
			rel = os.path.relpath(os.path.join(dirpath, name), root).replace("\\", "/")
			out.append(rel)
	return sorted(out)


def validate(root: str, git_commit: str | None) -> dict:
	result: dict = {"checks": [], "failures": []}

	if not git_commit:
		fail(result, "git_commit_required", "pass --git-commit producer SHA for digest/anchor checks")
		result["ok"] = False
		result["failure_count"] = len(result["failures"])
		return result

	reg = json.load(open(os.path.join(root, "registers", "expected-ids.json"), encoding="utf-8"))
	dag = load_json_at(ROUND2_CLOSEOUT_SHA, DAG_PATH)
	expected_wps = {w["id"] for w in dag["work_packages"]}
	expected_gates = {g["id"] for g in dag["external_gates"]}
	expected_edges = len(dag["edges"])

	if len(expected_wps) != 36:
		fail(result, "denom_round2_wp", f"parsed {len(expected_wps)}")
	else:
		ok(result, "denom_round2_wp", "36")
	if len(expected_gates) != 9:
		fail(result, "denom_external_gate", f"parsed {len(expected_gates)}")
	else:
		ok(result, "denom_external_gate", "9")
	if expected_edges != 106:
		fail(result, "denom_dag_edge", f"parsed {expected_edges}")
	else:
		ok(result, "denom_dag_edge", "106")

	evidence_path = os.path.join(root, "evidence.jsonl")
	rows = [json.loads(ln) for ln in open(evidence_path, encoding="utf-8") if ln.strip()]
	seen_ev: set[str] = set()
	seen_stable: set[str] = set()
	shard_unverified: set[str] = set()
	for sm_path in [
		os.path.join(root, "shards", d, "shard-manifest.json")
		for d in os.listdir(os.path.join(root, "shards"))
		if d.startswith("SHARD-")
	]:
		if os.path.isfile(sm_path):
			sm = json.load(open(sm_path, encoding="utf-8"))
			shard_unverified.update(sm.get("exceptions", []))

	for row in rows:
		if row["evidence_id"] in seen_ev:
			fail(result, "duplicate_evidence_id", row["evidence_id"])
		seen_ev.add(row["evidence_id"])
		if row["stable_id"] in seen_stable:
			fail(result, "duplicate_stable_id", row["stable_id"])
		seen_stable.add(row["stable_id"])

		commit = row["source_commit"]
		path = row.get("evidence_path") or ""
		rng = row.get("evidence_line_range") or ""
		quote = row.get("evidence_anchor_quote") or ""
		ref = row.get("source_ref") or ""

		if path:
			if not blob_exists(commit, path):
				fail(result, "anchor_path_exists", f"{row['stable_id']}: {commit}:{path}")
			elif row["verification_status"] == "VERIFIED":
				if not parse_line_range(rng):
					fail(result, "anchor_numeric_range", row["stable_id"])
				elif not verify_anchor(commit, path, rng, quote):
					fail(result, "anchor_in_range", row["stable_id"])
				if "github.com/Skyline-Gazer/Suntory/issues/115" in ref:
					ok(result, "source_ref_issue_comment", row["stable_id"])
				elif not ref.startswith("https://github.com/Skyline-Gazer/Suntory/blob/"):
					fail(result, "source_ref_blob_url", row["stable_id"])
				elif commit not in ref:
					fail(result, "source_ref_commit_match", row["stable_id"])
				elif path not in ref:
					fail(result, "source_ref_path_match", row["stable_id"])
		else:
			if row["verification_status"] == "VERIFIED" and "issues/115" not in ref:
				fail(result, "issue_source_ref", row["stable_id"])

		if row["verification_status"] == "VERIFIED" and not quote:
			fail(result, "verified_requires_quote", row["stable_id"])

		if row["verification_status"] == "VERIFIED" and quote and "-WP-CF:" in row["stable_id"]:
			parts = row["stable_id"].split(":")
			if len(parts) >= 3:
				family = parts[0]
				field = parts[2]
				label_map = (
					L5_CF_FIELD_ANCHOR_LABELS
					if family == "L5-WP-CF"
					else R2_CF_FIELD_ANCHOR_LABELS
					if family == "R2-WP-CF"
					else None
				)
				if label_map:
					needles = label_map.get(field)
					if needles and not any(n in quote for n in needles):
						fail(
							result,
							"cf_field_label_match",
							f"{row['stable_id']}: quote lacks field label {needles!r}",
						)
					elif needles:
						ok(result, "cf_field_label_match", row["stable_id"])

	merged_unverified = {r["stable_id"] for r in rows if r["verification_status"] == "UNVERIFIED"}
	for sid in shard_unverified:
		if sid not in merged_unverified:
			fail(result, "preserve_shard_unverified", f"dropped {sid}")

	manifest_path = os.path.join(root, "manifest.json")
	if not os.path.isfile(manifest_path):
		fail(result, "manifest_present", "missing")
	else:
		ok(result, "manifest_present")
		manifest = json.load(open(manifest_path, encoding="utf-8"))
		listed = {a["path"]: a["sha256"] for a in manifest.get("artifacts", [])}
		on_disk = [f for f in list_files(root) if f not in MANIFEST_EXCLUSIONS]
		unlisted = []
		for rel_path in on_disk:
			if rel_path in listed:
				continue
			# Ignore handoff on disk when validating an ancestor without handoff in that commit (RED capture).
			if (
				rel_path == "handoff-commit.json"
				and not blob_exists(git_commit, f"{REL_PREFIX}{rel_path}")
			):
				continue
			unlisted.append(rel_path)
		if unlisted:
			fail(result, "manifest_tree_complete", f"unlisted={unlisted[:8]} count={len(unlisted)}")
		else:
			ok(result, "manifest_tree_complete", f"listed={len(listed)} total={len(on_disk)}")
		for rel, digest in listed.items():
			blob = blob_sha256(git_commit, REL_PREFIX + rel)
			if not blob:
				fail(result, "manifest_digest_blob", f"missing blob {rel}")
			elif blob != digest:
				fail(result, "manifest_digest_match", f"{rel} manifest={digest[:12]} blob={blob[:12]}")
		exc = manifest.get("artifact_self_exclusion") or {}
		for name in MANIFEST_EXCLUSIONS:
			if name not in exc:
				fail(result, "manifest_exclusion_documented", name)
			else:
				ok(result, f"manifest_exclusion_{name}", exc[name][:40])

	handoff_rel = f"{REL_PREFIX}handoff-commit.json"
	handoff_path = os.path.join(root, "handoff-commit.json")
	head_commit = (
		subprocess.check_output(["git", "-C", REPO_ROOT, "rev-parse", "HEAD"], stderr=subprocess.DEVNULL)
		.decode()
		.strip()
	)
	handoff_in_commit = blob_exists(git_commit, handoff_rel)
	if os.path.isfile(handoff_path) and (handoff_in_commit or git_commit == head_commit):
		h = json.load(open(handoff_path, encoding="utf-8"))
		producer_named = (h.get("producer_output_commit") or "").strip()
		if not re.match(r"^[0-9a-f]{40}$", producer_named):
			fail(result, "handoff_producer_match", f"invalid producer_output_commit: {producer_named!r}")
		else:
			try:
				subprocess.check_call(
					["git", "-C", REPO_ROOT, "merge-base", "--is-ancestor", producer_named, git_commit],
					stderr=subprocess.DEVNULL,
					stdout=subprocess.DEVNULL,
				)
			except subprocess.CalledProcessError:
				fail(result, "handoff_producer_match", f"producer {producer_named} not ancestor of {git_commit}")
			else:
				diff_names = (
					subprocess.check_output(
						["git", "-C", REPO_ROOT, "diff", "--name-only", f"{producer_named}..{git_commit}"],
						stderr=subprocess.DEVNULL,
					)
					.decode()
					.strip()
					.splitlines()
				)
				expected_diff = {f"{REL_PREFIX}handoff-commit.json"}
				if set(diff_names) != expected_diff:
					fail(
						result,
						"handoff_producer_match",
						f"diff {producer_named}..{git_commit}={diff_names!r} expected {sorted(expected_diff)}",
					)
				else:
					manifest_blob = blob_sha256(git_commit, f"{REL_PREFIX}manifest.json")
					evidence_blob = blob_sha256(git_commit, f"{REL_PREFIX}evidence.jsonl")
					manifest_handoff = h.get("manifest_sha256") or ""
					evidence_handoff = h.get("evidence_jsonl_sha256") or ""
					if not manifest_blob or manifest_handoff != manifest_blob:
						fail(
							result,
							"handoff_producer_match",
							f"manifest_sha256 mismatch handoff={manifest_handoff[:12]} blob={manifest_blob[:12] if manifest_blob else None}",
						)
					elif not evidence_blob or evidence_handoff != evidence_blob:
						fail(
							result,
							"handoff_producer_match",
							f"evidence_jsonl_sha256 mismatch handoff={evidence_handoff[:12]} blob={evidence_blob[:12] if evidence_blob else None}",
						)
					else:
						ok(result, "handoff_producer_match", producer_named)

	result["ok"] = len(result["failures"]) == 0
	result["failure_count"] = len(result["failures"])
	result["summary"] = {
		"verified": sum(1 for r in rows if r["verification_status"] == "VERIFIED"),
		"unverified": sum(1 for r in rows if r["verification_status"] == "UNVERIFIED"),
		"rows": len(rows),
	}
	return result


def main() -> int:
	parser = argparse.ArgumentParser()
	parser.add_argument("--root", default=WP04_ROOT)
	parser.add_argument("--git-commit", required=True)
	parser.add_argument("--json-out", required=True, help="Write full validation JSON here (never defaults into the tree)")
	args = parser.parse_args()
	res = validate(args.root, args.git_commit)
	res["checks"].sort(key=lambda r: (r.get("check") or "", r.get("message") or ""))
	out_path = args.json_out
	with open(out_path, "w", encoding="utf-8") as f:
		json.dump(res, f, indent=2)
		f.write("\n")
	print(json.dumps({"ok": res["ok"], "failures": res["failure_count"], "checks": len(res["checks"])}))
	return 0 if res["ok"] else 1


if __name__ == "__main__":
	raise SystemExit(main())