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

    # 2. Security gates: 39/39 against R11 frozen file.
    r11_gates = git_show("research/r11", "docs/evidence/2026-11-30-r11/shared-poc-security-gates.md")
    expected_gates = set(re.findall(r"G-P11-\d{2}", r11_gates))
    gate_rows = read_tsv("security-gate-applicability.tsv")
    got_gates = {r["gate_id"] for r in gate_rows}
    checks.append(check("security_gate_set", got_gates == expected_gates,
                        f"{len(got_gates)}/{len(expected_gates)}; missing={sorted(expected_gates - got_gates)} extra={sorted(got_gates - expected_gates)}"))
    checks.append(check("security_gate_count", len(gate_rows) == 39, f"{len(gate_rows)} rows"))
    gate_status = Counter(r["status_after_p2"] for r in gate_rows)
    checks.append(check("security_no_pass", all(r["status_after_p2"] not in {"PASS", "APPROVED"} for r in gate_rows),
                        str(dict(gate_status))))
    gate_app = Counter(r["p2_applicability"] for r in gate_rows)
    checks.append(check("security_applicability_counts",
                        gate_app == Counter({"REQUIRED_SECURITY": 22, "REQUIRED_ARCH": 7,
                                             "OWNER_SCOPE_DEPENDENT": 1, "DEFERRED": 2,
                                             "REMOVAL_VERIFICATION": 1, "NOT_APPLICABLE_WITH_REASON": 6}),
                        str(dict(gate_app))))

    # 3. ICR decisions: 25/25 against frozen decision register.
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
    dec_block = Counter(r["blocking_class"] for r in dec_rows)
    checks.append(check("icr_blocking_counts",
                        dec_block == Counter({"BLOCKS_SHARED_POC": 2, "BLOCKS_SPEC": 7,
                                              "POC_DEPENDENT": 2, "DEFER_TO_MIGRATION": 2,
                                              "DEFER_TO_IMPL": 8, "DEFER_TO_RELEASE": 1,
                                              "N/A_SCOPE_REMOVED": 2, "DEFERRED": 1}),
                        str(dict(dec_block))))
    checks.append(check("icr_no_approval", all(r["status_after_p2"] not in {"PASS", "APPROVED"} for r in dec_rows),
                        "no decision marked PASS/APPROVED"))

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

    # 8. Pre-PoC register: 25 original + 8 P2 decisions.
    pre_rows = read_tsv("pre-poc-decision-register.tsv")
    pre_origin = Counter(r["register_origin"] for r in pre_rows)
    checks.append(check("pre_poc_register", pre_origin == Counter({"ICR_25": 25, "P2_NEW": 8}),
                        str(dict(pre_origin))))
    checks.append(check("pre_poc_hard_blockers",
                        sum(1 for r in pre_rows if r["blocking_class"] == "BLOCKS_SHARED_POC") == 3,
                        "2 product decisions + 1 authorization"))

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
            "security_gates": len(gate_rows),
            "icr_decisions": len(dec_rows),
            "rh_records": len(rh_ids),
            "residual_records": len(res_rows),
            "icr_e_records": len(e_rows),
            "native_capabilities": len(native_rows),
            "shared_poc_rows": len(sp_rows),
            "encryption_impact_rows": len(enc_rows),
            "removal_features": len(removal_rows),
            "pre_poc_decisions": len(pre_rows),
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
