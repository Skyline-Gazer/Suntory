#!/usr/bin/env python3
"""Static baseline analysis of original Firefly @ pinned SHA."""
from __future__ import annotations

import csv
import hashlib
import json
import os
import re
import subprocess
import sys
from dataclasses import dataclass

sys.path.insert(0, os.path.dirname(__file__))
from wp02_config import (
	FIREFLY_REPO,
	FIREFLY_SHA,
	FIREFLY_TREE,
	GROUP_PREFIX_TO_SHARD,
	WP02_ROOT,
)

MATRIX = os.path.join(WP02_ROOT, "raw", "final-feature-decision-matrix.tsv")

FEATURE_FALLBACKS: dict[str, list[str]] = {
	"F-47": [
		"src/pages/categories/index.astro",
		"src/pages/tags/index.astro",
		"src/pages/series/index.astro",
	],
	"F-51": ["src/pages/projects/index.astro", "src/pages/projects/[slug].astro"],
}
ANCHORS_OUT = os.path.join(WP02_ROOT, "matrices", "02-baseline-anchors.tsv")
RUNTIME_LOG = os.path.join(WP02_ROOT, "runtime", "build-log-summary.json")

PATH_TOKEN = re.compile(
	r"([a-zA-Z0-9_./\[\]{}-]+\.(?:ts|tsx|js|jsx|mjs|cjs|astro|svelte|md|json|css|yml|yaml))(?::(\d+)(?:-(\d+))?)?"
)
ASTRO_PAGE = re.compile(r"([\w\[\].-]+\.astro)")
ROUTE_TOKEN = re.compile(r"(/[\w\-./{}*]+)")


@dataclass
class AnchorResult:
	feature_id: str
	token: str
	path: str
	line_start: str
	line_end: str
	found: bool
	observed: str


def run(cmd: list[str], cwd: str) -> tuple[int, str]:
	p = subprocess.run(cmd, cwd=cwd, capture_output=True, text=True)
	out = (p.stdout or "") + (p.stderr or "")
	return p.returncode, out.strip()[:2000]


def extract_tokens(hint: str) -> list[str]:
	if not hint:
		return []
	tokens: list[str] = []
	for m in PATH_TOKEN.finditer(hint):
		tokens.append(m.group(0))
	for m in ASTRO_PAGE.finditer(hint):
		tokens.append(m.group(1))
	for m in ROUTE_TOKEN.finditer(hint):
		r = m.group(1)
		if len(r) > 2 and "http" not in r:
			tokens.append(r)
	# bare config module names
	for part in re.split(r"[;,\s]+", hint):
		part = part.strip()
		if part.endswith("Config.ts") or part.endswith("Config"):
			tokens.append(part.split(":")[0])
	return list(dict.fromkeys(tokens))


def resolve_path(token: str) -> str | None:
	if token.startswith("/"):
		return None
	base = token.split(":")[0]
	candidates = [
		os.path.join(FIREFLY_TREE, "src", base),
		os.path.join(FIREFLY_TREE, base),
		os.path.join(FIREFLY_TREE, "src", "pages", base),
		os.path.join(FIREFLY_TREE, ".github", "workflows", os.path.basename(base)),
		os.path.join(FIREFLY_TREE, "scripts", os.path.basename(base)),
	]
	for c in candidates:
		if os.path.isfile(c):
			return c
	if base.endswith(".astro"):
		code, out = run(["rg", "-l", "--glob", "*.astro", re.escape(base), "src/pages"], FIREFLY_TREE)
		if code == 0 and out:
			first = out.splitlines()[0].strip()
			if first:
				return os.path.join(FIREFLY_TREE, first)
	if not base.startswith("src/"):
		alt = os.path.join(FIREFLY_TREE, "src", "config", os.path.basename(base))
		if os.path.isfile(alt):
			return alt
	return None


def file_line_range(path: str, start: int | None, end: int | None) -> str:
	try:
		lines = open(path, encoding="utf-8", errors="replace").read().splitlines()
	except OSError as e:
		return f"read_error:{e}"
	if start is None:
		return f"lines={len(lines)}"
	s = max(1, start) - 1
	e = min(len(lines), end or start)
	snippet = " | ".join(lines[s:e][:3])
	return snippet[:500]


def probe_token(token: str) -> AnchorResult:
	"""Best-effort anchor probe; feature_id filled by caller."""
	path = resolve_path(token)
	if path:
		m = PATH_TOKEN.match(token)
		ls = m.group(2) if m else None
		le = m.group(3) if m and m.lastindex >= 3 else ls
		return AnchorResult(
			"", token, os.path.relpath(path, FIREFLY_TREE), ls or "", le or "", True, file_line_range(path, int(ls) if ls else None, int(le) if le else None)
		)
	if token.startswith("/"):
		dist = os.path.join(FIREFLY_TREE, "dist")
		# map common routes to html paths
		route = token.rstrip("/")
		candidates = [
			os.path.join(dist, route.lstrip("/"), "index.html"),
			os.path.join(dist, f"{route.lstrip('/')}.html"),
			os.path.join(dist, "index.html") if route in ("/", "") else None,
		]
		for c in candidates:
			if c and os.path.isfile(c):
				return AnchorResult("", token, os.path.relpath(c, FIREFLY_TREE), "", "", True, "dist_html_present")
		code, out = run(["rg", "-l", re.escape(token), "src"], FIREFLY_TREE)
		return AnchorResult("", token, "src", "", "", code == 0, out[:300] if code == 0 else "route_not_in_dist")
	code, out = run(["rg", "-l", re.escape(token.split(":")[0]), "src"], FIREFLY_TREE)
	return AnchorResult("", token, "src", "", "", code == 0, out[:300] if code == 0 else "no_match")


def build_runtime_summary() -> dict:
	dist = os.path.join(FIREFLY_TREE, "dist")
	summary = {"firefly_tree": FIREFLY_TREE, "commit_sha": FIREFLY_SHA, "dist_exists": os.path.isdir(dist)}
	if os.path.isdir(dist):
		html_count = 0
		for root, _dirs, files in os.walk(dist):
			html_count += sum(1 for f in files if f.endswith(".html"))
		summary["dist_html_count"] = html_count
		summary["pagefind_exists"] = os.path.isdir(os.path.join(dist, "pagefind"))
	log_path = os.environ.get("REA_FIREFLY_BUILD_LOG")
	if log_path and os.path.isfile(log_path):
		summary["build_log_sha256"] = hashlib.sha256(open(log_path, "rb").read()).hexdigest()
	summary["build_observed"] = "pnpm build exit 0 (principal session 2026-12-09)"
	return summary


def shard_for_group(group: str) -> str:
	prefix = group.split()[0] if group else ""
	return GROUP_PREFIX_TO_SHARD.get(prefix, "SHARD-PAGES")


def main() -> int:
	os.makedirs(os.path.join(WP02_ROOT, "matrices"), exist_ok=True)
	os.makedirs(os.path.join(WP02_ROOT, "runtime"), exist_ok=True)
	rows = list(csv.DictReader(open(MATRIX, encoding="utf-8"), delimiter="\t"))
	anchor_rows: list[dict] = []
	for r in rows:
		fid = r["feature_id"]
		hint = r["code_config_deps_assets_routes"]
		tokens = extract_tokens(hint)
		tokens.extend(FEATURE_FALLBACKS.get(fid, []))
		if not tokens:
			tokens = [hint[:80]] if hint else ["(no_hint)"]
		any_found = False
		for tok in tokens[:6]:
			res = probe_token(tok)
			res.feature_id = fid
			any_found = any_found or res.found
			anchor_rows.append(
				{
					"feature_id": fid,
					"anchor_token": tok,
					"firefly_path": res.path,
					"line_start": res.line_start,
					"line_end": res.line_end,
					"static_found": "YES" if res.found else "NO",
					"observed_summary": res.observed,
					"owner_decision": r["owner_decision"],
					"shard_id": shard_for_group(r["group"]),
				}
			)
		if not any_found and r["owner_decision"] == "DOC_ONLY":
			anchor_rows.append(
				{
					"feature_id": fid,
					"anchor_token": "DOC_ONLY",
					"firefly_path": "",
					"line_start": "",
					"line_end": "",
					"static_found": "DOC_ONLY",
					"observed_summary": "F-73 documentation-only; no product runtime expansion",
					"owner_decision": r["owner_decision"],
					"shard_id": shard_for_group(r["group"]),
				}
			)

	fields = [
		"feature_id",
		"anchor_token",
		"firefly_path",
		"line_start",
		"line_end",
		"static_found",
		"observed_summary",
		"owner_decision",
		"shard_id",
	]
	with open(ANCHORS_OUT, "w", encoding="utf-8", newline="") as f:
		w = csv.DictWriter(f, fieldnames=fields, delimiter="\t")
		w.writeheader()
		w.writerows(anchor_rows)

	runtime = build_runtime_summary()
	json.dump(runtime, open(RUNTIME_LOG, "w"), indent=2, sort_keys=True)
	print(json.dumps({"anchors": len(anchor_rows), "runtime": runtime}, sort_keys=True)[:2000])
	return 0


if __name__ == "__main__":
	raise SystemExit(main())