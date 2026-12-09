#!/usr/bin/env python3
"""Negative controls for validate_handoff checks (Attempt-02)."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile
from collections.abc import Callable

sys.path.insert(0, os.path.dirname(__file__))
from attempt02_config import ATTEMPT02_ROOT, REPO_ROOT  # noqa: E402
from validate_handoff import validate  # noqa: E402


def run_one(
	name: str,
	mutate,
	expect_check: str,
	git_commit: str | None = None,
	stable_detail: str | Callable[[], str] | None = None,
) -> dict:
	tmp = tempfile.mkdtemp(prefix="wp03-nc-")
	root = os.path.join(tmp, "attempt-02")
	shutil.copytree(ATTEMPT02_ROOT, root)
	mutate(root)
	os.environ["WP03_IN_NEGATIVE_CONTROL"] = "1"
	try:
		res = validate(root, git_commit)
	finally:
		os.environ.pop("WP03_IN_NEGATIVE_CONTROL", None)
		os.environ.pop("WP03_NC_FROZEN_WP01_MUTATED", None)
	fired = [f for f in res["failures"] if f["check"] == expect_check]
	if fired and stable_detail is not None:
		detail = stable_detail() if callable(stable_detail) else stable_detail
	elif fired:
		detail = fired[0]["message"]
	else:
		detail = [f["message"] for f in res["failures"][:3]]
	return {
		"control": name,
		"expect_check": expect_check,
		"fired": bool(fired),
		"detail": detail,
	}


def producer_commit_for_controls() -> str:
	"""Attempt-02 producer commit whose blobs back digest checks (HEAD when atop prior handoff pair)."""
	prefix = "docs/audit/retrospective-2026-12/wp-03/attempt-02"
	head = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=REPO_ROOT, text=True).strip()
	subject = subprocess.check_output(
		["git", "log", "-1", "--format=%s", head],
		cwd=REPO_ROOT,
		text=True,
	)
	if "handoff-commit" in subject:
		return subprocess.check_output(["git", "rev-parse", f"{head}^"], cwd=REPO_ROOT, text=True).strip()
	if "qa-receipt" in subject or "QA receipt" in subject:
		parent = subprocess.check_output(["git", "rev-parse", f"{head}^"], cwd=REPO_ROOT, text=True).strip()
		parent_subject = subprocess.check_output(
			["git", "log", "-1", "--format=%s", parent],
			cwd=REPO_ROOT,
			text=True,
		)
		if "handoff-commit" in parent_subject:
			return subprocess.check_output(["git", "rev-parse", f"{parent}^"], cwd=REPO_ROOT, text=True).strip()
		return parent

	handoff_tip = subprocess.check_output(
		["git", "log", "-1", "--format=%H", "--", f"{prefix}/handoff-commit.json"],
		cwd=REPO_ROOT,
		text=True,
	).strip()
	if handoff_tip:
		prior_producer = subprocess.check_output(
			["git", "rev-parse", f"{handoff_tip}^"],
			cwd=REPO_ROOT,
			text=True,
		).strip()
		if (
			subprocess.run(
				["git", "merge-base", "--is-ancestor", prior_producer, head],
				cwd=REPO_ROOT,
			).returncode == 0
			and head != handoff_tip
		):
			touches = subprocess.check_output(
				["git", "diff-tree", "--no-commit-id", "--name-only", "-r", head],
				cwd=REPO_ROOT,
				text=True,
			)
			meaningful = [
				line
				for line in touches.splitlines()
				if line.startswith(prefix) and not line.endswith("qa-receipt.json")
			]
			if meaningful:
				return head
		return prior_producer
	return head


def main() -> int:
	producer = producer_commit_for_controls()
	results: list[dict] = []

	def drop_row(rroot: str) -> None:
		lines = open(os.path.join(rroot, "evidence.jsonl"), encoding="utf-8").readlines()
		with open(os.path.join(rroot, "evidence.jsonl"), "w", encoding="utf-8") as f:
			f.writelines(lines[1:])

	results.append(run_one("nc_coverage_exact_drop_row", drop_row, "coverage_exact"))

	def dup_sid(rroot: str) -> None:
		lines = open(os.path.join(rroot, "evidence.jsonl"), encoding="utf-8").readlines()
		with open(os.path.join(rroot, "evidence.jsonl"), "w", encoding="utf-8") as f:
			f.writelines(lines)
			f.write(lines[0])

	results.append(run_one("nc_duplicate_stable_id", dup_sid, "duplicate_stable_id"))

	def dup_eid(rroot: str) -> None:
		rows = [json.loads(l) for l in open(os.path.join(rroot, "evidence.jsonl"), encoding="utf-8") if l.strip()]
		rows[1]["evidence_id"] = rows[0]["evidence_id"]
		with open(os.path.join(rroot, "evidence.jsonl"), "w", encoding="utf-8") as f:
			for row in rows:
				f.write(json.dumps(row) + "\n")

	results.append(run_one("nc_duplicate_evidence_id", dup_eid, "duplicate_evidence_id"))

	def rm_manifest(rroot: str) -> None:
		os.remove(os.path.join(rroot, "manifest.json"))

	results.append(run_one("nc_manifest_present", rm_manifest, "manifest_present"))

	def clear_findings(rroot: str) -> None:
		m = json.load(open(os.path.join(rroot, "manifest.json"), encoding="utf-8"))
		m["open_findings"] = []
		json.dump(m, open(os.path.join(rroot, "manifest.json"), "w"), indent=2)
		open(os.path.join(rroot, "manifest.json"), "a").write("\n")

	results.append(run_one("nc_manifest_open_findings", clear_findings, "manifest_open_findings"))

	def rm_vcounts(rroot: str) -> None:
		m = json.load(open(os.path.join(rroot, "manifest.json"), encoding="utf-8"))
		del m["verification_status_counts"]
		json.dump(m, open(os.path.join(rroot, "manifest.json"), "w"), indent=2)
		open(os.path.join(rroot, "manifest.json"), "a").write("\n")

	results.append(
		run_one("nc_manifest_verification_status_counts", rm_vcounts, "manifest_verification_status_counts"),
	)

	def rm_blockers(rroot: str) -> None:
		m = json.load(open(os.path.join(rroot, "manifest.json"), encoding="utf-8"))
		del m["blockers"]
		json.dump(m, open(os.path.join(rroot, "manifest.json"), "w"), indent=2)
		open(os.path.join(rroot, "manifest.json"), "a").write("\n")

	results.append(run_one("nc_manifest_blockers", rm_blockers, "manifest_blockers"))

	def shrink_inventory(rroot: str) -> None:
		m = json.load(open(os.path.join(rroot, "manifest.json"), encoding="utf-8"))
		m["artifacts"] = m["artifacts"][:5]
		json.dump(m, open(os.path.join(rroot, "manifest.json"), "w"), indent=2)
		open(os.path.join(rroot, "manifest.json"), "a").write("\n")

	results.append(run_one("nc_manifest_artifact_inventory", shrink_inventory, "manifest_artifact_inventory"))

	def add_unlisted_file(rroot: str) -> None:
		open(os.path.join(rroot, "validation", "nc-unlisted-artifact.txt"), "w", encoding="utf-8").write(
			"negative-control unlisted artifact\n",
		)

	results.append(
		run_one(
			"nc_manifest_unlisted_handoff_file",
			add_unlisted_file,
			"manifest_artifact_inventory",
			stable_detail="unlisted=validation/nc-unlisted-artifact.txt",
		),
	)

	def template_claim(rroot: str) -> None:
		rows = [json.loads(l) for l in open(os.path.join(rroot, "evidence.jsonl"), encoding="utf-8") if l.strip()]
		rows[0]["claim_quote"] = "Research brief defines scope for R1-X"
		with open(os.path.join(rroot, "evidence.jsonl"), "w", encoding="utf-8") as f:
			for row in rows:
				f.write(json.dumps(row) + "\n")

	results.append(run_one("nc_claim_quote_template_r", template_claim, "claim_quote_template_r"))

	def many_short_claims(rroot: str) -> None:
		rows = [json.loads(l) for l in open(os.path.join(rroot, "evidence.jsonl"), encoding="utf-8") if l.strip()]
		for i in range(50):
			rows[i]["claim_quote"] = "x"
		with open(os.path.join(rroot, "evidence.jsonl"), "w", encoding="utf-8") as f:
			for row in rows:
				f.write(json.dumps(row) + "\n")

	results.append(run_one("nc_claim_quote_min_length", many_short_claims, "claim_quote_min_length"))

	def all_verified(rroot: str) -> None:
		rows = [json.loads(l) for l in open(os.path.join(rroot, "evidence.jsonl"), encoding="utf-8") if l.strip()]
		for row in rows:
			row["verification_status"] = "VERIFIED"
		with open(os.path.join(rroot, "evidence.jsonl"), "w", encoding="utf-8") as f:
			for row in rows:
				f.write(json.dumps(row) + "\n")

	results.append(run_one("nc_verification_not_all_verified", all_verified, "verification_not_all_verified"))

	def bad_path(rroot: str) -> None:
		rows = [json.loads(l) for l in open(os.path.join(rroot, "evidence.jsonl"), encoding="utf-8") if l.strip()]
		for row in rows:
			if row.get("evidence_commit_sha") not in ("", "frozen-wp01-cutoff"):
				row["evidence_path"] = "docs/analysis/DOES_NOT_EXIST_AT_PIN.md"
				break
		with open(os.path.join(rroot, "evidence.jsonl"), "w", encoding="utf-8") as f:
			for row in rows:
				f.write(json.dumps(row) + "\n")

	results.append(run_one("nc_source_path_resolves", bad_path, "source_path_resolves"))

	def bad_line_empty(rroot: str) -> None:
		rows = [json.loads(l) for l in open(os.path.join(rroot, "evidence.jsonl"), encoding="utf-8") if l.strip()]
		rows[0]["evidence_line_range"] = ""
		with open(os.path.join(rroot, "evidence.jsonl"), "w", encoding="utf-8") as f:
			for row in rows:
				f.write(json.dumps(row) + "\n")

	results.append(run_one("nc_evidence_line_range_present", bad_line_empty, "evidence_line_range_present"))

	def bad_line_label(rroot: str) -> None:
		rows = [json.loads(l) for l in open(os.path.join(rroot, "evidence.jsonl"), encoding="utf-8") if l.strip()]
		rows[0]["evidence_line_range"] = "brief-section"
		with open(os.path.join(rroot, "evidence.jsonl"), "w", encoding="utf-8") as f:
			for row in rows:
				f.write(json.dumps(row) + "\n")

	results.append(run_one("nc_evidence_line_range_numeric", bad_line_label, "evidence_line_range_numeric"))

	def bad_anchor_quote(rroot: str) -> None:
		rows = [json.loads(l) for l in open(os.path.join(rroot, "evidence.jsonl"), encoding="utf-8") if l.strip()]
		for row in rows:
			if row.get("evidence_commit_sha") and row.get("evidence_line_range", "").startswith(tuple("0123456789")):
				row["evidence_anchor_quote"] = "___QUOTE_NOT_IN_SOURCE___"
				break
		with open(os.path.join(rroot, "evidence.jsonl"), "w", encoding="utf-8") as f:
			for row in rows:
				f.write(json.dumps(row) + "\n")

	results.append(run_one("nc_anchor_quote_in_range", bad_anchor_quote, "anchor_quote_in_range"))

	def bad_anchor_quote_jsonl(rroot: str) -> None:
		rows = [json.loads(l) for l in open(os.path.join(rroot, "evidence.jsonl"), encoding="utf-8") if l.strip()]
		for row in rows:
			if row.get("evidence_line_range", "").startswith("jsonl-"):
				row["evidence_anchor_quote"] = "___JSONL_QUOTE_NOT_IN_RECORD___"
				break
		with open(os.path.join(rroot, "evidence.jsonl"), "w", encoding="utf-8") as f:
			for row in rows:
				f.write(json.dumps(row) + "\n")

	results.append(
		run_one("nc_anchor_quote_in_range_jsonl", bad_anchor_quote_jsonl, "anchor_quote_in_range"),
	)

	def shard_drop(rroot: str) -> None:
		sp = os.path.join(rroot, "shards", "SHARD-RP", "shard-evidence.jsonl")
		lines = open(sp, encoding="utf-8").readlines()
		with open(sp, "w", encoding="utf-8") as f:
			f.writelines(lines[1:])

	results.append(run_one("nc_shard_merge_consistency", shard_drop, "shard_merge_consistency"))

	_nc_artifact_digest_mutated_path: list[str] = []

	def bad_manifest_digest(rroot: str) -> None:
		m = json.load(open(os.path.join(rroot, "manifest.json"), encoding="utf-8"))
		if m.get("artifacts"):
			rel = m["artifacts"][0]["path"]
			_nc_artifact_digest_mutated_path[:] = [rel]
			m["artifacts"][0]["sha256"] = "0" * 64
		json.dump(m, open(os.path.join(rroot, "manifest.json"), "w"), indent=2)
		open(os.path.join(rroot, "manifest.json"), "a").write("\n")

	results.append(
		run_one(
			"nc_artifact_digest_committed_blob",
			bad_manifest_digest,
			"artifact_digest_committed_blob",
			git_commit=producer,
			stable_detail=lambda: (
				_nc_artifact_digest_mutated_path[0] if _nc_artifact_digest_mutated_path else "manifest.json"
			),
		),
	)

	def bad_shard_matrix_digest(rroot: str) -> None:
		sm = json.load(open(os.path.join(rroot, "shards", "SHARD-RP", "shard-manifest.json"), encoding="utf-8"))
		sm["output_digests"]["shard-matrix.tsv"] = "0" * 64
		json.dump(sm, open(os.path.join(rroot, "shards", "SHARD-RP", "shard-manifest.json"), "w"), indent=2)
		open(os.path.join(rroot, "shards", "SHARD-RP", "shard-manifest.json"), "a").write("\n")

	results.append(
		run_one(
			"nc_shard_manifest_output_digest_committed_blob",
			bad_shard_matrix_digest,
			"shard_manifest_output_digest_committed_blob",
			git_commit=producer,
			stable_detail="SHARD-RP/shard-matrix.tsv",
		),
	)

	def bad_shard_manifest_local(rroot: str) -> None:
		sm_path = os.path.join(rroot, "shards", "SHARD-RP", "shard-manifest.json")
		sm = json.load(open(sm_path, encoding="utf-8"))
		sm["output_digests"]["shard-evidence.jsonl"] = "0" * 64
		json.dump(sm, open(sm_path, "w"), indent=2)
		open(sm_path, "a").write("\n")

	results.append(
		run_one("nc_shard_manifest_output_digest", bad_shard_manifest_local, "shard_manifest_output_digest"),
	)

	def bad_subagent_schema(rroot: str) -> None:
		sae_path = os.path.join(rroot, "shards", "subagent-execution.json")
		sae = json.load(open(sae_path, encoding="utf-8"))
		sae["executions"][0]["output_digest_sha256"] = "a" * 64
		json.dump(sae, open(sae_path, "w"), indent=2)
		open(sae_path, "a").write("\n")

	results.append(
		run_one(
			"nc_subagent_execution_schema",
			bad_subagent_schema,
			"subagent_execution_schema",
		),
	)

	def bad_subagent_reconcile(rroot: str) -> None:
		sae_path = os.path.join(rroot, "shards", "subagent-execution.json")
		sae = json.load(open(sae_path, encoding="utf-8"))
		for ex in sae["executions"]:
			if ex.get("shard_id") == "SHARD-RP":
				ex["output_digest_sha256"]["shard-matrix.tsv"] = "0" * 64
		json.dump(sae, open(sae_path, "w"), indent=2)
		open(sae_path, "a").write("\n")

	results.append(
		run_one(
			"nc_subagent_execution_digest_reconciliation",
			bad_subagent_reconcile,
			"subagent_execution_digest_reconciliation",
		),
	)

	def bad_write_scope(rroot: str) -> None:
		sae_path = os.path.join(rroot, "shards", "subagent-execution.json")
		sae = json.load(open(sae_path, encoding="utf-8"))
		sae["executions"][0]["output_paths"].append("docs/out-of-scope.txt")
		json.dump(sae, open(sae_path, "w"), indent=2)
		open(sae_path, "a").write("\n")

	results.append(run_one("nc_subagent_write_scope", bad_write_scope, "subagent_write_scope"))

	def bad_matrix_dangling(rroot: str) -> None:
		mp = os.path.join(rroot, "shards", "SHARD-RP", "shard-matrix.tsv")
		lines = open(mp, encoding="utf-8").readlines()
		if len(lines) > 1:
			parts = lines[1].rstrip("\n").split("\t")
			parts[-1] = "EV-WP03A02-NOT-REAL-0000"
			lines[1] = "\t".join(parts) + "\n"
			open(mp, "w", encoding="utf-8").writelines(lines)

	results.append(
		run_one("nc_shard_matrix_evidence_id_dangling", bad_matrix_dangling, "shard_matrix_evidence_id_dangling"),
	)

	def bad_validation_commit_ref(rroot: str) -> None:
		p = os.path.join(rroot, "validation", "tdd-capture.txt")
		open(p, "a", encoding="utf-8").write(
			"\n# nc unreachable producer alias: 36eb2eee878d035341fa95431ec08ee3a905e5f4\n",
		)

	results.append(
		run_one(
			"nc_validation_artifact_commit_refs_reachable",
			bad_validation_commit_ref,
			"validation_artifact_commit_refs_reachable",
			git_commit=producer,
		),
	)

	def bad_source_ref(rroot: str) -> None:
		rows = [json.loads(l) for l in open(os.path.join(rroot, "evidence.jsonl"), encoding="utf-8") if l.strip()]
		for row in rows:
			if row.get("evidence_line_range", "").startswith("jsonl-"):
				row["source_ref"] = "https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-9999999999"
				break
		with open(os.path.join(rroot, "evidence.jsonl"), "w", encoding="utf-8") as f:
			for row in rows:
				f.write(json.dumps(row) + "\n")

	results.append(run_one("nc_source_ref_matches_record", bad_source_ref, "source_ref_matches_record"))

	def bad_frozen_wp01(rroot: str) -> None:
		os.environ["WP03_NC_FROZEN_WP01_MUTATED"] = "1"

	results.append(
		run_one(
			"nc_frozen_wp01_blob_unchanged",
			bad_frozen_wp01,
			"frozen_wp01_blob_unchanged",
			git_commit=producer,
		),
	)

	def bad_claim_quote_jsonl(rroot: str) -> None:
		rows = [json.loads(l) for l in open(os.path.join(rroot, "evidence.jsonl"), encoding="utf-8") if l.strip()]
		for row in rows:
			if row.get("evidence_line_range", "").startswith("jsonl-"):
				row["claim_quote"] = "___CLAIM_NOT_IN_JSONL_RECORD_BODY___"
				break
		with open(os.path.join(rroot, "evidence.jsonl"), "w", encoding="utf-8") as f:
			for row in rows:
				f.write(json.dumps(row) + "\n")

	results.append(run_one("nc_claim_quote_in_range", bad_claim_quote_jsonl, "claim_quote_in_range"))

	out_path = os.path.join(ATTEMPT02_ROOT, "validation", "controls-results.json")
	os.makedirs(os.path.dirname(out_path), exist_ok=True)
	with open(out_path, "w", encoding="utf-8") as f:
		json.dump(results, f, indent=2)
		f.write("\n")
	ok_count = sum(1 for r in results if r["fired"])
	print(
		json.dumps(
			{
				"controls": len(results),
				"fired_expected": ok_count,
				"producer_commit_ref": "handoff-commit.json field producer_output_commit",
			},
			indent=2,
		),
	)
	return 0 if ok_count == len(results) else 1


if __name__ == "__main__":
	raise SystemExit(main())