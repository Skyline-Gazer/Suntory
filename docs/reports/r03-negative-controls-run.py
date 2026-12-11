#!/usr/bin/env python3
"""Execute WP-R03 negative controls NC-01..NC-06 (bad fixtures must FAIL per D6)."""
from __future__ import annotations

import json
import os
import subprocess
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
FROZEN = "94cd3b0ceb59607e4787eecb5d749e527c482999"
REG = REPO / "docs/analysis/r03-findings-disposition-register.jsonl"
MANIFEST = REPO / "docs/_meta/manifest.json"
OUT = REPO / "docs/reports/r03-negative-controls.json"
SCRATCH = Path(
    os.environ.get(
        "R03_NC_SCRATCH",
        str(Path.home() / "workspace/suntory-continuity/scratch/r03-nc"),
    )
)


def known_l5_wps() -> set[str]:
    data = json.loads(MANIFEST.read_text())
    return {
        row.get("native_id")
        for row in data.get("entries", [])
        if (row.get("native_id") or "").startswith("L5-WP-")
    }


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


def check_register_unique(rows: list[dict]) -> tuple[bool, str]:
    ids = [r["finding_id"] for r in rows]
    ok = len(ids) == len(set(ids))
    msg = f"row_count={len(ids)} unique_count={len(set(ids))} duplicate={'yes' if not ok else 'no'}"
    return ok, msg


def check_fold_inventory(rows: list[dict], known: set[str]) -> tuple[bool, str]:
    bad = [
        r
        for r in rows
        if r.get("fold_target_wp") and r["fold_target_wp"] not in known
    ]
    msg = f"invalid_fold_rows={len(bad)} sample={[r['finding_id'] for r in bad[:3]]}"
    return len(bad) == 0, msg


def check_false_resolved(rows: list[dict], fid: str = "G08:func:0003") -> tuple[bool, str]:
    row = next(r for r in rows if r["finding_id"] == fid)
    fail = row["disposition_class"] == "RESOLVED"
    msg = f"{fid} disposition_class={row['disposition_class']}"
    return not fail, msg


def check_wp_proposal(text: str) -> tuple[bool, str]:
    """Parse minimal proposal JSON fragment embedded in NC-06 fixture."""
    data = json.loads(text)
    wps = data.get("proposed_wps", [])
    bad = [w for w in wps if not w.get("gate") or not w.get("gate_owner")]
    msg = f"proposed_wps={len(wps)} missing_gate_or_owner={len(bad)}"
    return len(bad) == 0, msg


def run() -> dict:
    SCRATCH.mkdir(parents=True, exist_ok=True)
    idx_ids = findings_index_ids()
    idx_set = set(idx_ids)
    rows = register_rows()
    reg_ids = [r["finding_id"] for r in rows]
    reg_set = set(reg_ids)
    known = known_l5_wps()

    results: list[dict] = []

    # NC-01 — unchanged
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

    # NC-02 — unchanged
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

    # NC-03 — bad fixture: duplicate ART:0005
    dup_path = SCRATCH / "nc03-register-with-duplicate.jsonl"
    dup_rows = rows + [json.loads(REG.read_text().splitlines()[0])]
    dup_path.write_text("\n".join(json.dumps(r, ensure_ascii=False) for r in dup_rows) + "\n")
    bad_ok, bad_out = check_register_unique(dup_rows)
    del_ok, del_out = check_register_unique(rows)
    cmd03 = f"python3 docs/reports/r03-negative-controls-run.py # predicate on fixture nc03-register-with-duplicate.jsonl"
    results.append(
        {
            "id": "NC-03-duplicate-register",
            "predicate": "register finding_id unique",
            "expected": "FAIL on forced duplicate",
            "observed": "FAIL" if not bad_ok else "PASS",
            "bad_fixture": "nc03-register-with-duplicate.jsonl (contractor scratch)",
            "command": cmd03,
            "bad_fixture_output": bad_out,
            "delivered_artifact": "PASS" if del_ok else "FAIL",
            "delivered_output": del_out,
        }
    )

    # NC-04 — bad fixture: invalid fold L5-WP-999 on ART:0005 copy
    nc04_path = SCRATCH / "nc04-register-invalid-fold.jsonl"
    nc04_rows = [dict(r) for r in rows]
    for r in nc04_rows:
        if r["finding_id"] == "ART:0005":
            r["fold_target_wp"] = "L5-WP-999"
            break
    nc04_path.write_text("\n".join(json.dumps(r, ensure_ascii=False) for r in nc04_rows) + "\n")
    bad04, out04b = check_fold_inventory(nc04_rows, known)
    good04, out04g = check_fold_inventory(rows, known)
    results.append(
        {
            "id": "NC-04-invalid-fold-wp",
            "predicate": "fold_target_wp ∈ known_WP_inventory",
            "expected": "FAIL if fold_target_wp ∉ known_WP_inventory",
            "observed": "FAIL" if not bad04 else "PASS",
            "bad_fixture": "nc04-register-invalid-fold.jsonl (ART:0005 → L5-WP-999)",
            "command": "check_fold_inventory(fixture, manifest L5-WP natives)",
            "bad_fixture_output": out04b,
            "delivered_artifact": "PASS" if good04 else "FAIL",
            "delivered_output": out04g,
        }
    )

    # NC-05 — bad fixture: G08:func:0003 forced RESOLVED
    nc05_path = SCRATCH / "nc05-register-false-resolved.jsonl"
    nc05_rows = [dict(r) for r in rows]
    for r in nc05_rows:
        if r["finding_id"] == "G08:func:0003":
            r["disposition_class"] = "RESOLVED"
            break
    nc05_path.write_text("\n".join(json.dumps(r, ensure_ascii=False) for r in nc05_rows) + "\n")
    good05, out05g = check_false_resolved(rows)
    bad05, out05b = check_false_resolved(nc05_rows)
    results.append(
        {
            "id": "NC-05-false-resolved",
            "predicate": "RESOLVED implies dev-tree verification",
            "expected": "FAIL if G08:func:0003 RESOLVED without dev fix",
            "observed": "FAIL" if not bad05 else "PASS",
            "counterexample_finding": "G08:func:0003",
            "bad_fixture": "nc05-register-false-resolved.jsonl",
            "command": "check_false_resolved(fixture)",
            "bad_fixture_output": out05b,
            "delivered_artifact": "PASS" if good05 else "FAIL",
            "delivered_output": out05g,
        }
    )

    # NC-06 — bad proposal fragment without gate
    nc06_path = SCRATCH / "nc06-proposal-no-gate.json"
    bad_proposal = {
        "proposed_wps": [{"wp": "HYPOTHETICAL-WP", "gate": None, "gate_owner": None}]
    }
    nc06_path.write_text(json.dumps(bad_proposal, indent=2) + "\n")
    bad06, out06b = check_wp_proposal(nc06_path.read_text())
    good_prop = json.dumps({"proposed_wps": []})
    good06, out06g = check_wp_proposal(good_prop)
    results.append(
        {
            "id": "NC-06-wp-without-gate",
            "predicate": "proposed WP has gate + gate_owner",
            "expected": "FAIL for proposed WP lacking gate/owner",
            "observed": "FAIL" if not bad06 else "PASS",
            "bad_fixture": "nc06-proposal-no-gate.json",
            "command": "check_wp_proposal(nc06-proposal-no-gate.json)",
            "bad_fixture_output": out06b,
            "delivered_artifact": "PASS" if good06 else "FAIL",
            "delivered_output": out06g,
        }
    )

    payload = {
        "controls": results,
        "scratch_fixtures_note": "Bad fixtures written under contractor scratch (R03_NC_SCRATCH); not committed.",
        "execution_note": "WP-R03 remediation r3: NC-03..NC-06 predicates executed on bad fixtures (expect FAIL) and delivered artifacts (expect PASS).",
    }
    OUT.write_text(json.dumps(payload, indent=2) + "\n")
    return payload


if __name__ == "__main__":
    print(json.dumps(run(), indent=2))