#!/usr/bin/env python3
"""P2 scope closeout structural validation.

Reads the frozen research from git objects, validates the P2 evidence set,
writes validation.json, then generates SHA256SUMS and its check output.
No product code, frozen evidence or shared document is modified.
"""
from __future__ import annotations

import csv
import hashlib
import os
import json
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]  # worktree root
EV = Path(__file__).resolve().parent
REPO = ROOT
BASE = "422cf31e7aa0b4d5dda851062f13c31a34928b59"
CANONICAL = "https://github.com/Skyline-Gazer/Suntory"


def sh(*args: str, check: bool = False) -> subprocess.CompletedProcess:
    return subprocess.run(args, cwd=ROOT, text=True, capture_output=True, check=check)


def read_tsv(name: str) -> list[dict[str, str]]:
    with (EV / name).open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f, delimiter="\t"))


def git_show(rev: str, path: str) -> str:
    p = sh("git", "show", f"{rev}:{path}")
    if p.returncode != 0:
        raise RuntimeError(f"git show failed: {rev}:{path}: {p.stderr.strip()}")
    return p.stdout


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def fail(msg: str) -> None:
    print(f"FAIL: {msg}")
    raise SystemExit(1)


def check(name: str, ok: bool, detail: str) -> dict:
    print(f"{'PASS' if ok else 'FAIL'}: {name} — {detail}")
    if not ok:
        fail(name)
    return {"check": name, "result": "PASS", "detail": detail}


def main() -> None:
    checks: list[dict] = []

    # 1. Feature reconciliation: 82 IDs, disjoint 58/15/8/1.
    feat = read_tsv("feature-scope-reconciliation.tsv")
    proposal = list(csv.DictReader(
        __import__("io").StringIO(
            git_show(BASE, "docs/evidence/2026-11-30-product-trim-decision/feature-decision-matrix.tsv")
        ), delimiter="\t"))
    expected_ids = {r["feature_id"] for r in proposal}
    got_ids = {r["feature_id"] for r in feat}
    counts = Counter(r["owner_decision"] for r in feat)
    checks.append(check("feature_id_set", got_ids == expected_ids,
                        f"{len(got_ids)}/{len(expected_ids)}; missing={sorted(expected_ids - got_ids)} extra={sorted(got_ids - expected_ids)}"))
    checks.append(check("feature_owner_counts",
                        counts == Counter({"KEEP": 58, "OPTIONAL": 15, "REMOVE": 8, "KEEP_DOC_ONLY": 1}),
                        str(dict(counts))))
    decisions = {r["owner_decision"] for r in feat}
    checks.append(check("feature_owner_disjoint", len(decisions) == 4 and len(feat) == 82,
                        f"rows={len(feat)} decisions={sorted(decisions)}"))
    owner_changes = sum(1 for r in feat if r["owner_vs_proposal"] != "UNCHANGED")
    checks.append(check("feature_owner_changes", owner_changes == 20, f"{owner_changes} changed vs proposal"))

    # 2. Security gates: 39 original IDs, 40 dispositions (G-P11-66a/b).
    r11_gates = git_show("research/r11", "docs/evidence/2026-11-30-r11/shared-poc-security-gates.md")
    expected_gates = set(re.findall(r"G-P11-\d{2}", r11_gates))
    gate_rows = read_tsv("security-gate-applicability.tsv")
    got_families = {r.get("gate_family") or r["gate_id"] for r in gate_rows}
    checks.append(check("security_gate_set", got_families == expected_gates,
                        f"{len(got_families)}/{len(expected_gates)}; missing={sorted(expected_gates - got_families)} extra={sorted(got_families - expected_gates)}"))
    checks.append(check("security_gate_disposition_count", len(gate_rows) == 40, f"{len(gate_rows)} rows"))
    checks.append(check("security_gate_66_split",
                        {"G-P11-66a", "G-P11-66b"} <= {r["gate_id"] for r in gate_rows},
                        "G-P11-66a old-frame compatibility / G-P11-66b no silent downgrade"))
    gate_status = Counter(r["status_after_p2"] for r in gate_rows)
    checks.append(check("security_no_pass", all(r["status_after_p2"] not in {"PASS", "APPROVED"} for r in gate_rows),
                        str(dict(gate_status))))
    gate_app = Counter(r["p2_applicability"] for r in gate_rows)
    checks.append(check("security_applicability_counts",
                        gate_app == Counter({"REQUIRED_SECURITY": 24, "REQUIRED_ARCH": 7,
                                             "DEFERRED": 2,
                                             "REMOVAL_VERIFICATION": 1, "NOT_APPLICABLE_WITH_REASON": 6}),
                        str(dict(gate_app))))
    legacy_gates = {"G-P11-20", "G-P11-21", "G-P11-22", "G-P11-23", "G-P11-50",
                    "G-P11-60", "G-P11-61", "G-P11-62", "G-P11-63", "G-P11-64",
                    "G-P11-65", "G-P11-66a", "G-P11-66b"}
    checks.append(check("security_legacy_fixtures",
                        all(r["legacy_fixture_required"] == "YES" for r in gate_rows if r["gate_id"] in legacy_gates),
                        f"{len(legacy_gates)} legacy gates require synthetic fixtures"))

    # 3. ICR decisions: 25/25, D2 timing and D6 dedup.
    icr_reg = list(csv.DictReader(__import__("io").StringIO(
        git_show("research/integrated-cross-review",
                 "docs/evidence/2026-11-30-integrated-cross-review/integrated-decision-register.tsv")
    ), delimiter="\t"))
    expected_dec = {r["id"] for r in icr_reg}
    dec_rows = read_tsv("icr-decision-applicability.tsv")
    got_dec = {r["decision_id"] for r in dec_rows}
    checks.append(check("icr_decision_set", got_dec == expected_dec,
                        f"{len(got_dec)}/{len(expected_dec)}; missing={sorted(expected_dec - got_dec)} extra={sorted(got_dec - expected_dec)}"))
    checks.append(check("icr_decision_count", len(dec_rows) == 25, f"{len(dec_rows)} rows"))
    dec_timing = Counter(r["decision_timing"] for r in dec_rows)
    checks.append(check("icr_decision_timing",
                        dec_timing == Counter({"PRE_SPEC": 19, "POC_DEPENDENT": 3,
                                               "SCOPE_REMOVED": 2, "DEFERRED_NON_MANDATORY": 1}),
                        str(dict(dec_timing))))
    dec_block = Counter(r["blocking_class"] for r in dec_rows)
    checks.append(check("icr_blocking_counts",
                        dec_block == Counter({"BLOCKS_INDIVIDUAL_SPEC_GATE_B": 15,
                                              "POC_DEPENDENT_SPEC_GATE_B": 3,
                                              "BLOCKS_SECURITY_ASSERTION_SPEC_GATE_B": 2,
                                              "MIGRATION_SUBPROBLEM_SPEC_GATE_B": 2,
                                              "N/A_SCOPE_REMOVED": 2,
                                              "DEFERRED_NON_MANDATORY": 1}),
                        str(dict(dec_block))))
    checks.append(check("icr_no_poc_execution_block",
                        all(r["blocks_poc_execution"] == "NO" for r in dec_rows),
                        "no decision blocks PoC execution; security assertions are conditional"))
    corrected = {"OD-03", "OD-07", "ICR-OD-03", "ICR-OD-06", "ICR-OD-09", "ICR-OD-13", "ICR-OD-14"}
    checks.append(check("icr_corrected_timing",
                        all(r["blocks_spec_freeze"] == "YES" and r["blocks_gate_b"] == "YES"
                            for r in dec_rows if r["decision_id"] in corrected),
                        f"corrected={sorted(corrected)}"))
    applicable = [r for r in dec_rows if r["decision_timing"] not in {"SCOPE_REMOVED", "DEFERRED_NON_MANDATORY"}]
    checks.append(check("icr_applicable_gate_b",
                        all(r["blocks_gate_b"] == "YES" for r in applicable),
                        f"{len(applicable)} applicable decisions block Gate B"))
    checks.append(check("icr_no_vague_defer",
                        not any(r["blocking_class"] in {"DEFER_TO_IMPL", "DEFER_TO_RELEASE"} for r in dec_rows),
                        "no decision labeled DEFER_TO_IMPL/DEFER_TO_RELEASE"))
    pre_rows = read_tsv("pre-poc-decision-register.tsv")
    product_ods = [r for r in pre_rows if r["counts_as_product_od"] == "YES"]
    derived = [r for r in pre_rows if r["counts_as_product_od"] == "NO"]
    checks.append(check("pre_poc_dedup",
                        len(product_ods) == 25 and len(derived) == 8,
                        f"product_ods={len(product_ods)} derived={len(derived)}"))
    derived_map = {r["decision_id"]: r for r in derived}
    checks.append(check("pre_poc_derived_traceability",
                        derived_map["P2-NEW-OD-08"]["merged_into"] == "ICR-OD-07"
                        and derived_map["P2-NEW-OD-06"]["record_class"] == "AUTHORIZATION_ONLY"
                        and derived_map["P2-NEW-OD-05"]["record_class"] == "SECURITY_CLOSURE_RULE"
                        and derived_map["P2-NEW-OD-04"]["record_class"] == "ACTIVATION_REGISTER"
                        and derived_map["P2-NEW-OD-07"]["record_class"] == "TRIM_TODO_REF",
                        "P2 derived records retain related/merged identity"))
    activation_rows = read_tsv("optional-activation-register.tsv")
    checks.append(check("optional_activation_register", len(activation_rows) == 15,
                        f"{len(activation_rows)} OPTIONAL features"))
    auth_rows = read_tsv("authorization-ledger.tsv")
    checks.append(check("authorization_ledger", len(auth_rows) == 8 and any(r["authorization_id"] == "AUTH-05" for r in auth_rows),
                        f"{len(auth_rows)} authorizations; AUTH-05 present"))
    # 4. Residual ledger: 112/112, no silent drop.
    res_src = list(csv.DictReader(__import__("io").StringIO(
        git_show("research/integrated-cross-review",
                 "docs/evidence/2026-11-30-integrated-cross-review/residual-traceability.tsv")
    ), delimiter="\t"))
    expected_res = {r["id"] for r in res_src}
    res_rows = read_tsv("residual-handoff.tsv")
    got_res = {r["residual_id"] for r in res_rows}
    checks.append(check("residual_set", got_res == expected_res,
                        f"{len(got_res)}/{len(expected_res)}; missing={sorted(expected_res - got_res)} extra={sorted(got_res - got_res)}"))
    checks.append(check("residual_count", len(res_rows) == 112, f"{len(res_rows)} rows"))
    cls = Counter(r["class"] for r in res_rows)
    checks.append(check("residual_class_counts",
                        cls == Counter({"security": 35, "residual": 34, "unknown": 10,
                                        "errata": 9, "conflict": 8, "owner-decision": 8,
                                        "backlog": 8}), str(dict(cls))))
    rh_ids = {f"RH-{i:02d}" for i in range(1, 34)} | {"RH-33.5"}
    src_rows = read_tsv("source-manifest.tsv")
    src_sha = [r["sha_or_id"] for r in src_rows
               if re.fullmatch(r"[0-9a-f]{40}", r["sha_or_id"])
               and r.get("readback_result") != "MATCH_EXTERNAL"]
    checks.append(check("residual_no_silent_close",
                        all(r["p2_disposition"] != "SILENT_DROP" for r in res_rows),
                        "no SILENT_DROP disposition"))

    # 5. ICR-E1–E4.
    e_rows = read_tsv("icr-e1-e4-applicability.tsv")
    checks.append(check("icr_e1_e4", {r["icr_e_id"] for r in e_rows} == {"ICR-E1", "ICR-E2", "ICR-E3", "ICR-E4"},
                        f"{len(e_rows)} rows"))

    # 6. Shared PoC mapping: 16 rows, SP-07 split.
    sp_rows = read_tsv("shared-poc-scope-mapping.tsv")
    checks.append(check("shared_poc_rows", len(sp_rows) == 16, f"{len(sp_rows)} rows"))
    checks.append(check("sp07_split", {"SP-07-BASE", "SP-07-INCR"} <= {r["gate_id"] for r in sp_rows},
                        "SP-07-BASE and SP-07-INCR present"))

    # 7. Encryption impact and native capability coverage.
    enc_rows = read_tsv("encryption-removal-impact.tsv")
    checks.append(check("encryption_impact_rows", len(enc_rows) == 15, f"{len(enc_rows)} rows"))
    checks.append(check("encryption_impact_categories",
                        all(all(r[k] for k in ("category_a_no_longer_needed", "category_b_privacy_boundary_retained",
                                               "category_c_delete_and_negative_regression", "category_d_shared_defect",
                                               "category_e_owner_migration")) for r in enc_rows),
                        "all A–E fields populated"))
    native_rows = read_tsv("native-capability-scope-delta.tsv")
    checks.append(check("native_capability_rows", len(native_rows) == 50, f"{len(native_rows)} rows"))
    removal_rows = read_tsv("removal-feature-register.tsv")
    checks.append(check("removal_feature_rows", len(removal_rows) == 8, f"{len(removal_rows)} rows"))

    # 8. Pre-PoC register, D6 dedup and D1 dependency model.
    pre_rows = read_tsv("pre-poc-decision-register.tsv")
    pre_origin = Counter(r["register_origin"] for r in pre_rows)
    checks.append(check("pre_poc_register", pre_origin == Counter({"ICR_25": 25, "P2_DERIVED": 8}),
                        str(dict(pre_origin))))
    checks.append(check("pre_poc_no_poc_execution_block",
                        all(r["blocks_poc_execution"] == "NO" for r in pre_rows),
                        "no product/derived record blocks PoC execution"))
    product_pre = [r for r in pre_rows if r["counts_as_product_od"] == "YES"]
    checks.append(check("pre_poc_product_boundaries",
                        sum(1 for r in product_pre if r["blocks_individual_poc_acceptance"] == "YES") == 22
                        and sum(1 for r in product_pre if r["blocks_spec_freeze"] == "YES") == 22
                        and sum(1 for r in product_pre if r["blocks_gate_b"] == "YES") == 22,
                        "22 product decisions block individual acceptance/SPEC/Gate B"))
    dep_rows = read_tsv("dependency-model.tsv")
    edges = [(r["from_node"], r["to_node"]) for r in dep_rows]
    nodes = {n for e in edges for n in e}
    indeg = {n: 0 for n in nodes}
    for _, b in edges:
        indeg[b] += 1
    queue = [n for n in nodes if indeg[n] == 0]
    seen = []
    while queue:
        n = queue.pop()
        seen.append(n)
        for a, b in edges:
            if a == n:
                indeg[b] -= 1
                if indeg[b] == 0:
                    queue.append(b)
    checks.append(check("dependency_acyclic", len(seen) == len(nodes),
                        f"{len(seen)}/{len(nodes)} nodes topologically ordered"))
    qsp_targets = {b for a, b in edges if a == "Q-SP"}
    checks.append(check("qsp_scope", qsp_targets <= {"SP-10-SECURITY", "SP-12-SECURITY"},
                        f"Q-SP targets={sorted(qsp_targets)}; no non-security gate"))
    od01_targets = {b for a, b in edges if a == "OD-01"}
    checks.append(check("od01_scope", od01_targets <= {"SP-10-SECURITY", "SP-12-SECURITY", "SPEC", "GATE-B"},
                        f"OD-01 targets={sorted(od01_targets)}; no independent non-security experiment"))
    checks.append(check("dependency_no_incremental_cycle",
                        ("SP-07-BASE", "SP-07-INCR") in edges
                        and ("SP-07-INCR", "ICR-OD-08-EVIDENCE") in edges
                        and ("ICR-OD-08-EVIDENCE", "ICR-OD-08") in edges
                        and ("ICR-OD-08", "SP-07-BASE") not in edges,
                        "SP-07-BASE -> SP-07-INCR -> evidence -> ICR-OD-08; no reverse edge"))
    checks.append(check("dependency_c3_optional",
                        ("AUTH-06", "C3") in edges
                        and ("C3", "ICR-OD-10-EVIDENCE") in edges
                        and ("ICR-OD-10-EVIDENCE", "ICR-OD-10") in edges
                        and ("C3", "AUTH-06") not in edges,
                        "C3 is output of AUTH-06, not its prerequisite; C3 informs ICR-OD-10"))

    # 8a. D3 legacy fail-closed fixtures.
    checks.append(check("legacy_fixture_all_encryption",
                        all(r["legacy_fixture_required"] == "YES" for r in enc_rows),
                        f"{len(enc_rows)} encryption impact rows"))
    p201 = next(r for r in pre_rows if r["decision_id"] == "P2-NEW-OD-01")
    checks.append(check("legacy_fixture_minimum_poc",
                        "REQUIRED" in p201["notes"] and "excluded" not in p201["notes"].lower(),
                        "P2-NEW-OD-01 includes synthetic legacy fixtures; no exclusion"))
    g66 = {r["gate_id"]: r for r in gate_rows if r["gate_id"] in {"G-P11-66a", "G-P11-66b"}}
    checks.append(check("gate_66_split_semantics",
                        g66["G-P11-66a"]["p2_applicability"] == "DEFERRED"
                        and g66["G-P11-66b"]["p2_applicability"] == "REQUIRED_SECURITY",
                        "66a deferred old-frame compatibility; 66b required no-silent-downgrade"))
    checks.append(check("legacy_no_decrypt_approval",
                        "do not approve retaining legacy decrypt" in g66["G-P11-66a"]["replacement_assertion_or_reason"].lower(),
                        "66a explicitly does not approve legacy decrypt"))

    # 8b. D4 incremental and D5 router artifact boundaries.
    sp_map = {r["gate_id"]: r for r in sp_rows}
    checks.append(check("incremental_experiment_split",
                        sp_map["SP-07-BASE"]["gate_type"] == "GATE"
                        and sp_map["SP-07-INCR"]["gate_type"] == "EXPERIMENT"
                        and sp_map["SP-07-INCR"]["experiment_authorization"] == "AUTH-05",
                        "SP-07-BASE gate / SP-07-INCR independent experiment"))
    checks.append(check("router_c3_optional",
                        sp_map["SP-09"]["experiment_authorization"].find("AUTH-06") >= 0
                        and "C3" in sp_map["SP-09"]["notes"]
                        and "not mandatory" in sp_map["SP-09"]["notes"],
                        "C3 optional; Swup candidate baseline"))
    checks.append(check("q_pkg_minimum_artifacts",
                        "C0/C1" in sp_map["Q-PKG"]["shared_poc_scope"]
                        and "C2" in sp_map["Q-PKG"]["shared_poc_scope"]
                        and "C3" in sp_map["Q-PKG"]["notes"],
                        "C0/C1 minimum; C2 only SP-08; C3 separate"))
    checks.append(check("authorization_auth05", any(r["authorization_id"] == "AUTH-05" for r in auth_rows),
                        "SP-07-INCR experiment authorization exists"))

    # 8b.1 D1 cross-register dependency consistency.
    auth = {r["authorization_id"]: r for r in auth_rows}
    checks.append(check("auth01_independent",
                        auth["AUTH-01"]["authorization_prerequisites"] == "Owner authorization only"
                        and ("Q-PKG-C1", "AUTH-01") not in edges
                        and ("C2", "AUTH-01") not in edges,
                        "AUTH-01 authorization does not depend on Q-PKG or C2"))
    checks.append(check("qsp_independent_of_pkg",
                        ("Q-PKG-C1", "Q-SP") not in edges
                        and "no Q-PKG" in sp_map["Q-SP"]["gate_prerequisite"],
                        "Q-SP offline qualification does not depend on Q-PKG"))
    c2_in = {a for a, b in edges if b == "C2"}
    c2_out = {b for a, b in edges if a == "C2"}
    checks.append(check("c2_only_upgrade",
                        c2_in == {"AUTH-04"} and c2_out == {"SP-08"},
                        f"C2 in={sorted(c2_in)} out={sorted(c2_out)}"))
    checks.append(check("security_fixture_prereqs",
                        ("Q-FIXTURE", "SP-10") in edges
                        and ("Q-FIXTURE", "SP-12") in edges
                        and ("LEGACY-FIXTURES", "SP-10") in edges,
                        "SP-10/SP-12 have fixture prerequisites; legacy fixtures feed SP-10"))
    checks.append(check("security_assertion_to_gate",
                        ("SP-10-SECURITY", "SP-10") in edges
                        and ("SP-12-SECURITY", "SP-12") in edges,
                        "security assertions feed their gate acceptance"))
    for did, ev in (("ICR-OD-05", "ICR-OD-05-EVIDENCE"),
                    ("ICR-OD-08", "ICR-OD-08-EVIDENCE"),
                    ("ICR-OD-10", "ICR-OD-10-EVIDENCE")):
        checks.append(check(f"evidence_path_{did}",
                            (ev, did) in edges and (did, "SPEC") in edges and (did, "GATE-B") in edges,
                            f"{ev} -> {did} -> SPEC/Gate B"))
    dec_map = {r["decision_id"]: r for r in dec_rows}
    checks.append(check("decision_evidence_paths",
                        all(dec_map[d]["evidence_path"] != "-" for d in ("ICR-OD-05", "ICR-OD-08", "ICR-OD-10")),
                        "ICR-OD-05/08/10 record experiment evidence paths"))
    checks.append(check("post_release_not_prereq",
                        ("RELEASE", "G-P11-44-POST-RELEASE") in edges
                        and ("G-P11-44-POST-RELEASE", "PRE-RELEASE-ACCEPTANCE") not in edges
                        and ("G-P11-44-POST-RELEASE", "RELEASE") not in edges,
                        "G-P11-44 is post-release smoke, not a publish prerequisite"))
    checks.append(check("auth05_start",
                        "SP-07-BASE" in auth["AUTH-05"]["experiment_start_conditions"]
                        and ("AUTH-03" in auth["AUTH-05"]["authorization_prerequisites"]),
                        "AUTH-05 authorizes experiment; SP-07-BASE is a start condition"))
    checks.append(check("auth06_c3_output",
                        "C3 is output" in auth["AUTH-06"]["notes"],
                        "C3 is not a prerequisite of AUTH-06"))
    g21 = next(r for r in gate_rows if r["gate_id"] == "G-P11-21")
    checks.append(check("g21_basic_fail_closed",
                        g21["p2_applicability"] == "REQUIRED_SECURITY"
                        and "Basic fail-closed" in g21["replacement_assertion_or_reason"]
                        and g21["legacy_fixture_required"] == "YES",
                        "G-P11-21 basic legacy metadata/assets fail-closed is minimum security"))
    report_text = (ROOT / "docs/analysis/2026-11-30-scope-closeout-p2.md").read_text(encoding="utf-8")
    checks.append(check("report_66_split",
                        "G-P11-66 is deferred to the legacy migration decision" not in report_text
                        and "66a" in report_text and "66b" in report_text,
                        "report does not describe the whole G-P11-66 as deferred"))


    # 8c. D7 ICR-E1/E2 residual register.
    e12 = read_tsv("icr-e1-e2-residuals.tsv")
    e12_e1 = [r for r in e12 if r["icr_e"] == "ICR-E1"]
    e12_e2 = [r for r in e12 if r["icr_e"] == "ICR-E2"]
    checks.append(check("icr_e1_e2_residuals", len(e12_e1) == 8 and len(e12_e2) == 8,
                        f"E1={len(e12_e1)} E2={len(e12_e2)}"))
    checks.append(check("icr_e1_e2_closure_fields",
                        all(r["closure_condition"] and r["blocking_stage"] for r in e12),
                        "every residual has closure condition and blocking stage"))
    checks.append(check("icr_e1_e2_no_consistency_claim",
                        all(r["status"] != "CONSISTENT" for r in e12),
                        "no unverified matrix/security consistency claim"))
    e_rows = read_tsv("icr-e1-e4-applicability.tsv")
    checks.append(check("icr_e1_e2_residual_open",
                        all("RESIDUAL_OPEN" in r["status_after_p2"] for r in e_rows if r["icr_e_id"] in {"ICR-E1", "ICR-E2"}),
                        "E1/E2 marked residual open"))
    # 9. Source manifest and reference integrity.
    missing_objects = []
    for s in src_sha:
        if sh("git", "cat-file", "-e", f"{s}^{{commit}}").returncode != 0:
            missing_objects.append(s)
    checks.append(check("source_objects_present", not missing_objects, f"missing={missing_objects}"))
    # Any 7-40 hex source_sha in evidence rows must prefix-match a manifest SHA.
    refs = set()
    for rows in (gate_rows, dec_rows, res_rows, enc_rows):
        for r in rows:
            for k in ("source_sha", "source"):
                v = r.get(k, "")
                for tok in re.findall(r"\b[0-9a-f]{7,40}\b", v):
                    refs.add(tok)
    manifest_shas = [r["sha_or_id"] for r in src_rows]
    unresolved = sorted({t for t in refs if not any(m.startswith(t) or t.startswith(m) for m in manifest_shas)})
    checks.append(check("source_reference_integrity", not unresolved, f"unresolved={unresolved}"))

    # 10. Remote readback for frozen branches.
    remote = sh("git", "ls-remote", "canonical",
                "refs/heads/research/r01", "refs/heads/research/r02", "refs/heads/research/r03",
                "refs/heads/research/r04", "refs/heads/research/r05", "refs/heads/research/r06",
                "refs/heads/research/r07", "refs/heads/research/r08", "refs/heads/research/r09",
                "refs/heads/research/r10", "refs/heads/research/r11",
                "refs/heads/research/integrated-cross-review",
                "refs/heads/audit-and-analysis", "refs/heads/research/product-trim-decision",
                "refs/heads/main")
    remote_map = {}
    if remote.returncode == 0:
        for line in remote.stdout.splitlines():
            if "\t" in line:
                sha, ref = line.split("\t", 1)
                remote_map[ref] = sha
    checks.append(check("remote_frozen_refs", len(remote_map) == 15, f"{len(remote_map)}/15 refs read"))

    # 11. Exclusive path check (working tree + diff from base).
    allowed_prefix = "docs/evidence/2026-11-30-scope-closeout-p2/"
    allowed_report = "docs/analysis/2026-11-30-scope-closeout-p2.md"
    status = sh("git", "status", "--porcelain").stdout.splitlines()
    bad = []
    for line in status:
        p = line[3:].strip()
        if p and not (p == allowed_report or p.startswith(allowed_prefix)):
            bad.append(p)
    checks.append(check("exclusive_worktree_paths", not bad, f"unexpected={bad}"))

    # 12. No false PASS/approval in any status column.
    forbidden = {"PASS", "APPROVED", "SECURITY_PASS"}
    status_cols = ["status_after_p2", "p2_disposition", "blocking_class"]
    offenders = []
    for name, rows in (("gates", gate_rows), ("decisions", dec_rows), ("residual", res_rows),
                       ("pre", pre_rows), ("enc", enc_rows), ("sp", sp_rows), ("native", native_rows)):
        for r in rows:
            for c in status_cols:
                if r.get(c) in forbidden:
                    offenders.append(f"{name}:{r.get('gate_id') or r.get('decision_id') or r.get('residual_id') or r.get('native_id')}:{c}={r[c]}")
    checks.append(check("no_false_pass_or_approval", not offenders, f"offenders={offenders}"))

    # Write validation.json.
    report = ROOT / allowed_report
    payload = {
        "status": "P2_REVIEW_READY",
        "branch": "research/scope-closeout-p2",
        "base_sha": BASE,
        "canonical_remote": CANONICAL,
        "generated_at_utc": subprocess.check_output(["date", "-u", "+%Y-%m-%dT%H:%M:%SZ"], text=True).strip(),
        "counts": {
            "features": len(feat),
            "keep": counts["KEEP"],
            "optional": counts["OPTIONAL"],
            "remove": counts["REMOVE"],
            "doc_only": counts["KEEP_DOC_ONLY"],
            "security_gates_distinct": len(got_families),
            "security_gate_dispositions": len(gate_rows),
            "security_gate_66_split": True,
            "icr_decisions": len(dec_rows),
            "product_ods": len(product_ods),
            "derived_records": len(derived),
            "rh_records": len(rh_ids),
            "residual_records": len(res_rows),
            "icr_e_records": len(e_rows),
            "icr_e1_e2_residuals": len(e12),
            "native_capabilities": len(native_rows),
            "shared_poc_rows": len(sp_rows),
            "dependency_edges": len(dep_rows),
            "encryption_impact_rows": len(enc_rows),
            "removal_features": len(removal_rows),
            "pre_poc_records": len(pre_rows),
            "optional_activation_rows": len(activation_rows),
            "authorization_rows": len(auth_rows),
        },
        "checks": checks,
        "remote_readback": remote_map,
        "report": allowed_report,
        "report_sha256": sha256(report),
        "sha256sums": {
            "file": "SHA256SUMS",
            "algorithm": "sha256",
            "check_file": "SHA256SUMS.check",
            "note": "Regenerated after the validation log flush; SHA256SUMS.check is the authoritative verification output.",
        },
        "limitations": [
            "No PoC executed; no Shared PoC/C0/C1 artifact created.",
            "No SPEC, Owner Decision, SEC or RH item approved/closed.",
            "N/A, DEFERRED and NOT_VERIFIED are not PASS.",
            "Gate dependencies distinguish experiment authorization/start, individual gate prerequisites, overall PoC acceptance, SPEC freeze, Gate B and Release.",
            "Legacy synthetic password/encrypted/protected fixtures are required in the minimum PoC; full migration tooling is deferred.",
            "SP-07-INCR and C3 are independent experiments, not minimum artifacts; Swup is a candidate baseline only.",
            "ICR-E1/E2 residual issues remain open; no matrix or security-contract consistency is claimed.",
            "Remote branch HEAD readback is reported in the delivery message.",
        ],
    }
    (EV / "validation.json").write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # Generate SHA256SUMS over evidence files + report, excluding the sums/check itself.
    files = sorted(p for p in EV.rglob("*") if p.is_file() and p.name not in {"SHA256SUMS", "SHA256SUMS.check"})
    files.append(report)
    lines = []
    for p in files:
        rel = os.path.relpath(p, EV).replace(os.sep, "/")
        lines.append(f"{sha256(p)}  {rel}")
    (EV / "SHA256SUMS").write_text("\n".join(lines) + "\n", encoding="utf-8")

    # Verify SHA256SUMS.
    checkp = subprocess.run(["sha256sum", "-c", "SHA256SUMS"], cwd=EV, text=True, capture_output=True)
    (EV / "SHA256SUMS.check").write_text(checkp.stdout + checkp.stderr, encoding="utf-8")
    print(f"SHA256SUMS: {'PASS' if checkp.returncode == 0 else 'FAIL'} ({len(lines)} files)")
    if checkp.returncode != 0:
        fail("sha256sum -c SHA256SUMS")

    print(f"validation.json written; checks={len(checks)}; features={len(feat)}; gates={len(gate_rows)}; decisions={len(dec_rows)}; residuals={len(res_rows)}")


if __name__ == "__main__":
    main()
