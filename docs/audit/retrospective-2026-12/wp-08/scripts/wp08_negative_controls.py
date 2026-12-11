"""Negative controls: mutate a scratch WP-08 tree and require validator checks to fire."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import tempfile
from collections.abc import Callable
from typing import Any

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
WP08_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
VALIDATE = os.path.join(SCRIPT_DIR, "validate_handoff.py")


def load_evidence(root: str) -> list[dict]:
	return [json.loads(ln) for ln in open(os.path.join(root, "evidence.jsonl"), encoding="utf-8") if ln.strip()]


def write_evidence(root: str, rows: list[dict]) -> None:
	with open(os.path.join(root, "evidence.jsonl"), "w", encoding="utf-8") as f:
		for row in rows:
			f.write(json.dumps(row, ensure_ascii=False) + "\n")


def scratch_wp08() -> str:
	tmp = tempfile.mkdtemp(prefix="wp08-nc-")
	for name in (
		"evidence.jsonl",
		"manifest.json",
		"handoff-commit.json",
		"criteria",
		"shards",
		"performance",
		"registers",
	):
		src = os.path.join(WP08_ROOT, name)
		dst = os.path.join(tmp, name)
		if not os.path.exists(src):
			continue
		if os.path.isdir(src):
			shutil.copytree(src, dst)
		else:
			shutil.copy2(src, dst)
	return tmp


def run_validate(
	root: str,
	git_commit: str,
	*,
	require_handoff: bool,
) -> dict:
	fd, path = tempfile.mkstemp(suffix=".json")
	os.close(fd)
	cmd = [
		"python3",
		VALIDATE,
		"--root",
		root,
		"--git-commit",
		git_commit,
		"--json-out",
		path,
	]
	if require_handoff:
		cmd.append("--require-handoff")
	subprocess.run(cmd, capture_output=True, text=True, check=False)
	if not os.path.isfile(path) or os.path.getsize(path) == 0:
		raise RuntimeError(f"validator produced no JSON: {' '.join(cmd)}")
	res = json.load(open(path, encoding="utf-8"))
	os.unlink(path)
	return res


def failed_checks(res: dict) -> list[dict]:
	return [f for f in res.get("failures", [])]


def run_negative_control(
	*,
	control_id: str,
	target_check: str,
	mutation: str,
	git_commit: str,
	mutate: Callable[[str], None],
	require_handoff: bool = False,
) -> dict[str, Any]:
	scratch = scratch_wp08()
	try:
		mutate(scratch)
		res = run_validate(scratch, git_commit, require_handoff=require_handoff)
		fired = failed_checks(res)
		names = {f["check"] for f in fired}
		ok = res.get("ok") is False and target_check in names
		entry: dict[str, Any] = {
			"control": control_id,
			"target_check": target_check,
			"mutation": mutation,
			"ok": ok,
			"observed_checks_failed": sorted(names),
			"failure_messages": [f"{f['check']}: {f['message']}" for f in fired],
		}
		if not ok:
			entry["error"] = (
				f"expected check {target_check!r} in failures; "
				f"validator ok={res.get('ok')!r}; fired={sorted(names)}"
			)
		return entry
	finally:
		shutil.rmtree(scratch, ignore_errors=True)


def _first_keep_row(rows: list[dict]) -> dict:
	for row in rows:
		if "retained at B" in row.get("expected", ""):
			return row
	raise RuntimeError("no KEEP row")


def _first_executed(rows: list[dict]) -> dict:
	for row in rows:
		if row.get("command"):
			return row
	raise RuntimeError("no executed row")


def _first_product_line_range(rows: list[dict]) -> dict:
	for row in rows:
		ep = row.get("evidence_path") or ""
		lr = row.get("line_range") or ""
		if lr and ep.startswith(("src/", "scripts/")):
			return row
	raise RuntimeError("no product line_range row")


def _first_wp08_evidence_path(rows: list[dict]) -> dict:
	for row in rows:
		ep = row.get("evidence_path") or ""
		if ep.startswith("shards/"):
			return row
	raise RuntimeError("no shards evidence_path row")


def all_negative_controls(git_commit: str) -> list[dict[str, Any]]:
	rows0 = load_evidence(WP08_ROOT)
	keep_cid = _first_keep_row(rows0)["criterion_id"]
	exec_cid = _first_executed(rows0)["criterion_id"]
	lr_cid = _first_product_line_range(rows0)["criterion_id"]
	shard_cid = _first_wp08_evidence_path(rows0)["criterion_id"]

	controls: list[dict[str, Any]] = []

	def mut_keep_bogus_path(scratch: str) -> None:
		rows = load_evidence(scratch)
		for row in rows:
			if row["criterion_id"] == keep_cid:
				row["evidence_path"] = "src/pages/posts/[...slug].astro.bogus"
				break
		write_evidence(scratch, rows)

	controls.append(
		run_negative_control(
			control_id="NC:keep_anchor_resolves",
			target_check="keep_anchor_resolves",
			mutation=f"{keep_cid} evidence_path -> src/pages/posts/[...slug].astro.bogus",
			git_commit=git_commit,
			mutate=mut_keep_bogus_path,
		)
	)

	def mut_keep_audit_omission(scratch: str) -> None:
		rows = load_evidence(scratch)
		for row in rows:
			if row["criterion_id"] == keep_cid:
				row["verdict"] = "AUDIT_OMISSION"
				row["evidence_path"] = ""
				row["observed"] = "synthetic undispositioned KEEP"
				break
		write_evidence(scratch, rows)

	controls.append(
		run_negative_control(
			control_id="NC:keep_anchor_audit_omission",
			target_check="keep_anchor_resolves",
			mutation=f"{keep_cid} verdict AUDIT_OMISSION with empty evidence_path",
			git_commit=git_commit,
			mutate=mut_keep_audit_omission,
		)
	)

	def mut_raw_log(scratch: str) -> None:
		rows = load_evidence(scratch)
		for row in rows:
			if row["criterion_id"] == exec_cid:
				row["raw_log_path"] = "shards/E2/raw/does-not-exist-transcript.log"
				break
		write_evidence(scratch, rows)

	controls.append(
		run_negative_control(
			control_id="NC:raw_log_path_resolves",
			target_check="raw_log_path_resolves",
			mutation=f"{exec_cid} raw_log_path -> missing shards/E2/raw/does-not-exist-transcript.log",
			git_commit=git_commit,
			mutate=mut_raw_log,
		)
	)

	def mut_line_range(scratch: str) -> None:
		rows = load_evidence(scratch)
		for row in rows:
			if row["criterion_id"] == lr_cid:
				row["line_range"] = "99999-99999"
				break
		write_evidence(scratch, rows)

	controls.append(
		run_negative_control(
			control_id="NC:product_line_range_valid",
			target_check="product_line_range_valid",
			mutation=f"{lr_cid} line_range -> 99999-99999",
			git_commit=git_commit,
			mutate=mut_line_range,
		)
	)

	def mut_executed_missing_hash(scratch: str) -> None:
		rows = load_evidence(scratch)
		for row in rows:
			if row["criterion_id"] == exec_cid:
				row.pop("output_sha256", None)
				break
		write_evidence(scratch, rows)

	controls.append(
		run_negative_control(
			control_id="NC:executed_row_anchors",
			target_check="executed_row_anchors",
			mutation=f"{exec_cid} remove output_sha256",
			git_commit=git_commit,
			mutate=mut_executed_missing_hash,
		)
	)

	def mut_output_sha(scratch: str) -> None:
		rows = load_evidence(scratch)
		for row in rows:
			if row["criterion_id"] == exec_cid:
				row["output_sha256"] = "0" * 64
				break
		write_evidence(scratch, rows)

	controls.append(
		run_negative_control(
			control_id="NC:output_sha256_matches_log",
			target_check="output_sha256_matches_log",
			mutation=f"{exec_cid} output_sha256 -> {'0'*64}",
			git_commit=git_commit,
			mutate=mut_output_sha,
		)
	)

	def mut_coverage(scratch: str) -> None:
		rows = load_evidence(scratch)
		rows.pop()
		write_evidence(scratch, rows)

	controls.append(
		run_negative_control(
			control_id="NC:coverage_complete",
			target_check="coverage_complete",
			mutation="evidence.jsonl drop final criterion row",
			git_commit=git_commit,
			mutate=mut_coverage,
		)
	)

	def mut_verdict(scratch: str) -> None:
		rows = load_evidence(scratch)
		rows[0]["verdict"] = "FAIL" if rows[0].get("verdict") != "FAIL" else "REA_VERIFIED_PASS"
		write_evidence(scratch, rows)

	controls.append(
		run_negative_control(
			control_id="NC:verdicts_reproduce",
			target_check="verdicts_reproduce",
			mutation=f"{rows0[0]['criterion_id']} flip verdict in committed evidence.jsonl",
			git_commit=git_commit,
			mutate=mut_verdict,
		)
	)

	def mut_denom(scratch: str) -> None:
		path = os.path.join(scratch, "criteria", "criterion-denominator.json")
		data = json.load(open(path, encoding="utf-8"))
		data["total"] = int(data["total"]) + 1
		json.dump(data, open(path, "w"), indent=2)

	controls.append(
		run_negative_control(
			control_id="NC:denominator_unchanged",
			target_check="denominator_unchanged",
			mutation="criteria/criterion-denominator.json total += 1",
			git_commit=git_commit,
			mutate=mut_denom,
		)
	)

	def mut_handoff_digest(scratch: str) -> None:
		path = os.path.join(scratch, "handoff-commit.json")
		if not os.path.isfile(path):
			payload = {"manifest_sha256": "0" * 64, "evidence_sha256": "0" * 64}
		else:
			payload = json.load(open(path, encoding="utf-8"))
			payload["manifest_sha256"] = "0" * 64
		json.dump(payload, open(path, "w"), indent=2)

	controls.append(
		run_negative_control(
			control_id="NC:handoff_digest_binding",
			target_check="handoff_digest_binding",
			mutation="handoff-commit.json manifest_sha256 corrupt",
			git_commit=git_commit,
			mutate=mut_handoff_digest,
			require_handoff=True,
		)
	)

	def mut_handoff_missing(scratch: str) -> None:
		path = os.path.join(scratch, "handoff-commit.json")
		if os.path.isfile(path):
			os.remove(path)

	controls.append(
		run_negative_control(
			control_id="NC:handoff_present",
			target_check="handoff_present",
			mutation="delete handoff-commit.json",
			git_commit=git_commit,
			mutate=mut_handoff_missing,
			require_handoff=True,
		)
	)

	def mut_wp08_path(scratch: str) -> None:
		rows = load_evidence(scratch)
		for row in rows:
			if row["criterion_id"] == shard_cid:
				row["evidence_path"] = "shards/E2/raw/missing-receipt.json"
				break
		write_evidence(scratch, rows)

	controls.append(
		run_negative_control(
			control_id="NC:evidence_path_resolves",
			target_check="evidence_path_resolves",
			mutation=f"{shard_cid} evidence_path -> shards/E2/raw/missing-receipt.json",
			git_commit=git_commit,
			mutate=mut_wp08_path,
		)
	)

	def mut_product_path(scratch: str) -> None:
		rows = load_evidence(scratch)
		for row in rows:
			if row["criterion_id"] == lr_cid:
				row["evidence_path"] = "src/no/such/file.ts"
				row["line_range"] = ""
				break
		write_evidence(scratch, rows)

	controls.append(
		run_negative_control(
			control_id="NC:product_evidence_path_resolves",
			target_check="product_evidence_path_resolves",
			mutation=f"{lr_cid} evidence_path -> src/no/such/file.ts",
			git_commit=git_commit,
			mutate=mut_product_path,
		)
	)

	def mut_observed(scratch: str) -> None:
		rows = load_evidence(scratch)
		rows[0]["observed"] = ""
		write_evidence(scratch, rows)

	controls.append(
		run_negative_control(
			control_id="NC:observed_nonempty",
			target_check="observed_nonempty",
			mutation=f"{rows0[0]['criterion_id']} observed -> empty",
			git_commit=git_commit,
			mutate=mut_observed,
		)
	)

	def mut_evidence_empty(scratch: str) -> None:
		open(os.path.join(scratch, "evidence.jsonl"), "w").write("")

	controls.append(
		run_negative_control(
			control_id="NC:evidence_nonempty",
			target_check="evidence_nonempty",
			mutation="evidence.jsonl truncated to zero rows",
			git_commit=git_commit,
			mutate=mut_evidence_empty,
		)
	)

	return controls


def run_all(git_commit: str) -> dict[str, Any]:
	require_handoff = os.path.isfile(os.path.join(WP08_ROOT, "handoff-commit.json"))
	baseline = run_validate(WP08_ROOT, git_commit, require_handoff=require_handoff)
	if not baseline.get("ok"):
		raise SystemExit(f"baseline validate failed at {git_commit}: {baseline.get('failures')}")
	controls = all_negative_controls(git_commit)
	failed_nc = [c for c in controls if not c.get("ok")]
	payload = {
		"git_commit": git_commit,
		"baseline_validate_ok": True,
		"baseline_checks_passed": [c["check"] for c in baseline.get("checks", []) if c.get("ok")],
		"controls": controls,
	}
	if failed_nc:
		payload["negative_control_failures"] = [c["control"] for c in failed_nc]
		raise SystemExit(
			"negative controls did not fire as expected: "
			+ ", ".join(c["control"] for c in failed_nc)
		)
	return payload