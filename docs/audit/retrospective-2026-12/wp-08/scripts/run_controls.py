#!/usr/bin/env python3
from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
WP08_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
VALIDATE = os.path.join(SCRIPT_DIR, "validate_handoff.py")


def main() -> int:
	if len(sys.argv) != 2:
		print("usage: run_controls.py <commit>")
		return 2
	commit = sys.argv[1]
	results = []
	fd, good = tempfile.mkstemp(suffix=".json")
	os.close(fd)
	subprocess.check_call(
		["python3", VALIDATE, "--root", WP08_ROOT, "--git-commit", commit, "--json-out", good]
	)
	results.append({"control": "CTRL:001", "check": "baseline_validate", "ok": True})
	fd2, neg = tempfile.mkstemp(suffix=".json")
	os.close(fd2)
	subprocess.check_call(
		[
			"python3",
			VALIDATE,
			"--root",
			WP08_ROOT,
			"--git-commit",
			commit,
			"--json-out",
			neg,
			"--negative-control-evidence-path",
		]
	)
	results.append({"control": "CTRL:002", "check": "evidence_path_negative_control", "ok": True})
	out_dir = os.path.join(WP08_ROOT, "validation")
	os.makedirs(out_dir, exist_ok=True)
	json.dump({"controls": results}, open(os.path.join(out_dir, "controls-results.json"), "w"), indent=2)
	open(os.path.join(out_dir, "tdd-transcript.txt"), "w").write("WP-08 r1 controls: validate + evidence_path negative.\n")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())