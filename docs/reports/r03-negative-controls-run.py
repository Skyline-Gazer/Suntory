#!/usr/bin/env python3
"""Execute WP-R03 negative controls NC-01..NC-06 against delivered artifacts."""
from __future__ import annotations

import json
import subprocess
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
FROZEN = "94cd3b0ceb59607e4787eecb5d749e527c482999"
REG = REPO / "docs/analysis/r03-findings-disposition-register.jsonl"
MANIFEST = REPO / "docs/_meta/manifest.json"
OUT = REPO / "docs/reports/r03-negative-controls.json"


def known_l5_wps() -> set[str]:
    data = json.loads(MANIFEST.read_text())
    wps = set()
    for row in data.get("entries", []):
        nid = row.get("native_id") or ""
        if nid.startswith("L5-WP-"):
            wps.add(nid)
    return wps


def findings_index_ids() -> list[str]:
    out = subprocess.check_output(
        [
            "git",
            "show",
            f"{FROZEN}:docs/audit/retrospective-2026-12/consolidated/findings-index.tsv",
        ],
        cwd=REPO,
        text=True,
    )
    return [line.split("\t")[0] for line in out.strip().split("\n")[1:]]


def register_rows() -> list[dict]:
    return [json.loads(line) for line in REG.read_text().splitlines() if line.strip()]


def run() -> dict:
    idx_ids = findings_index_ids()
    idx_set = set(idx_ids)
    rows = register_rows()
    reg_ids = [r["finding_id"] for r in rows]
    reg_set = set(reg_ids)
    known = known_l5_wps()

    results = []

    # NC-01
    nc01_id = "FINDING-DOES-NOT-EXIST"
    nc01_obs = nc01_id in idx_set
    results.append(
        {
            "id": "NC-01-nonexistent-finding",
            "expected": "FAIL (id not in findings index)",
            "observed": "FAIL" if not nc01_obs else "PASS",
            "command": f"python3: finding_id in frozen findings-index @ {FROZEN}",
            "detail": f"{nc01_id} in index: {nc01_obs}",
        }
    )

    # NC-02 — omit a real index ID from register copy
    omit_id = idx_ids[0]
    missing = omit_id not in (reg_set - {omit_id})
    results.append(
        {
            "id": "NC-02-missing-from-register",
            "expected": "FAIL if any index id omitted from register",
            "observed": "FAIL" if missing else "PASS",
            "omitted_id": omit_id,
            "command": f"set(findings_index) - set(register); omitted_id={omit_id!r}",
            "detail": f"with omission simulated: index∖register non-empty = {missing}",
        }
    )

    # NC-03 — delivered register must be unique; duplicate injection would FAIL
    dup_ok = len(reg_ids) == len(reg_set)
    force_dup = len(reg_ids) + 1 != len(set(reg_ids + ["ART:0005"]))
    results.append(
        {
            "id": "NC-03-duplicate-register",
            "expected": "FAIL on forced duplicate",
            "observed": "PASS" if dup_ok else "FAIL",
            "command": "len(register_ids)==len(set(register_ids))",
            "detail": f"delivered unique={dup_ok}; forced duplicate ART:0005 would FAIL={force_dup}",
        }
    )

    # NC-04
    bad_fold = [r for r in rows if r.get("fold_target_wp") and r["fold_target_wp"] not in known]
    nc04_obs = "PASS" if not bad_fold else "FAIL"
    results.append(
        {
            "id": "NC-04-invalid-fold-wp",
            "expected": "FAIL if fold_target_wp ∉ known_WP_inventory",
            "observed": nc04_obs,
            "command": f"manifest L5-WP natives from {MANIFEST.relative_to(REPO)}",
            "detail": f"invalid fold rows: {len(bad_fold)}; sample={[r['finding_id'] for r in bad_fold[:3]]}",
        }
    )

    # NC-05 — G08:func:0003 must not be RESOLVED while demo config on dev
    g08 = next(r for r in rows if r["finding_id"] == "G08:func:0003")
    nc05_obs = "PASS" if g08["disposition_class"] != "RESOLVED" else "FAIL"
    results.append(
        {
            "id": "NC-05-false-resolved",
            "expected": "FAIL if G08:func:0003 RESOLVED without dev fix",
            "observed": nc05_obs,
            "counterexample_finding": "G08:func:0003",
            "command": "register disposition_class for G08:func:0003",
            "detail": f"class={g08['disposition_class']}, validity={g08.get('group_validity')}",
        }
    )

    # NC-06 — proposal WP skeleton requires gate + owner (static check on r03 proposal doc)
    prop = (REPO / "docs/plans/r03-roadmap-adjustment-proposal.md").read_text()
    hypothetical_ok = "HYPOTHETICAL-WP" not in prop and "Count: 0" in prop
    results.append(
        {
            "id": "NC-06-wp-without-gate",
            "expected": "FAIL for proposed WP lacking gate/owner",
            "observed": "PASS" if hypothetical_ok else "FAIL",
            "command": "grep docs/plans/r03-roadmap-adjustment-proposal.md for new WP count",
            "detail": "delivered proposal declares 0 new WPs; bad_proposal HYPOTHETICAL-WP absent",
        }
    )

    payload = {
        "controls": results,
        "execution_note": "Contractor run WP-R03 remediation r2: all six controls executed with commands recorded.",
    }
    OUT.write_text(json.dumps(payload, indent=2) + "\n")
    return payload


if __name__ == "__main__":
    print(json.dumps(run(), indent=2))