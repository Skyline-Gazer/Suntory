#!/usr/bin/env python3
"""§14 TDD transcript helpers for WP-06."""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import tarfile
import tempfile

from wp06_config import REPO_ROOT, TDD_RED_BASELINE_COMMIT, WP06_ROOT

WP06_PREFIX = "docs/audit/retrospective-2026-12/wp-06"
REL_ROOT = WP06_PREFIX
VALIDATE = os.path.join(WP06_ROOT, "scripts", "validate_handoff.py")
RED_DEMONSTRATES = (
	"validator refuses an absent handoff at the G05 base; not a mapping regression"
)


def transcript_path(root: str | None = None) -> str:
	return os.path.join(root or WP06_ROOT, "validation", "tdd-transcript.txt")


def run_validate_summary(
	root: str,
	git_commit: str,
	json_out: str | None = None,
	*,
	p1_commit: str | None = None,
	require_handoff: bool = False,
) -> tuple[int, dict]:
	own_tmp = False
	if not json_out:
		fd, json_out = tempfile.mkstemp(suffix=".json")
		os.close(fd)
		own_tmp = True
	cmd = ["python3", VALIDATE, "--root", root, "--git-commit", git_commit, "--json-out", json_out]
	if p1_commit:
		cmd.extend(["--p1-commit", p1_commit])
	if require_handoff:
		cmd.append("--require-handoff")
	proc = subprocess.run(cmd, capture_output=True, text=True, cwd=REPO_ROOT)
	line = (proc.stdout or "").strip().splitlines()[-1] if proc.stdout else ""
	try:
		metrics = json.loads(line) if line.startswith("{") else {"ok": False, "failures": -1, "checks": -1}
	except json.JSONDecodeError:
		metrics = {"ok": False, "failures": -1, "checks": -1}
	if own_tmp:
		os.unlink(json_out)
	return proc.returncode, metrics


def parse_transcript_blocks(text: str) -> tuple[int | None, dict | None, int | None, dict | None]:
	section: str | None = None
	red_exit = green_exit = None
	red_metrics = green_metrics = None
	for line in text.splitlines():
		if line.startswith("## RED"):
			section = "red"
			continue
		if line.startswith("## GREEN"):
			section = "green"
			continue
		m_exit = re.match(r"^exit=(\d+)$", line.strip())
		if m_exit and section:
			if section == "red":
				red_exit = int(m_exit.group(1))
			else:
				green_exit = int(m_exit.group(1))
			continue
		if line.startswith("{") and section in ("red", "green"):
			metrics = json.loads(line)
			if section == "red":
				red_metrics = metrics
			else:
				green_metrics = metrics
	return red_exit, red_metrics, green_exit, green_metrics


def capture_revision_from_transcript(text: str) -> str | None:
	m = re.search(r"^capture_revision: ([0-9a-f]{40})$", text, re.MULTILINE)
	return m.group(1) if m else None


def materialize_wp06_at_commit(commit: str) -> tuple[str, str]:
	tmp = tempfile.mkdtemp(prefix="wp06-tdd-")
	proc = subprocess.run(
		["git", "-C", REPO_ROOT, "archive", commit, WP06_PREFIX],
		capture_output=True,
		check=True,
	)
	tar_path = os.path.join(tmp, "wp06.tar")
	open(tar_path, "wb").write(proc.stdout)
	with tarfile.open(tar_path, "r:*") as tar:
		tar.extractall(tmp)
	os.unlink(tar_path)
	root = os.path.join(tmp, "docs", "audit", "retrospective-2026-12", "wp-06")
	return root, tmp


def transcript_matches_validator(root: str) -> bool:
	path = transcript_path(root)
	if not os.path.isfile(path):
		return False
	text = open(path, encoding="utf-8").read()
	red_exit, red_metrics, green_exit, green_metrics = parse_transcript_blocks(text)
	if not all([red_metrics, green_metrics, red_exit is not None, green_exit is not None]):
		return False
	commit = capture_revision_from_transcript(text)
	if not commit:
		return False
	head = subprocess.check_output(["git", "-C", REPO_ROOT, "rev-parse", "HEAD"]).decode().strip()
	if (
		subprocess.run(
			["git", "-C", REPO_ROOT, "merge-base", "--is-ancestor", commit, head],
			capture_output=True,
		).returncode
		!= 0
	):
		return False
	mat_root, mat_tmp = materialize_wp06_at_commit(commit)
	try:
		live_red_exit, live_red = run_validate_summary(mat_root, TDD_RED_BASELINE_COMMIT)
		live_green_exit, live_green = run_validate_summary(mat_root, commit, p1_commit=commit)
	finally:
		shutil.rmtree(mat_tmp, ignore_errors=True)
	if live_red_exit != red_exit or live_green_exit != green_exit:
		return False
	for key in ("ok", "failures", "checks"):
		if red_metrics.get(key) != live_red.get(key):
			return False
		if green_metrics.get(key) != live_green.get(key):
			return False
	return True


def derive_tdd_classification(
	*,
	reproducible: bool,
	red_metrics: dict | None,
	green_metrics: dict | None,
	controls_all_pass: bool,
) -> str:
	if not reproducible:
		return "NOT_VERIFIED_ORDER"
	if not controls_all_pass:
		return "NOT_VERIFIED_ORDER"
	if not red_metrics or not green_metrics:
		return "NOT_VERIFIED_ORDER"
	if red_metrics.get("ok") is not False:
		return "NOT_VERIFIED_ORDER"
	if green_metrics.get("ok") is not True:
		return "NOT_VERIFIED_ORDER"
	if (red_metrics.get("failures") or 0) < 1:
		return "NOT_VERIFIED_ORDER"
	return "DEMONSTRATED_TDD"


def red_demonstrates_line() -> str:
	return RED_DEMONSTRATES