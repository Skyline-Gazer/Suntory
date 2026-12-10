#!/usr/bin/env python3
"""Negative/positive controls for WP-06 validator."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(__file__))
from tdd_transcript_util import (  # noqa: E402
	RED_DEMONSTRATES,
	derive_tdd_classification,
	parse_transcript_blocks,
	transcript_matches_validator,
	transcript_path,
)
from wp06_config import REPO_ROOT, WP06_ROOT

SCRATCH = os.environ.get("TMPDIR", "/home/ian/workspace/tmp/scratch/audit-archive/wp06-principal")
VALIDATE = os.path.join(WP06_ROOT, "scripts", "validate_handoff.py")


def run_validate(root: str, commit: str, p1: str | None = None) -> dict:
	fd, out = tempfile.mkstemp(suffix=".json")
	os.close(fd)
	try:
		cmd = ["python3", VALIDATE, "--root", root, "--git-commit", commit, "--json-out", out]
		if p1:
			cmd.extend(["--p1-commit", p1])
		subprocess.run(cmd, capture_output=True, text=True)
		return json.load(open(out, encoding="utf-8"))
	finally:
		os.unlink(out)


def failure_checks(res: dict) -> set[str]:
	return {f["check"] for f in res.get("failures", [])}


def copy_handoff(dest: str) -> None:
	if os.path.isdir(dest):
		shutil.rmtree(dest)
	shutil.copytree(WP06_ROOT, dest, ignore=shutil.ignore_patterns("handoff-commit.json"))


def main() -> int:
	os.makedirs(SCRATCH, exist_ok=True)
	producer = subprocess.check_output(["git", "-C", REPO_ROOT, "rev-parse", "HEAD"]).decode().strip()
	p1 = (os.environ.get("WP06_P1_COMMIT") or producer).strip()
	controls: list[dict] = []

	pos = run_validate(WP06_ROOT, producer, p1)
	controls.append(
		{
			"control_id": "POS-validate-full-handoff",
			"expected_check": "ok",
			"observed_checks_failed": sorted(failure_checks(pos)),
			"pass": pos.get("ok") is True,
		}
	)

	tmp = tempfile.mkdtemp(prefix="wp06-ctl-", dir=SCRATCH)
	try:
		root = os.path.join(tmp, "wp06")
		copy_handoff(root)
		ev = os.path.join(root, "evidence.jsonl")
		lines = open(ev, encoding="utf-8").readlines()
		open(ev, "w", encoding="utf-8").writelines(lines[1:])
		neg = run_validate(root, producer)
		controls.append(
			{
				"control_id": "NEG-coverage_set_equality",
				"expected_check": "coverage_set_equality",
				"observed_checks_failed": sorted(failure_checks(neg)),
				"pass": "coverage_set_equality" in failure_checks(neg),
			}
		)

		copy_handoff(root)
		manifest = json.load(open(os.path.join(root, "manifest.json"), encoding="utf-8"))
		manifest["artifacts"].append(
			{"path": "validation/never-committed.txt", "bytes": 0, "sha256": "0" * 64}
		)
		json.dump(manifest, open(os.path.join(root, "manifest.json"), "w"), indent=2)
		neg_blob = run_validate(root, producer)
		controls.append(
			{
				"control_id": "NEG-manifest_digest_blob",
				"expected_check": "manifest_digest_blob",
				"observed_checks_failed": sorted(failure_checks(neg_blob)),
				"pass": "manifest_digest_blob" in failure_checks(neg_blob),
			}
		)

		copy_handoff(root)
		manifest_path = os.path.join(root, "manifest.json")
		manifest = json.load(open(manifest_path, encoding="utf-8"))
		manifest["output_commit_ref"] = producer
		json.dump(manifest, open(manifest_path, "w"), indent=2)
		neg_manifest_commit = run_validate(root, producer)
		controls.append(
			{
				"control_id": "NEG-manifest_no_commit_fields",
				"expected_check": "manifest_no_commit_fields",
				"observed_checks_failed": sorted(failure_checks(neg_manifest_commit)),
				"pass": "manifest_no_commit_fields" in failure_checks(neg_manifest_commit),
			}
		)

		copy_handoff(root)
		open(os.path.join(root, "scripts", "_unlisted_probe.txt"), "w").write("probe\n")
		neg_tree = run_validate(root, producer)
		controls.append(
			{
				"control_id": "NEG-manifest_tree_complete",
				"expected_check": "manifest_tree_complete",
				"observed_checks_failed": sorted(failure_checks(neg_tree)),
				"pass": "manifest_tree_complete" in failure_checks(neg_tree),
			}
		)

		copy_handoff(root)
		ev_path = os.path.join(root, "evidence.jsonl")
		ev_rows = [json.loads(line) for line in open(ev_path, encoding="utf-8") if line.strip()]
		for row in ev_rows:
			if row.get("verification_type") == "control-registry":
				row["evidence_anchor_quote"] = row["evidence_anchor_quote"].replace(
					"Fail-closed", "Fail-open"
				)
				break
		with open(ev_path, "w", encoding="utf-8") as f:
			for row in ev_rows:
				f.write(json.dumps(row, ensure_ascii=False) + "\n")
		neg_anchor = run_validate(root, producer, p1)
		controls.append(
			{
				"control_id": "NEG-evidence_anchor_literal",
				"expected_check": "evidence_anchor_literal",
				"observed_checks_failed": sorted(failure_checks(neg_anchor)),
				"pass": "evidence_anchor_literal" in failure_checks(neg_anchor),
			}
		)

		copy_handoff(root)
		ev_rows = [json.loads(line) for line in open(ev_path, encoding="utf-8") if line.strip()]
		for row in ev_rows:
			if row.get("invocation_token") == "run_package_tests WP-02":
				row["invocation_token"] = "run_package_tests WP-99"
				break
		with open(ev_path, "w", encoding="utf-8") as f:
			for row in ev_rows:
				f.write(json.dumps(row, ensure_ascii=False) + "\n")
		neg_inv = run_validate(root, producer, p1)
		controls.append(
			{
				"control_id": "NEG-invocation_literal",
				"expected_check": "invocation_literal",
				"observed_checks_failed": sorted(failure_checks(neg_inv)),
				"pass": "invocation_literal" in failure_checks(neg_inv),
			}
		)

		copy_handoff(root)
		ev_rows = [json.loads(line) for line in open(ev_path, encoding="utf-8") if line.strip()]
		dangling = "e7ee8cf8dd72b35766b19090b80bb355dedba8ac"
		for row in ev_rows:
			if row.get("stable_id") == "TC:0006":
				row["source_commit"] = dangling
				break
		with open(ev_path, "w", encoding="utf-8") as f:
			for row in ev_rows:
				f.write(json.dumps(row, ensure_ascii=False) + "\n")
		neg_reach = run_validate(root, producer, p1)
		controls.append(
			{
				"control_id": "NEG-source_commit_reachable",
				"expected_check": "source_commit_reachable",
				"observed_checks_failed": sorted(failure_checks(neg_reach)),
				"pass": "source_commit_reachable" in failure_checks(neg_reach),
			}
		)

		handoff = os.path.join(root, "handoff-commit.json")
		if os.path.isfile(handoff):
			h = json.load(open(handoff, encoding="utf-8"))
			h["manifest_sha256"] = "0" * 64
			json.dump(h, open(handoff, "w"), indent=2)
			neg_handoff = run_validate(root, producer)
			controls.append(
				{
					"control_id": "NEG-handoff_digest_binding",
					"expected_check": "handoff_digest_binding",
					"observed_checks_failed": sorted(failure_checks(neg_handoff)),
					"pass": "handoff_digest_binding" in failure_checks(neg_handoff),
				}
			)
	finally:
		shutil.rmtree(tmp, ignore_errors=True)

	repro = transcript_matches_validator(WP06_ROOT)
	text = open(transcript_path(), encoding="utf-8").read()
	_, red_m, _, green_m = parse_transcript_blocks(text)
	all_pass = all(c["pass"] for c in controls)
	classification = derive_tdd_classification(
		reproducible=repro,
		red_metrics=red_m,
		green_metrics=green_m,
		controls_all_pass=all_pass,
	)
	out = {
		"controls": controls,
		"pass_count": sum(1 for c in controls if c["pass"]),
		"tdd_classification": classification,
		"red_demonstrates": RED_DEMONSTRATES,
		"tdd_transcript_reproducible": repro,
	}
	os.makedirs(os.path.join(WP06_ROOT, "validation"), exist_ok=True)
	json.dump(out, open(os.path.join(WP06_ROOT, "validation", "controls-results.json"), "w"), indent=2)
	print(json.dumps(out, indent=2))
	return 0 if all_pass else 1


if __name__ == "__main__":
	raise SystemExit(main())