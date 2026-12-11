"""OD-04 anchor helpers for WP-08 evidence rows."""
from __future__ import annotations

import hashlib
import os
import re
import subprocess

from git_evidence import file_lines_at_tree, lf_sha256_path, normalise_crlf
from wp08_config import BASELINE_B, PRODUCT_SOURCE, WP08_ROOT

GREP_HIT = re.compile(r"^(?P<path>[^:]+):(?P<line>\d+):(.*)$")


def product_git(*args: str) -> str:
	return subprocess.check_output(["git", "-C", PRODUCT_SOURCE, *args], text=True).strip()


def product_path_exists(rel: str, commit: str = BASELINE_B) -> bool:
	try:
		subprocess.check_call(
			["git", "-C", PRODUCT_SOURCE, "cat-file", "-e", f"{commit}:{rel}"],
			stdout=subprocess.DEVNULL,
			stderr=subprocess.DEVNULL,
		)
		return True
	except subprocess.CalledProcessError:
		return False


def line_range_valid(rel: str, line_range: str, commit: str = BASELINE_B) -> bool:
	if not line_range or not rel:
		return False
	m = re.match(r"^(\d+)(?:-(\d+))?$", line_range.strip())
	if not m:
		return False
	start = int(m.group(1))
	end = int(m.group(2) or start)
	if end < start:
		return False
	try:
		data = subprocess.check_output(
			["git", "-C", PRODUCT_SOURCE, "show", f"{commit}:{rel}"],
			stderr=subprocess.DEVNULL,
		)
		n = len(normalise_crlf(data).decode("utf-8", errors="replace").splitlines())
		return 1 <= start <= n and 1 <= end <= n
	except subprocess.CalledProcessError:
		return False


def anchors_from_grep_hits(hits: list[str]) -> tuple[str, str]:
	if not hits:
		return "", ""
	by_path: dict[str, list[int]] = {}
	for h in hits:
		m = GREP_HIT.match(h)
		if not m:
			continue
		by_path.setdefault(m.group("path"), []).append(int(m.group("line")))
	if not by_path:
		return "", ""
	path = sorted(by_path)[0]
	lines = sorted(by_path[path])
	return path, f"{lines[0]}-{lines[-1]}" if lines[-1] != lines[0] else str(lines[0])


def hint_to_product_path(hint: str) -> str:
	anchor = hint.split(";")[0].split(":")[0].strip()
	if not anchor or "*" in anchor or "页面" in anchor:
		return ""
	if anchor in ("astro.config.mjs", "package.json"):
		return anchor
	if anchor.startswith(("src/", "scripts/")):
		return anchor
	if "/" not in anchor and anchor.endswith((".ts", ".js", ".mjs", ".astro", ".svelte", ".html")):
		from pathlib import Path

		root = Path(PRODUCT_SOURCE)
		matches = sorted(root.rglob(anchor))
		if matches:
			return str(matches[0].relative_to(root)).replace("\\", "/")
	return ""


def execution_fields(
	*,
	command: str,
	cwd: str,
	exit_code: int,
	raw_log_abs: str,
) -> dict[str, str | int]:
	rel = os.path.relpath(raw_log_abs, WP08_ROOT).replace("\\", "/")
	digest = lf_sha256_path(raw_log_abs) if os.path.isfile(raw_log_abs) else ""
	cwd_norm = cwd.replace(PRODUCT_SOURCE, "<PRODUCT>").replace(WP08_ROOT, "<WP08>")
	return {
		"command": command,
		"cwd": cwd_norm,
		"exit_code": exit_code,
		"output_sha256": digest,
		"raw_log_path": rel,
	}


def attach_grep_anchors(row: dict, hits: list[str], *, search_scope: str = "") -> dict:
	ep, lr = anchors_from_grep_hits(hits)
	if ep and not row.get("evidence_path"):
		row["evidence_path"] = ep
	if lr and not row.get("line_range"):
		row["line_range"] = lr
	if search_scope:
		row["search_scope"] = search_scope
	return row


def file_line_count(rel: str) -> int:
	return len(file_lines_at_tree(PRODUCT_SOURCE, rel))


def attach_file_anchor(row: dict, rel: str, line_range: str = "1-1") -> dict:
	if rel:
		row["evidence_path"] = rel
	if line_range and not row.get("line_range"):
		row["line_range"] = line_range
	return row