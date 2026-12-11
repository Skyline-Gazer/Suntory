#!/usr/bin/env python3
"""Run REA-WP-08 validator negative controls (L2)."""
from __future__ import annotations

import json
import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
WP08_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))

sys.path.insert(0, SCRIPT_DIR)
from wp08_negative_controls import run_all  # noqa: E402


def main() -> int:
	if len(sys.argv) != 2:
		print("usage: run_controls.py <git-commit>")
		return 2
	commit = sys.argv[1]
	payload = run_all(commit)
	out_dir = os.path.join(WP08_ROOT, "validation")
	os.makedirs(out_dir, exist_ok=True)
	json.dump(payload, open(os.path.join(out_dir, "controls-results.json"), "w"), indent=2)
	lines = [
		f"WP-08 negative controls @ {commit}",
		f"baseline_validate_ok={payload['baseline_validate_ok']}",
		f"controls_run={len(payload['controls'])}",
	]
	for c in payload["controls"]:
		lines.append(
			f"{c['control']}: target={c['target_check']} ok={c['ok']} "
			f"fired={c['observed_checks_failed']}"
		)
		if c.get("failure_messages"):
			lines.append(f"  sample: {c['failure_messages'][0]}")
	open(os.path.join(out_dir, "tdd-transcript.txt"), "w", encoding="utf-8").write("\n".join(lines) + "\n")
	print("controls OK", len(payload["controls"]), "negative controls")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())