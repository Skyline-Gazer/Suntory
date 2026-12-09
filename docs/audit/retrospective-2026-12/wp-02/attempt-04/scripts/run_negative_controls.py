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
from wp02_config import SCRATCH_ROOT, WP02_ROOT

CONTROLS_ROOT = os.path.join(SCRATCH_ROOT, "negative-controls")
SCRIPT = os.path.join(WP02_ROOT, "scripts", "validate_handoff.py")
RESULTS = os.path.join(WP02_ROOT, "runtime", "negative-controls.json")


def run_validator(root: str) -> int:
	p = subprocess.run([sys.executable, SCRIPT, "--root", root], capture_output=True, text=True)
	try:
		payload = json.loads(p.stdout.strip().splitlines()[-1])
	except Exception:
		payload = {"ok": False, "parse_error": p.stdout[:500]}
	return p.returncode, payload


def main() -> int:
	head = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=WP02_ROOT, text=True).strip()
	subprocess.run(
		[sys.executable, os.path.join(WP02_ROOT, "scripts", "build_manifest.py"), "--git-commit", head],
		check=True,
	)
	os.makedirs(CONTROLS_ROOT, exist_ok=True)
	base = os.path.join(CONTROLS_ROOT, "untampered")
	if os.path.isdir(base):
		shutil.rmtree(base)
	shutil.copytree(WP02_ROOT, base, ignore=shutil.ignore_patterns("negative-controls"))

	results = []

	code, payload = run_validator(base)
	results.append({"case": "untampered", "exit_code": code, "result": payload})

	def fresh_copy(name: str) -> str:
		dst = os.path.join(CONTROLS_ROOT, name)
		if os.path.isdir(dst):
			shutil.rmtree(dst)
		shutil.copytree(base, dst)
		return dst

	# tampered manifest digest
	t1 = fresh_copy("tamper_manifest_digest")
	m = json.load(open(os.path.join(t1, "manifest.json"), encoding="utf-8"))
	if m["artifacts"]:
		m["artifacts"][0]["sha256"] = "0" * 64
	json.dump(m, open(os.path.join(t1, "manifest.json"), "w"), indent=2, sort_keys=True)
	code, payload = run_validator(t1)
	results.append({"case": "tamper_manifest_digest", "exit_code": code, "result": payload})

	# truncated shard evidence
	t2 = fresh_copy("truncate_shard")
	shard = os.path.join(t2, "shards/SHARD-SECURITY/shard-evidence.jsonl")
	data = open(shard, "rb").read()[:40]
	open(shard, "wb").write(data)
	code, payload = run_validator(t2)
	results.append({"case": "truncate_shard_evidence", "exit_code": code, "result": payload})

	# duplicate evidence_id
	t3 = fresh_copy("dup_evidence_id")
	lines = open(os.path.join(t3, "evidence.jsonl"), encoding="utf-8").read().splitlines()
	dup = json.loads(lines[0])
	lines.append(json.dumps(dup, ensure_ascii=False))
	open(os.path.join(t3, "evidence.jsonl"), "w", encoding="utf-8").write("\n".join(lines) + "\n")
	code, payload = run_validator(t3)
	results.append({"case": "duplicate_evidence_id", "exit_code": code, "result": payload})

	# missing artifact file
	t4 = fresh_copy("missing_artifact")
	os.remove(os.path.join(t4, "remediation-report.md"))
	code, payload = run_validator(t4)
	results.append({"case": "missing_artifact", "exit_code": code, "result": payload})

	# coverage mismatch
	t5 = fresh_copy("coverage_mismatch")
	m = json.load(open(os.path.join(t5, "manifest.json"), encoding="utf-8"))
	m["coverage"]["evidence_rows"] = 81
	json.dump(m, open(os.path.join(t5, "manifest.json"), "w"), indent=2, sort_keys=True)
	code, payload = run_validator(t5)
	results.append({"case": "coverage_mismatch", "exit_code": code, "result": payload})

	# dangling delta evidence_id
	t6 = fresh_copy("delta_dangling")
	dr = os.path.join(t6, "delta-register.jsonl")
	delta = json.loads(open(dr, encoding="utf-8").readline())
	delta["evidence_id"] = "EV-WP02-META-INVALID"
	open(dr, "w", encoding="utf-8").write(json.dumps(delta) + "\n")
	code, payload = run_validator(t6)
	results.append({"case": "delta_dangling_evidence_id", "exit_code": code, "result": payload})

	# observed line-count only
	t7 = fresh_copy("observed_line_count")
	evlines = open(os.path.join(t7, "evidence.jsonl"), encoding="utf-8").read().splitlines()
	row = json.loads(evlines[0])
	row["observed"] = "lines=99"
	evlines[0] = json.dumps(row, ensure_ascii=False)
	open(os.path.join(t7, "evidence.jsonl"), "w", encoding="utf-8").write("\n".join(evlines) + "\n")
	code, payload = run_validator(t7)
	results.append({"case": "observed_line_count_only", "exit_code": code, "result": payload})

	# uncovered feature ID in fixture map
	t8 = fresh_copy("fixture_coverage_gap")
	ftsv = os.path.join(t8, "fixtures/fixture-to-features.tsv")
	lines = open(ftsv, encoding="utf-8").read().splitlines()
	lines = [ln for ln in lines if not ln.endswith("\tF-24") and ln != "F-24"]
	open(ftsv, "w", encoding="utf-8").write("\n".join(lines) + "\n")
	code, payload = run_validator(t8)
	results.append({"case": "fixture_coverage_gap", "exit_code": code, "result": payload})

	# evidence references unknown fixture
	t9 = fresh_copy("evidence_unknown_fixture")
	evlines = open(os.path.join(t9, "evidence.jsonl"), encoding="utf-8").read().splitlines()
	row = json.loads(evlines[0])
	row["fixture_id"] = "FIX-A04-NO-SUCH"
	evlines[0] = json.dumps(row, ensure_ascii=False)
	open(os.path.join(t9, "evidence.jsonl"), "w", encoding="utf-8").write("\n".join(evlines) + "\n")
	code, payload = run_validator(t9)
	results.append({"case": "evidence_unknown_fixture", "exit_code": code, "result": payload})

	# evidence path outside fixture scope
	t10 = fresh_copy("evidence_fixture_scope")
	evlines = open(os.path.join(t10, "evidence.jsonl"), encoding="utf-8").read().splitlines()
	for i, ln in enumerate(evlines):
		row = json.loads(ln)
		if row.get("requirement_id") == "F-78":
			row["fixture_id"] = "FIX-A04-SRC-CONFIG"
			evlines[i] = json.dumps(row, ensure_ascii=False)
			break
	open(os.path.join(t10, "evidence.jsonl"), "w", encoding="utf-8").write("\n".join(evlines) + "\n")
	code, payload = run_validator(t10)
	results.append({"case": "evidence_fixture_scope", "exit_code": code, "result": payload})

	# fixture locator does not resolve
	t11 = fresh_copy("fixture_locator_unresolved")
	fr = os.path.join(t11, "fixtures/fixture-register.jsonl")
	rows = [json.loads(l) for l in open(fr, encoding="utf-8") if l.strip()]
	for r in rows:
		if r["fixture_id"] == "FIX-A04-RUNTIME-DIST":
			r["locator"] = "/no/such/rea-runtime-dist-path"
	fr_out = "\n".join(json.dumps(r, ensure_ascii=False) for r in rows) + "\n"
	open(fr, "w", encoding="utf-8").write(fr_out)
	code, payload = run_validator(t11)
	results.append({"case": "fixture_locator_unresolved", "exit_code": code, "result": payload})

	# feature_ids_rule resolves to zero IDs
	t12 = fresh_copy("fixture_rule_resolves_zero")
	fr = os.path.join(t12, "fixtures/fixture-register.jsonl")
	rows = [json.loads(l) for l in open(fr, encoding="utf-8") if l.strip()]
	for r in rows:
		if r["fixture_id"] == "FIX-A04-DOC-FIREFLY-PINNED":
			r.pop("feature_ids", None)
			r["feature_ids_rule"] = "no mechanical ids"
	rows_out = "\n".join(json.dumps(r, ensure_ascii=False) for r in rows) + "\n"
	open(fr, "w", encoding="utf-8").write(rows_out)
	code, payload = run_validator(t12)
	results.append({"case": "fixture_rule_resolves_zero", "exit_code": code, "result": payload})

	summary = {
		"untampered_exit_0": results[0]["exit_code"] == 0,
		"negative_controls_nonzero": all(r["exit_code"] != 0 for r in results[1:]),
		"cases": results,
		"results_digest": hashlib.sha256(json.dumps(results, sort_keys=True).encode()).hexdigest(),
	}
	json.dump(summary, open(RESULTS, "w"), indent=2, sort_keys=True)
	print(json.dumps({k: summary[k] for k in ("untampered_exit_0", "negative_controls_nonzero", "results_digest")}, sort_keys=True))
	return 0 if summary["untampered_exit_0"] and summary["negative_controls_nonzero"] else 1


if __name__ == "__main__":
	raise SystemExit(main())