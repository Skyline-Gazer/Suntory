"""Git-blob anchoring helpers for audit evidence rows."""
from __future__ import annotations

import hashlib
import json
import os
import re
import subprocess
from typing import Optional

from attempt02_config import FROZEN_WP01_HANDOFF_COMMIT, REPO_ROOT

JSONL_RANGE_RE = re.compile(r"^jsonl-(\d+)-(\d+)$")
GITHUB_COMMENT_URL_RE = re.compile(
	r"^https://github\.com/[^/]+/[^/]+/(issues|pull)/\d+#issuecomment-\d+$",
)


def git_cat(commit: str, path: str) -> bytes:
	return subprocess.check_output(
		["git", "show", f"{commit}:{path}"],
		cwd=REPO_ROOT,
		stderr=subprocess.DEVNULL,
	)


def path_exists_at(commit: str, path: str, *, at_git: str | None = None) -> bool:
	try:
		if commit == "frozen-wp01-cutoff":
			if at_git:
				git_cat(at_git, path)
			else:
				full = os.path.join(REPO_ROOT, path)
				if not os.path.isfile(full):
					return False
		else:
			git_cat(commit, path)
		return True
	except subprocess.CalledProcessError:
		return False
	except OSError:
		return False


def sha256_blob_at(commit: str, path: str) -> Optional[str]:
	try:
		data = git_cat(commit, path)
	except subprocess.CalledProcessError:
		return None
	return hashlib.sha256(data).hexdigest()


def lines_at(commit: str, path: str, *, at_git: str | None = None) -> list[str]:
	return file_text_at(commit, path, at_git=at_git).splitlines()


def frozen_wp01_pin_bytes(path: str) -> bytes:
	return git_cat(FROZEN_WP01_HANDOFF_COMMIT, path)


def frozen_wp01_bytes_at_validation(path: str, at_git: str | None) -> bytes:
	if os.environ.get("WP03_NC_FROZEN_WP01_MUTATED") == "1" and path.endswith("api-issue-comments.jsonl"):
		return frozen_wp01_pin_bytes(path) + b"\n# nc_frozen_wp01_blob_unchanged\n"
	if at_git:
		return git_cat(at_git, path)
	return open(os.path.join(REPO_ROOT, path), "rb").read()


def file_text_at(commit: str, path: str, *, at_git: str | None = None) -> str:
	"""Raw UTF-8 text for a repo path at a git commit or frozen-wp01-cutoff."""
	if commit == "frozen-wp01-cutoff":
		return frozen_wp01_bytes_at_validation(path, at_git).decode("utf-8", errors="replace")
	return git_cat(commit, path).decode("utf-8", errors="replace")


def jsonl_records(commit: str, path: str, *, at_git: str | None = None) -> list[str]:
	"""Non-empty physical lines of a JSONL file (one JSON value per line)."""
	return [line for line in file_text_at(commit, path, at_git=at_git).splitlines() if line.strip()]


def jsonl_record_objects(commit: str, path: str, line_range: str, *, at_git: str | None = None) -> list[dict] | None:
	m = JSONL_RANGE_RE.match(line_range)
	if not m:
		return None
	a, b = int(m.group(1)), int(m.group(2))
	records = jsonl_records(commit, path, at_git=at_git)
	if a < 1 or b > len(records) or a > b:
		return None
	out: list[dict] = []
	for i in range(a, b + 1):
		try:
			obj = json.loads(records[i - 1])
		except json.JSONDecodeError:
			return None
		if not isinstance(obj, dict):
			return None
		out.append(obj)
	return out


def html_url_for_jsonl_range(commit: str, path: str, line_range: str, *, at_git: str | None = None) -> str | None:
	objs = jsonl_record_objects(commit, path, line_range, at_git=at_git)
	if not objs:
		return None
	urls = [obj.get("html_url") for obj in objs]
	if not all(isinstance(u, str) and u for u in urls):
		return None
	unique = set(urls)
	if len(unique) != 1:
		return None
	return urls[0]


def jsonl_record_search_text(line: str) -> str:
	try:
		obj = json.loads(line)
	except json.JSONDecodeError:
		return line
	body = obj.get("body")
	if isinstance(body, str):
		return body
	return line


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
			if compact[:40] in line or (
				len(compact) > 40
				and compact[:40]
				in flat[max(0, sum(len(l) + 1 for l in lines[:i]) - 20) :]
			):
				start = i + 1
				end = min(len(lines), i + max_window)
				return f"{start}-{end}", "\n".join(lines[i:end])[:500]
	for i, line in enumerate(lines):
		if needle and needle[: min(30, len(needle))] in line:
			start = i + 1
			end = min(len(lines), i + max_window)
			return f"{start}-{end}", "\n".join(lines[i:end])[:500]
	return "", ""


def quote_in_range(
	commit: str, path: str, line_range: str, quote: str, *, at_git: str | None = None
) -> bool:
	if not quote or not line_range:
		return False
	m = re.match(r"^(\d+)-(\d+)$", line_range)
	if not m:
		return False
	a, b = int(m.group(1)), int(m.group(2))
	lines = lines_at(commit, path, at_git=at_git)
	if a < 1 or b > len(lines) or a > b:
		return False
	slice_text = "\n".join(lines[a - 1 : b])
	return _quote_in_text(slice_text, quote)


def _quote_in_text(slice_text: str, quote: str) -> bool:
	return quote[: min(60, len(quote))] in slice_text or re.sub(r"\s+", " ", quote)[:60] in re.sub(
		r"\s+", " ", slice_text
	)


def quote_in_jsonl_range(
	commit: str, path: str, line_range: str, quote: str, *, at_git: str | None = None
) -> bool:
	"""jsonl-N-M: 1-based inclusive JSONL record numbers; anchor must appear in those records."""
	if not quote or not line_range:
		return False
	m = JSONL_RANGE_RE.match(line_range)
	if not m:
		return False
	if not path.endswith(".jsonl"):
		return False
	a, b = int(m.group(1)), int(m.group(2))
	records = jsonl_records(commit, path, at_git=at_git)
	if a < 1 or b > len(records) or a > b:
		return False
	parts = [jsonl_record_search_text(records[i - 1]) for i in range(a, b + 1)]
	return _quote_in_text("\n".join(parts), quote)


def claim_quote_in_jsonl_range(
	commit: str, path: str, line_range: str, claim_quote: str, *, at_git: str | None = None
) -> bool:
	return quote_in_jsonl_range(commit, path, line_range, claim_quote, at_git=at_git)


def tsv_row_anchor(commit: str, path: str, key_col: str, key_val: str) -> tuple[int, str, dict[str, str]]:
	import csv

	text = git_cat(commit, path).decode("utf-8")
	reader = csv.DictReader(text.splitlines(), delimiter="\t")
	for row_num, row in enumerate(reader, start=2):
		if row.get(key_col) == key_val:
			return row_num, f"{row_num}-{row_num}", row
	raise KeyError(f"{key_val} not in {path}@{commit}")


def issue_comment_by_id(comment_id: str, comments_path: str) -> tuple[str, str, int]:
	for line_no, line in enumerate(open(comments_path, encoding="utf-8"), start=1):
		row = json.loads(line)
		if str(row.get("id")) == str(comment_id):
			body = row.get("body") or ""
			return body, f"jsonl-{line_no}-{line_no}", body
	raise KeyError(comment_id)