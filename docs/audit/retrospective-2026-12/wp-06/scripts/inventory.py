#!/usr/bin/env python3
"""Discover test surface, CI wiring, and requirement rows for WP-06."""
from __future__ import annotations

import csv
import json
import re
import subprocess
from dataclasses import dataclass, field

from git_evidence import blob_exists, file_lines, git_blob_raw, normalise_crlf
from wp06_config import (
	BASELINE_B,
	WP01_MERGE_PARENT,
	WP01_PRS,
	WP01_PRODUCT_COMMITS,
	WP02_FEATURES,
	WP03_EXPECTED,
	WP04_EXPECTED,
	REPO_ROOT,
)

TEST_ARTIFACT_RE = re.compile(
	r"(\.test\.(mjs|ts|js)|\.spec\.(ts|js)|^playwright\.config\.|/tests/)"
)
TEST_CASE_RE = re.compile(
	r"^\s*(?:test|it)(?:\.(?:only|skip|fixme))?\(\s*['\"`]([^'\"`]+)"
)
PLAYWRIGHT_TEST_RE = re.compile(
	r"^\s*test(?:\.(?:only|skip|fixme))?\(\s*['\"`]([^'\"`]+)"
)

R2_SCRIPTS = {
	"scripts/security-regressions.test.mjs",
	"scripts/check-doc-links.test.mjs",
}
L5_EARLY_SCRIPTS = {
	"scripts/plantuml-boundary.test.mjs",
	"scripts/config-defaults.test.mjs",
	"scripts/base-path.test.mjs",
	"scripts/quarantine-safety.test.mjs",
}
L5_LATE = {
	"src/components/features/CodeGroupManager.spec.ts",
	"src/components/features/PublicationSurfaces.spec.ts",
	"src/components/features/CoreJourneys.spec.ts",
	"src/components/features/Accessibility.spec.ts",
	"src/components/features/DisabledBurden.spec.ts",
	"scripts/legacy-gallery-guard.test.mjs",
	"playwright.config.ts",
}

LEGACY_GALLERY = "scripts/legacy-gallery-guard.test.mjs"
CHECK_LINKS_TEST = "scripts/check-doc-links.test.mjs"


@dataclass
class TestCase:
	stable_id: str
	path: str
	line: int
	name: str
	pin_sha: str
	shard: str
	disposition: str = "ACTIVE"
	invocation: str = ""
	requirement_hint: str = ""


@dataclass
class Inventory:
	artifacts: list[dict] = field(default_factory=list)
	cases: list[TestCase] = field(default_factory=list)
	ci_steps: list[dict] = field(default_factory=list)
	gate_scripts: list[dict] = field(default_factory=list)
	merge_rows: list[dict] = field(default_factory=list)
	req_rows: list[dict] = field(default_factory=list)
	controls: list[dict] = field(default_factory=list)


def _paths_at(commit: str) -> set[str]:
	out = subprocess.check_output(
		["git", "-C", REPO_ROOT, "ls-tree", "-r", "--name-only", commit],
		text=True,
	)
	return {p for p in out.splitlines() if TEST_ARTIFACT_RE.search(p)}


def _parse_cases(path: str, content: str, pin: str) -> list[tuple[int, str]]:
	cases: list[tuple[int, str]] = []
	for i, line in enumerate(content.splitlines(), 1):
		m = TEST_CASE_RE.match(line)
		if m:
			cases.append((i, m.group(1)))
	return cases


def _last_commit_with_path(path: str, commits: list[str]) -> str | None:
	for sha in reversed(commits):
		if blob_exists(sha, path):
			return sha
	return None


def _shard_for_path(path: str) -> str:
	if path in R2_SCRIPTS:
		return "T1"
	if path in L5_EARLY_SCRIPTS:
		return "T2"
	if path in L5_LATE or path.endswith(".spec.ts"):
		return "T3"
	if path.startswith(".github/") or path == "package.json":
		return "T4"
	return "T3"


def discover_artifacts(commits: list[str]) -> list[dict]:
	all_paths: set[str] = set()
	for sha in commits:
		try:
			all_paths |= _paths_at(sha)
		except subprocess.CalledProcessError:
			continue
	at_b = _paths_at(BASELINE_B)
	rows: list[dict] = []
	for i, path in enumerate(sorted(all_paths), start=1):
		sid = f"ART:{i:04d}"
		if path in at_b:
			disp = "ACTIVE"
			pin = BASELINE_B
		else:
			disp = "DELETED"
			pin = _last_commit_with_path(path, commits) or BASELINE_B
		rows.append(
			{
				"stable_id": sid,
				"path": path,
				"disposition": disp,
				"pin_sha": pin,
				"shard": _shard_for_path(path) if disp == "ACTIVE" else "T3",
			}
		)
	return rows


def discover_cases(artifacts: list[dict]) -> list[TestCase]:
	cases: list[TestCase] = []
	n = 0
	for art in artifacts:
		path = art["path"]
		if not (path.endswith(".test.mjs") or path.endswith(".spec.ts")):
			continue
		pin = art["pin_sha"] if art["disposition"] != "DELETED" else art["pin_sha"]
		if not blob_exists(pin, path):
			continue
		content = normalise_crlf(git_blob_raw(pin, path)).decode("utf-8")
		for line, name in _parse_cases(path, content, pin):
			n += 1
			shard = art["shard"]
			if art["path"] in R2_SCRIPTS:
				shard = "T1"
			inv = _invocation_for_path(path)
			cases.append(
				TestCase(
					stable_id=f"TC:{n:04d}",
					path=path,
					line=line,
					name=name,
					pin_sha=pin,
					shard=shard,
					disposition=art["disposition"],
					invocation=inv,
				)
			)
	return cases


CI_WORKFLOW = ".github/workflows/build.yml"


def _line_for_token(commit: str, path: str, token: str) -> str:
	for i, line in enumerate(file_lines(commit, path), 1):
		if token in line:
			return f"{i}-{i}"
	return ""


def invocation_fields_for_test(path: str) -> dict[str, str]:
	tokens_by_path = {
		"scripts/plantuml-boundary.test.mjs": "run_package_tests WP-02",
		"scripts/config-defaults.test.mjs": "run_package_tests WP-03",
		"scripts/base-path.test.mjs": "run_package_tests WP-04",
		"scripts/quarantine-safety.test.mjs": "run_package_tests WP-10",
		"scripts/security-regressions.test.mjs": "pnpm test:security",
	}
	if path.endswith(".spec.ts"):
		token = "pnpm exec playwright test"
	else:
		token = tokens_by_path.get(path, "")
	if not token:
		return {}
	lr = _line_for_token(BASELINE_B, CI_WORKFLOW, token)
	if not lr:
		return {}
	return {
		"invocation_file": CI_WORKFLOW,
		"invocation_line_range": lr,
		"invocation_token": token,
		"invocation_source_commit": BASELINE_B,
	}


def invocation_fields_for_gate(name: str) -> dict[str, str]:
	mapping = {
		"test:security": "pnpm test:security",
		"test:code-groups": "pnpm exec playwright test",
		"check:links": "pnpm check:links",
	}
	token = mapping.get(name, "")
	if not token:
		return {}
	lr = _line_for_token(BASELINE_B, CI_WORKFLOW, token)
	if not lr:
		return {}
	return {
		"invocation_file": CI_WORKFLOW,
		"invocation_line_range": lr,
		"invocation_token": token,
		"invocation_source_commit": BASELINE_B,
	}


def _invocation_for_path(path: str) -> str:
	if path.endswith(".spec.ts"):
		return "pnpm exec playwright test (build.yml Node 22 after pnpm build)"
	mapping = {
		"scripts/security-regressions.test.mjs": "pnpm test:security (build.yml Node 22)",
		"scripts/check-doc-links.test.mjs": (
			"local: pnpm test:links; CI: not invoked — build.yml:49 runs pnpm check:links "
			"(check-doc-links.mjs script only)"
		),
		"scripts/plantuml-boundary.test.mjs": "build.yml run_package_tests WP-02",
		"scripts/config-defaults.test.mjs": "build.yml run_package_tests WP-03",
		"scripts/base-path.test.mjs": "build.yml run_package_tests WP-04 + BASE_URL=/blog/ build",
		"scripts/quarantine-safety.test.mjs": "build.yml run_package_tests WP-10",
		"scripts/legacy-gallery-guard.test.mjs": (
			"local: node --import tsx --test scripts/legacy-gallery-guard.test.mjs; CI: none at B"
		),
	}
	return mapping.get(path, "package.json script or manual node --test")


def discover_ci_steps() -> list[dict]:
	workflow = ".github/workflows/build.yml"
	lines = file_lines(BASELINE_B, workflow)
	rows: list[dict] = []
	step = 0
	for i, line in enumerate(lines, 1):
		if "run:" in line and any(
			k in line
			for k in (
				"playwright",
				"test:security",
				"check:links",
				"node --import tsx --test",
				"run_package_tests",
			)
		):
			step += 1
			rows.append(
				{
					"stable_id": f"CI:{step:03d}",
					"path": workflow,
					"line": i,
					"invocation": line.strip(),
					"shard": "T4",
				}
			)
	for wf in (".github/workflows/biome.yml", ".github/workflows/asset-provenance.yml"):
		if not blob_exists(BASELINE_B, wf):
			continue
		wlines = file_lines(BASELINE_B, wf)
		for i, line in enumerate(wlines, 1):
			if re.search(r"run:\s*pnpm", line):
				step += 1
				rows.append(
					{
						"stable_id": f"CI:{step:03d}",
						"path": wf,
						"line": i,
						"invocation": line.strip(),
						"shard": "T4",
					}
				)
	return rows


def discover_gate_scripts() -> list[dict]:
	pkg_lines = file_lines(BASELINE_B, "package.json")
	text = "\n".join(pkg_lines)
	scripts = []
	for m in re.finditer(r'"(test:[^"]+|check:links)"\s*:\s*"([^"]+)"', text):
		scripts.append((m.group(1), m.group(2), m.start()))
	rows: list[dict] = []
	for i, (name, cmd, _pos) in enumerate(scripts, start=1):
		if name == "check:links":
			disp = "ACTIVE"
		elif name in ("test:security", "test:code-groups") or "playwright" in cmd:
			disp = "ACTIVE"
		elif name == "test:links":
			disp = "WEAKENED"
		else:
			disp = "WEAKENED"
		rows.append(
			{
				"stable_id": f"GATE:{i:03d}",
				"path": "package.json",
				"name": name,
				"command": cmd,
				"disposition": disp,
				"shard": "T4",
			}
		)
	return rows


def discover_merge_rows() -> list[dict]:
	rows: list[dict] = []
	n = 0
	pr_by_merge: dict[str, str] = {}
	for pr in csv.DictReader(open(WP01_PRS, encoding="utf-8"), delimiter="\t"):
		mc = pr.get("merge_commit_sha") or ""
		if mc:
			pr_by_merge[mc] = f"PR#{pr['pr']}"
	for r in csv.DictReader(open(WP01_MERGE_PARENT, encoding="utf-8"), delimiter="\t"):
		merge_sha = r["merge_commit"]
		parents = (r.get("parents") or "").split()
		if not parents:
			continue
		parent1 = parents[0]
		try:
			diff = subprocess.check_output(
				["git", "-C", REPO_ROOT, "diff", "--name-only", parent1, merge_sha],
				text=True,
			).splitlines()
		except subprocess.CalledProcessError:
			diff = []
		touched = [p for p in diff if TEST_ARTIFACT_RE.search(p)]
		if not touched:
			continue
		n += 1
		rows.append(
			{
				"stable_id": f"MERGE:{n:04d}",
				"merge_sha": merge_sha,
				"commit_id": r.get("commit_id", ""),
				"touched": ";".join(touched[:12]),
				"pr": pr_by_merge.get(merge_sha, ""),
				"shard": "T4",
			}
		)
	return rows


def _collect_wp03_ids() -> list[str]:
	reg = json.load(open(WP03_EXPECTED, encoding="utf-8"))
	ids: list[str] = []
	for shard_ids in reg.get("shards", {}).values():
		ids.extend(shard_ids)
	return sorted(set(ids))


def _collect_wp04_ids() -> list[str]:
	reg = json.load(open(WP04_EXPECTED, encoding="utf-8"))
	ids: list[str] = []
	for shard_ids in reg.get("shards", {}).values():
		ids.extend(shard_ids)
	return sorted(set(ids))


def _g02_features() -> list[dict]:
	rows = list(csv.DictReader(open(WP02_FEATURES, encoding="utf-8"), delimiter="\t"))
	return rows


def _map_requirement_to_tests(req_id: str, source: str, cases: list[TestCase]) -> tuple[str, str]:
	"""Return (mapping, disposition) — ASSERTION_GAP or mapped TC ids."""
	key = req_id.upper()
	hints = {
		"SEC": ["security"],
		"PLANTUML": ["plantuml"],
		"CONFIG": ["config-defaults"],
		"BASE": ["base-path"],
		"QUARANTINE": ["quarantine"],
		"GALLERY": ["legacy-gallery"],
		"A11Y": ["Accessibility", "a11y"],
		"CODE-GROUP": ["CodeGroup"],
		"PLAYWRIGHT": ["CoreJourneys", "PublicationSurfaces", "DisabledBurden"],
	}
	matched: list[str] = []
	for tc in cases:
		if tc.disposition == "DELETED":
			continue
		needle = tc.path.lower() + " " + tc.name.lower()
		for token, pats in hints.items():
			if token in key or any(p.lower() in key for p in pats):
				if any(p.lower() in needle for p in pats):
					matched.append(tc.stable_id)
	if matched:
		return ";".join(sorted(set(matched))), "MAPPED"
	if source == "G04" and req_id.startswith(("DAG:", "R2-WP:", "CROSS:", "SUCC:")):
		return "", "N/A_BY_DESIGN"
	if source == "G03" and req_id.startswith(("BLK", "RH")):
		return "", "N/A_BY_DESIGN"
	return "", "ASSERTION_GAP"


def discover_req_rows(cases: list[TestCase]) -> list[dict]:
	rows: list[dict] = []
	n = 0
	for feat in _g02_features():
		n += 1
		rid = f"REQ:G02:{feat['feature_id']}"
		mapped, disp = _map_requirement_to_tests(feat["feature_id"], "G02", cases)
		rows.append(
			{
				"stable_id": f"RA:{n:04d}",
				"req_id": rid,
				"source": "G02",
				"mapping": mapped,
				"disposition": disp if mapped else "ASSERTION_GAP",
				"shard": "T5",
			}
		)
	for wid in _collect_wp03_ids():
		n += 1
		mapped, disp = _map_requirement_to_tests(wid, "G03", cases)
		rows.append(
			{
				"stable_id": f"RA:{n:04d}",
				"req_id": f"REQ:G03:{wid}",
				"source": "G03",
				"mapping": mapped,
				"disposition": disp,
				"shard": "T5",
			}
		)
	for wid in _collect_wp04_ids():
		n += 1
		mapped, disp = _map_requirement_to_tests(wid, "G04", cases)
		rows.append(
			{
				"stable_id": f"RA:{n:04d}",
				"req_id": f"REQ:G04:{wid}",
				"source": "G04",
				"mapping": mapped,
				"disposition": disp,
				"shard": "T5",
			}
		)
	return rows


def discover_controls() -> list[dict]:
	return [
		{"stable_id": "CTRL:001", "target": "validate_handoff.py", "shard": "T5"},
		{"stable_id": "CTRL:002", "target": "evidence anchor resolution", "shard": "T5"},
		{"stable_id": "CTRL:003", "target": "manifest digest chain", "shard": "T5"},
	]


def _apply_disposition_overrides(inv: Inventory) -> None:
	for art in inv.artifacts:
		if art["path"] == LEGACY_GALLERY:
			art["disposition"] = "WEAKENED"
		if art["disposition"] == "DELETED":
			art["judgment_commit"] = BASELINE_B
			art["last_seen_commit"] = art["pin_sha"]
	for tc in inv.cases:
		if tc.path == LEGACY_GALLERY:
			tc.disposition = "WEAKENED"
			tc.invocation = (
				"local: node --import tsx --test scripts/legacy-gallery-guard.test.mjs; CI: none at B"
			)
		if tc.path == CHECK_LINKS_TEST:
			tc.disposition = "WEAKENED"
		art = next((a for a in inv.artifacts if a["path"] == tc.path), None)
		if art and art.get("disposition") == "DELETED":
			tc.disposition = "DELETED"


def build_inventory() -> Inventory:
	commits = open(WP01_PRODUCT_COMMITS, encoding="utf-8").read().splitlines()
	inv = Inventory()
	inv.artifacts = discover_artifacts(commits)
	inv.cases = discover_cases(inv.artifacts)
	_apply_disposition_overrides(inv)
	inv.ci_steps = discover_ci_steps()
	inv.gate_scripts = discover_gate_scripts()
	inv.merge_rows = discover_merge_rows()
	inv.req_rows = discover_req_rows(inv.cases)
	inv.controls = discover_controls()
	return inv


if __name__ == "__main__":
	inv = build_inventory()
	print(
		json.dumps(
			{
				"artifacts": len(inv.artifacts),
				"cases": len(inv.cases),
				"ci_steps": len(inv.ci_steps),
				"gate_scripts": len(inv.gate_scripts),
				"merge_rows": len(inv.merge_rows),
				"req_rows": len(inv.req_rows),
				"controls": len(inv.controls),
			},
			indent=2,
		)
	)