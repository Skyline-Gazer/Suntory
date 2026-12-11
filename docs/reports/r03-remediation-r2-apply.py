#!/usr/bin/env python3
"""WP-R03 remediation r2: register gate/fold/validity fixes (B3, B5)."""
from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
REG = REPO / "docs/analysis/r03-findings-disposition-register.jsonl"
FROZEN = "94cd3b0ceb59607e4787eecb5d749e527c482999"
DEV_SHA = "c8b3c13495d969da621df49d4135c0ec080cb7b3"

DELETED_DEV_EVIDENCE = (
    f"{DEV_SHA}:tree recursive — src/components/features/EncryptedSurfaces.spec.ts absent "
    "(gh api repos/Skyline-Gazer/Suntory/git/trees/{sha}?recursive=1)"
)
WP06_JUDGMENT = "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd"


def main() -> None:
    rows = [json.loads(line) for line in REG.read_text().splitlines() if line.strip()]
    assert len(rows) == 3182

    sampled_before = sum(1 for r in rows if r.get("group_validity") == "SAMPLED")

    for row in rows:
        if row.get("gate_ref") == "REA-G01":
            row["gate_ref"] = row["audit_gate"]

        gid = row.get("group_id")
        fold = row.get("fold_target_wp")

        if gid in ("R03G-WP05-COMMIT", "R03G-WP05-PATH") and fold == "L5-program":
            row["fold_target_wp"] = None
            row["disposition_class"] = "HISTORICAL_LIMITATION"
            row["bookkeeping_class"] = "NON_WP_EDIT"

        fid = row.get("finding_id", "")
        if fid == "L5-IMPL:L5-WP-01":
            row["fold_target_wp"] = "L5-WP-01"
        elif fid == "L5-IMPL:L5-WP-11C":
            row["fold_target_wp"] = "L5-WP-11C"

        if gid == "R03G-WP05-R2":
            row["fold_target_wp"] = None

        if row.get("group_validity") == "SAMPLED":
            row["group_validity"] = "NOT_VERIFIED"

        if row.get("finding_id") in ("ART:0013", "TC:0081", "TC:0082", "TC:0083"):
            row["evidence_refs"] = [
                f"{FROZEN}:docs/audit/retrospective-2026-12/wp-06/evidence.jsonl#{row['upstream_evidence_id']}",
                f"{FROZEN}:docs/audit/retrospective-2026-12/wp-06/report.md#DELETED@{WP06_JUDGMENT}",
                DELETED_DEV_EVIDENCE,
            ]

    sampled_after = sum(1 for r in rows if r.get("group_validity") == "SAMPLED")
    assert sampled_before == 2043 and sampled_after == 0

    REG.write_text("\n".join(json.dumps(r, ensure_ascii=False) for r in rows) + "\n")

    print("sampled_to_not_verified", sampled_before)
    print("gate_ref", Counter(r["gate_ref"] for r in rows).most_common(8))
    print("fold_target_wp", Counter(r.get("fold_target_wp") for r in rows).most_common(8))
    print("disposition_class", Counter(r["disposition_class"] for r in rows).most_common())


if __name__ == "__main__":
    main()