"""Fixture coverage and evidence-path scope rules for REA-WP-02 Attempt-04."""
from __future__ import annotations

import csv
import fnmatch
import json
import os
import re
from typing import Any

from wp02_config import FEATURE_COUNT, FIREFLY_TREE, WP02_ROOT

RUNTIME_FEATURE_IDS = frozenset({"F-13", "F-68", "F-74", "F-75", "F-76"})

PAGES_RULE_IDS = frozenset(
	{"F-28", "F-45", "F-46", "F-47", "F-13", "F-48", "F-51", "F-57", "F-58"}
)

MOTION_FEATURE_IDS = frozenset({"F-29", "F-37", "F-66", "F-79"})

COMPONENTS_FEATURE_IDS = frozenset({"F-06", "F-34", "F-41", "F-65", "F-78"})

CI_FEATURE_IDS = frozenset({"F-72", "F-74", "F-75", "F-76", "F-80", "F-81"})


def load_fixtures(root: str | None = None) -> list[dict[str, Any]]:
	p = os.path.join(root or WP02_ROOT, "fixtures", "fixture-register.jsonl")
	return [json.loads(line) for line in open(p, encoding="utf-8") if line.strip()]


def load_fixture_map(root: str | None = None) -> list[dict[str, str]]:
	p = os.path.join(root or WP02_ROOT, "fixtures", "fixture-to-features.tsv")
	return list(csv.DictReader(open(p, encoding="utf-8"), delimiter="\t"))


def load_register(root: str | None = None) -> list[dict[str, str]]:
	p = os.path.join(root or WP02_ROOT, "matrices", "01-feature-register.tsv")
	return list(csv.DictReader(open(p, encoding="utf-8"), delimiter="\t"))


def register_by_id(root: str | None = None) -> dict[str, dict[str, str]]:
	return {r["feature_id"]: r for r in load_register(root)}


def config_rule_ids(reg: list[dict[str, str]]) -> set[str]:
	out: set[str] = set()
	for r in reg:
		fid = r["feature_id"]
		hint = r.get("code_anchor_hint", "")
		if "Config" in hint or "src/config" in hint:
			out.add(fid)
		if re.search(r"backgroundWallpaper\.ts", hint):
			out.add(fid)
		if "content.config" in hint:
			out.add(fid)
	return out


def pages_rule_ids(reg: list[dict[str, str]]) -> set[str]:
	out = set(PAGES_RULE_IDS)
	for r in reg:
		fid = r["feature_id"]
		hint = r.get("code_anchor_hint", "")
		if "src/pages" in hint:
			out.add(fid)
		for token in re.split(r"[,;]", hint):
			token = token.strip()
			if token.startswith("src/pages/") or token.endswith(".astro"):
				out.add(fid)
			if "pages/" in token or token.endswith(".ts") and ("rss" in token or "llms" in token or "api/" in token):
				out.add(fid)
	return out


def components_rule_ids(reg: list[dict[str, str]]) -> set[str]:
	out = set(COMPONENTS_FEATURE_IDS)
	for r in reg:
		fid = r["feature_id"]
		hint = r.get("code_anchor_hint", "")
		if "src/components" in hint:
			out.add(fid)
		if "utils/" in hint or "-utils" in hint or hint.startswith("feed-utils"):
			out.add(fid)
	return out


def parse_comma_ids(rule: str) -> set[str]:
	return {p.strip() for p in rule.split(",") if re.fullmatch(r"F-\d+", p.strip())}


def ids_from_rule(fixture: dict[str, Any], reg: list[dict[str, str]]) -> set[str]:
	fid = fixture["fixture_id"]
	if fixture.get("feature_ids"):
		return set(fixture["feature_ids"])
	rule = fixture.get("feature_ids_rule", "")
	if fid.endswith("SRC-CONFIG"):
		return config_rule_ids(reg)
	if fid.endswith("SRC-PAGES"):
		return pages_rule_ids(reg)
	if fid.endswith("SRC-COMPONENTS"):
		return components_rule_ids(reg)
	if "F-28" in rule:
		return set(PAGES_RULE_IDS) | parse_comma_ids(rule)
	return parse_comma_ids(rule)


def ids_from_tsv(rows: list[dict[str, str]]) -> set[str]:
	return {r["feature_id"] for r in rows}


def resolve_fixture_coverage(root: str | None = None) -> dict[str, Any]:
	reg = load_register(root)
	fixtures = load_fixtures(root)
	tsv = load_fixture_map(root)
	all_ids = {r["feature_id"] for r in reg}
	assert len(all_ids) == FEATURE_COUNT

	covered: set[str] = set()
	per_fixture: dict[str, set[str]] = {}
	for fix in fixtures:
		fid = fix["fixture_id"]
		from_explicit = set(fix.get("feature_ids") or [])
		from_rule = ids_from_rule(fix, reg)
		per_fixture[fid] = from_explicit | from_rule
		covered |= from_explicit | from_rule
	covered |= ids_from_tsv(tsv)

	missing = sorted(all_ids - covered)
	extra = sorted(covered - all_ids)
	return {
		"feature_denominator": FEATURE_COUNT,
		"distinct_covered": len(covered & all_ids),
		"missing": missing,
		"extra": extra,
		"per_fixture_counts": {k: len(v & all_ids) for k, v in sorted(per_fixture.items())},
		"per_fixture_ids": {k: sorted(v & all_ids) for k, v in sorted(per_fixture.items())},
	}


def evidence_path_scope(fixture: dict[str, Any]) -> dict[str, Any]:
	if fixture.get("evidence_path_scope"):
		return fixture["evidence_path_scope"]
	fid = fixture["fixture_id"]
	if fid.endswith("SRC-CONFIG"):
		return {
			"prefixes": ["src/config/"],
			"exact": ["src/content.config.ts"],
		}
	if fid.endswith("SRC-PAGES"):
		return {"prefixes": ["src/pages/"]}
	if fid.endswith("SRC-COMPONENTS"):
		return {"prefixes": ["src/components/", "src/utils/"]}
	if fid.endswith("SRC-MOTION"):
		return {"exact": ["src/styles/transition.css", "astro.config.mjs"]}
	if fid.endswith("SRC-CI"):
		return {
			"prefixes": [".github/workflows/"],
			"exact": ["astro.config.mjs", "package.json", "playwright.config.ts"],
		}
	if fid.endswith("DOC-FIREFLY-PINNED"):
		return {
			"prefixes": ["docs/"],
			"exact": ["README.md", "CONTRIBUTING.md", "AGENTS.md"],
		}
	if fid.endswith("DOC-PRIVATE-MD"):
		return {"prefixes": ["fixtures/"]}
	if fid.endswith("RUNTIME-DIST"):
		return {"runtime_feature_ids": sorted(RUNTIME_FEATURE_IDS)}
	return {}


def path_matches_scope(path: str, scope: dict[str, Any], requirement_id: str) -> bool:
	if not path:
		return False
	if scope.get("runtime_feature_ids"):
		return requirement_id in scope["runtime_feature_ids"]
	for ex in scope.get("exact", []):
		if path == ex:
			return True
	for pref in scope.get("prefixes", []):
		if path.startswith(pref):
			return True
	for pat in scope.get("globs", []):
		if fnmatch.fnmatch(path, pat):
			return True
	return False


def fixture_feature_ids(fixture: dict[str, Any], reg: list[dict[str, str]]) -> set[str]:
	return set(fixture.get("feature_ids") or []) | ids_from_rule(fixture, reg)


def pick_fixture_for_evidence(path: str, requirement_id: str, fixtures: list[dict[str, Any]]) -> str | None:
	reg = load_register()
	best: list[str] = []
	for fix in fixtures:
		scope = evidence_path_scope(fix)
		if not path_matches_scope(path, scope, requirement_id):
			continue
		ids = fixture_feature_ids(fix, reg)
		if fix["fixture_id"].endswith("SRC-MOTION") and path == "astro.config.mjs" and requirement_id not in ids:
			continue
		if fix["fixture_id"].endswith("SRC-CI") and ids and requirement_id not in ids:
			continue
		best.append(fix["fixture_id"])
	if len(best) == 1:
		return best[0]
	if len(best) > 1:
		order = [
			"RUNTIME-DIST",
			"DOC-FIREFLY-PINNED",
			"DOC-PRIVATE-MD",
			"SRC-MOTION",
			"SRC-COMPONENTS",
			"SRC-PAGES",
			"SRC-CONFIG",
			"SRC-CI",
		]
		for suffix in order:
			for fid in best:
				if fid.endswith(suffix):
					return fid
	return best[0] if best else None


def resolve_locator(fixture: dict[str, Any], root: str | None = None) -> tuple[bool, str]:
	loc = fixture.get("locator", "")
	kind = fixture.get("kind", "")
	if kind == "DOCUMENT" and loc.startswith("attempt-"):
		rel = loc.split("/", 1)
		if len(rel) == 2:
			path = os.path.join(root or WP02_ROOT, rel[1])
			return os.path.isfile(path), path
	if kind == "RUNTIME_INPUT":
		return os.path.isdir(loc), loc
	if "@" in loc and ":" in loc:
		_, rest = loc.split("@", 1)
		sub = rest.split(":", 1)
		if len(sub) == 2:
			rel_prefix = sub[1]
			if rel_prefix.startswith("src/") or rel_prefix.startswith(".github/"):
				path = os.path.join(FIREFLY_TREE, rel_prefix.rstrip("/"))
				if rel_prefix.endswith("/"):
					return os.path.isdir(path), path
				return os.path.isfile(path) or os.path.isdir(path), path
	return True, loc


def evidence_fixture_consistent(
	path: str, requirement_id: str, fixture_id: str, fixtures_by_id: dict[str, dict[str, Any]]
) -> bool:
	fix = fixtures_by_id.get(fixture_id)
	if not fix:
		return False
	scope = evidence_path_scope(fix)
	return path_matches_scope(path, scope, requirement_id)