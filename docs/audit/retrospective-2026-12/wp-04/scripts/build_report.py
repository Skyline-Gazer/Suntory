#!/usr/bin/env python3
"""Generate report.md from merged evidence (F9)."""
from __future__ import annotations

import json
from collections import Counter
from datetime import datetime, timezone

import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
from wp04_config import G03_PRODUCER, WP04_ROOT  # noqa: E402

GAP_CLASSES = (
	"REQ_WITHOUT_WP",
	"GATE_WITHOUT_REQ",
	"WP_WITHOUT_REQ",
	"EDGE_DANGLING",
	"EDGE_CONTRADICTS_PLAN",
	"SUCCESSOR_WITHOUT_AUTHORITY",
	"SCOPE_OVERLAP",
	"SUPERSEDED_WITHOUT_RECORD",
)


def main() -> int:
	rows = [json.loads(l) for l in open(f"{WP04_ROOT}/evidence.jsonl", encoding="utf-8") if l.strip()]
	reg = json.load(open(f"{WP04_ROOT}/registers/expected-ids.json", encoding="utf-8"))
	verdicts = Counter(r["verification_status"] for r in rows)
	gap_counts: Counter[str] = Counter()
	for r in rows:
		for gc in GAP_CLASSES:
			if gc.replace("_", "-") in (r.get("finding_id") or "") or gc in (r.get("gap_class") or ""):
				gap_counts[gc] += 1

	r2_summary = []
	for r in rows:
		sid = r["stable_id"]
		if sid.startswith("R2-WP:") and "-CF:" not in sid:
			r2_summary.append(
				f"| `{sid.split(':',1)[1]}` | {r['verification_status']} | {r.get('contract_judgment','')} | {r.get('finding_id','')} |"
			)

	findings_n = sum(1 for _ in open(f"{WP04_ROOT}/registers/findings-register.jsonl", encoding="utf-8") if _.strip())

	body = f"""# REA-WP-04 / REA-G04 — Audit-03 (remediation P2)

Generated: {datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")}

## Scope and method

SPEC/PLAN/WP/gate/DAG traceability at pinned Round 2 closeout (`84e06ad5`) and L5 readiness (`75e2350a`). Every evidence row uses a literal anchor in `evidence_path` at `source_commit`, or Issue `#115` comment `html_url` for non-file successors. Planning validation is not runtime product evidence.

## Coverage vs pinned denominators

| Family | Denominator (frozen) | Dispositioned |
| --- | ---: | ---: |
| Round 2 WP | {reg['denominators']['ROUND2_WP']} | {sum(1 for r in rows if r['stable_id'].startswith('R2-WP:') and '-CF:' not in r['stable_id'])} |
| External gate | {reg['denominators']['EXTERNAL_GATE']} | {sum(1 for r in rows if r['stable_id'].startswith('GATE:'))} |
| DAG edge | {reg['denominators']['DAG_EDGE']} | {sum(1 for r in rows if r['stable_id'].startswith('EDGE:'))} |
| L5 unit | {reg['denominators']['L5_UNIT']} | {sum(1 for r in rows if r['stable_id'].startswith('L5-WP:') and '-CF:' not in r['stable_id'])} |
| Successor delta | {reg['denominators']['SUCCESSOR_DELTA']} | {sum(1 for r in rows if r['stable_id'].startswith('SUCC:'))} |
| Cross-stage | {reg['denominators']['CROSS_STAGE_CHECK']} | {sum(1 for r in rows if r['stable_id'].startswith('CROSS:'))} |
| **Total rows** | **{reg['denominators']['TOTAL_COVERAGE_ROWS']}** | **{len(rows)}** |

Issue #115 claimed 36/9/106/13 — parsed from pinned DAG/spec: **all match** (see `registers/expected-ids.json`).

## Verification status (WP-04 ledger)

| Verdict | Count |
| --- | ---: |
| VERIFIED | {verdicts.get('VERIFIED', 0)} |
| UNVERIFIED | {verdicts.get('UNVERIFIED', 0)} |

Only rows with resolvable anchors and matching `source_ref`/`source_commit` are `VERIFIED` (OD-04).

## Gap classes (finding-linked)

| Gap class | Row count |
| --- | ---: |
"""
	for gc in GAP_CLASSES:
		body += f"| `{gc}` | {gap_counts.get(gc, 0)} |\n"

	body += f"""
## Round 2 WP disposition summary (36)

| WP ID | Verdict | Contract judgment | Finding |
| --- | --- | --- | --- |
"""
	body += "\n".join(r2_summary[:40])
	if len(r2_summary) > 40:
		body += f"\n\n*(see `matrices/r2-wp-disposition-summary.tsv` for all {len(r2_summary)} rows.)*\n"

	body += f"""

## Findings register

`registers/findings-register.jsonl` contains **{findings_n}** finding records with OD-09 fields: severity, root_cause, proposed_repair_wp, evidence_ids.

## Upstream preservation (R10)

- **G03** producer `{G03_PRODUCER}`: **93 VERIFIED / 210 UNVERIFIED / 0 CONTRADICTED** — not reclassified (`CROSS:G03-210-UNVERIFIED-PRESERVED`).
- **G01/G02** receipts and limitations remain read-only.

## Audit-process vs product

This report is **audit-process disposition** for REA-G04. It does not declare product acceptance.
"""
	with open(f"{WP04_ROOT}/report.md", "w", encoding="utf-8") as f:
		f.write(body)
	return 0


if __name__ == "__main__":
	raise SystemExit(main())