#!/usr/bin/env python3
"""Run validate_handoff negative controls in scratch (does not modify handoff)."""
from __future__ import annotations

import hashlib
import json
import os
import shutil
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from wp02_config import REPO_ROOT, SCRATCH_ROOT, WP02_ROOT

CONTROLS_ROOT = os.path.join(SCRATCH_ROOT, "negative-controls")
BUILD = os.path.join(WP02_ROOT, "scripts", "build_manifest.py")
SCRIPT = os.path.join(WP02_ROOT, "scripts", "validate_handoff.py")
RESULTS = os.path.join(WP02_ROOT, "runtime", "negative-controls.json")

EXPECTED_CHECKS: dict[str, list[str]] = {
	"tamper_manifest_digest": ["manifest_digest"],
	"truncate_shard_evidence": ["shard_merge_count", "shard_evidence"],
	"duplicate_evidence_id": ["evidence_feature_count"],
	"missing_artifact": ["artifact_missing"],
	"coverage_mismatch": ["coverage_mismatch"],
	"delta_dangling_evidence_id": ["delta_evidence_dangling"],
	"observed_line_count_only": ["observed_not_line_count"],
	"fixture_coverage_gap": ["fixture_coverage_82"],
	"evidence_unknown_fixture": ["evidence_fixture_unknown"],
	"evidence_fixture_scope": ["evidence_fixture_scope"],
	"fixture_locator_unresolved": ["fixture_locator_unresolved"],
	"fixture_rule_resolves_zero": ["fixture_rule_resolves_zero"],
}


def rebuild_manifest_copy(handoff_root: str) -> None:
	subprocess.run(
		[sys.executable, BUILD, "--working-tree", "--handoff-root", handoff_root],
		check=True,
		cwd=handoff_root,
	)


def run_validator(root: str) -> tuple[int, dict, list[str]]:
	vpath = os.path.join(root, "validation.json")
	subprocess.run(
		[sys.executable, SCRIPT, "--root", root, "--write-validation"],
		capture_output=True,
		text=True,
		check=False,
	)
	try:
		payload = json.loads(subprocess.run(
			[sys.executable, SCRIPT, "--root", root],
			capture_output=True,
			text=True,
			check=False,
		).stdout.strip().splitlines()[-1])
	except Exception:
		payload = {"ok": False, "parse_error": True, "failure_checks": []}
	if os.path.isfile(vpath):
		vd = json.load(open(vpath, encoding="utf-8"))
		checks = sorted({f["check"] for f in vd.get("failures", [])})
	else:
		checks = payload.get("failure_checks", [])
	return (0 if payload.get("ok") else 1), payload, checks


def record_case(results: list, case: str, exit_code: int, failure_checks: list[str]) -> None:
	expected = EXPECTED_CHECKS.get(case, [])
	stated = not expected or any(exp in failure_checks for exp in expected)
	results.append(
		{
			"case": case,
			"exit_code": exit_code,
			"expected_checks": expected,
			"failure_checks": failure_checks,
			"stated_reason_fired": stated,
			"result": {"ok": exit_code == 0, "failures": len(failure_checks)},
		}
	)


def main() -> int:
	head = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=REPO_ROOT, text=True).strip()
	subprocess.run([sys.executable, BUILD, "--git-commit", head, "--repo-root", REPO_ROOT], check=True, cwd=REPO_ROOT)
	os.makedirs(CONTROLS_ROOT, exist_ok=True)
	base = os.path.join(CONTROLS_ROOT, "untampered")
	if os.path.isdir(base):
		shutil.rmtree(base)
	shutil.copytree(WP02_ROOT, base, ignore=shutil.ignore_patterns("negative-controls"))

	results: list[dict] = []

	code, payload, checks = run_validator(base)
	record_case(results, "untampered", code, checks)

	def fresh_copy(name: str) -> str:
		dst = os.path.join(CONTROLS_ROOT, name)
		if os.path.isdir(dst):
			shutil.rmtree(dst)
		shutil.copytree(base, dst)
		return dst

	t1 = fresh_copy("tamper_manifest_digest")
	m = json.load(open(os.path.join(t1, "manifest.json"), encoding="utf-8"))
	if m["artifacts"]:
		m["artifacts"][0]["sha256"] = "0" * 64
	json.dump(m, open(os.path.join(t1, "manifest.json"), "w"), indent=2, sort_keys=True)
	code, _, checks = run_validator(t1)
	record_case(results, "tamper_manifest_digest", code, checks)

	t2 = fresh_copy("truncate_shard")
	shard = os.path.join(t2, "shards/SHARD-SECURITY/shard-evidence.jsonl")
	open(shard, "wb").write(open(shard, "rb").read()[:40])
	rebuild_manifest_copy(t2)
	code, _, checks = run_validator(t2)
	record_case(results, "truncate_shard_evidence", code, checks)

	t3 = fresh_copy("dup_evidence_id")
	lines = open(os.path.join(t3, "evidence.jsonl"), encoding="utf-8").read().splitlines()
	dup = json.loads(lines[0])
	lines.append(json.dumps(dup, ensure_ascii=False))
	open(os.path.join(t3, "evidence.jsonl"), "w", encoding="utf-8").write("\n".join(lines) + "\n")
	rebuild_manifest_copy(t3)
	code, _, checks = run_validator(t3)
	record_case(results, "duplicate_evidence_id", code, checks)

	t4 = fresh_copy("missing_artifact")
	os.remove(os.path.join(t4, "remediation-report.md"))
	code, _, checks = run_validator(t4)
	record_case(results, "missing_artifact", code, checks)

	t5 = fresh_copy("coverage_mismatch")
	rebuild_manifest_copy(t5)
	m = json.load(open(os.path.join(t5, "manifest.json"), encoding="utf-8"))
	m["coverage"]["evidence_rows"] = 81
	json.dump(m, open(os.path.join(t5, "manifest.json"), "w"), indent=2, sort_keys=True)
	code, _, checks = run_validator(t5)
	record_case(results, "coverage_mismatch", code, checks)

	t6 = fresh_copy("delta_dangling")
	dr = os.path.join(t6, "delta-register.jsonl")
	delta = json.loads(open(dr, encoding="utf-8").readline())
	delta["evidence_id"] = "EV-WP02-META-INVALID"
	open(dr, "w", encoding="utf-8").write(json.dumps(delta) + "\n")
	rebuild_manifest_copy(t6)
	code, _, checks = run_validator(t6)
	record_case(results, "delta_dangling_evidence_id", code, checks)

	t7 = fresh_copy("observed_line_count")
	evlines = open(os.path.join(t7, "evidence.jsonl"), encoding="utf-8").read().splitlines()
	row = json.loads(evlines[0])
	row["observed"] = "lines=99"
	evlines[0] = json.dumps(row, ensure_ascii=False)
	open(os.path.join(t7, "evidence.jsonl"), "w", encoding="utf-8").write("\n".join(evlines) + "\n")
	rebuild_manifest_copy(t7)
	code, _, checks = run_validator(t7)
	record_case(results, "observed_line_count_only", code, checks)

	t8 = fresh_copy("fixture_coverage_gap")
	ftsv = os.path.join(t8, "fixtures/fixture-to-features.tsv")
	rows = [ln for ln in open(ftsv, encoding="utf-8").read().splitlines() if ln.strip()]
	rows = [ln for ln in rows if not ln.endswith("\tF-73") and ln != "F-73"]
	open(ftsv, "w", encoding="utf-8").write("\n".join(rows) + "\n")
	fr = os.path.join(t8, "fixtures/fixture-register.jsonl")
	fixtures = [json.loads(l) for l in open(fr, encoding="utf-8") if l.strip()]
	for fix in fixtures:
		if fix["fixture_id"] == "FIX-A04-DOC-FIREFLY-PINNED":
			fix.pop("feature_ids", None)
			fix["feature_ids_rule"] = "no mechanical ids"
	open(fr, "w", encoding="utf-8").write("\n".join(json.dumps(r, ensure_ascii=False) for r in fixtures) + "\n")
	rebuild_manifest_copy(t8)
	code, _, checks = run_validator(t8)
	record_case(results, "fixture_coverage_gap", code, checks)

	t9 = fresh_copy("evidence_unknown_fixture")
	evlines = open(os.path.join(t9, "evidence.jsonl"), encoding="utf-8").read().splitlines()
	row = json.loads(evlines[0])
	row["fixture_id"] = "FIX-A04-NO-SUCH"
	evlines[0] = json.dumps(row, ensure_ascii=False)
	open(os.path.join(t9, "evidence.jsonl"), "w", encoding="utf-8").write("\n".join(evlines) + "\n")
	rebuild_manifest_copy(t9)
	code, _, checks = run_validator(t9)
	record_case(results, "evidence_unknown_fixture", code, checks)

	t10 = fresh_copy("evidence_fixture_scope")
	evlines = open(os.path.join(t10, "evidence.jsonl"), encoding="utf-8").read().splitlines()
	for i, ln in enumerate(evlines):
		row = json.loads(ln)
		if row.get("requirement_id") == "F-78":
			row["fixture_id"] = "FIX-A04-SRC-CONFIG"
			evlines[i] = json.dumps(row, ensure_ascii=False)
			break
	open(os.path.join(t10, "evidence.jsonl"), "w", encoding="utf-8").write("\n".join(evlines) + "\n")
	rebuild_manifest_copy(t10)
	code, _, checks = run_validator(t10)
	record_case(results, "evidence_fixture_scope", code, checks)

	t11 = fresh_copy("fixture_locator_unresolved")
	fr = os.path.join(t11, "fixtures/fixture-register.jsonl")
	rows = [json.loads(l) for l in open(fr, encoding="utf-8") if l.strip()]
	for r in rows:
		if r["fixture_id"] == "FIX-A04-RUNTIME-DIST":
			r["locator"] = "/no/such/rea-runtime-dist-path"
	open(fr, "w", encoding="utf-8").write("\n".join(json.dumps(r, ensure_ascii=False) for r in rows) + "\n")
	rebuild_manifest_copy(t11)
	code, _, checks = run_validator(t11)
	record_case(results, "fixture_locator_unresolved", code, checks)

	t12 = fresh_copy("fixture_rule_resolves_zero")
	fr = os.path.join(t12, "fixtures/fixture-register.jsonl")
	rows = [json.loads(l) for l in open(fr, encoding="utf-8") if l.strip()]
	for r in rows:
		if r["fixture_id"] == "FIX-A04-DOC-FIREFLY-PINNED":
			r.pop("feature_ids", None)
			r["feature_ids_rule"] = "no mechanical ids"
	open(fr, "w", encoding="utf-8").write("\n".join(json.dumps(r, ensure_ascii=False) for r in rows) + "\n")
	rebuild_manifest_copy(t12)
	code, _, checks = run_validator(t12)
	record_case(results, "fixture_rule_resolves_zero", code, checks)

	mutators = results[1:]
	stated_all = all(r["stated_reason_fired"] for r in mutators)
	summary = {
		"untampered_exit_0": results[0]["exit_code"] == 0,
		"negative_controls_nonzero": all(r["exit_code"] != 0 for r in mutators),
		"stated_reason_fired_all": stated_all,
		"cases": results,
		"results_digest": hashlib.sha256(json.dumps(results, sort_keys=True).encode()).hexdigest(),
	}
	json.dump(summary, open(RESULTS, "w"), indent=2, sort_keys=True)
	print(
		json.dumps(
			{
				k: summary[k]
				for k in ("untampered_exit_0", "negative_controls_nonzero", "stated_reason_fired_all", "results_digest")
			},
			sort_keys=True,
		)
	)
	for row in results:
		print(json.dumps({k: row[k] for k in ("case", "exit_code", "expected_checks", "failure_checks", "stated_reason_fired")}, sort_keys=True))
	return 0 if summary["untampered_exit_0"] and summary["negative_controls_nonzero"] and stated_all else 1


if __name__ == "__main__":
	raise SystemExit(main())