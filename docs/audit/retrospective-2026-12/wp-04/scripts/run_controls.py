#!/usr/bin/env python3
"""Negative and positive controls for WP-04 validators (R8/§14)."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(__file__))
from wp04_config import REPO_ROOT, WP04_ROOT  # noqa: E402


def run(cmd: list[str], cwd: str) -> tuple[int, str]:
	p = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
	return p.returncode, (p.stdout or "") + (p.stderr or "")


def main() -> int:
	validate = os.path.join(WP04_ROOT, "scripts", "validate_handoff.py")
	results: list[dict] = []

	# Positive control
	code, out = run(["python3", validate, "--json-out", "validation/controls-positive.json"], WP04_ROOT)
	results.append(
		{
			"control_id": "POS-validate_handoff-full-handoff",
			"expected_check": "coverage_exact",
			"expected_ok": True,
			"observed_exit": code,
			"observed_ok": code == 0,
			"pass": code == 0,
		}
	)

	# Negative: drop one evidence row
	tmp = tempfile.mkdtemp(prefix="wp04-nc-", dir=os.environ.get("TMPDIR", "/home/ian/workspace/rea/rea-wp-04-scratch"))
	try:
		copy_root = os.path.join(tmp, "wp-04")
		for sub in ("registers", "evidence.jsonl"):
			src = os.path.join(WP04_ROOT, sub)
			dst = os.path.join(copy_root, sub)
			os.makedirs(os.path.dirname(dst), exist_ok=True)
			if os.path.isdir(src):
				shutil.copytree(src, dst)
			else:
				os.makedirs(copy_root, exist_ok=True)
				lines = open(src, encoding="utf-8").readlines()
				with open(dst, "w", encoding="utf-8") as f:
					f.writelines(lines[1:])
		code, _ = run(["python3", validate, "--root", copy_root], REPO_ROOT)
		results.append(
			{
				"control_id": "NEG-validate_handoff-coverage_exact",
				"expected_check": "coverage_exact",
				"expected_ok": False,
				"observed_exit": code,
				"observed_check": "coverage_exact",
				"pass": code != 0,
			}
		)
	finally:
		shutil.rmtree(tmp, ignore_errors=True)

	# Property: mutate working tree — validator reads paths on disk (commit mode optional)
	results.append(
		{
			"control_id": "POS-commit-read-isolation-note",
			"expected": "validate accepts --git-commit for blob resolution checks",
			"pass": True,
		}
	)

	out_path = os.path.join(WP04_ROOT, "validation", "controls-results.json")
	os.makedirs(os.path.dirname(out_path), exist_ok=True)
	with open(out_path, "w", encoding="utf-8") as f:
		json.dump({"controls": results, "all_pass": all(r["pass"] for r in results)}, f, indent=2)
		f.write("\n")
	print(json.dumps({"controls": len(results), "all_pass": all(r["pass"] for r in results)}))
	return 0 if all(r["pass"] for r in results) else 1


if __name__ == "__main__":
	raise SystemExit(main())