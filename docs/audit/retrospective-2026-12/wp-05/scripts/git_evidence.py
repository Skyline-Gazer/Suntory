#!/usr/bin/env python3
"""Git blob anchors and LF digests for WP-05 (OD-04)."""
from __future__ import annotations

import hashlib
import json
import os
import re
import subprocess
from dataclasses import dataclass

from wp05_config import REPO_ROOT

GITHUB_BLOB = "https://github.com/Skyline-Gazer/Suntory/blob/{commit}/{path}"


def normalise_crlf(data: bytes) -> bytes:
	return data.replace(b"\r\n", b"\n").replace(b"\r", b"\n")


def git_blob_raw(commit: str, path: str) -> bytes:
	return subprocess.check_output(
		["git", "-C", REPO_ROOT, "show", f"{commit}:{path}"],
		stderr=subprocess.DEVNULL,
	)


def blob_exists(commit: str, path: str) -> bool:
	try:
		subprocess.check_output(
			["git", "-C", REPO_ROOT, "cat-file", "-e", f"{commit}:{path}"],
			stderr=subprocess.DEVNULL,
		)
		return True
	except subprocess.CalledProcessError:
		return False


def blob_sha256(commit: str, path: str) -> str | None:
	if blob_exists(commit, path):
		return hashlib.sha256(normalise_crlf(git_blob_raw(commit, path))).hexdigest()
	local = os.path.join(REPO_ROOT, path)
	if os.path.isfile(local):
		return hashlib.sha256(normalise_crlf(open(local, "rb").read())).hexdigest()
	return None


def committed_blob_sha256(commit: str, path: str) -> str | None:
	"""Digest from git object only (no working-tree fallback)."""
	if not blob_exists(commit, path):
		return None
	return hashlib.sha256(normalise_crlf(git_blob_raw(commit, path))).hexdigest()


def file_lines(commit: str, path: str) -> list[str]:
	if blob_exists(commit, path):
		text = normalise_crlf(git_blob_raw(commit, path)).decode("utf-8")
		return text.splitlines()
	local = os.path.join(REPO_ROOT, path)
	if os.path.isfile(local):
		return normalise_crlf(open(local, "rb").read()).decode("utf-8").splitlines()
	return []


@dataclass
class Anchor:
	line_range: str
	quote: str
	ok: bool


def verify_anchor(commit: str, path: str, line_range: str, quote: str) -> bool:
	if not path or not quote:
		return False
	if not re.match(r"^\d+-\d+$", line_range or ""):
		return False
	lo, hi = (int(x) for x in line_range.split("-", 1))
	lines = file_lines(commit, path)
	if lo < 1 or hi > len(lines):
		return False
	chunk = "\n".join(lines[lo - 1 : hi])
	return quote in chunk


def blob_source_ref(commit: str, path: str) -> str:
	return GITHUB_BLOB.format(commit=commit, path=path)


def issue_source_ref(issue_num: int = 115) -> str:
	return f"https://github.com/Skyline-Gazer/Suntory/issues/{issue_num}"


def write_tsv_lf(path: str, header: list[str], rows: list[list[str]]) -> None:
	import csv

	with open(path, "w", encoding="utf-8", newline="\n") as f:
		w = csv.writer(f, delimiter="\t", lineterminator="\n")
		w.writerow(header)
		for row in rows:
			w.writerow(row)


def load_json_at(commit: str, path: str) -> dict:
	return json.loads(normalise_crlf(git_blob_raw(commit, path)).decode("utf-8"))