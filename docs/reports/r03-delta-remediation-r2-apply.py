#!/usr/bin/env python3
"""WP-R03 Delta remediation r2: real acceptance anchors + evidence ref pinning."""
from __future__ import annotations

import json
import re
from collections import Counter
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
REGISTER = REPO / "docs/analysis/r03-findings-disposition-register.jsonl"
MAPPING_OUT = REPO / "docs/reports/r03-register-mapping-verify.json"
ANCHOR_OUT = REPO / "docs/reports/r03-evidence-ref-anchoring.json"

SPEC_SHA = "75e2350a23ff10fd765d4845882fe490d080a7d6"
SPEC_PKG = (
    "docs/specs/2026-12-06-l5-implementation-readiness/03-first-stage-coding-packages.md"
)
MANIFEST_SHA = "393c750da609847d5c7702b9426d40ce5e923615"

SHA_PREFIX = re.compile(r"^[0-9a-f]{7,40}:")

WP_ACCEPTANCE: dict[str, dict[str, str]] = {
    "L5-WP-01": {
        "acceptance_gate_ref": f"{SPEC_SHA}:{SPEC_PKG}#L5-WP-01",
        "acceptance_gate_status": "FROZEN_PACKAGE_CONTRACT",
        "acceptance_owner_ref": "github:Skyline-Gazer/Suntory#15#issuecomment-7514999735",
        "acceptance_merge_ref": "github:Skyline-Gazer/Suntory/pull/100#edd5bc9450c1d1b0e11c83b245653d544eff32cd",
    },
    "L5-WP-03": {
        "acceptance_gate_ref": f"{SPEC_SHA}:{SPEC_PKG}#L5-WP-03",
        "acceptance_gate_status": "FROZEN_PACKAGE_CONTRACT",
        "acceptance_owner_ref": "github:Skyline-Gazer/Suntory#15#issuecomment-7514999735",
        "acceptance_merge_ref": "github:Skyline-Gazer/Suntory/pull/98#a17ef58c972e53b9cedcddcc2b7571f000f5d613",
    },
    "L5-WP-06": {
        "acceptance_gate_ref": f"{SPEC_SHA}:{SPEC_PKG}#L5-WP-06",
        "acceptance_gate_status": "FROZEN_PACKAGE_CONTRACT",
        "acceptance_owner_ref": "github:Skyline-Gazer/Suntory#15#issuecomment-7514999735",
        "acceptance_merge_ref": "github:Skyline-Gazer/Suntory/pull/102#47f6d13d09d8b72e9189b10c986b1c47195fbcd0",
    },
    "L5-WP-11A": {
        "acceptance_gate_ref": f"PROVISIONAL_L5_GATE:{SPEC_SHA}:{SPEC_PKG}#L5-WP-11A",
        "acceptance_gate_status": "PROVISIONAL_L5_GATE",
        "acceptance_owner_ref": "github:Skyline-Gazer/Suntory#15#issuecomment-7514999735",
        "acceptance_merge_ref": "github:Skyline-Gazer/Suntory/pull/112#c005c5bd5e574bf84d28cebd297f06da072f0a55",
    },
    "L5-WP-11B": {
        "acceptance_gate_ref": f"PROVISIONAL_L5_GATE:{SPEC_SHA}:{SPEC_PKG}#L5-WP-11B",
        "acceptance_gate_status": "PROVISIONAL_L5_GATE",
        "acceptance_owner_ref": "github:Skyline-Gazer/Suntory#15#issuecomment-7514999735",
        "acceptance_merge_ref": "github:Skyline-Gazer/Suntory/pull/113#e0e7868ee4dde2021a8fdd8922b96e06302ea591",
    },
    "L5-WP-11C": {
        "acceptance_gate_ref": f"PROVISIONAL_L5_GATE:{SPEC_SHA}:{SPEC_PKG}#L5-WP-11C",
        "acceptance_gate_status": "PROVISIONAL_L5_GATE",
        "acceptance_owner_ref": "github:Skyline-Gazer/Suntory#15#issuecomment-7528838225",
        "acceptance_merge_ref": "github:Skyline-Gazer/Suntory/pull/117#c8b3c13495d969da621df49d4135c0ec080cb7b3",
    },
}

EVIDENCE_ANCHORS = {
    "docs/_meta/manifest.json": f"{MANIFEST_SHA}:docs/_meta/manifest.json",
    SPEC_PKG: f"{SPEC_SHA}:{SPEC_PKG}",
}


def has_sha_prefix(ref: str) -> bool:
    if ref.startswith("http"):
        return True
    return bool(SHA_PREFIX.match(ref))


def pin_evidence_refs(refs: list[str]) -> tuple[list[str], list[dict]]:
    changes: list[dict] = []
    out: list[str] = []
    for ref in refs:
        if has_sha_prefix(ref):
            out.append(ref)
            continue
        base = ref.split("#", 1)[0]
        if base in EVIDENCE_ANCHORS:
            suffix = ref[len(base) :]
            pinned = EVIDENCE_ANCHORS[base] + suffix
            changes.append({"from": ref, "to": pinned})
            out.append(pinned)
        else:
            out.append(ref)
    return out, changes


def main() -> None:
    rows: list[dict] = []
    anchor_log: list[dict] = []
    fold_l5 = 0
    acceptance_dist: Counter[str] = Counter()

    for line in REGISTER.read_text().splitlines():
        if not line.strip():
            continue
        r = json.loads(line)
        ft = r.get("fold_target_wp")
        if ft and str(ft).startswith("L5-WP-"):
            fold_l5 += 1
            spec = WP_ACCEPTANCE.get(str(ft))
            if not spec:
                raise SystemExit(f"missing WP_ACCEPTANCE for {ft}")
            for k, v in spec.items():
                r[k] = v
            acceptance_dist[r["acceptance_gate_ref"]] += 1

        pinned, pin_changes = pin_evidence_refs(r.get("evidence_refs", []))
        if pin_changes:
            anchor_log.append({"finding_id": r["finding_id"], "pins": pin_changes})
            r["evidence_refs"] = pinned

        rows.append(r)

    REGISTER.write_text("\n".join(json.dumps(r) for r in rows) + "\n")

    verify = {
        "fold_target_l5_rows": fold_l5,
        "acceptance_gate_ref_distribution": dict(acceptance_dist),
        "acceptance_gate_status_by_wp": {
            wp: WP_ACCEPTANCE[wp]["acceptance_gate_status"] for wp in sorted(WP_ACCEPTANCE)
        },
        "invented_GATE-L5_refs_remaining": sum(
            1
            for r in rows
            if str(r.get("acceptance_gate_ref", "")).startswith("GATE-L5-")
        ),
        "evidence_refs_anchored_rows": len(anchor_log),
        "gate_resolution_notes": {
            "GATE-L5-01 (was 13)": WP_ACCEPTANCE["L5-WP-01"]["acceptance_gate_ref"],
            "GATE-L5-03 (was 1)": WP_ACCEPTANCE["L5-WP-03"]["acceptance_gate_ref"],
            "GATE-L5-06 (was 545)": WP_ACCEPTANCE["L5-WP-06"]["acceptance_gate_ref"],
            "GATE-L5-11A (was 28)": WP_ACCEPTANCE["L5-WP-11A"]["acceptance_gate_ref"],
            "GATE-L5-11B (was 35)": WP_ACCEPTANCE["L5-WP-11B"]["acceptance_gate_ref"],
            "GATE-L5-11C (was 4)": WP_ACCEPTANCE["L5-WP-11C"]["acceptance_gate_ref"],
        },
    }
    MAPPING_OUT.write_text(json.dumps(verify, indent=2) + "\n")
    ANCHOR_OUT.write_text(json.dumps(anchor_log, indent=2) + "\n")
    print(json.dumps(verify, indent=2))


if __name__ == "__main__":
    main()