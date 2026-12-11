#!/usr/bin/env python3
"""Freeze G08 criterion register and denominator (R3) before evidence."""
from __future__ import annotations

import csv
import json
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from wp08_config import (  # noqa: E402
	FROZEN_DENOMINATOR,
	FROZEN_REGISTER,
	WP02_REGISTER,
	WP08_ROOT,
)

SEC_ROWS = [
	("G08:sec:001", "G03:G-P11-04", "JSON-LD emitted via serializeJsonLd (no raw innerHTML)", "static", "config ON", "G-P11-04"),
	("G08:sec:002", "G03:SEC-R11-05c", "TOC HTML escaped/sanitized", "static", "theme default", "SEC-R11-05c"),
	("G08:sec:003", "G03:SEC-R11-05b", "Calendar widget DOM uses safe construction when enabled", "static", "calendar OPTIONAL ON", "SEC-R11-05b"),
	("G08:sec:004", "G03:SEC-R11-06", "sanitize-html on untrusted HTML surfaces", "static", "feeds/comments", "SEC-R11-06"),
	("G08:sec:005", "G03:SEC-R11-02", "VNDB cover path containment", "static", "VNDB OPTIONAL ON", "SEC-R11-02"),
	("G08:sec:006", "G03:SEC-R11-10d", "quarantine-bad-posts symlink-safe", "static", "build", "SEC-R11-10d"),
	("G08:sec:007", "G03:G-P11-51", "private/unlisted excluded from prefetch graph", "runtime", "Swup/VT default", "G-P11-51"),
	("G08:sec:008", "G03:G-P11-50", "no legacy decrypt UI at B (encryption removed)", "static", "B product", "G-P11-50"),
	("G08:sec:009", "G03:SEC-R11-11", "analytics default-off zero network", "static", "config OFF", "SEC-R11-11"),
	("G08:sec:010", "G03:SEC-R11-12", "comments default-off zero network", "static", "config OFF", "SEC-R11-12"),
	("G08:sec:011", "G03:SPEC:publication", "draft/private/unlisted publication policy respected in index", "static", "build output", "F-67,F-69"),
	("G08:sec:012", "G01:asset-provenance", "no unlicensed baseline assets in dist", "ci", "build", "asset-provenance CI"),
]

A11Y_ROWS = [
	("G08:a11y:001", "G02:F-28", "single main landmark on core templates", "static", "desktop+mobile", "RH-28"),
	("G08:a11y:002", "G02:F-12", "header/nav landmarks present", "static", "default theme", "RH-28"),
	("G08:a11y:003", "G02:F-12", "skip-to-main link when required by product a11y rules", "runtime", "desktop+mobile", "rules/a11y.md"),
	("G08:a11y:004", "G02:F-07", "html lang attribute set per locale", "static", "i18n routes", "RH-28"),
	("G08:a11y:005", "G02:F-64", "images have alt in rendered HTML sample", "static", "post page", "RH-28"),
	("G08:a11y:006", "G06:Accessibility.spec", "axe-core zero violations on fixture pages", "runtime", "playwright", "Accessibility.spec.ts"),
	("G08:a11y:007", "G06:DisabledBurden.spec", "disabled optional features zero DOM/network burden", "runtime", "playwright", "DisabledBurden.spec.ts"),
]

PERF_ROWS = [
	("G08:perf:001", "Budget:D1", "standard consumer build wall-clock <= Option B L5 ceiling", "runtime", "SUNTORY_BUILD_INSTANT pinned", "r2-performance-budget-proposal.md"),
	("G08:perf:002", "Budget:D5", "pagefind bundle <= Option B L5 standard ceiling", "runtime", "after build", "r2-performance-budget-proposal.md"),
	("G08:perf:003", "Budget:D3:ICR-OD-10", "router JS delta 0 B at B (ICR-OD-10=D)", "static", "dist/_astro", "ICR-OD-10"),
	("G08:perf:004", "Budget:D3:ICR-OD-10", "router CSS gz delta <= 1.0 KB (ICR-OD-10=D)", "static", "dist CSS", "ICR-OD-10"),
	("G08:perf:005", "Budget:D4", "representative post HTML size within Option B L5 product ceiling", "static", "dist HTML", "r2-performance-budget-proposal.md"),
	("G08:perf:006", "Budget:D2b", "repeated build determinism (manifest hash stable)", "runtime", "double build", "r2-performance-budget-proposal.md"),
]

DEPLOY_ROWS = [
	("G08:deploy:001", "G02:F-78", "root site build completes exit 0", "runtime", "base=/", "pnpm build"),
	("G08:deploy:002", "G02:F-78", "subpath build completes exit 0", "runtime", "base=/blog/", "ASTRO_BASE"),
	("G08:deploy:003", "G02:F-75", "robots.txt present and valid", "static", "dist root", "F-75"),
	("G08:deploy:004", "G02:F-75", "sitemap index present when enabled", "static", "dist", "F-75"),
	("G08:deploy:005", "G02:F-74", "RSS/atom feeds emitted", "static", "dist", "F-74"),
	("G08:deploy:006", "G02:F-79", "build chain includes cache pre-check script hook", "static", "package.json", "F-79"),
]

CROSS_FUNC = [
	("G08:func:0001", "Audit-07", "zero-burden: disabled OPTIONAL emits no extra network/DOM", "runtime", "config OFF", "OD-ZERO-BURDEN"),
	("G08:func:0002", "L5-WP-09", "true 404 for disabled optional routes (no meta refresh)", "static", "dist pruned", "F-52"),
	("G08:func:0003", "G02:matrix", "demo/scrub: no Firefly demo identity in default configs", "static", "configs", "F-01"),
]


def load_features() -> list[dict]:
	rows = []
	with open(WP02_REGISTER, encoding="utf-8") as fh:
		for row in csv.DictReader(fh, delimiter="\t"):
			rows.append(row)
	return rows


def main() -> int:
	criteria_dir = os.path.join(WP08_ROOT, "criteria")
	os.makedirs(criteria_dir, exist_ok=True)
	excl_path = os.path.join(criteria_dir, "exclusions.jsonl")
	exclusions = [
		{
			"criterion_id": "F-66",
			"reason": "F-66 dynamic motion equivalence matrix",
			"owner_wp": "REA-WP-09",
			"audit_gate": "REA-G09",
		},
		{
			"criterion_id": "G06-integrity",
			"reason": "test design and assertion mapping",
			"owner_wp": "REA-WP-06",
			"audit_gate": "REA-G06",
		},
		{
			"criterion_id": "G07-historical-ci",
			"reason": "historical CI/QA rerun corpus",
			"owner_wp": "REA-WP-07",
			"audit_gate": "REA-G07",
		},
	]
	with open(excl_path, "w", encoding="utf-8") as fh:
		for ex in exclusions:
			fh.write(json.dumps(ex, ensure_ascii=False) + "\n")

	lines: list[dict] = []
	for feat in load_features():
		fid = feat["feature_id"]
		if fid == "F-66":
			continue
		cid = f"G08:func:{fid}"
		decision = feat["owner_decision"]
		ev_class = "runtime" if decision in ("KEEP", "OPTIONAL") else "static"
		lines.append(
			{
				"criterion_id": cid,
				"domain": "func",
				"shard": "E1",
				"sources": [f"G02:{fid}", "Audit-07"],
				"observable": f"owner_decision={decision} retained behavior at B",
				"states": "config ON/OFF; desktop; theme default",
				"evidence_class": ev_class,
				"owner_wp": "REA-WP-08",
			}
		)
	for row in CROSS_FUNC:
		cid, src, obs, evc, states, ref = row
		lines.append(
			{
				"criterion_id": cid,
				"domain": "func",
				"shard": "E1",
				"sources": [src, ref],
				"observable": obs,
				"states": states,
				"evidence_class": evc,
				"owner_wp": "REA-WP-08",
			}
		)

	def add_block(domain: str, shard: str, block: list[tuple]) -> None:
		for item in block:
			cid, src, obs, evc, states, ref = item
			lines.append(
				{
					"criterion_id": cid,
					"domain": domain.split(":")[0] if ":" in domain else domain,
					"shard": shard,
					"sources": [src, ref],
					"observable": obs,
					"states": states,
					"evidence_class": evc,
					"owner_wp": "REA-WP-08",
				}
			)

	add_block("sec", "E2", SEC_ROWS)
	add_block("a11y", "E2", A11Y_ROWS)
	add_block("perf", "E3", PERF_ROWS)
	add_block("deploy", "E3", DEPLOY_ROWS)

	reg_path = os.path.join(criteria_dir, "criterion-register.jsonl")
	with open(reg_path, "w", encoding="utf-8") as fh:
		for row in lines:
			fh.write(json.dumps(row, ensure_ascii=False) + "\n")

	by_domain: dict[str, list[str]] = {}
	for row in lines:
		dom = row["domain"]
		by_domain.setdefault(dom, []).append(row["criterion_id"])

	denom = {
		"audit_wp": "REA-WP-08",
		"audit_gate": "REA-G08",
		"frozen_at_phase": "pre-evidence",
		"total": len(lines),
		"by_domain": {k: {"count": len(v), "ids": v} for k, v in sorted(by_domain.items())},
		"shard_assignment": {
			"E1": len([r for r in lines if r["shard"] == "E1"]),
			"E2": len([r for r in lines if r["shard"] == "E2"]),
			"E3": len([r for r in lines if r["shard"] == "E3"]),
		},
	}
	json.dump(denom, open(FROZEN_DENOMINATOR, "w"), indent=2)
	print(f"frozen {len(lines)} criteria -> {reg_path}")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())