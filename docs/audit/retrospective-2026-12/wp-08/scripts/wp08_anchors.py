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


def hint_to_product_path(hint: str, feature_id: str = "") -> str:
	anchor = hint.split(";")[0].split(":")[0].strip()
	if not anchor:
		return ""
	if feature_id == "F-47":
		return "src/pages/categories/index.astro"
	if feature_id == "F-51":
		return "src/pages/projects/index.astro"
	if feature_id == "F-78" or anchor == "Icon.svelte":
		if product_path_exists("src/components/common/Icon.svelte"):
			return "src/components/common/Icon.svelte"
	if feature_id == "F-13" or anchor == "navBarSearchConfig":
		if product_path_exists("src/config/navBarConfig.ts"):
			return "src/config/navBarConfig.ts"
	if anchor == "LICENSE":
		if product_path_exists("LICENSE"):
			return "LICENSE"
	if anchor == "build.yml":
		if product_path_exists(".github/workflows/build.yml"):
			return ".github/workflows/build.yml"
	if anchor in ("astro.config.mjs", "package.json"):
		return anchor
	if anchor.startswith(".github/"):
		if product_path_exists(anchor):
			return anchor
	if anchor.startswith(("src/", "scripts/")):
		return anchor
	if anchor.startswith(("posts/", "api/", "projects/")):
		cand = f"src/pages/{anchor}"
		if product_path_exists(cand):
			return cand
	if "页面" in anchor:
		return ""
	if "*" in anchor:
		from pathlib import Path

		root = Path(PRODUCT_SOURCE)
		glob_anchor = anchor.replace("*", "")
		for base in ("src/pages", "src"):
			matches = sorted(root.glob(f"{base}/**/*{glob_anchor}*"))
			if matches:
				return str(matches[0].relative_to(root)).replace("\\", "/")
		return ""
	if anchor.endswith((".ts", ".js", ".mjs", ".astro", ".svelte", ".html")):
		from pathlib import Path

		root = Path(PRODUCT_SOURCE)
		matches = sorted(
			p
			for p in root.rglob(anchor)
			if "node_modules" not in p.parts and ".git" not in p.parts
		)
		if matches:
			return str(matches[0].relative_to(root)).replace("\\", "/")
		cand = f"src/pages/{anchor}"
		if product_path_exists(cand):
			return cand
	return ""


def keep_anchor_paths(feature_id: str, hint: str) -> list[str]:
	if feature_id == "F-47":
		return [
			"src/pages/categories/index.astro",
			"src/pages/tags/index.astro",
			"src/pages/series/index.astro",
		]
	if feature_id == "F-51":
		return [
			"src/pages/projects/index.astro",
			"src/pages/projects/[slug].astro",
		]
	primary = hint_to_product_path(hint, feature_id)
	return [primary] if primary else []


def wp08_blob_exists(git_commit: str, rel_under_wp08: str) -> bool:
	from wp08_config import REPO_ROOT, WP08_REL

	try:
		subprocess.check_call(
			[
				"git",
				"-C",
				REPO_ROOT,
				"cat-file",
				"-e",
				f"{git_commit}:{WP08_REL}/{rel_under_wp08}",
			],
			stdout=subprocess.DEVNULL,
			stderr=subprocess.DEVNULL,
		)
		return True
	except subprocess.CalledProcessError:
		return False


def wp08_blob_sha256(git_commit: str, rel_under_wp08: str) -> str:
	from wp08_config import REPO_ROOT, WP08_REL

	blob = subprocess.check_output(
		["git", "-C", REPO_ROOT, "show", f"{git_commit}:{WP08_REL}/{rel_under_wp08}"],
		stderr=subprocess.DEVNULL,
	)
	return hashlib.sha256(normalise_crlf(blob)).hexdigest()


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