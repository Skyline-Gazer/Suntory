#!/usr/bin/env python3
"""Generate docs/_meta/manifest.json from pinned REA inventories and archive tree."""

from __future__ import annotations

import csv
import hashlib
import io
import json
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
OUT = REPO / "docs" / "_meta" / "manifest.json"
sys.path.insert(0, str(Path(__file__).resolve().parent))
from manifest_io import dumps_json  # noqa: E402

ARCH_BASE = "393c750da609847d5c7702b9426d40ce5e923615"
REA_SHA = "1fd95159a843aecc544b3715a3eebe79f57b01ca"
DEV_SHA = "352e4388e5ee061baf090021f2416002f0d04023"

REA_INV = "docs/audit/retrospective-2026-12/wp-01/attempt-02/inventories"
REA_MAT = "docs/audit/retrospective-2026-12/wp-01/attempt-02/matrices"


def git_show(sha: str, path: str) -> str:
    r = subprocess.run(
        ["git", "show", f"{sha}:{path}"],
        cwd=REPO,
        capture_output=True,
        text=True,
    )
    if r.returncode != 0:
        raise SystemExit(f"missing {sha}:{path}")
    return r.stdout


def ref(sha: str, path: str) -> dict:
    return {"sha": sha, "path": path}


def wp_refs(rea_extra: dict | None = None) -> dict:
    base = {
        "requirements_design": ref(REA_SHA, f"{REA_INV}/wp-inventory.tsv"),
        "spec_plan": ref(ARCH_BASE, "docs/specs/2026-11-27-unified-content-architecture-spec.md"),
        "implementation": ref(DEV_SHA, "docs/architecture.md"),
        "acceptance_contract": ref(REA_SHA, f"{REA_INV}/gate-edge-inventory.tsv"),
        "execution_evidence": ref(REA_SHA, f"{REA_MAT}/coverage.tsv"),
        "independent_qa": ref(REA_SHA, f"{REA_MAT}/non-pass-reconciliation.tsv"),
        "defects_remediation": ref(ARCH_BASE, "docs/evidence/2026-11-29-round2-bugfix/closure-record.md"),
        "owner_decision": ref(REA_SHA, f"{REA_INV}/decision-requirement-inventory.tsv"),
    }
    if rea_extra:
        base.update(rea_extra)
    return base


def gate_refs() -> dict:
    return {
        "requirements_design": ref(REA_SHA, f"{REA_INV}/gate-inventory.tsv"),
        "spec_plan": ref(ARCH_BASE, "docs/plans/2026-11-27-unified-content-contract-plan.md"),
        "implementation": ref(REA_SHA, f"{REA_INV}/gate-edge-inventory.tsv"),
        "acceptance_contract": ref(REA_SHA, f"{REA_INV}/gate-inventory.tsv"),
        "execution_evidence": ref(ARCH_BASE, "docs/reports/2026-11-29-unified-planning-final-report.md"),
        "independent_qa": ref(ARCH_BASE, "docs/audits/2026-11-29-suntory-firefly-feature-alignment-audit.md"),
        "defects_remediation": ref(ARCH_BASE, "docs/evidence/2026-11-29-g3-cross-audit/I-reconciliation.md"),
        "owner_decision": ref(REA_SHA, f"{REA_INV}/decision-requirement-inventory.tsv"),
    }


def parse_tsv(text: str) -> list[dict]:
    return list(csv.DictReader(io.StringIO(text), delimiter="\t"))


def last_commit_for(path: str) -> str:
    r = subprocess.run(
        ["git", "log", "-1", "--format=%H", "--", path],
        cwd=REPO,
        capture_output=True,
        text=True,
    )
    return (r.stdout.strip() or ARCH_BASE)


def blob_sha256(sha: str, path: str) -> str:
    r = subprocess.run(["git", "show", f"{sha}:{path}"], cwd=REPO, capture_output=True)
    if r.returncode != 0:
        return ""
    return hashlib.sha256(r.stdout).hexdigest()


def main() -> None:
    wp_rows = parse_tsv(git_show(REA_SHA, f"{REA_INV}/wp-inventory.tsv"))
    gate_rows = parse_tsv(git_show(REA_SHA, f"{REA_INV}/gate-inventory.tsv"))
    edges = parse_tsv(git_show(REA_SHA, f"{REA_INV}/gate-edge-inventory.tsv"))

    entries: list[dict] = []

    entries.append(
        {
            "id": "FIREFLY-BASELINE",
            "phase": "Firefly",
            "wave": None,
            "gate": None,
            "spec_revision": None,
            "status": "ACCEPTED",
            "source_commit": ARCH_BASE,
            "native_id": "firefly-issues-audit",
            "refs": {
                "requirements_design": ref(ARCH_BASE, "docs/analysis/firefly-2026-11-28-findings-register.md"),
                "spec_plan": ref(ARCH_BASE, "docs/specs/2026-11-27-unified-content-architecture-spec.md"),
                "implementation": ref(DEV_SHA, "docs/architecture.md"),
                "acceptance_contract": ref(ARCH_BASE, "docs/audits/firefly-2026-11-28-baseline-quality-audit.md"),
                "execution_evidence": ref(ARCH_BASE, "docs/evidence/firefly-issues-audit/README.md"),
                "independent_qa": ref(ARCH_BASE, "docs/analysis/firefly-2026-11-29-remediation-recheck.md"),
                "defects_remediation": ref(ARCH_BASE, "docs/analysis/2026-11-28-baseline-remediation-report.md"),
                "owner_decision": ref(ARCH_BASE, "docs/analysis/2026-11-29-firefly-theme-architecture-decision.md"),
            },
        }
    )

    phase1_map = [
        ("PHASE1-WP-01", "P1", "docs/analysis/2026-11-30-scope-closeout-p1.md", "docs/evidence/2026-11-30-scope-closeout-p1"),
        ("PHASE1-WP-02", "P2", "docs/analysis/2026-11-30-scope-closeout-p2.md", "docs/evidence/2026-11-30-scope-closeout-p2"),
        ("PHASE1-WP-03", "P3", "docs/analysis/2026-11-30-scope-closeout-p3.md", "docs/evidence/2026-11-30-scope-closeout-p3"),
        ("PHASE1-WP-04", "P4", "docs/analysis/2026-11-30-scope-closeout-p4-e.md", "docs/evidence/2026-11-30-scope-closeout-p4-e"),
    ]
    for pid, wave, analysis, evidence in phase1_map:
        entries.append(
            {
                "id": pid,
                "phase": "Phase-1",
                "wave": wave,
                "gate": None,
                "spec_revision": "2026-11-27-unified-content-architecture-spec",
                "status": "ACCEPTED",
                "source_commit": ARCH_BASE,
                "native_id": wave,
                "refs": {
                    "requirements_design": ref(ARCH_BASE, analysis),
                    "spec_plan": ref(ARCH_BASE, "docs/plans/2026-11-27-unified-content-contract-plan.md"),
                    "implementation": ref(DEV_SHA, "docs/architecture.md"),
                    "acceptance_contract": ref(ARCH_BASE, "docs/reports/2026-11-29-unified-planning-final-report.md"),
                    "execution_evidence": ref(ARCH_BASE, f"{evidence}/validation.json"),
                    "independent_qa": ref(ARCH_BASE, "docs/audits/2026-11-29-suntory-firefly-feature-alignment-audit.md"),
                    "defects_remediation": ref(ARCH_BASE, "docs/evidence/2026-11-29-g3-cross-audit/I-reconciliation.md"),
                    "owner_decision": ref(
                        ARCH_BASE,
                        f"{evidence}/verify_p4e.py"
                        if "p4-e" in evidence
                        else f"{evidence}/verification/owner-decision-issue3.md"
                        if evidence.endswith("p3")
                        else f"{evidence}/validation.json",
                    ),
                },
            }
        )

    for row in wp_rows:
        sid = row["stable_id"]
        phase = "Round-2" if sid.startswith("WP-R2-") else "L5"
        status = "ACCEPTED" if phase == "Round-2" else "NOT_APPLICABLE"
        extra = {}
        if phase == "L5":
            nid = row["native_id"]
            spec_dir = "docs/specs/2026-12-06-l5-implementation-readiness"
            extra = {
                "spec_plan": ref(ARCH_BASE, f"{spec_dir}/03-first-stage-coding-packages.md"),
                "execution_evidence": ref(ARCH_BASE, f"{spec_dir}/04-wave1a-dispatch-payloads.md"),
                "implementation": ref(DEV_SHA, "docs/performance-baseline.md"),
            }
            status = "NOT_STARTED" if nid in {"L5-WP-05", "L5-WP-07", "L5-WP-08", "L5-WP-09", "L5-WP-10", "L5-WP-11A", "L5-WP-11B", "L5-WP-11C"} else "IN_PROGRESS"
            if nid in {"L5-WP-01", "L5-WP-02", "L5-WP-03", "L5-WP-04", "L5-WP-06"}:
                status = "IN_PROGRESS"
        entries.append(
            {
                "id": sid,
                "phase": phase,
                "wave": row.get("stage_or_wave"),
                "gate": None,
                "spec_revision": "2026-12-06-l5-implementation-readiness" if phase == "L5" else "2026-11-27-unified-content-architecture-spec",
                "status": status,
                "source_commit": REA_SHA if phase == "Round-2" else ARCH_BASE,
                "native_id": row.get("native_id"),
                "track": row.get("track"),
                "refs": wp_refs(extra or None),
            }
        )

    for row in gate_rows:
        kind = row.get("kind") or ""
        if kind not in ("external_gate", "authorization_gate", "l5_gate"):
            continue
        gid = row["stable_id"]
        phase = "Round-2" if gid.startswith("GATE-R2-") else "L5"
        st = row.get("status") or "NOT_APPLICABLE"
        manifest_status = "ACCEPTED" if "AUTHORIZED" in st or st == "PERMANENTLY_LOCKED_OUTSIDE_ROUND_2" else "IN_PROGRESS"
        if "LOCKED" in st or "OPEN" in st or "NOT_FROZEN" in st or "CONDITIONAL" in st:
            manifest_status = "IN_PROGRESS" if "AUTHORIZED_NOW" not in st else "ACCEPTED"
        if kind == "l5_gate" and not row.get("status"):
            manifest_status = "ACCEPTED"
        entries.append(
            {
                "id": gid,
                "phase": phase,
                "wave": None,
                "gate": row.get("native_id"),
                "spec_revision": None,
                "status": manifest_status,
                "source_commit": REA_SHA,
                "native_id": row.get("native_id"),
                "gate_kind": kind,
                "inventory_status": st,
                "refs": gate_refs(),
            }
        )

    rea_packages = [
        ("REA-WP-01", "G01", "ACCEPTED", f"{REA_SHA}:docs/audit/retrospective-2026-12/wp-01/attempt-02/qa-receipt-v2.json"),
        ("REA-WP-02", "G02", "ACCEPTED", f"{REA_SHA}:docs/audit/retrospective-2026-12/wp-02/attempt-04/qa-receipt.json"),
        ("REA-WP-03", "G03", "ACCEPTED", f"{REA_SHA}:docs/audit/retrospective-2026-12/wp-03/attempt-02/qa-receipt.json"),
        ("REA-WP-04", "G04", "IN_PROGRESS", f"{REA_SHA}:docs/audit/retrospective-2026-12/wp-04/qa-receipt-v4.json"),
    ]
    rea_path_overrides = {
        "wp-03": {
            "requirements_design": "docs/audit/retrospective-2026-12/wp-03/report.md",
            "defects_remediation": "docs/audit/retrospective-2026-12/wp-03/evidence.jsonl",
        },
        "wp-04": {
            "requirements_design": "docs/audit/retrospective-2026-12/wp-04/matrices/requirement-wp-gate-matrix.tsv",
            "defects_remediation": "docs/audit/retrospective-2026-12/wp-04/evidence.jsonl",
        },
    }
    for rid, gate, status, qa in rea_packages:
        qa_sha, qa_path = qa.split(":", 1)
        wp_slug = rid.replace("REA-", "").lower()
        overrides = rea_path_overrides.get(wp_slug, {})
        entries.append(
            {
                "id": rid,
                "phase": "REA",
                "wave": rid,
                "gate": gate,
                "spec_revision": "REA-2026-12",
                "status": status,
                "source_commit": REA_SHA,
                "qa_receipt_note": qa,
                "refs": {
                    "requirements_design": ref(
                        REA_SHA,
                        overrides.get(
                            "requirements_design",
                            f"docs/audit/retrospective-2026-12/{wp_slug}/plan.md",
                        ),
                    ),
                    "spec_plan": ref(ARCH_BASE, "docs/specs/2026-12-06-l5-implementation-readiness/01-draft-product-spec.md"),
                    "implementation": ref(DEV_SHA, "docs/architecture.md"),
                    "acceptance_contract": ref(REA_SHA, f"docs/audit/retrospective-2026-12/{wp_slug}/manifest.json"),
                    "execution_evidence": ref(REA_SHA, f"docs/audit/retrospective-2026-12/{wp_slug}/report.md"),
                    "independent_qa": {"sha": qa_sha, "path": qa_path},
                    "defects_remediation": ref(
                        REA_SHA,
                        overrides.get(
                            "defects_remediation",
                            f"docs/audit/retrospective-2026-12/{wp_slug}/delta-register.jsonl",
                        ),
                    ),
                    "owner_decision": ref(REA_SHA, f"{REA_INV}/decision-requirement-inventory.tsv"),
                },
            }
        )
    for n in range(5, 11):
        rid = f"REA-WP-{n:02d}"
        entries.append(
            {
                "id": rid,
                "phase": "REA",
                "wave": rid,
                "gate": f"G{n:02d}",
                "spec_revision": "REA-2026-12",
                "status": "NOT_STARTED",
                "source_commit": REA_SHA,
                "refs": {
                    "requirements_design": ref(REA_SHA, f"{REA_INV}/wp-inventory.tsv"),
                    "spec_plan": ref(ARCH_BASE, "docs/specs/2026-12-06-l5-implementation-readiness/02-draft-implementation-plan.md"),
                    "implementation": ref(DEV_SHA, "docs/architecture.md"),
                    "acceptance_contract": ref(REA_SHA, f"{REA_MAT}/coverage.tsv"),
                    "execution_evidence": ref(REA_SHA, f"{REA_MAT}/coverage.tsv"),
                    "independent_qa": ref(REA_SHA, f"{REA_MAT}/finding-correction-verification.tsv"),
                    "defects_remediation": ref(REA_SHA, f"{REA_INV}/inventory-summary.json"),
                    "owner_decision": ref(REA_SHA, f"{REA_INV}/decision-requirement-inventory.tsv"),
                },
            }
        )

    spec_l5 = {
        "id": "SPEC-L5-2026-12-06",
        "phase": "L5",
        "wave": "SPEC",
        "gate": "GATE-AUTH-L5",
        "spec_revision": "2026-12-06-l5-implementation-readiness",
        "status": "ACCEPTED",
        "source_commit": ARCH_BASE,
        "refs": {
            "requirements_design": ref(ARCH_BASE, "docs/analysis/2026-11-30-product-trim-decision.md"),
            "spec_plan": ref(ARCH_BASE, "docs/specs/2026-12-06-l5-implementation-readiness/01-draft-product-spec.md"),
            "implementation": ref(ARCH_BASE, "docs/specs/2026-12-06-l5-implementation-readiness/02-draft-implementation-plan.md"),
            "acceptance_contract": ref(ARCH_BASE, "docs/specs/2026-12-06-l5-implementation-readiness/03-first-stage-coding-packages.md"),
            "execution_evidence": ref(ARCH_BASE, "docs/specs/2026-12-06-l5-implementation-readiness/04-wave1a-dispatch-payloads.md"),
            "independent_qa": ref(ARCH_BASE, "docs/reports/2026-11-28-project-alignment-report.md"),
            "defects_remediation": ref(ARCH_BASE, "docs/analysis/2026-11-30-matrix-v2-closeout-errata.md"),
            "owner_decision": ref(ARCH_BASE, "docs/reports/2026-11-29-unified-planning-final-report.md"),
        },
    }
    entries.append(spec_l5)

    catalog: list[dict] = []
    r = subprocess.run(
        ["git", "ls-tree", "-r", "--name-only", "HEAD", "docs"],
        cwd=REPO,
        capture_output=True,
        text=True,
    )
    for path in r.stdout.splitlines():
        if path.startswith("docs/_meta/manifest.json"):
            continue
        sha = last_commit_for(path)
        digest = blob_sha256(sha, path)
        catalog.append(
            {
                "path": path,
                "sha": sha,
                "sha256": digest,
                "archive_branch": "audit-and-analysis",
            }
        )

    prev: dict | None = None
    if OUT.is_file():
        prev = json.loads(OUT.read_text(encoding="utf-8"))

    pinned_commits: dict = {
        "rea_audit": REA_SHA,
        "dev_product": DEV_SHA,
    }
    if prev:
        for key, val in (prev.get("pinned_commits") or {}).items():
            if key != "dev_product":
                pinned_commits.setdefault(key, val)

    manifest = {
        "schema_version": 1,
        "generated_by": "docs/_meta/tools/build_manifest.py",
        "archive_baseline_tag": "archive/audit-and-analysis/baseline-2026-12-08",
        "archive_baseline_sha": ARCH_BASE,
        "pinned_commits": pinned_commits,
        "product_dev_index_sha": DEV_SHA,
        "rea_inventory_refs": {
            "wp_inventory": ref(REA_SHA, f"{REA_INV}/wp-inventory.tsv"),
            "gate_inventory": ref(REA_SHA, f"{REA_INV}/gate-inventory.tsv"),
            "gate_edge_inventory": ref(REA_SHA, f"{REA_INV}/gate-edge-inventory.tsv"),
            "decision_requirement_inventory": ref(REA_SHA, f"{REA_INV}/decision-requirement-inventory.tsv"),
            "inventory_summary": ref(REA_SHA, f"{REA_INV}/inventory-summary.json"),
        },
        "gate_edge_count": len(edges),
        "entries": entries,
        "file_catalog": catalog,
    }
    if prev:
        supplement = prev.get("delivery_reconciliation_supplement")
        if supplement:
            manifest["delivery_reconciliation_supplement"] = supplement
        prev_entries = {row["id"]: row for row in (prev.get("entries") or []) if row.get("id")}
        for row in manifest["entries"]:
            prior = prev_entries.get(row["id"])
            if not prior:
                continue
            if prior.get("delivery_reconciliation"):
                row["delivery_reconciliation"] = prior["delivery_reconciliation"]
            if prior.get("note") and not row.get("note"):
                row["note"] = prior["note"]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(dumps_json(manifest), encoding="utf-8")
    print(f"Wrote {OUT} ({len(entries)} entries, {len(catalog)} catalog paths)")


if __name__ == "__main__":
    main()