#!/usr/bin/env python3
"""Git blob anchors, LF digests, and anchor verification for WP-04 (OD-04)."""
from __future__ import annotations

import hashlib
import json
import os
import re
import subprocess
from dataclasses import dataclass

from wp04_config import REPO_ROOT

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
	return local_blob_sha256(path)


def file_lines(commit: str, path: str) -> list[str]:
	if blob_exists(commit, path):
		text = normalise_crlf(git_blob_raw(commit, path)).decode("utf-8")
		return text.splitlines()
	local = os.path.join(REPO_ROOT, path)
	if os.path.isfile(local):
		return normalise_crlf(open(local, "rb").read()).decode("utf-8").splitlines()
	return []


def local_blob_sha256(path: str) -> str | None:
	local = os.path.join(REPO_ROOT, path)
	if not os.path.isfile(local):
		return None
	return hashlib.sha256(normalise_crlf(open(local, "rb").read())).hexdigest()


@dataclass
class Anchor:
	line_range: str
	quote: str
	ok: bool


def parse_line_range(rng: str) -> tuple[int, int] | None:
	if not rng or not re.match(r"^\d+-\d+$", rng):
		return None
	a, b = rng.split("-", 1)
	return int(a), int(b)


def verify_anchor(commit: str, path: str, line_range: str, quote: str) -> bool:
	if not path:
		return False
	if not blob_exists(commit, path) and not os.path.isfile(os.path.join(REPO_ROOT, path)):
		return False
	if not quote:
		return False
	rng = parse_line_range(line_range)
	if not rng:
		return False
	lines = file_lines(commit, path)
	lo, hi = rng
	if lo < 1 or hi > len(lines):
		return False
	chunk = "\n".join(lines[lo - 1 : hi])
	return quote in chunk


def anchor_single_line(commit: str, path: str, line_no: int, max_quote: int = 500) -> Anchor:
	lines = file_lines(commit, path)
	if line_no < 1 or line_no > len(lines):
		return Anchor("", "", False)
	quote = lines[line_no - 1][:max_quote]
	rng = f"{line_no}-{line_no}"
	return Anchor(rng, quote, verify_anchor(commit, path, rng, quote))


def anchor_line_matching(commit: str, path: str, needle: str, max_quote: int = 500) -> Anchor:
	for i, line in enumerate(file_lines(commit, path), start=1):
		if needle in line:
			q = line[:max_quote]
			return Anchor(f"{i}-{i}", q, verify_anchor(commit, path, f"{i}-{i}", q))
	return Anchor("", "", False)


def anchor_multiline_search(commit: str, path: str, needle: str, span: int = 0, max_quote: int = 500) -> Anchor:
	lines = file_lines(commit, path)
	for i, line in enumerate(lines):
		if needle in line:
			lo = i + 1
			hi = min(len(lines), i + 1 + span)
			quote = "\n".join(lines[i:hi])[:max_quote]
			return Anchor(f"{lo}-{hi}", quote, verify_anchor(commit, path, f"{lo}-{hi}", quote))
	return Anchor("", "", False)


def blob_source_ref(commit: str, path: str) -> str:
	return GITHUB_BLOB.format(commit=commit, path=path)


def issue_source_ref(issue_num: int = 115, comment_id: int | None = None) -> str:
	if comment_id:
		return f"https://github.com/Skyline-Gazer/Suntory/issues/{issue_num}#issuecomment-{comment_id}"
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