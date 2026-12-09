"""Git-blob anchoring helpers for audit evidence rows."""
from __future__ import annotations

import hashlib
import re
import subprocess
from typing import Optional

from attempt02_config import REPO_ROOT


def git_cat(commit: str, path: str) -> bytes:
	return subprocess.check_output(
		["git", "show", f"{commit}:{path}"],
		cwd=REPO_ROOT,
		stderr=subprocess.DEVNULL,
	)


def path_exists_at(commit: str, path: str) -> bool:
	try:
		git_cat(commit, path)
		return True
	except subprocess.CalledProcessError:
		return False


def sha256_blob_at(commit: str, path: str) -> Optional[str]:
	try:
		data = git_cat(commit, path)
	except subprocess.CalledProcessError:
		return None
	return hashlib.sha256(data).hexdigest()


def lines_at(commit: str, path: str) -> list[str]:
	return git_cat(commit, path).decode("utf-8", errors="replace").splitlines()


def line_range_for_substring(
	commit: str, path: str, needle: str, *, max_window: int = 12
) -> tuple[str, str]:
	"""Return (1-based inclusive range, matched text)."""
	lines = lines_at(commit, path)
	flat = "\n".join(lines)
	if needle and needle in flat:
		# find line containing start of needle
		compact = needle[:80]
		for i, line in enumerate(lines):
			if compact[:40] in line or (len(compact) > 40 and compact[:40] in flat[max(0, sum(len(l) + 1 for l in lines[:i]) - 20) :]):
				start = i + 1
				end = min(len(lines), i + max_window)
				return f"{start}-{end}", "\n".join(lines[i:end])[:500]
	for i, line in enumerate(lines):
		if needle and needle[: min(30, len(needle))] in line:
			start = i + 1
			end = min(len(lines), i + max_window)
			return f"{start}-{end}", "\n".join(lines[i:end])[:500]
	return "", ""


def quote_in_range(commit: str, path: str, line_range: str, quote: str) -> bool:
	if not quote or not line_range:
		return False
	m = re.match(r"^(\d+)-(\d+)$", line_range)
	if not m:
		return False
	a, b = int(m.group(1)), int(m.group(2))
	lines = lines_at(commit, path)
	slice_text = "\n".join(lines[a - 1 : b])
	return quote[: min(60, len(quote))] in slice_text or re.sub(r"\s+", " ", quote)[:60] in re.sub(
		r"\s+", " ", slice_text
	)


def tsv_row_anchor(commit: str, path: str, key_col: str, key_val: str) -> tuple[int, str, dict[str, str]]:
	import csv

	text = git_cat(commit, path).decode("utf-8")
	reader = csv.DictReader(text.splitlines(), delimiter="\t")
	for row_num, row in enumerate(reader, start=2):
		if row.get(key_col) == key_val:
			return row_num, f"{row_num}-{row_num}", row
	raise KeyError(f"{key_val} not in {path}@{commit}")


def issue_comment_by_id(comment_id: str, comments_path: str) -> tuple[str, str, int]:
	import json

	for line_no, line in enumerate(open(comments_path, encoding="utf-8"), start=1):
		row = json.loads(line)
		if str(row.get("id")) == str(comment_id):
			body = row.get("body") or ""
			return body, f"jsonl-{line_no}-{line_no}", body
	raise KeyError(comment_id)