#!/usr/bin/env python3
"""Audit-01 discovered-behavior check (Attempt-03): revision-locked, multi-domain."""
from __future__ import annotations

import csv
import json
import os
import subprocess
import sys
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(__file__))
from wp02_config import AUDIT01_DOMAINS, FEATURE_COUNT, FIREFLY_SHA, FIREFLY_TREE, WP02_ROOT

REGISTER = os.path.join(WP02_ROOT, "matrices", "01-feature-register.tsv")
DELTA_OUT = os.path.join(WP02_ROOT, "delta-register.jsonl")
LOG_OUT = os.path.join(WP02_ROOT, "runtime", "discovered-behavior-check.json")
EVIDENCE_PATH = os.path.join(WP02_ROOT, "evidence.jsonl")
META_EID = "EV-WP02-META-A03-0001"


def count_glob(rel_glob: str) -> int:
	p = subprocess.run(
		["rg", "--files", "-g", rel_glob, ".", "-g", "!node_modules", "-g", "!dist"],
		cwd=FIREFLY_TREE,
		capture_output=True,
		text=True,
	)
	out = p.stdout or ""
	return len([ln for ln in out.splitlines() if ln.strip()]) if p.returncode == 0 else 0


def main() -> int:
	reg_ids = {r["feature_id"] for r in csv.DictReader(open(REGISTER, encoding="utf-8"), delimiter="\t")}
	if len(reg_ids) != FEATURE_COUNT:
		raise SystemExit(f"register count {len(reg_ids)} != {FEATURE_COUNT}")

	head = subprocess.run(
		["git", "rev-parse", "HEAD"], cwd=FIREFLY_TREE, capture_output=True, text=True, check=True
	).stdout.strip()
	rev_ok = head == FIREFLY_SHA
	if not rev_ok:
		raise SystemExit(f"FAIL_CLOSED: firefly HEAD {head} != expected {FIREFLY_SHA}")

	domain_counts = {
		"pages_routes": count_glob("src/pages/**"),
		"layouts": count_glob("src/layouts/**"),
		"components": count_glob("src/components/**"),
		"styles_motion": count_glob("src/styles/**"),
		"navigation_sidebar_toc_calendar_search": count_glob("src/**/*{nav,sidebar,toc,calendar,search}*"),
		"content_markdown_math_code": count_glob("src/{content,plugins}/**"),
		"config": count_glob("src/config/**"),
		"publishing_feed_seo_og": count_glob("src/pages/{rss.xml.ts,atom.xml.ts,robots.txt.ts,og/**,llms.txt.ts,api/**}"),
		"privacy_security": count_glob("src/**/*{crypto,encrypt,security}*"),
		"deployment_a11y": count_glob("{.github/workflows/**,package.json,playwright.config.ts}"),
	}

	unregistered_hints: list[str] = []
	config_dir = os.path.join(FIREFLY_TREE, "src/config")
	config_modules = sorted(f for f in os.listdir(config_dir) if f.endswith(".ts"))
	hints = open(REGISTER, encoding="utf-8").read()
	for mod in config_modules:
		base = mod.replace(".ts", "")
		if base not in hints and base not in ("index",):
			unregistered_hints.append(base)

	additive = []
	if unregistered_hints:
		additive = [
			{
				"note": "Config modules not named in register hints",
				"modules": unregistered_hints[:10],
				"assigned_wp": "REA-WP-02",
				"status": "REVIEW_WIRING_ONLY",
			}
		]

	conclusion = (
		"NO_ADDITIVE_STABLE_IDS"
		if not additive
		else f"ADDITIVE_CANDIDATES={len(unregistered_hints)}_CONFIG_MODULES"
	)

	record = {
		"method": "Enumerate Audit-01 domains with rg counts; fail closed on revision mismatch; compare config modules to register hints.",
		"firefly_tree": FIREFLY_TREE,
		"firefly_head": head,
		"expected_firefly_sha": FIREFLY_SHA,
		"revision_assertion": rev_ok,
		"domains": list(AUDIT01_DOMAINS),
		"domain_counts": domain_counts,
		"unregistered_config_modules": unregistered_hints,
		"denominator_82_unchanged": True,
		"conclusion": conclusion,
		"checked_at_utc": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
	}
	json.dump(record, open(LOG_OUT, "w"), indent=2, sort_keys=True)

	classification = "CLOSED_NO_ADDITIONS" if not additive else "ADDITIVE_DELTA"
	delta = {
		"delta_id": "WP02-DELTA-A03-0001",
		"classification": classification,
		"discovered_in": "REA-WP-02",
		"attempt": 3,
		"description": json.dumps(
			{"conclusion": conclusion, "domain_counts": domain_counts, "unregistered_config_modules": unregistered_hints},
			ensure_ascii=False,
		),
		"affected_ids": [],
		"assigned_wp": "REA-WP-02" if additive else None,
		"status": classification,
		"evidence_id": META_EID,
		"verification_log": os.path.relpath(LOG_OUT, WP02_ROOT),
		"recorded_at": record["checked_at_utc"],
	}
	with open(DELTA_OUT, "w", encoding="utf-8") as f:
		f.write(json.dumps(delta, ensure_ascii=False) + "\n")

	# Update meta evidence row observed field
	lines = []
	for ln in open(EVIDENCE_PATH, encoding="utf-8"):
		if not ln.strip():
			continue
		row = json.loads(ln)
		if row.get("evidence_id") == META_EID:
			row["observed"] = (
				f"domains_enumerated={len(AUDIT01_DOMAINS)}; conclusion={conclusion}; "
				f"revision_match={rev_ok}; counts={domain_counts}"
			)[:500]
		lines.append(row)
	with open(EVIDENCE_PATH, "w", encoding="utf-8") as f:
		for row in lines:
			f.write(json.dumps(row, ensure_ascii=False) + "\n")

	print(json.dumps({"delta": delta["delta_id"], "conclusion": conclusion, "rev_ok": rev_ok}, sort_keys=True))
	return 0 if rev_ok else 1


if __name__ == "__main__":
	raise SystemExit(main())