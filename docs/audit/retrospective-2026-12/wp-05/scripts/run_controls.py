#!/usr/bin/env python3
"""Negative/positive controls for WP-05 validator."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(__file__))
from tdd_transcript_util import (  # noqa: E402
	derive_tdd_classification,
	parse_transcript_blocks,
	transcript_matches_validator,
	transcript_path,
)
from wp05_config import REPO_ROOT, WP05_ROOT

SCRATCH = os.environ.get("TMPDIR", "/home/ian/workspace/rea/rea-wp-05-scratch")
VALIDATE = os.path.join(WP05_ROOT, "scripts", "validate_handoff.py")


def run_validate(root: str, commit: str) -> dict:
	fd, out = tempfile.mkstemp(suffix=".json")
	os.close(fd)
	try:
		p = subprocess.run(
			["python3", VALIDATE, "--root", root, "--git-commit", commit, "--json-out", out],
			capture_output=True,
			text=True,
		)
		res = json.load(open(out, encoding="utf-8"))
		res["_exit"] = p.returncode
		return res
	finally:
		os.unlink(out)


def failure_checks(res: dict) -> set[str]:
	return {f["check"] for f in res.get("failures", [])}


def copy_handoff(dest: str) -> None:
	if os.path.isdir(dest):
		shutil.rmtree(dest)
	shutil.copytree(WP05_ROOT, dest, ignore=shutil.ignore_patterns("handoff-commit.json"))


def main() -> int:
	producer = subprocess.check_output(["git", "-C", REPO_ROOT, "rev-parse", "HEAD"]).decode().strip()
	controls: list[dict] = []

	pos = run_validate(WP05_ROOT, producer)
	controls.append(
		{
			"control_id": "POS-validate-full-handoff",
			"expected_check": "ok",
			"observed_checks_failed": sorted(failure_checks(pos)),
			"pass": pos.get("ok") is True,
		}
	)

	tmp = tempfile.mkdtemp(prefix="wp05-ctl-", dir=SCRATCH)
	try:
		root = os.path.join(tmp, "wp05")
		copy_handoff(root)
		ev = os.path.join(root, "evidence.jsonl")
		lines = open(ev, encoding="utf-8").readlines()
		open(ev, "w", encoding="utf-8").writelines(lines[1:])
		neg = run_validate(root, producer)
		obs = failure_checks(neg)
		controls.append(
			{
				"control_id": "NEG-coverage_set_equality",
				"expected_check": "coverage_set_equality",
				"observed_checks_failed": sorted(obs),
				"pass": "coverage_set_equality" in obs,
			}
		)

		copy_handoff(root)
		manifest = json.load(open(os.path.join(root, "manifest.json"), encoding="utf-8"))
		manifest["artifacts"].append(
			{
				"path": "validation/never-committed.txt",
				"bytes": 0,
				"sha256": "0" * 64,
			}
		)
		json.dump(manifest, open(os.path.join(root, "manifest.json"), "w"), indent=2)
		neg_blob = run_validate(root, producer)
		obs_blob = failure_checks(neg_blob)
		controls.append(
			{
				"control_id": "NEG-manifest_digest_blob",
				"expected_check": "manifest_digest_blob",
				"observed_checks_failed": sorted(obs_blob),
				"pass": "manifest_digest_blob" in obs_blob,
			}
		)

		copy_handoff(root)
		open(os.path.join(root, "scripts", "_unlisted_probe.txt"), "w").write("probe\n")
		neg_tree = run_validate(root, producer)
		obs_tree = failure_checks(neg_tree)
		controls.append(
			{
				"control_id": "NEG-manifest_tree_complete",
				"expected_check": "manifest_tree_complete",
				"observed_checks_failed": sorted(obs_tree),
				"pass": "manifest_tree_complete" in obs_tree,
			}
		)

		copy_handoff(root)
		tpath = transcript_path(root)
		text = open(tpath, encoding="utf-8").read()
		_red_e, red_m, _green_e, green_m = parse_transcript_blocks(text)
		if green_m:
			green_m["checks"] = int(green_m.get("checks", 0)) + 1
			lines = text.splitlines()
			out_lines: list[str] = []
			in_green = False
			for line in lines:
				if line.startswith("## GREEN"):
					in_green = True
					out_lines.append(line)
					continue
				if in_green and line.startswith("{") and "checks" in line:
					out_lines.append(json.dumps(green_m, separators=(",", ": ")))
					in_green = False
					continue
				if line.startswith("## ") and not line.startswith("## GREEN"):
					in_green = False
				out_lines.append(line)
			with open(tpath, "w", encoding="utf-8", newline="\n") as f:
				f.write("\n".join(out_lines) + "\n")
		neg_tdd = not transcript_matches_validator(root)
		controls.append(
			{
				"control_id": "NEG-tdd_transcript_current",
				"expected_check": "tdd_transcript_reproducible",
				"observed_checks_failed": [] if neg_tdd else ["tdd_transcript_reproducible"],
				"pass": neg_tdd,
			}
		)
	finally:
		shutil.rmtree(tmp, ignore_errors=True)

	repro = transcript_matches_validator(WP05_ROOT)
	text = open(transcript_path(), encoding="utf-8").read()
	_, red_m, _, green_m = parse_transcript_blocks(text)
	all_pass = all(c["pass"] for c in controls)
	classification = derive_tdd_classification(
		reproducible=repro,
		red_metrics=red_m,
		green_metrics=green_m,
		controls_all_pass=all_pass,
	)
	if classification == "DEMONSTRATED_TDD" and not repro:
		classification = "NOT_VERIFIED_ORDER"

	out = {
		"controls": controls,
		"pass_count": sum(1 for c in controls if c["pass"]),
		"tdd_classification": classification,
		"tdd_transcript_reproducible": repro,
	}
	json.dump(out, open(os.path.join(WP05_ROOT, "validation", "controls-results.json"), "w"), indent=2)
	print(json.dumps(out, indent=2))
	return 0 if all_pass else 1


if __name__ == "__main__":
	raise SystemExit(main())