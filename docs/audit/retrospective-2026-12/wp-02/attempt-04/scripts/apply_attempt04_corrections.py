#!/usr/bin/env python3
"""Apply Attempt-04 corrections on top of byte-copied Attempt-03 artifacts (R1–R3)."""
from __future__ import annotations

import csv
import hashlib
import json
import os
import subprocess
import sys
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(__file__))
from fixture_scope import (  # noqa: E402
	RUNTIME_FEATURE_IDS,
	ids_from_rule,
	load_register,
	pick_fixture_for_evidence,
	resolve_fixture_coverage,
)
from wp02_config import (  # noqa: E402
	FIREFLY_REPO,
	FIREFLY_SHA,
	WP02_ATTEMPT03,
	WP02_ROOT,
)

DIST_PATH = "/home/ian/workspace/rea/rea-wp-02-scratch/rea-wp-02-test-firefly/dist"


def sha_file(p: str) -> str:
	h = hashlib.sha256()
	with open(p, "rb") as f:
		for c in iter(lambda: f.read(1 << 20), b""):
			h.update(c)
	return h.hexdigest()


def build_fixture_register(reg: list[dict]) -> list[dict]:
	fixtures = [
		{
			"fixture_id": "FIX-A04-SRC-CONFIG",
			"kind": "STATIC_SOURCE",
			"locator": f"{FIREFLY_REPO}@{FIREFLY_SHA[:8]}:src/config/",
			"contains": "TypeScript feature toggles and defaults for theme, nav, content, analytics",
			"usage": "Extract static config contracts for config-backed feature IDs",
			"feature_ids_rule": "Register hints containing Config, src/config, or backgroundWallpaper.ts",
			"lawfulness": "Pinned OSS baseline; local read-only; no credentials or third-party private data",
			"evidence_path_scope": {
				"prefixes": ["src/config/"],
				"exact": ["src/content.config.ts"],
			},
		},
		{
			"fixture_id": "FIX-A04-SRC-PAGES",
			"kind": "STATIC_SOURCE",
			"locator": f"{FIREFLY_REPO}@{FIREFLY_SHA[:8]}:src/pages/",
			"contains": "Astro routes for posts, archive, search, feeds, APIs",
			"usage": "Route and SSR/SSG contract anchoring",
			"feature_ids_rule": "F-28,F-45,F-46,F-47,F-13,F-48,F-51,F-57,F-58 and other src/pages evidence rows",
			"lawfulness": "Pinned OSS baseline; local inspection only",
			"evidence_path_scope": {"prefixes": ["src/pages/"]},
		},
		{
			"fixture_id": "FIX-A04-SRC-COMPONENTS",
			"kind": "STATIC_SOURCE",
			"locator": f"{FIREFLY_REPO}@{FIREFLY_SHA[:8]}:src/components/",
			"contains": "Astro/Svelte UI components and src/utils helpers",
			"usage": "Component and util static contracts (e.g. F-78 Icon.svelte, encryption utils)",
			"feature_ids_rule": "Register hints referencing src/components/, src/utils/, or *-utils.ts",
			"lawfulness": "Pinned OSS baseline; local inspection only",
			"evidence_path_scope": {"prefixes": ["src/components/", "src/utils/"]},
		},
		{
			"fixture_id": "FIX-A04-SRC-MOTION",
			"kind": "STATIC_SOURCE",
			"locator": f"{FIREFLY_REPO}@{FIREFLY_SHA[:8]}:src/styles/transition.css",
			"contains": "Swup transition durations, easing, state selectors; astro swup integration",
			"usage": "F-66 and G6 motion static baseline dimensions",
			"feature_ids": ["F-29", "F-37", "F-66", "F-79"],
			"lawfulness": "Pinned OSS baseline; no external assets",
			"evidence_path_scope": {
				"exact": ["src/styles/transition.css", "astro.config.mjs"],
			},
		},
		{
			"fixture_id": "FIX-A04-SRC-CI",
			"kind": "STATIC_SOURCE",
			"locator": f"{FIREFLY_REPO}@{FIREFLY_SHA[:8]}:.github/workflows/",
			"contains": "build.yml biome.yml deploy.yml CI steps and root engineering manifests",
			"usage": "F-72,F-75,F-76,F-80,F-81 engineering contracts",
			"feature_ids": ["F-42", "F-72", "F-74", "F-75", "F-76", "F-80", "F-81"],
			"lawfulness": "Pinned OSS baseline",
			"evidence_path_scope": {
				"prefixes": [".github/workflows/"],
				"exact": ["astro.config.mjs", "package.json", "playwright.config.ts"],
			},
		},
		{
			"fixture_id": "FIX-A04-RUNTIME-DIST",
			"kind": "RUNTIME_INPUT",
			"locator": DIST_PATH,
			"contains": "Prebuilt static dist/ + pagefind index from substantiated reuse",
			"usage": "RUNTIME_OBSERVED contracts for search/publish/build IDs",
			"feature_ids": sorted(RUNTIME_FEATURE_IDS),
			"lawfulness": "Local build output from pinned tree; no network; reuse documented in reuse-register.json",
			"evidence_path_scope": {"runtime_feature_ids": sorted(RUNTIME_FEATURE_IDS)},
		},
		{
			"fixture_id": "FIX-A04-DOC-FIREFLY-PINNED",
			"kind": "DOCUMENT",
			"locator": f"{FIREFLY_REPO}@{FIREFLY_SHA[:8]}:README.md",
			"contains": "Pinned Firefly product documentation tree (README, docs/, CONTRIBUTING)",
			"usage": "DOC_ONLY F-73 migration/upgrade documentation search at pinned SHA",
			"feature_ids": ["F-73"],
			"feature_ids_rule": "F-73",
			"lawfulness": "Pinned OSS baseline documentation; read-only",
			"evidence_path_scope": {
				"prefixes": ["docs/"],
				"exact": ["README.md", "CONTRIBUTING.md", "AGENTS.md"],
			},
		},
		{
			"fixture_id": "FIX-A04-DOC-PRIVATE-MD",
			"kind": "DOCUMENT",
			"locator": "attempt-04/fixtures/sample-static-contract.md",
			"contains": "Lawful private markdown stub for WP-08 content pipeline handoff",
			"usage": "Demonstrates DOCUMENT fixture kind; supplementary F-42 markdown handoff stub",
			"feature_ids": ["F-42"],
			"lawfulness": "Authored for audit; no third-party content",
			"evidence_path_scope": {"prefixes": ["fixtures/"]},
		},
	]
	# attach evaluated rule IDs for manifest transparency
	for fix in fixtures:
		fix["feature_ids_evaluated"] = sorted(ids_from_rule(fix, reg) | set(fix.get("feature_ids") or []))
	return fixtures


def build_fixture_tsv(fixtures: list[dict], reg: list[dict]) -> list[dict[str, str]]:
	rows: list[dict[str, str]] = []
	seen: set[tuple[str, str]] = set()
	for fix in fixtures:
		ids = sorted(set(fix.get("feature_ids") or []) | ids_from_rule(fix, reg))
		for fid in ids:
			key = (fix["fixture_id"], fid)
			if key in seen:
				continue
			seen.add(key)
			rows.append({"fixture_id": fix["fixture_id"], "feature_id": fid})
	rows.sort(key=lambda r: (r["feature_id"], r["fixture_id"]))
	return rows


def remap_fixture_id(old: str) -> str:
	return old.replace("FIX-A03-", "FIX-A04-")


def update_evidence_jsonl(fixtures: list[dict]) -> tuple[list[dict], list[dict]]:
	path = os.path.join(WP02_ROOT, "evidence.jsonl")
	lines = [json.loads(l) for l in open(path, encoding="utf-8") if l.strip()]
	changed: list[dict] = []
	out: list[dict] = []
	for row in lines:
		if not str(row.get("requirement_id", "")).startswith("F-"):
			if row.get("evidence_id") == "EV-WP02-META-A03-0001":
				row = dict(row)
				row["evidence_id"] = "EV-WP02-META-A04-0001"
				row["notes"] = row.get("notes", "").replace("Attempt-03", "Attempt-04")
				changed.append({"evidence_id": row["evidence_id"], "reason": "meta attempt bump"})
			out.append(row)
			continue
		old_fix = row.get("fixture_id", "")
		path_rel = row.get("path", "")
		fid = row["requirement_id"]
		new_fix = pick_fixture_for_evidence(path_rel, fid, fixtures)
		if new_fix is None:
			new_fix = remap_fixture_id(old_fix)
		if new_fix != old_fix:
			row = dict(row)
			row["fixture_id"] = new_fix
			changed.append(
				{
					"requirement_id": fid,
					"path": path_rel,
					"old_fixture_id": old_fix,
					"new_fixture_id": new_fix,
				}
			)
		out.append(row)
	with open(path, "w", encoding="utf-8") as f:
		for row in out:
			f.write(json.dumps(row, ensure_ascii=False) + "\n")
	return out, changed


def sync_shards(feature_evidence: list[dict]) -> None:
	by_rid = {r["requirement_id"]: r for r in feature_evidence if r.get("requirement_id", "").startswith("F-")}
	shards_root = os.path.join(WP02_ROOT, "shards")
	for sid in os.listdir(shards_root):
		ep = os.path.join(shards_root, sid, "shard-evidence.jsonl")
		if not os.path.isfile(ep):
			continue
		lines = [json.loads(l) for l in open(ep, encoding="utf-8") if l.strip()]
		for i, row in enumerate(lines):
			rid = row.get("requirement_id")
			if rid in by_rid and by_rid[rid].get("fixture_id") != row.get("fixture_id"):
				row["fixture_id"] = by_rid[rid]["fixture_id"]
				lines[i] = row
		with open(ep, "w", encoding="utf-8") as f:
			for row in lines:
				f.write(json.dumps(row, ensure_ascii=False) + "\n")
		mp = os.path.join(shards_root, sid, "shard-matrix.tsv")
		manifest_p = os.path.join(shards_root, sid, "shard-manifest.json")
		if os.path.isfile(manifest_p):
			m = json.load(open(manifest_p, encoding="utf-8"))
			m["attempt"] = 4
			m["outputs"] = {
				"shard-matrix.tsv": sha_file(mp),
				"shard-evidence.jsonl": sha_file(ep),
			}
			json.dump(m, open(manifest_p, "w"), indent=2, sort_keys=True)


def write_reuse_table() -> None:
	a03 = WP02_ATTEMPT03
	a04 = WP02_ROOT
	pairs: list[tuple[str, str | None]] = []
	for root, _, files in os.walk(a04):
		for name in files:
			if name.endswith(".pyc"):
				continue
			rel = os.path.relpath(os.path.join(root, name), a04).replace("\\", "/")
			if rel in ("manifest.json", "handoff-commit.json", "validation.json"):
				continue
			pairs.append((rel, rel))
	pairs.sort()
	rows = []
	for rel, _ in pairs:
		p3 = os.path.join(a03, rel)
		p4 = os.path.join(a04, rel)
		if not os.path.isfile(p3):
			identical = "N/A"
			note = "New in Attempt-04"
		else:
			identical = "yes" if sha_file(p3) == sha_file(p4) else "no"
			note = ""
			if identical == "no":
				if rel.startswith("fixtures/") or rel in (
					"evidence.jsonl",
					"remediation-report.md",
					"report.md",
					"plan.md",
				) or rel.startswith("scripts/") or rel.startswith("runtime/") or rel.startswith("shards/"):
					note = "R1–R3 correction or attempt-04 metadata"
				else:
					note = "Updated for Attempt-04 session metadata"
		rows.append({"artifact_path": rel, "byte_identical_to_attempt03": identical, "applicability": note})
	out = os.path.join(a04, "runtime", "reuse-table.tsv")
	with open(out, "w", encoding="utf-8", newline="") as f:
		w = csv.DictWriter(
			f,
			fieldnames=["artifact_path", "byte_identical_to_attempt03", "applicability"],
			delimiter="\t",
		)
		w.writeheader()
		w.writerows(rows)


def write_fixture_coverage_log(cov: dict) -> None:
	json.dump(cov, open(os.path.join(WP02_ROOT, "runtime", "fixture-coverage-check.json"), "w"), indent=2, sort_keys=True)


def write_reclassified_log(changed: list[dict]) -> None:
	json.dump(
		{"reclassified_evidence_rows": changed, "count": len(changed)},
		open(os.path.join(WP02_ROOT, "runtime", "fixture-reclassification.json"), "w"),
		indent=2,
		sort_keys=True,
	)


def patch_delta_and_meta(reg_path: str) -> None:
	dr = os.path.join(WP02_ROOT, "delta-register.jsonl")
	if os.path.isfile(dr):
		lines = []
		for line in open(dr, encoding="utf-8"):
			if not line.strip():
				continue
			obj = json.loads(line)
			if obj.get("evidence_id") == "EV-WP02-META-A03-0001":
				obj["evidence_id"] = "EV-WP02-META-A04-0001"
			if obj.get("attempt") == 3:
				obj["attempt"] = 4
			lines.append(obj)
		with open(dr, "w", encoding="utf-8") as f:
			for obj in lines:
				f.write(json.dumps(obj, ensure_ascii=False) + "\n")
	gs = os.path.join(WP02_ROOT, "runtime", "generate-summary.json")
	if os.path.isfile(gs):
		g = json.load(open(gs, encoding="utf-8"))
		g["meta_evidence_id"] = "EV-WP02-META-A04-0001"
		g["attempt"] = 4
		json.dump(g, open(gs, "w"), indent=2, sort_keys=True)
	dj = os.path.join(WP02_ROOT, "runtime", "discovered-behavior-check.json")
	if os.path.isfile(dj):
		d = json.load(open(dj, encoding="utf-8"))
		d["attempt"] = 4
		json.dump(d, open(dj, "w"), indent=2, sort_keys=True)


def main() -> int:
	reg = load_register()
	fixtures = build_fixture_register(reg)
	fr_path = os.path.join(WP02_ROOT, "fixtures", "fixture-register.jsonl")
	with open(fr_path, "w", encoding="utf-8") as f:
		for row in fixtures:
			f.write(json.dumps(row, ensure_ascii=False) + "\n")
	tsv_rows = build_fixture_tsv(fixtures, reg)
	ft_path = os.path.join(WP02_ROOT, "fixtures", "fixture-to-features.tsv")
	with open(ft_path, "w", encoding="utf-8", newline="") as f:
		w = csv.DictWriter(f, fieldnames=["fixture_id", "feature_id"], delimiter="\t")
		w.writeheader()
		w.writerows(tsv_rows)

	cov = resolve_fixture_coverage()
	if cov["missing"]:
		print(json.dumps({"error": "coverage_gaps", "missing": cov["missing"]}, sort_keys=True))
		return 1

	_, changed = update_evidence_jsonl(fixtures)
	ev_f = [json.loads(l) for l in open(os.path.join(WP02_ROOT, "evidence.jsonl"), encoding="utf-8") if l.strip()]
	feature_ev = [r for r in ev_f if str(r.get("requirement_id", "")).startswith("F-")]
	sync_shards(feature_ev)
	patch_delta_and_meta(os.path.join(WP02_ROOT, "matrices", "01-feature-register.tsv"))

	# matrices/04-coverage fixture count
	cov_path = os.path.join(WP02_ROOT, "matrices", "04-coverage.tsv")
	if os.path.isfile(cov_path):
		rows = list(csv.DictReader(open(cov_path, encoding="utf-8"), delimiter="\t"))
		metrics = {r["metric"]: r["value"] for r in rows}
		metrics["fixture_definitions"] = str(len(fixtures))
		with open(cov_path, "w", encoding="utf-8", newline="") as f:
			w = csv.writer(f, delimiter="\t")
			w.writerow(["metric", "value"])
			for k, v in metrics.items():
				w.writerow([k, v])

	write_fixture_coverage_log(cov)
	write_reclassified_log(changed)
	write_reuse_table()
	print(
		json.dumps(
			{
				"fixture_definitions": len(fixtures),
				"tsv_rows": len(tsv_rows),
				"distinct_covered": cov["distinct_covered"],
				"reclassified": len(changed),
			},
			sort_keys=True,
		)
	)
	return 0


if __name__ == "__main__":
	raise SystemExit(main())