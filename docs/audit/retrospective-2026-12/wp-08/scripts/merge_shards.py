#!/usr/bin/env python3
"""Merge shard evidence into WP-08 handoff artifacts."""
from __future__ import annotations

import json
import os
import sys
from collections import Counter

sys.path.insert(0, os.path.dirname(__file__))
from git_evidence import lf_sha256_path  # noqa: E402
from wp08_config import (  # noqa: E402
	ADMISSION_BASE,
	BASELINE_B,
	CUTOFF_UTC,
	FROZEN_DENOMINATOR,
	REPO_ROOT,
	UPSTREAM_EVIDENCE_SHA256,
	UPSTREAM_MANIFEST_SHA256,
	WP08_REL,
	WP08_ROOT,
)


def main() -> int:
	denom = json.load(open(FROZEN_DENOMINATOR))
	all_rows: list[dict] = []
	for shard in ("E1", "E2", "E3"):
		path = os.path.join(WP08_ROOT, "shards", shard, "shard-evidence.jsonl")
		for ln in open(path, encoding="utf-8"):
			all_rows.append(json.loads(ln))
	all_rows.sort(key=lambda r: r["evidence_id"])
	evidence_path = os.path.join(WP08_ROOT, "evidence.jsonl")
	with open(evidence_path, "w", encoding="utf-8") as fh:
		for row in all_rows:
			fh.write(json.dumps(row, ensure_ascii=False) + "\n")

	by_criterion = {r["criterion_id"] for r in all_rows}
	expected = set()
	for block in denom["by_domain"].values():
		expected.update(block["ids"])
	missing = sorted(expected - by_criterion)
	extra = sorted(by_criterion - expected)
	verdicts = Counter(r["verdict"] for r in all_rows)
	non_pass_lines: list[str] = []
	for row in sorted(all_rows, key=lambda r: r["criterion_id"]):
		v = row["verdict"]
		if v in ("REA_VERIFIED_PASS",):
			continue
		cid = row["criterion_id"]
		obs = row.get("observed", "")
		if len(obs) > 160:
			obs = obs[:157] + "..."
		non_pass_lines.append(f"- **{cid}** — **{v}**: {obs}")

	artifacts = []
	for rel in (
		"evidence.jsonl",
		"criteria/criterion-register.jsonl",
		"criteria/criterion-denominator.json",
		"criteria/exclusions.jsonl",
		"performance/budget.json",
		"performance/measurements.json",
	):
		p = os.path.join(WP08_ROOT, rel)
		if os.path.isfile(p):
			artifacts.append(
				{"path": rel, "bytes": os.path.getsize(p), "sha256": lf_sha256_path(p)}
			)

	manifest = {
		"audit_wp": "REA-WP-08",
		"audit_gate": "REA-G08",
		"version": "1.0.0",
		"baseline_B": BASELINE_B,
		"cutoff_utc": CUTOFF_UTC,
		"base_commit": ADMISSION_BASE,
		"upstream_manifest_digests": UPSTREAM_MANIFEST_SHA256,
		"upstream_evidence_digests": UPSTREAM_EVIDENCE_SHA256,
		"coverage": {
			"criteria_total": denom["total"],
			"criteria_dispositioned": len(by_criterion),
			"missing_criterion_ids": missing,
			"extra_criterion_ids": extra,
			"verdict_counts": dict(verdicts),
			"by_domain": {k: v["count"] for k, v in denom["by_domain"].items()},
		},
		"artifacts": artifacts,
		"open_findings": [r for r in all_rows if r["verdict"] == "FAIL"],
		"unverified": [r["criterion_id"] for r in all_rows if r["verdict"] == "UNVERIFIED"],
		"shards": ["E1", "E2", "E3"],
	}
	json.dump(manifest, open(os.path.join(WP08_ROOT, "manifest.json"), "w"), indent=2)

	budget = json.load(open(os.path.join(WP08_ROOT, "performance", "budget.json")))
	report = f"""# REA-WP-08 (REA-G08) Audit-07 general runtime report

## Method

Principal harness `cursor` / `composer-2.5`. Admission base `git merge-base` ancestor of delivered tip from `{ADMISSION_BASE}`. Product tree read-only at `B={BASELINE_B}`; shards E1/E2/E3 with isolated scratch builds under `{WP08_REL}/.scratch/`.

## Derived performance budget

Effective option **{budget.get('effective_option')}** with **ICR-OD-10={budget.get('icr_od_10')}** per `{budget.get('icr_od_10_authority')}`, proposal pin `{budget.get('proposal_pin')}`.

## Coverage

Frozen denominator **{denom['total']}** criteria; disposition rows **{len(by_criterion)}**. Verdicts: {dict(verdicts)}.

## Disposition summary (non-PASS)

{chr(10).join(non_pass_lines)}

## G08:sec:011 (publication index)

`G08:sec:011` is dispositioned from **static build-output** evidence at B (`shards/E3/raw/publication-index-probe.json`, filter `src/utils/content-utils.ts` lines 12–23), not from `pnpm test:security`. The committed security transcript (`shards/E2/raw/security-test-transcript.log`) records an **audit-environment config-load crash** (`Tsconfig not found astro/tsconfigs/base` on OD-01/D5), not a publication-policy failure; that earlier runtime FAIL is superseded.

## Build determinism (G08:perf:006)

Repeated `pnpm build` at baseline B does **not** yield a byte-stable `dist/` manifest: `G08:perf:006` is **FAIL** because `dist_manifest_sha256` differs across the three committed root-build samples in `shards/E3/raw/build-metrics-root.json`. That product nondeterminism is why build receipts and raw metrics are committed once (`reproducible: false` on the observation row) while audit **verdicts** must still reproduce from those inputs via `finish.py --step regen` and the `verdicts_reproduce` validator check.

## Validation controls capture

`validation/tdd-transcript.txt` and `controls-results.json` name the git commit passed to `run_controls.py` — the tree at execution — which is usually the parent of the commit that stores those files; that is expected, not drift.

## Limitations

- F-66 motion equivalence deferred to REA-WP-09 (see `criteria/exclusions.jsonl`).
- Several E2 security/runtime and Playwright axe criteria remain UNVERIFIED in this producer pass; no UNVERIFIED row is treated as PASS.
- Firefly A/B browser recordings for Audit-07 were not re-run where G02 static anchors suffice; compare SHA `5de25c40` at read-only `rea-wp-02-test-firefly` when WP-09 consumes motion scenarios.

## Reproduce

```sh
git checkout $(git rev-parse HEAD)
python3 {WP08_REL}/scripts/finish.py
```
"""
	# avoid embedding tip hash in report per R14 — reader uses HEAD
	open(os.path.join(WP08_ROOT, "report.md"), "w", encoding="utf-8").write(report)

	if missing:
		print("WARN missing criteria:", missing)
	if extra:
		print("WARN extra criteria:", extra)
	print(f"merged {len(all_rows)} rows -> evidence.jsonl")
	return 0 if not missing else 1


if __name__ == "__main__":
	raise SystemExit(main())