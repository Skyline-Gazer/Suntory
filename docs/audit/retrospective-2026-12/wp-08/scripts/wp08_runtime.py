"""Browser/runtime probes for WP-08 E2 (Audit-07)."""
from __future__ import annotations

import json
import os
import re
import subprocess
import time

from git_evidence import lf_sha256_path

from wp08_anchors import execution_fields


def normalize_output(text: str, scratch: str) -> str:
	text = text.replace(scratch, "<SCRATCH>")
	text = re.sub(r"/home/[^/\s]+", "<HOME>", text)
	return text


def _parse_playwright_counts(text: str) -> tuple[int, int, int]:
	passed = failed = skipped = 0
	if m := re.search(r"(\d+)\s+passed", text):
		passed = int(m.group(1))
	if m := re.search(r"(\d+)\s+failed", text):
		failed = int(m.group(1))
	if m := re.search(r"(\d+)\s+skipped", text):
		skipped = int(m.group(1))
	return passed, failed, skipped


def run_playwright_suite(
	tree: str,
	raw_dir: str,
	*,
	tests: list[str],
	artifact: str,
) -> dict:
	os.makedirs(raw_dir, exist_ok=True)
	env = os.environ.copy()
	env["CI"] = "1"
	cmd = ["pnpm", "exec", "playwright", "test", *tests, "--reporter=line"]
	start = time.monotonic()
	proc = subprocess.run(cmd, cwd=tree, env=env, capture_output=True, text=True)
	elapsed_ms = int((time.monotonic() - start) * 1000)
	combined = (proc.stdout or "") + (proc.stderr or "")
	log_abs = os.path.join(raw_dir, f"playwright-{artifact}-transcript.log")
	open(log_abs, "w", encoding="utf-8").write(normalize_output(combined, tree))
	passed, failed, skipped = _parse_playwright_counts(combined)
	summary_path = os.path.join(raw_dir, f"playwright-{artifact}-summary.json")
	summary = {
		"command": " ".join(cmd),
		"tests_requested": tests,
		"exit_code": proc.returncode,
		"passed_count": passed,
		"failed_count": failed,
		"skipped_count": skipped,
		"duration_ms": elapsed_ms,
		"passed": proc.returncode == 0,
	}
	ex = execution_fields(
		command=" ".join(cmd),
		cwd=tree,
		exit_code=proc.returncode,
		raw_log_abs=log_abs,
	)
	summary.update(ex)
	json.dump(summary, open(summary_path, "w"), indent=2)
	summary["_summary_relpath"] = os.path.relpath(summary_path, raw_dir).replace("\\", "/")
	return summary


def run_security_tests(tree: str, raw_dir: str) -> dict:
	os.makedirs(raw_dir, exist_ok=True)
	cmd = ["pnpm", "test:security"]
	proc = subprocess.run(cmd, cwd=tree, capture_output=True, text=True)
	log_abs = os.path.join(raw_dir, "security-test-transcript.log")
	combined = (proc.stdout or "") + (proc.stderr or "")
	open(log_abs, "w", encoding="utf-8").write(normalize_output(combined, tree))
	fail_title = ""
	for line in combined.splitlines():
		if line.strip().startswith("✖ "):
			fail_title = line.strip().removeprefix("✖ ").split("(")[0].strip()
			break
	out_path = os.path.join(raw_dir, "security-test-receipt.json")
	payload = {
		"command": " ".join(cmd),
		"tests_requested": ["scripts/security-regressions.test.mjs"],
		"exit_code": proc.returncode,
		"failed_test_title": fail_title,
		"passed": proc.returncode == 0,
	}
	ex = execution_fields(
		command=" ".join(cmd),
		cwd=tree,
		exit_code=proc.returncode,
		raw_log_abs=log_abs,
	)
	payload.update(ex)
	json.dump(payload, open(out_path, "w"), indent=2)
	return payload