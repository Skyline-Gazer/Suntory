#!/usr/bin/env python3
"""Superseded by r03-delta-remediation-r2-apply.py (do not re-run on current register)."""
from __future__ import annotations

import json
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
REGISTER = REPO / "docs/analysis/r03-findings-disposition-register.jsonl"
MAPPING_OUT = REPO / "docs/reports/r03-register-mapping-verify.json"

PROPOSED_GATES = {
    "GATE-L5-01",
    "GATE-L5-02",
    "GATE-L5-04",
    "GATE-L5-05",
    "GATE-L5-07",
    "GATE-L5-08",
    "GATE-L5-09",
    "GATE-L5-10",
}


def wp_to_acceptance_gate(fold_target_wp: str | None) -> str | None:
    if not fold_target_wp or not str(fold_target_wp).startswith("L5-WP-"):
        return None
    suffix = str(fold_target_wp).removeprefix("L5-WP-")
    return f"GATE-L5-{suffix}"


def main() -> None:
    lines = REGISTER.read_text().splitlines()
    rows: list[dict] = []
    changed: list[dict] = []
    mapping_issues: list[dict] = []
    fold_l5 = 0

    for line in lines:
        if not line.strip():
            continue
        r = json.loads(line)
        orig = json.dumps(r, sort_keys=True)
        ft = r.get("fold_target_wp")
        if ft and str(ft).startswith("L5-WP-"):
            fold_l5 += 1
            acc = wp_to_acceptance_gate(str(ft))
            prev_acc = r.get("acceptance_gate_ref")
            if acc and r.get("acceptance_gate_ref") != acc:
                r["acceptance_gate_ref"] = acc
            # Keep audit gate in gate_ref when it points at REA; acceptance is separate.
            if str(r.get("gate_ref", "")).startswith("REA-G") and acc:
                pass
            elif str(r.get("gate_ref", "")).startswith("GATE-L5-"):
                if r.get("acceptance_gate_ref") != r["gate_ref"]:
                    r["acceptance_gate_ref"] = r["gate_ref"]

            if acc in PROPOSED_GATES:
                st = r.get("acceptance_gate_status")
                if st != "PROPOSED":
                    r["acceptance_gate_status"] = "PROPOSED"

            if not acc:
                mapping_issues.append(
                    {"finding_id": r.get("finding_id"), "reason": "no_acceptance_gate_for_fold"}
                )

        # Stage-2 admission completed 2026-12-08 (#15 comment 7514999735); residual product a11y only.
        if r.get("finding_id") in ("G08:a11y:003", "G08:a11y:006"):
            if r.get("disposition_class") == "ADMISSION_BLOCKER":
                r["disposition_class"] = "QUALITY_GATE_GAP"
                r["disposition_note"] = (
                    "Stage-2 admission closed 2026-12-08; residual axe/site-level coverage tracked under L5-WP-11B."
                )

        if json.dumps(r, sort_keys=True) != orig:
            changed.append(
                {
                    "finding_id": r.get("finding_id"),
                    "fields": sorted(
                        k
                        for k in set(r) | set(json.loads(orig))
                        if r.get(k) != json.loads(orig).get(k)
                    ),
                }
            )
        rows.append(r)

    REGISTER.write_text("\n".join(json.dumps(r) for r in rows) + "\n")

    verify = {
        "fold_target_l5_rows": fold_l5,
        "rows_changed": len(changed),
        "changed_sample": changed[:30],
        "mapping_issues": mapping_issues,
        "proposed_acceptance_gates": sorted(PROPOSED_GATES),
        "fold_l5_missing_acceptance_gate_ref": sum(
            1
            for r in rows
            if r.get("fold_target_wp")
            and str(r["fold_target_wp"]).startswith("L5-WP-")
            and not r.get("acceptance_gate_ref")
        ),
    }
    MAPPING_OUT.write_text(json.dumps(verify, indent=2) + "\n")
    print(json.dumps(verify, indent=2))


if __name__ == "__main__":
    main()