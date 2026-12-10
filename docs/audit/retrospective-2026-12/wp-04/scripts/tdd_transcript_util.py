#!/usr/bin/env python3
"""Parse and verify §14 TDD transcript against delivered validate_handoff.py."""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import tarfile
import tempfile

from wp04_config import REPO_ROOT, WP04_ROOT

WP04_PREFIX = "docs/audit/retrospective-2026-12/wp-04"

VALIDATE = os.path.join(WP04_ROOT, "scripts", "validate_handoff.py")
REL_ROOT = "docs/audit/retrospective-2026-12/wp-04"


def transcript_path(root: str | None = None) -> str:
	base = root or WP04_ROOT
	return os.path.join(base, "validation", "tdd-transcript.txt")


def run_validate_summary(
	root: str, git_commit: str, json_out: str | None = None
) -> tuple[int, dict]:
	own_tmp = False
	if not json_out:
		fd, json_out = tempfile.mkstemp(suffix=".json")
		os.close(fd)
		own_tmp = True
	cmd = ["python3", VALIDATE, "--root", root, "--git-commit", git_commit, "--json-out", json_out]
	try:
		proc = subprocess.run(cmd, capture_output=True, text=True, cwd=REPO_ROOT)
	finally:
		if own_tmp:
			os.unlink(json_out)
	line = (proc.stdout or "").strip().splitlines()[-1] if proc.stdout else ""
	try:
		metrics = json.loads(line) if line.startswith("{") else {"ok": False, "failures": -1, "checks": -1}
	except json.JSONDecodeError:
		metrics = {"ok": False, "failures": -1, "checks": -1}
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


def materialize_wp04_at_commit(commit: str) -> tuple[str, str]:
	"""Extract wp-04 tree as committed so validator inputs match capture_revision."""
	tmp = tempfile.mkdtemp(prefix="wp04-tdd-")
	proc = subprocess.run(
		["git", "-C", REPO_ROOT, "archive", commit, WP04_PREFIX],
		capture_output=True,
		check=True,
	)
	tar_path = os.path.join(tmp, "wp04.tar")
	open(tar_path, "wb").write(proc.stdout)
	with tarfile.open(tar_path, "r:*") as tar:
		tar.extractall(tmp)
	os.unlink(tar_path)
	root = os.path.join(tmp, "docs", "audit", "retrospective-2026-12", "wp-04")
	return root, tmp


def transcript_matches_validator(root: str) -> bool:
	path = transcript_path(root)
	if not os.path.isfile(path):
		return False
	text = open(path, encoding="utf-8").read()
	red_exit, red_metrics, green_exit, green_metrics = parse_transcript_blocks(text)
	if not all([red_metrics, green_metrics, red_exit is not None, green_exit is not None]):
		return False
	from wp04_config import TDD_RED_BASELINE_COMMIT  # noqa: PLC0415

	green_commit = capture_revision_from_transcript(text)
	if not green_commit:
		return False

	head_commit = (
		subprocess.check_output(["git", "-C", REPO_ROOT, "rev-parse", "HEAD"], stderr=subprocess.DEVNULL)
		.decode()
		.strip()
	)
	handoff_path = os.path.join(root, "handoff-commit.json")
	green_materialize_commit = green_commit
	if os.path.isfile(handoff_path):
		expected = (json.load(open(handoff_path, encoding="utf-8")).get("producer_output_commit") or "").strip()
		if not expected:
			return False
		green_materialize_commit = expected
	elif green_commit != head_commit:
		return False

	live_red_exit, live_red = run_validate_summary(root, TDD_RED_BASELINE_COMMIT)
	fd, tmp_json = tempfile.mkstemp(suffix=".json")
	os.close(fd)
	try:
		if not os.path.isfile(handoff_path) and green_materialize_commit == head_commit:
			live_green_exit, live_green = run_validate_summary(root, green_materialize_commit, tmp_json)
		else:
			mat_root, mat_tmp = materialize_wp04_at_commit(green_materialize_commit)
			try:
				live_green_exit, live_green = run_validate_summary(
					mat_root, green_materialize_commit, tmp_json
				)
			finally:
				shutil.rmtree(mat_tmp, ignore_errors=True)
	finally:
		os.unlink(tmp_json)
	if live_green_exit != green_exit:
		return False
	for key in ("ok", "failures", "checks"):
		if green_metrics.get(key) != live_green.get(key):
			return False
	if os.path.isfile(handoff_path):
		return True
	if live_red_exit != red_exit:
		return False
	for key in ("ok", "failures", "checks"):
		if red_metrics.get(key) != live_red.get(key):
			return False
	return True