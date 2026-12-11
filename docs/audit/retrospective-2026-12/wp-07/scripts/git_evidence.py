#!/usr/bin/env python3
"""Git blob anchors and LF digests for WP-07 (OD-04)."""
from __future__ import annotations

import hashlib
import json
import os
import re
import subprocess

from wp07_config import REPO_ROOT

GITHUB_BLOB = "https://github.com/Skyline-Gazer/Suntory/blob/{commit}/{path}"


def normalise_crlf(data: bytes) -> bytes:
	return data.replace(b"\r\n", b"\n").replace(b"\r", b"\n")


_REPORT_CHECKOUT_NEUTRAL = "0" * 40


def report_manifest_digest_bytes(data: bytes) -> str:
	"""SHA-256 for manifest report.md entries (reproduction checkout line is neutral)."""
	text = normalise_crlf(data).decode("utf-8")
	text = re.sub(
		r"^git checkout \S+$",
		f"git checkout {_REPORT_CHECKOUT_NEUTRAL}",
		text,
		count=1,
		flags=re.MULTILINE,
	)
	return hashlib.sha256(text.encode("utf-8")).hexdigest()


def report_manifest_digest_path(path: str) -> str:
	return report_manifest_digest_bytes(open(path, "rb").read())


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


def git_tree_sha(commit: str) -> str | None:
	try:
		return (
			subprocess.check_output(
				["git", "-C", REPO_ROOT, "rev-parse", f"{commit}^{{tree}}"],
				text=True,
				stderr=subprocess.DEVNULL,
			).strip()
			or None
		)
	except subprocess.CalledProcessError:
		return None


def write_tsv_lf(path: str, header: list[str], rows: list[list[str]]) -> None:
	import csv

	with open(path, "w", encoding="utf-8", newline="\n") as f:
		w = csv.writer(f, delimiter="\t", lineterminator="\n")
		w.writerow(header)
		for row in rows:
			w.writerow(row)


def load_json_at(commit: str, path: str) -> dict:
	return json.loads(normalise_crlf(git_blob_raw(commit, path)).decode("utf-8"))