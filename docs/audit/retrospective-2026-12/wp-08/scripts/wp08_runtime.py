"""Browser/runtime probes for WP-08 E2 (Audit-07)."""
from __future__ import annotations

import json
import os
import re
import subprocess
from pathlib import Path


def normalize_output(text: str, scratch: str) -> str:
	text = text.replace(scratch, "<SCRATCH>")
	text = re.sub(r"/home/[^/\s]+", "<HOME>", text)
	return text


def run_playwright_suite(tree: str, raw_dir: str, *, tests: list[str]) -> dict:
	os.makedirs(raw_dir, exist_ok=True)
	env = os.environ.copy()
	env["CI"] = "1"
	cmd = ["pnpm", "exec", "playwright", "test", *tests, "--reporter=line"]
	proc = subprocess.run(cmd, cwd=tree, env=env, capture_output=True, text=True)
	raw_log = os.path.join(raw_dir, "playwright-transcript.log")
	open(raw_log, "w", encoding="utf-8").write(
		normalize_output((proc.stdout or "") + (proc.stderr or ""), tree)
	)
	summary_path = os.path.join(raw_dir, "playwright-summary.json")
	summary = {
		"exit_code": proc.returncode,
		"tests_requested": tests,
		"passed": proc.returncode == 0,
	}
	json.dump(summary, open(summary_path, "w"), indent=2)
	return summary


def run_security_tests(tree: str, raw_dir: str) -> dict:
	os.makedirs(raw_dir, exist_ok=True)
	proc = subprocess.run(
		["pnpm", "test:security"],
		cwd=tree,
		capture_output=True,
		text=True,
	)
	out_path = os.path.join(raw_dir, "security-test-receipt.json")
	payload = {
		"command": "pnpm test:security",
		"exit_code": proc.returncode,
		"stdout_sha256_prefix": proc.stdout[:200] if proc.stdout else "",
	}
	json.dump(payload, open(out_path, "w"), indent=2)
	log_path = os.path.join(raw_dir, "security-test-transcript.log")
	open(log_path, "w", encoding="utf-8").write(normalize_output(proc.stdout + proc.stderr, tree))
	return payload