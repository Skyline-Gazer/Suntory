#!/usr/bin/env python3
"""P4-B Architecture & Security Reconciliation — deliverable builder.

Builds the integrated registers for docs/evidence/2026-11-30-scope-closeout-p4-b/
from the frozen inputs at their pinned commit SHAs. The frozen records are never
modified; every correction is applied to derived integrated wording only.

Frozen inputs (pinned):
  BASE 422cf31e7aa0b4d5dda851062f13c31a34928b59
  P1   a4d32fbb38ef3912e0ba699d801bb1c8aa32f225  (research/scope-closeout-p1)
  P2   b9f1d003f7cb9b44c2b26bace13abcc5592f423a  (research/scope-closeout-p2)
  P3   6185a544d21481a48a83f7d33ac9fec4012d0236  (research/scope-closeout-p3)
  ICR  40b52ec33e75250cd5418921227ac16cc5849ec1  (research/integrated-cross-review)
"""
import csv, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
HOME = os.path.expanduser("~")

P1_DIR = os.environ.get("P1_DIR", f"{HOME}/workspace/Suntory-p1/docs/evidence/2026-11-30-scope-closeout-p1")
P2_DIR = os.environ.get("P2_DIR", f"{HOME}/workspace/Suntory-p2/docs/evidence/2026-11-30-scope-closeout-p2")
P3_DIR = os.environ.get("P3_DIR", f"{HOME}/.omp/wt/research-scope-closeout-p3-Suntory/docs/evidence/2026-11-30-scope-closeout-p3")
ICR_DIR = os.environ.get("ICR_DIR", f"{HOME}/workspace/Suntory-icr/docs/evidence/2026-11-30-integrated-cross-review")

BASE_SHA = "422cf31e7aa0b4d5dda851062f13c31a34928b59"
P1_SHA = "a4d32fbb38ef3912e0ba699d801bb1c8aa32f225"
P2_SHA = "b9f1d003f7cb9b44c2b26bace13abcc5592f423a"
P3_SHA = "6185a544d21481a48a83f7d33ac9fec4012d0236"
ICR_SHA = "40b52ec33e75250cd5418921227ac16cc5849ec1"

ISSUE_15_COMMENTS = ["7272847730", "7273858313", "7279588657", "7279776008"]
ISSUE_3_OWNER = "7273847004"


def read_tsv(path):
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f, delimiter="\t"))


def write_tsv(name, header, rows):
    path = os.path.join(HERE, name)
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f, delimiter="\t", lineterminator="\n")
        w.writerow(header)
        for r in rows:
            w.writerow([r.get(h, "") for h in header])
    return path


# ---------------------------------------------------------------- gates
# Integrated security gate register: frozen P2 dispositions carried forward
# verbatim (39 original IDs / 40 dispositions), plus integrated binding and
# derived-wording notes. Derived wording only; frozen columns untouched.

BINDING = {
    "G-P11-01": "NONE (evidence-integrity process gate, always applicable)",
    "G-P11-02": "NONE (evidence-integrity process gate, always applicable)",
    "G-P11-10": "SP-12-SECURITY", "G-P11-11": "SP-12-SECURITY",
    "G-P11-12": "SP-12-SECURITY", "G-P11-13": "SP-12-SECURITY",
    "G-P11-14": "SP-12-SECURITY", "G-P11-15": "SP-12-SECURITY",
    "G-P11-16": "SP-12-SECURITY", "G-P11-17": "SP-12-SECURITY",
    "G-P11-18": "SP-12-SECURITY", "G-P11-19": "SP-12-SECURITY",
    "G-P11-20": "SP-10-SECURITY", "G-P11-21": "SP-10-SECURITY",
    "G-P11-22": "SP-10-SECURITY", "G-P11-23": "SP-10-SECURITY",
    "G-P11-25": "SP-10-SECURITY",
    "G-P11-30": "SP-10-SECURITY+SP-12-SECURITY",
    "G-P11-31": "SP-10-SECURITY+SP-12-SECURITY",
    "G-P11-32": "SP-10-SECURITY+SP-12-SECURITY",
    "G-P11-33": "SP-12-SECURITY",
    "G-P11-50": "SP-10-SECURITY", "G-P11-51": "SP-09-GATE",
    "G-P11-53": "SP-10-SECURITY+SP-12-SECURITY",
    "G-P11-44": "NONE (post-release smoke; never a publish prerequisite)",
}
for gid in ["G-P11-24", "G-P11-40", "G-P11-41", "G-P11-42", "G-P11-43", "G-P11-45", "G-P11-52"]:
    BINDING[gid] = "NONE (REQUIRED_ARCH gate; no security subgate)"
for gid in ["G-P11-60", "G-P11-61", "G-P11-62", "G-P11-63", "G-P11-64", "G-P11-65", "G-P11-66a", "G-P11-66b"]:
    BINDING[gid] = "SP-10-SECURITY"

GATE_NOTES = {
    "G-P11-10": "P4B-T06/T12: Q-SP offline qualification is independent of Q-PKG; it gates the security assertions of SP-10/SP-12 only and never blocks independent non-security candidate experiments. SEC-R11-16 scanner qualification retained OPEN.",
    "G-P11-20": "P4B-T10/T11: legacy protected/encrypted entries fail closed; synthetic legacy negative fixtures mandatory in minimum PoC; no auto-public/decrypt/downgrade.",
    "G-P11-21": "P4B-T10: basic fail-closed legacy metadata/asset assertion (G-P11-21 + G-P11-66b) is mandatory and cannot be deferred; only detailed migration compatibility policy/tooling (G-P11-66a, AUTH-07) may be deferred. Legacy decrypt NOT approved.",
    "G-P11-22": "P4B-T11: attachment/asset path containment retained; album manifest/cover and encrypted resources are removal-verification absence items; no PASS by omission.",
    "G-P11-23": "P4B-T11: stale plaintext/ciphertext purge and public->private/draft/noindex/delete/rename state-transition negative assertions retained.",
    "G-P11-25": "P4B binding: public OG assertions run within SP-10 security acceptance; PNG text remains NOT_VERIFIED without OCR; never claim overall CLEAN.",
    "G-P11-30": "P4B-T06: OD-01 unapproved => SP-10/SP-12 security acceptance blocked; OD-01 does not block non-security candidate experiments.",
    "G-P11-31": "P4B-T06: positive control requires OD-01 decision; security-acceptance blocker only.",
    "G-P11-32": "P4B-T11: synthetic secret absence scans cover retained outputs, index exports, cache paths and diagnostics/logs.",
    "G-P11-33": "P4B-T11: legacy-password echo negative test replaces the removed protected-state echo test; fail-closed CLI/spec validation unchanged.",
    "G-P11-44": "P4B-T08: G-P11-44 remains post-release smoke only; the dependency model contains no edge from G-P11-44 into publish/pre-release nodes.",
    "G-P11-50": "P4B-T11: no decrypt UI/sessionStorage/password path in the retained product; legacy read-only decrypt, if ever Owner-approved, re-activates the full gate — no approval granted here.",
    "G-P11-51": "P4B binding: private/draft/unlisted prefetch exclusion is asserted inside SP-09 gate acceptance (frozen P2 binding; no separate security subgate).",
    "G-P11-60": "P4B-T10: no legacy decrypt approval; gate stays NOT_APPLICABLE_WITH_REASON and cannot be marked PASS by omission.",
    "G-P11-63": "P4B/ICR-E3: no new-ciphertext wording; the retained obligation is the documented non-revocation limit (deleting/removing encryption cannot retract existing ciphertext or external copies).",
    "G-P11-66a": "P4B-T10: G-P11-66a (old-frame compatibility + full migration tooling) may be deferred with AUTH-07; read-only legacy decrypt remains unapproved.",
    "G-P11-66b": "P4B-T10: G-P11-66b no-silent-downgrade (parameter or public) is mandatory in the minimum PoC with synthetic legacy fixtures.",
}

def build_gate_register():
    rows = read_tsv(os.path.join(P2_DIR, "security-gate-applicability.tsv"))
    out = []
    for r in rows:
        r = dict(r)
        r["security_subgate_binding"] = BINDING.get(r["gate_id"], "NONE")
        r["integrated_note"] = GATE_NOTES.get(r["gate_id"], "")
        r["errata_ref"] = "P4B-T10" if r["gate_id"] in ("G-P11-20", "G-P11-21", "G-P11-66a", "G-P11-66b", "G-P11-60", "G-P11-61", "G-P11-62", "G-P11-63", "G-P11-64", "G-P11-65") else ("P4B-T08" if r["gate_id"] == "G-P11-44" else ("P4B-T06/T12" if r["gate_id"] in ("G-P11-10", "G-P11-11", "G-P11-12", "G-P11-13", "G-P11-14", "G-P11-15", "G-P11-16", "G-P11-17", "G-P11-18", "G-P11-19") else "P4B-T11" if r["gate_id"] in ("G-P11-22", "G-P11-23", "G-P11-32", "G-P11-33", "G-P11-50") else ("P4B-T06" if r["gate_id"] in ("G-P11-30", "G-P11-31") else "")))
        out.append(r)
    header = list(rows[0].keys()) + ["security_subgate_binding", "integrated_note", "errata_ref"]
    write_tsv("integrated-security-gate.tsv", header, out)
    return out


# ---------------------------------------------------------------- decisions
AGGREGATES = {
    "DECISION-PRE-SPEC": ["OD-01", "OD-02", "OD-03", "OD-05", "OD-07", "OD-08",
                          "ICR-OD-01", "ICR-OD-02", "ICR-OD-03", "ICR-OD-04", "ICR-OD-06",
                          "ICR-OD-07", "ICR-OD-09", "ICR-OD-11", "ICR-OD-12", "ICR-OD-13",
                          "ICR-OD-14", "ICR-OD-16", "ICR-OD-17",
                          "P2-NEW-OD-03", "P2-NEW-OD-04", "P2-NEW-OD-05", "P2-NEW-OD-08"],
    "DECISION-POC-DEPENDENT": ["ICR-OD-05", "ICR-OD-08", "ICR-OD-10"],
    "DECISION-MIGRATION-BASIC": ["OD-02", "OD-05", "P2-NEW-OD-01", "P2-NEW-OD-02"],
    "DECISION-SECURITY": ["OD-01", "ICR-OD-11"],
}

DECISION_NOTES = {
    "OD-01": "P4B-T06: blocks SP-10/SP-12 security acceptance and SPEC/Gate B only; never blocks non-security candidate experiment start or candidate evidence collection.",
    "OD-02": "P4B-T10: basic fail-closed legacy metadata/resource policy mandatory via DECISION-MIGRATION-BASIC; detailed migration policy/tooling (AUTH-07) may be deferred.",
    "OD-05": "P4B-T10: basic legacy ciphertext fail-closed policy mandatory; read-only legacy decrypt NOT approved; G-P11-60..65 remain NOT_APPLICABLE_WITH_REASON.",
    "ICR-OD-05": "P4B-T04: SP-02/SP-10 candidate attachment probes precede this decision; SP-02/SP-10 final acceptance follows it. Chain: candidate probe -> ICR-OD-05-EVIDENCE -> ICR-OD-05-DECIDED -> final acceptance/SPEC/Gate B. No cycle.",
    "ICR-OD-08": "P4B-T05: SP-07-INCR forensic evidence (AUTH-05, after SP-07-BASE) precedes the decision; BASE never depends on it.",
    "ICR-OD-10": "P4B-T05: ICR-OD-10 remains OPEN/UNAPPROVED. C3 is independently authorized (AUTH-06), is an output not a prerequisite, and is not required for the minimum PoC; SP-09 runs on the Swup candidate baseline.",
    "ICR-OD-11": "P4B-T06/T12: scanner qualification requirement retained (SEC-R11-16). Blocks Q-SP qualification and thereby SP-10/SP-12 security acceptance; does not block non-security candidate experiments.",
}

def build_decision_register():
    rows = read_tsv(os.path.join(P2_DIR, "pre-poc-decision-register.tsv"))
    out = []
    for r in rows:
        r = dict(r)
        did = r["decision_id"]
        members = [a for a, m in AGGREGATES.items() if did in m]
        r["aggregate_membership"] = ";".join(members) if members else "NONE"
        r["blocks_security_subgate"] = "YES" if did in ("OD-01", "ICR-OD-11") else "NO"
        r["blocks_candidate_experiment_execution"] = "NO" if r["record_class"] == "ORIGINAL_DECISION" else ""
        r["integrated_note"] = DECISION_NOTES.get(did, "")
        out.append(r)
    header = list(rows[0].keys()) + ["blocks_security_subgate", "blocks_candidate_experiment_execution", "aggregate_membership", "integrated_note"]
    write_tsv("integrated-decision-register.tsv", header, out)
    write_tsv("decision-aggregate-membership.tsv",
              ["aggregate_node", "member_decision_id", "member_class"],
              [{"aggregate_node": a, "member_decision_id": m,
                "member_class": "ORIGINAL_DECISION" if not m.startswith("P2-NEW") else "DERIVED_RECORD"}
               for a, ms in AGGREGATES.items() for m in ms])
    return out


# ---------------------------------------------------------------- authorization
G12 = ["SP-01", "SP-02", "SP-03", "SP-04", "SP-05", "SP-06", "SP-07-BASE", "SP-08", "SP-09", "SP-10", "SP-11", "SP-12"]
AUTH_ROWS = [
    dict(authorization_id="AUTH-01", object="Minimum Shared PoC execution",
         scope="Retained architecture/security spine; no removed-feature implementation",
         authorization_prerequisites="Owner authorization only (no register prerequisite; permission is separated from readiness)",
         experiment_start_conditions="Per-experiment start conditions carry fixture and candidate readiness (Q-FIXTURE-AVAIL, C1-AVAIL); they are NOT authorization prerequisites of AUTH-01",
         outputs="PoC evidence for SP-01..SP-12 (candidate evidence, not product decisions)",
         blocks="PoC execution permission only", decision_ref="ICR §12; P2-NEW-OD-06",
         status="NOT_AUTHORIZED", owner_action="Authorize PoC execution separately",
         integrated_prerequisite_edges="none (AUTH-01 is permission-only; in-degree 0)",
         integrated_start_edges="; ".join([f"AUTH-01 -> {g}-START" for g in G12] + ["AUTH-01 -> C3-START"]),
         notes="P4B-T02: AUTH-01 no longer depends on Q-FIXTURE/Q-PKG/AUTH-02/03/04; cross-register circular dependency eliminated."),
    dict(authorization_id="AUTH-02", object="C0 disposable candidate",
         scope="Independent lab directory; no product mainline change",
         authorization_prerequisites="AUTH-01", experiment_start_conditions="AUTH-01 granted",
         outputs="C0 artifact", blocks="C1 creation", decision_ref="ICR §12.2",
         status="NOT_AUTHORIZED", owner_action="Authorize C0 creation",
         integrated_prerequisite_edges="AUTH-01 -> AUTH-02", integrated_start_edges="AUTH-02 -> C0-AVAIL",
         notes="Disposable only."),
    dict(authorization_id="AUTH-03", object="C1 primary tarball",
         scope="Immutable packed candidate for minimum PoC",
         authorization_prerequisites="AUTH-02", experiment_start_conditions="C0 exists",
         outputs="C1 artifact", blocks="Q-PKG-C1 readiness; all C1-based gates", decision_ref="Q-PKG",
         status="NOT_AUTHORIZED", owner_action="Authorize C1 creation",
         integrated_prerequisite_edges="AUTH-02 -> AUTH-03", integrated_start_edges="AUTH-03 -> C1-AVAIL; C0-AVAIL -> C1-AVAIL",
         notes="Record provenance/SHA. C1 is the general readiness artifact (P4B-T01)."),
    dict(authorization_id="AUTH-04", object="C2 second version",
         scope="Upgrade/rollback only", authorization_prerequisites="AUTH-03",
         experiment_start_conditions="C1 exists", outputs="C2 artifact", blocks="SP-08 only",
         decision_ref="Q-PKG; SP-08", status="NOT_AUTHORIZED", owner_action="Authorize C2 creation",
         integrated_prerequisite_edges="AUTH-03 -> AUTH-04", integrated_start_edges="AUTH-04 -> C2-AVAIL; C1-AVAIL -> C2-AVAIL; C2-AVAIL -> SP-08-START",
         notes="P4B-T01: C2/AUTH-04 gates SP-08 exclusively; it does not block independent non-upgrade experiments."),
    dict(authorization_id="AUTH-05", object="SP-07-INCR incremental feasibility experiment",
         scope="Independent 300-post experiment; not minimum PoC",
         authorization_prerequisites="AUTH-01; AUTH-03 (C1)",
         experiment_start_conditions="AUTH-05 granted; SP-07-BASE complete",
         outputs="SP-07-INCR evidence", blocks="ICR-OD-08 decision only", decision_ref="ICR-OD-08; D4",
         status="NOT_AUTHORIZED", owner_action="Authorize experiment separately",
         integrated_prerequisite_edges="AUTH-01 -> AUTH-05; AUTH-03 -> AUTH-05",
         integrated_start_edges="AUTH-05 -> SP-07-INCR-START; SP-07-BASE-ACCEPTED -> SP-07-INCR-START; Q-FIXTURE-AVAIL -> SP-07-INCR-START; C1-AVAIL -> SP-07-INCR-START",
         notes="P4B-T03/T05: all prerequisites modeled; evidence precedes ICR-OD-08; no product policy approval."),
    dict(authorization_id="AUTH-06", object="C3 four-router comparison",
         scope="Optional router experiment; not minimum PoC",
         authorization_prerequisites="AUTH-01; AUTH-03 (C1)",
         experiment_start_conditions="AUTH-06 granted; C1 exists",
         outputs="C3 artifact", blocks="ICR-OD-10 decision only", decision_ref="ICR-OD-10; D5",
         status="NOT_AUTHORIZED", owner_action="Authorize C3 separately",
         integrated_prerequisite_edges="AUTH-01 -> AUTH-06; AUTH-03 -> AUTH-06",
         integrated_start_edges="AUTH-06 -> C3-START; C1-AVAIL -> C3-START; AUTH-06 -> C3-AVAIL; C3-START -> C3-EXECUTED",
         notes="P4B-T03/T05: C3 is an output of AUTH-06, never a prerequisite of AUTH-06; Swup candidate baseline covers SP-09 without C3; ICR-OD-10 OPEN."),
    dict(authorization_id="AUTH-07", object="Legacy migration tooling/policy implementation",
         scope="Full migration UX/tooling; basic fail-closed fixtures are in minimum PoC",
         authorization_prerequisites="AUTH-01; basic P2-NEW-OD-01/02 policy approved",
         experiment_start_conditions="Basic fail-closed policy approved",
         outputs="Migration tooling/policy", blocks="Deferred implementation only", decision_ref="OD-02/OD-05; D3",
         status="DEFERRED", owner_action="Decide after basic fail-closed policy",
         integrated_prerequisite_edges="AUTH-01 -> AUTH-07; DECISION-MIGRATION-BASIC -> AUTH-07",
         integrated_start_edges="AUTH-07 start not modeled beyond prerequisites (DEFERRED)",
         notes="P4B-T10: cannot defer the basic fail-closed verification (G-P11-21/66b); only G-P11-66a full compatibility/tooling defers."),
    dict(authorization_id="AUTH-08", object="Security fix implementation (SEC-02/04/12/16)",
         scope="Implementation work, not a decision",
         authorization_prerequisites="AUTH-01; relevant decision approved (OD-01; ICR-OD-11)",
         experiment_start_conditions="Relevant decision approved",
         outputs="Fixes/regression evidence", blocks="Retained security acceptance (SP-10/SP-12 security subgates)",
         decision_ref="R11 freeze; D3", status="NOT_AUTHORIZED", owner_action="Authorize fixes separately",
         integrated_prerequisite_edges="AUTH-01 -> AUTH-08; OD-01-DECIDED -> AUTH-08; ICR-OD-11-DECIDED -> AUTH-08",
         integrated_start_edges="AUTH-08 -> SEC-FIX-EXECUTED; SEC-FIX-EXECUTED -> SEC-FIX-REGRESSION-PASSED; SEC-FIX-REGRESSION-PASSED -> SP-10-SECURITY-ACCEPTED; SEC-FIX-REGRESSION-PASSED -> SP-12-SECURITY-ACCEPTED",
         notes="P4B-T03: prerequisites fully modeled; no SEC closure by scope."),
]

def build_authorization_register():
    write_tsv("integrated-authorization-ledger.tsv",
              ["authorization_id", "object", "scope", "authorization_prerequisites",
               "experiment_start_conditions", "outputs", "blocks", "decision_ref", "status",
               "owner_action", "integrated_prerequisite_edges", "integrated_start_edges", "notes"],
              AUTH_ROWS)
    return AUTH_ROWS


# ---------------------------------------------------------------- dependency model
NODES = []
def node(nid, cls, desc):
    NODES.append(dict(node_id=nid, node_class=cls, description=desc))

for i in range(1, 9):
    row = AUTH_ROWS[i - 1]
    node(f"AUTH-0{i}", "AUTHORIZATION", f"{row['object']} ({row['status']})")
node("Q-FIXTURE-AVAIL", "ARTIFACT_AVAILABILITY", "Fixture tree frozen incl. mandatory legacy synthetic negative fixtures")
node("C0-AVAIL", "ARTIFACT_AVAILABILITY", "Disposable C0 candidate exists")
node("C1-AVAIL", "ARTIFACT_AVAILABILITY", "Immutable C1 tarball exists; general readiness artifact (Q-PKG-C1)")
node("C2-AVAIL", "ARTIFACT_AVAILABILITY", "Second immutable version exists; upgrade/rollback only")
node("C3-AVAIL", "ARTIFACT_AVAILABILITY", "Four-router comparison artifact exists; optional")
node("Q-SP-QUALIFIED", "ARTIFACT_AVAILABILITY", "Offline scanner v3 qualified against full residual set; independent of Q-PKG")
node("SEC-FIX-EXECUTED", "CANDIDATE_EVIDENCE", "AUTH-08 security fix implemented (execution alone is not a pass)")
node("SEC-FIX-REGRESSION-PASSED", "GATE_ACCEPTANCE", "AUTH-08 security fix regression evidence recorded and passing")

for g in G12:
    node(f"{g}-START", "EXPERIMENT_START", f"{g} experiment start")
    node(f"{g}-EXECUTED", "CANDIDATE_EVIDENCE", f"{g} executed candidate run/evidence (not an accepted contract)")
    node(f"{g}-ACCEPTED", "GATE_ACCEPTANCE", f"{g} individual gate acceptance")
node("SP-07-INCR-START", "EXPERIMENT_START", "Incremental feasibility experiment start (AUTH-05)")
node("SP-07-INCR-EXECUTED", "CANDIDATE_EVIDENCE", "Incremental experiment evidence (OUT of minimum PoC)")
node("C3-START", "EXPERIMENT_START", "Router comparison experiment start (AUTH-06)")
node("C3-EXECUTED", "CANDIDATE_EVIDENCE", "Router comparison executed")
node("SP-02-ATTACHMENT-PROBE", "CANDIDATE_EVIDENCE", "SP-02 candidate attachment containment probe evidence")
node("SP-10-ATTACHMENT-PROBE", "CANDIDATE_EVIDENCE", "SP-10 candidate legacy/attachment security probe evidence")
node("SP-07-INCR-EVIDENCE", "CANDIDATE_EVIDENCE", "SP-07-INCR aggregated forensic evidence")
node("C3-EVIDENCE", "CANDIDATE_EVIDENCE", "C3 aggregated router evidence")
node("ICR-OD-05-EVIDENCE", "CANDIDATE_EVIDENCE", "Aggregated candidate attachment evidence for ICR-OD-05")
node("ICR-OD-08-EVIDENCE", "CANDIDATE_EVIDENCE", "Aggregated incremental evidence for ICR-OD-08")
node("ICR-OD-10-EVIDENCE", "CANDIDATE_EVIDENCE", "Aggregated router evidence for ICR-OD-10")
node("DECISION-PRE-SPEC", "OWNER_DECISION", "Aggregate: PRE_SPEC decisions resolved (19 originals + applicable derived)")
node("DECISION-POC-DEPENDENT", "OWNER_DECISION", "Aggregate: ICR-OD-05/08/10 resolved after evidence")
node("DECISION-MIGRATION-BASIC", "OWNER_DECISION", "Aggregate: basic legacy fail-closed policy approved (P2-NEW-OD-01/02)")
node("DECISION-SECURITY", "OWNER_DECISION", "Aggregate: OD-01 + ICR-OD-11 resolved")
node("SP-10-SECURITY-ACCEPTED", "GATE_ACCEPTANCE", "SP-10 security subgate accepted (OD-01 + Q-SP + fixtures + fixes)")
node("SP-12-SECURITY-ACCEPTED", "GATE_ACCEPTANCE", "SP-12 security subgate accepted (OD-01 + Q-SP + fixtures + fixes)")
node("G-P11-42-ACCEPTED", "GATE_ACCEPTANCE", "Upgrade/rollback release gate accepted (inside SP-08)")
node("G-P11-43-ACCEPTED", "GATE_ACCEPTANCE", "Local packed-candidate gate accepted (inside SP-01)")
node("G-P11-45-ACCEPTED", "GATE_ACCEPTANCE", "Whitelist/exports gate accepted (inside SP-01)")
node("OVERALL-POC-ACCEPTANCE", "OVERALL_POC_ACCEPTANCE", "Overall minimum-PoC acceptance; requires every gate acceptance incl. security subgates")
node("SPEC", "SPEC", "Integrated SPEC freeze")
node("GATE-B", "GATE_B", "Gate B: SPEC + overall PoC + applicable decisions")
node("PRE-RELEASE-ACCEPTANCE", "RELEASE", "Pre-release acceptance")
node("RELEASE", "RELEASE", "Release (future, unauthorized)")
node("G-P11-44-POST-RELEASE", "POST_RELEASE_SMOKE", "G-P11-44 post-release smoke; sink node, out-degree 0")

EDGES = []
def edge(src, dst, rel, scope, cond, errata="", note=""):
    EDGES.append(dict(from_node=src, to_node=dst, relation=rel, blocking_scope=scope,
                      condition=cond, errata_ref=errata, notes=note))

# authorization chain
edge("AUTH-01", "AUTH-02", "authorization", "experiment authorization", "AUTH-01 granted", "P4B-T02", "C0 creation permission")
edge("AUTH-02", "AUTH-03", "authorization", "experiment authorization", "AUTH-02 granted", "P4B-T02", "C1 creation permission")
edge("AUTH-03", "AUTH-04", "authorization", "upgrade/rollback experiment", "AUTH-03 granted", "P4B-T02", "C2 creation permission")
edge("AUTH-01", "AUTH-05", "authorization", "independent experiment", "AUTH-01 granted", "P4B-T03", "AUTH-05 ledger prerequisite")
edge("AUTH-03", "AUTH-05", "authorization", "independent experiment", "AUTH-03 granted (C1)", "P4B-T03", "AUTH-05 ledger prerequisite")
edge("AUTH-01", "AUTH-06", "authorization", "optional router experiment", "AUTH-01 granted", "P4B-T03", "AUTH-06 ledger prerequisite")
edge("AUTH-03", "AUTH-06", "authorization", "optional router experiment", "AUTH-03 granted (C1)", "P4B-T03", "AUTH-06 ledger prerequisite")
edge("AUTH-01", "AUTH-07", "authorization", "deferred implementation", "AUTH-01 granted", "P4B-T03", "AUTH-07 ledger prerequisite (DEFERRED)")
edge("AUTH-01", "AUTH-08", "authorization", "security fix implementation", "AUTH-01 granted", "P4B-T03", "AUTH-08 ledger prerequisite")
edge("AUTH-01", "Q-FIXTURE-AVAIL", "authorization", "experiment start", "AUTH-01 grants fixture freeze activity", "P4B-T02",
     "Fixture freeze authorized by AUTH-01; no reverse dependency from readiness back to AUTH-01")
edge("AUTH-02", "C0-AVAIL", "artifact", "experiment start", "AUTH-02 granted", "", "C0 output")
edge("AUTH-03", "C1-AVAIL", "artifact", "experiment start", "AUTH-03 granted", "P4B-T01", "C1 creation authorized")
edge("C0-AVAIL", "C1-AVAIL", "artifact", "experiment start", "C0 exists", "P4B-T02", "C1 packed from C0")
edge("AUTH-04", "C2-AVAIL", "artifact", "upgrade/rollback experiment", "AUTH-04 granted", "P4B-T01", "C2 creation authorized")
edge("C1-AVAIL", "C2-AVAIL", "artifact", "upgrade/rollback experiment", "C1 exists", "P4B-T01", "C2 built from C1")
edge("AUTH-06", "C3-AVAIL", "artifact", "optional router experiment", "AUTH-06 granted", "P4B-T03/T05", "C3 is an output of AUTH-06, never a prerequisite of AUTH-06")
edge("ICR-OD-11-DECIDED", "Q-SP-QUALIFIED", "decision", "scanner qualification", "Owner decision ICR-OD-11 resolved; offline scanner v3 available", "P4B-T06",
     "Q-SP qualification depends on the Owner decision only; no C0/C1/C2/C3 or Q-PKG dependency")
edge("OD-01-DECIDED", "AUTH-08", "decision", "security fix implementation", "OD-01 resolved", "P4B-T03", "AUTH-08 relevant decision")
edge("ICR-OD-11-DECIDED", "AUTH-08", "decision", "security fix implementation", "ICR-OD-11 resolved", "P4B-T03", "AUTH-08 relevant decision")
edge("DECISION-MIGRATION-BASIC", "AUTH-07", "decision", "deferred implementation", "Basic fail-closed policy approved", "P4B-T03/T10", "Deferred tooling starts only after basic policy")
edge("AUTH-08", "SEC-FIX-EXECUTED", "experiment", "security fix implementation", "AUTH-08 granted and decisions resolved", "P4B-T03", "Fix regression evidence")

# experiment starts
for g in G12:
    edge("AUTH-01", f"{g}-START", "experiment", "individual gate start", "AUTH-01 granted", "P4B-T02", "Permission only")
    edge("Q-FIXTURE-AVAIL", f"{g}-START", "prerequisite", "individual gate start", "Fixture tree frozen incl. legacy synthetic fixtures", "P4B-T11", "")
    edge("C1-AVAIL", f"{g}-START", "prerequisite", "individual gate start", "C1 exists", "P4B-T01", "General readiness is C1-only")
edge("C2-AVAIL", "SP-08-START", "prerequisite", "upgrade/rollback gate", "C2 exists and C1 exists", "P4B-T01", "C2 gates SP-08 only; no other SP-xx-START has a C2 edge")
edge("AUTH-05", "SP-07-INCR-START", "experiment", "independent experiment", "AUTH-05 granted", "P4B-T03/T05", "Credential/authorization")
edge("SP-07-BASE-ACCEPTED", "SP-07-INCR-START", "prerequisite", "independent experiment", "SP-07-BASE complete", "P4B-T03/T05", "BASE -> INCR; no reverse edge; BASE never depends on ICR-OD-08")
edge("Q-FIXTURE-AVAIL", "SP-07-INCR-START", "prerequisite", "independent experiment", "Fixture tree frozen", "P4B-T03", "")
edge("C1-AVAIL", "SP-07-INCR-START", "prerequisite", "independent experiment", "C1 exists", "P4B-T03", "")
edge("AUTH-06", "C3-START", "experiment", "optional router experiment", "AUTH-06 granted", "P4B-T03/T05", "Independent authorization; C3 output not prerequisite")
edge("AUTH-01", "C3-START", "experiment", "optional router experiment", "AUTH-01 granted", "P4B-T03", "Permission only, consistent with gate starts")
edge("C1-AVAIL", "C3-START", "prerequisite", "optional router experiment", "C1 exists", "P4B-T03", "")
for g in G12 + ["SP-07-INCR", "C3"]:
    edge(f"{g}-START", f"{g}-EXECUTED", "experiment", "candidate evidence collection", "Start conditions satisfied", "P4B-T02", "Execution is candidate evidence, not acceptance")

# attachment probe chain (T04)
edge("SP-02-EXECUTED", "SP-02-ATTACHMENT-PROBE", "evidence", "attachment PoC evidence", "SP-02 executed", "P4B-T04", "Candidate containment probe")
edge("SP-10-EXECUTED", "SP-10-ATTACHMENT-PROBE", "evidence", "attachment PoC evidence", "SP-10 executed", "P4B-T04", "Candidate legacy/attachment security probe")
edge("SP-02-ATTACHMENT-PROBE", "ICR-OD-05-EVIDENCE", "evidence", "attachment PoC evidence", "Probe recorded", "P4B-T04", "")
edge("SP-10-ATTACHMENT-PROBE", "ICR-OD-05-EVIDENCE", "evidence", "attachment PoC evidence", "Probe recorded", "P4B-T04", "")
edge("ICR-OD-05-EVIDENCE", "ICR-OD-05-DECIDED", "decision", "attachment decision", "Candidate evidence complete", "P4B-T04", "Decision follows candidate evidence, not final acceptance")
edge("ICR-OD-05-DECIDED", "SP-02-ACCEPTED", "acceptance", "individual gate acceptance", "ICR-OD-05 resolved", "P4B-T04", "Final SP-02 acceptance happens AFTER the decision")
edge("ICR-OD-05-DECIDED", "SP-10-ACCEPTED", "acceptance", "individual gate acceptance", "ICR-OD-05 resolved", "P4B-T04", "Final SP-10 acceptance happens AFTER the decision")
edge("ICR-OD-05-DECIDED", "SPEC", "decision", "SPEC freeze", "Evidence + Owner decision", "P4B-T04", "POC_DEPENDENT decision")
edge("ICR-OD-05-DECIDED", "GATE-B", "decision", "Gate B", "Evidence + Owner decision", "P4B-T04", "POC_DEPENDENT decision")

# INCR evidence chain (T05)
edge("SP-07-INCR-EXECUTED", "SP-07-INCR-EVIDENCE", "evidence", "experiment evidence", "Experiment executed", "P4B-T05", "")
edge("SP-07-INCR-EVIDENCE", "ICR-OD-08-EVIDENCE", "evidence", "experiment evidence", "Evidence recorded", "P4B-T05", "INCR forensics precede ICR-OD-08")
edge("ICR-OD-08-EVIDENCE", "ICR-OD-08-DECIDED", "decision", "product policy decision", "Evidence complete", "P4B-T05", "")
edge("ICR-OD-08-DECIDED", "SPEC", "decision", "SPEC freeze", "Evidence + Owner decision", "P4B-T05", "POC_DEPENDENT")
edge("ICR-OD-08-DECIDED", "GATE-B", "decision", "Gate B", "Evidence + Owner decision", "P4B-T05", "POC_DEPENDENT")

# C3 evidence chain (T05)
edge("C3-EXECUTED", "C3-EVIDENCE", "evidence", "router experiment evidence", "C3 executed", "P4B-T05", "")
edge("C3-EVIDENCE", "ICR-OD-10-EVIDENCE", "evidence", "router experiment evidence", "Evidence recorded", "P4B-T05", "")
edge("ICR-OD-10-EVIDENCE", "ICR-OD-10-DECIDED", "decision", "router decision", "Evidence complete", "P4B-T05", "ICR-OD-10 remains OPEN until this node exists")
edge("ICR-OD-10-DECIDED", "SPEC", "decision", "SPEC freeze", "Evidence + Owner decision", "P4B-T05", "POC_DEPENDENT")
edge("ICR-OD-10-DECIDED", "GATE-B", "decision", "Gate B", "Evidence + Owner decision", "P4B-T05", "POC_DEPENDENT")

# security subgates (T06/T07)
for sp, sub in (("SP-10", "SP-10-SECURITY-ACCEPTED"), ("SP-12", "SP-12-SECURITY-ACCEPTED")):
    edge(f"{sp}-EXECUTED", sub, "acceptance", "security assertion", f"{sp} executed incl. legacy fixtures", "P4B-T07", "Executed candidate run feeds the security subgate")
    edge("Q-SP-QUALIFIED", sub, "prerequisite", "security assertion", "Offline scanner qualified", "P4B-T06", "No Q-PKG dependency")
    edge("OD-01-DECIDED", sub, "decision", "security assertion", "OD-01 resolved", "P4B-T06", "Security decision blocker only")
    edge("Q-FIXTURE-AVAIL", sub, "prerequisite", "security assertion", "Legacy synthetic negative fixtures present", "P4B-T11", "Mandatory legacy fixtures")
    edge("SEC-FIX-REGRESSION-PASSED", sub, "acceptance", "security assertion", "AUTH-08 fix regression evidence passing", "P4B-T03/P4B-MC-01",
         "B-F1.5: SEC-FIX-EXECUTED alone is not a security-fix pass; actual regression evidence is required")
    edge(sub, f"{sp}-ACCEPTED", "acceptance", "individual gate acceptance", "Security subgate passed", "P4B-T07", "No security pass without qualification; failing subgate blocks gate and overall")

# gate acceptance + overall
for g in G12:
    edge(f"{g}-EXECUTED", f"{g}-ACCEPTED", "acceptance", "individual gate acceptance", "Gate passed with controls", "", "")
    edge(f"{g}-ACCEPTED", "OVERALL-POC-ACCEPTANCE", "gate", "overall PoC acceptance", "Gate accepted", "P4B-T07",
         "Includes SP-10/SP-12 whose acceptance is security-subgated; a failed security subgate propagates to overall")

# SPEC / Gate B / release
edge("DECISION-PRE-SPEC", "SPEC", "decision", "SPEC freeze", "19 PRE_SPEC decisions + applicable derived resolved", "P4B-T09", "Membership in decision-aggregate-membership.tsv")
edge("DECISION-POC-DEPENDENT", "SPEC", "decision", "SPEC freeze", "ICR-OD-05/08/10 resolved after evidence", "P4B-T04/T05", "")
edge("DECISION-MIGRATION-BASIC", "SPEC", "decision", "SPEC freeze", "Basic legacy fail-closed policy approved", "P4B-T10", "Full tooling deferred (AUTH-07)")
edge("Q-FIXTURE-AVAIL", "DECISION-MIGRATION-BASIC", "prerequisite", "basic fail-closed policy", "Legacy synthetic negative fixtures present", "P4B-T11",
     "Retains frozen E50 (LEGACY-FIXTURES -> SPEC): the basic fail-closed policy decision requires the mandatory legacy fixtures; confidentiality floor cannot defer")
edge("DECISION-SECURITY", "SPEC", "decision", "SPEC freeze", "OD-01 and ICR-OD-11 resolved", "P4B-T06", "")
edge("DECISION-PRE-SPEC", "GATE-B", "decision", "Gate B", "All applicable decisions resolved", "P4B-T09", "ICR §13.2")
edge("DECISION-POC-DEPENDENT", "GATE-B", "decision", "Gate B", "PoC evidence and decisions complete", "P4B-T09", "ICR §13.2")
edge("DECISION-MIGRATION-BASIC", "GATE-B", "decision", "Gate B", "Basic migration policy complete", "P4B-T10", "ICR §13.2")
edge("DECISION-SECURITY", "GATE-B", "decision", "Gate B", "Security decisions complete", "P4B-T06", "ICR §13.2")
edge("SPEC", "GATE-B", "contract", "Gate B", "Integrated SPEC frozen", "", "Gate B requires SPEC + PoC")
edge("OVERALL-POC-ACCEPTANCE", "GATE-B", "acceptance", "Gate B", "All included gates pass", "", "Not a substitute for SPEC")
edge("SP-08-ACCEPTED", "G-P11-42-ACCEPTED", "gate", "pre-release acceptance", "SP-08 accepted", "", "G-P11-42 release gate")
edge("SP-01-ACCEPTED", "G-P11-43-ACCEPTED", "gate", "pre-release acceptance", "SP-01 accepted", "", "G-P11-43 local candidate gate")
edge("SP-01-ACCEPTED", "G-P11-45-ACCEPTED", "gate", "pre-release acceptance", "SP-01 accepted", "", "G-P11-45 whitelist gate")
edge("GATE-B", "PRE-RELEASE-ACCEPTANCE", "acceptance", "pre-release acceptance", "Gate B passed", "", "")
edge("G-P11-42-ACCEPTED", "PRE-RELEASE-ACCEPTANCE", "release", "pre-release acceptance", "Gate passed", "", "")
edge("G-P11-43-ACCEPTED", "PRE-RELEASE-ACCEPTANCE", "release", "pre-release acceptance", "Gate passed", "", "")
edge("G-P11-45-ACCEPTED", "PRE-RELEASE-ACCEPTANCE", "release", "pre-release acceptance", "Gate passed", "", "")
edge("PRE-RELEASE-ACCEPTANCE", "RELEASE", "release", "Release", "Pre-release gates passed", "", "")
edge("RELEASE", "G-P11-44-POST-RELEASE", "post-release", "post-release smoke", "Release completed", "P4B-T08", "G-P11-44 is not a publish prerequisite; sink node")


def build_dependency_model(dec_rows):
    # B-F1 (P4B-MC-01): every blocked_gates / blocks_individual_poc_acceptance
    # relation becomes an executable decision -> final-acceptance edge.
    needed = {m for ms in AGGREGATES.values() for m in ms} | {"P2-NEW-OD-07"}
    for r in dec_rows:
        if r["blocks_individual_poc_acceptance"] == "YES":
            gates = [g.strip() for g in r["blocked_gates"].split(",") if g.strip()]
            if any(g in G12 for g in gates):
                needed.add(r["decision_id"])
    needed.discard("P2-NEW-OD-06")  # AUTHORIZATION_ONLY: handled by the authorization ledger, not a graph decision node
    for did in sorted(needed):
        node(f"{did}-DECIDED", "OWNER_DECISION", f"{did} resolved; UNAPPROVED")
    for r in dec_rows:
        if r["blocks_individual_poc_acceptance"] != "YES":
            continue
        for g in (g.strip() for g in r["blocked_gates"].split(",")):
            if g in G12:
                edge(f"{r['decision_id']}-DECIDED", f"{g}-ACCEPTED", "decision", "individual gate acceptance",
                     f"{r['decision_id']} resolved", "P4B-MC-01", "Final acceptance requires this decision; experiment start and candidate evidence are not blocked")
    for agg, members in AGGREGATES.items():
        for m in members:
            edge(f"{m}-DECIDED", agg, "decision", "aggregate condition", f"{m} resolved", "P4B-MC-01",
                 "B-F1.4: the aggregate is satisfied only when every applicable member condition is met")
    edge("P2-NEW-OD-07-DECIDED", "GATE-B", "decision", "Gate B", "TRIM-TODO-01 resolved", "P4B-MC-01",
         "P2-NEW-OD-07 blocks Gate B only, never SPEC; not a member of a SPEC-feeding aggregate")
    edge("SEC-FIX-EXECUTED", "SEC-FIX-REGRESSION-PASSED", "acceptance", "security fix regression",
         "Regression evidence recorded and passing", "P4B-MC-01",
         "B-F1.5: execution alone does not pass the security fix; actual regression evidence required")
    header = ["edge_id"] + list(EDGES[0].keys())
    rows = [dict(edge_id=f"E{i+1:03d}", **e) for i, e in enumerate(EDGES)]
    write_tsv("dependency-model.tsv", header, rows)
    write_tsv("dependency-nodes.tsv", ["node_id", "node_class", "description"], NODES)
    return rows


# ---------------------------------------------------------------- shared PoC
POC_PATCH = {
    "Q-PKG": {
        "experiment_authorization": "AUTH-02,AUTH-03 (C0/C1); AUTH-04 (C2 for SP-08 only)",
        "gate_prerequisite": "Q-FIXTURE; AUTH-02/03 (C0/C1)",
        "condition": "C1 immutable readiness is the general prerequisite for SP-01..SP-12; C2 exists only for SP-08 upgrade/rollback; C3 is a separate optional artifact (AUTH-06)",
        "notes": "P4B-T01: AUTH-04/C2 removed from general readiness and bound to SP-08 only; authorization separated from artifact availability (P4B-T02).",
        "errata_ref": "P4B-T01/T02",
    },
    "Q-SP": {
        "errata_ref": "P4B-T06",
        "notes": "P4B-T06: Q-SP offline qualification is independent of Q-PKG/C1; it binds SP-10/SP-12 security acceptance only and never blocks non-security candidate experiments.",
    },
    "SP-02": {
        "errata_ref": "P4B-T04",
        "notes": "P4B-T04: candidate attachment containment probe precedes ICR-OD-05; SP-02 final acceptance follows the ICR-OD-05 decision. No cycle.",
    },
    "SP-07-INCR": {
        "errata_ref": "P4B-T03/T05",
        "notes": "P4B-T03/T05: AUTH-05 prerequisites (AUTH-01, AUTH-03, SP-07-BASE complete) fully modeled; INCR evidence precedes ICR-OD-08; BASE/INCR separation retained.",
    },
    "SP-08": {
        "errata_ref": "P4B-T01",
        "notes": "P4B-T01: C2/AUTH-04 prerequisite explicit for SP-08 only; no C2 dependency for independent non-upgrade experiments.",
    },
    "SP-09": {
        "errata_ref": "P4B-T05",
        "notes": "P4B-T05: Swup is the candidate baseline; C3 (AUTH-06) is an independent optional experiment and never a prerequisite; ICR-OD-10 remains OPEN.",
    },
    "SP-10": {
        "errata_ref": "P4B-T04/T06/T07",
        "notes": "P4B-T04/T06/T07: candidate legacy/attachment probe feeds ICR-OD-05 evidence; final acceptance requires ICR-OD-05 decision + security subgate (OD-01, Q-SP, AUTH-08 fixes, legacy fixtures). Candidate execution is not blocked by OD-01/Q-SP.",
        "experiment_start_condition": "Q-FIXTURE + Q-PKG(C1); OD-01 + Q-SP required only for security acceptance, not for candidate execution",
    },
    "SP-12": {
        "errata_ref": "P4B-T06/T07",
        "notes": "P4B-T06/T07: scanner assertions wait for Q-SP; security subgate failure blocks SP-12 acceptance and overall PoC acceptance; candidate execution not blocked.",
        "experiment_start_condition": "Q-FIXTURE + Q-PKG(C1); Q-SP required only for scanner/security acceptance",
    },
}

def build_poc_register():
    rows = read_tsv(os.path.join(P2_DIR, "shared-poc-scope-mapping.tsv"))
    out = []
    for r in rows:
        r = dict(r)
        p = POC_PATCH.get(r["gate_id"], {})
        for k, v in p.items():
            r[k] = v
        r.setdefault("errata_ref", "")
        r["security_acceptance_binding"] = ("OD-01 + Q-SP (via ICR-OD-11) + AUTH-08 fix evidence + legacy fixtures"
                                            if r["gate_id"] in ("SP-10", "SP-12") else
                                            "NONE (no separate security subgate)")
        out.append(r)
    header = list(rows[0].keys()) + ["security_acceptance_binding", "errata_ref"]
    write_tsv("shared-poc-register.tsv", header, out)
    return out


# ---------------------------------------------------------------- errata disposition
ERRATA = [
    ("P4B-T01", "#15 7279776008 item 1; 7279588657 P2-D1",
     "Q-PKG general readiness depends on C1 only; C2/AUTH-04 blocks SP-08 only",
     "ACCEPTED_AND_INTEGRATED",
     "shared-poc-register Q-PKG row rewritten (C1-only readiness, AUTH-04 SP-08-only); dependency model: C2-AVAIL -> SP-08-START is the only C2 edge; AUTH-04 start edges scoped to C2/SP-08",
     "C-C2-SCOPE; C-ACYCLIC"),
    ("P4B-T02", "#15 7279588657 P2-D1; 7279776008 item 1",
     "Separate authorization, artifact availability, experiment start, candidate evidence, Owner decision, gate acceptance, overall PoC, SPEC, Gate B, Release",
     "ACCEPTED_AND_INTEGRATED",
     "dependency-nodes.tsv assigns one of 11 node classes to every node; AUTH-01 is permission-only (in-degree 0); execution/evidence nodes separated from accepted gate nodes",
     "C-CLASS-SEP; C-AUTH01-PERM"),
    ("P4B-T03", "#15 7279776008 item 1; task item 3",
     "AUTH-05/06/07/08 prerequisites fully modeled",
     "ACCEPTED_AND_INTEGRATED",
     "AUTH-05: AUTH-01+AUTH-03+SP-07-BASE-ACCEPTED; AUTH-06: AUTH-01+AUTH-03+C1-AVAIL; AUTH-07: AUTH-01+DECISION-MIGRATION-BASIC; AUTH-08: AUTH-01+OD-01+ICR-OD-11; each validated against integrated-authorization-ledger prerequisites",
     "C-AUTH-COMPLETE"),
    ("P4B-T04", "#15 7279776008 item 1 (E44/E45); task item 4",
     "SP-02/SP-10 candidate attachment probes precede ICR-OD-05; final acceptance follows the decision; no cycle",
     "ACCEPTED_AND_INTEGRATED",
     "probe -> ICR-OD-05-EVIDENCE -> ICR-OD-05-DECIDED -> SP-02/SP-10-ACCEPTED, SPEC, GATE-B; no path from any acceptance/overall/SPEC/Gate B node back into a decision or candidate-evidence node",
     "C-OD05-ORDER; C-NO-BACK-PATH; C-ACYCLIC"),
    ("P4B-T05", "#15 7279588657 P2-D4/D5; 7279776008 items; task item 5",
     "SP-07-BASE/INCR separation retained; INCR evidence precedes ICR-OD-08; C3 independently authorized; Swup candidate baseline; OD-10 OPEN",
     "ACCEPTED_AND_INTEGRATED",
     "SP-07-BASE -> SP-07-INCR (no reverse); SP-07-INCR evidence -> ICR-OD-08-DECIDED -> SPEC/Gate B; AUTH-06 -> C3-START -> C3-EXECUTED -> ICR-OD-10 chain; SP-09 uses Swup candidate baseline without C3; ICR-OD-10 status UNAPPROVED/OPEN",
     "C-INCR-ORDER; C-OD10-OPEN; C-ACYCLIC"),
    ("P4B-T06", "#15 7279776008 item 1; task item 6",
     "Q-SP offline qualification independent of Q-PKG; OD-01/ICR-OD-11/Q-SP block security acceptance only, not independent non-security candidate experiments",
     "ACCEPTED_AND_INTEGRATED",
     "ICR-OD-11-DECIDED -> Q-SP-QUALIFIED with no C0/C1/C2/C3 ancestry; OD-01/ICR-OD-11/Q-SP edges target SP-10/SP-12 security subgate acceptance, SPEC/Gate B and AUTH-08 only; no edge from them into any EXPERIMENT_START/CANDIDATE_EVIDENCE node",
     "C-QSP-INDEP; C-SEC-BINDING"),
    ("P4B-T07", "#15 7279588657 P2-D1; task item 7",
     "Failing security subgates must block SP-10/SP-12 acceptance and overall PoC",
     "ACCEPTED_AND_INTEGRATED",
     "SP-10/SP-12-SECURITY-ACCEPTED -> respective gate acceptance -> OVERALL-POC-ACCEPTANCE; overall requires all 12 gate acceptances including the security-subgated ones",
     "C-SEC-GATE-BLOCK; C-OVERALL-COMPLETE"),
    ("P4B-T08", "#15 7279588657 P2-D1; task item 8",
     "G-P11-44 remains post-release smoke",
     "ACCEPTED_AND_INTEGRATED",
     "RELEASE -> G-P11-44-POST-RELEASE is the only edge touching G-P11-44; it is a sink (out-degree 0); no path from it into publish/pre-release nodes",
     "C-POSTRELEASE"),
    ("P4B-T09", "#15 7279588657 P2-D1; task item 9",
     "Validate combined dependencies across authorization/decision/gate/register, not an isolated DAG; no cycle may be removed by dropping a dependency",
     "ACCEPTED_AND_INTEGRATED",
     "validate.py cross-checks the graph against integrated-authorization-ledger, integrated-decision-register + aggregates, integrated-security-gate bindings and shared-poc-register; every frozen P2 edge is either retained or replaced by an explicit finer-grained chain (no dropped dependency)",
     "C-XREG-AUTH; C-XREG-DECISION; C-XREG-GATE; C-NO-DROPPED-DEP; C-ACYCLIC"),
    ("P4B-T10", "#15 7279588657 P2-D3; 7279776008 item 3; task item 10",
     "G-P11-21/66b mandatory legacy fail-closed; G-P11-66a and full migration tooling deferrable; no legacy decrypt approval",
     "ACCEPTED_AND_INTEGRATED",
     "integrated-security-gate notes for G-P11-21/66a/66b and G-P11-60..65; DECISION-MIGRATION-BASIC feeds SPEC/Gate B and AUTH-07; AUTH-07 DEFERRED; no legacy-decrypt authorization anywhere in the model",
     "C-LEGACY-POLICY"),
    ("P4B-T11", "#15 7279776008 item 3; task item 11",
     "Retain synthetic legacy fixtures, all public-exit/asset/tarball/log/cache negative tests, stale cleanup and state-transition negative verification",
     "ACCEPTED_AND_INTEGRATED",
     "Q-FIXTURE-AVAIL includes mandatory legacy synthetic fixtures and feeds every experiment start plus the security subgates; G-P11-12/16/20/22/23/32/33/40/45/50/53 retained REQUIRED with their negative-assertion wording; all bound to gates blocking overall acceptance",
     "C-NEGATIVE-TESTS"),
    ("P4B-T12", "#15 7279776008 item 2; task item 12",
     "Correct derived wording of SEC-R11-06/07/11; retain SEC-R11-16 scanner qualification",
     "ACCEPTED_AND_INTEGRATED",
     "Derived integrated wording only (frozen records untouched): SEC-R11-06 is the F-48/F-70 Memos/dynamic-HTML removal defect, never a comment-system (F-44) defect, verified by removal + negative regression; SEC-R11-07 supply-chain/SRI obligation stays OPEN for retained third-party surfaces (F-71 enablement; F-63 removal does not close it); SEC-R11-11 restated as F-44/F-57 KEEP with provider default none and F-71 OPTIONAL, preserving the zero-extra-burden rule; SEC-R11-16 scanner qualification retained via ICR-OD-11/Q-SP",
     "C-SEC-WORDING; C-SCANNER-QUAL"),
    ("P4B-T13", "#15 7279776008 item 2 (F-55)",
     "F-55 VNDB OPTIONAL: default off, enabled/disabled two-state acceptance, SEC-R11-02 containment before enable; activation/config form (site-config vs content-driven) remains OPEN as unapproved candidates under P2-NEW-OD-04",
     "ACCEPTED_AND_INTEGRATED",
     "Config form stays OPEN: neither site-config nor content-driven is approved; the P1 wording is reference input only, not an approved form. Kept: default-off, two-state acceptance (disabled: no /vndb/ route, no build-time fetch/write, no external request, no public/vndb-covers; enabled: synthetic fixtures + containment), SEC-R11-02 fix (AUTH-08 scope) before enable. P3 content-driven wording is a candidate, not a decision",
     "C-F55-RECONCILED"),
    ("P4B-T14", "#15 7279776008 preamble; task invariants",
     "Pin frozen input SHAs and preserve invariant counts",
     "ACCEPTED_AND_VERIFIED",
     "source-manifest.tsv pins BASE/P1/P2/P3/ICR SHAs and the five Issue comments; validate.py asserts 39 unique gate IDs/40 dispositions, 25 original ODs/8 derived records, 112 original residuals/16 E1/E2 (via frozen cross-check), 35 SEC rows, 50 native capabilities, 16 Shared PoC records, 8 authorization records, ZERO security PASS, nothing approved",
     "C-INVARIANTS"),
    ("P4B-T15", "#15 7279776008 item 4; task remaining blockers",
     "Carry the blocking inventory forward unchanged",
     "ACCEPTED_AND_INTEGRATED",
     "AUTH-01..06/08 NOT_AUTHORIZED, AUTH-07 DEFERRED; no PoC/C0/C1/C2/C3/SP-07-INCR/real packed consumer verified; release/crawler/browser/CWV not verified; OD-01/ICR-OD-11/Q-SP remain security assertion blockers; Gate B, integrated SPEC, implementation and release remain blocked; no experiment authorized by P4-B",
     "C-BLOCKERS"),
    ("P4B-MC-01", "B-F1 final micro-correction (review of ebd55f95)",
     "Decision/gate consistency: blocked_gates + blocks_individual_poc_acceptance as executable acceptance predicates; OD-03 constrains SP-05/SP-06; ICR-OD-10 constrains SP-09; aggregates satisfy all member conditions; SEC-FIX regression evidence gate; mutation tests",
     "ACCEPTED_AND_INTEGRATED",
     "28 decision nodes added; decision -> final-acceptance edges for every blocks_individual_poc_acceptance=YES row (SP-07-INCR and Q-PKG handled as predicates); member -> aggregate edges for all aggregates; P2-NEW-OD-07 -> GATE-B only; SEC-FIX-REGRESSION-PASSED between execution and security subgates; validate.py mutation tests prove missing dependencies fail closed; no decision blocks an experiment start; no new Owner decision; no new cycle (C-ACYCLIC + C-NO-BACK-PATH still PASS)",
     "C-DEC-GATE-COMPLETE; C-DEC-NO-EXEC-BLOCK; C-AGG-EDGES; C-AGG-CONDITIONS; C-SEC-FIX-REGRESSION; C-MUT-*; C-ACYCLIC"),
    ("P4B-MC-02", "B-F2 final micro-correction (review of ebd55f95)",
     "F-55 activation/config form OPEN (site-config and content-driven both unapproved candidates), tied to P2-NEW-OD-04",
     "ACCEPTED_AND_INTEGRATED",
     "P4B-T13 rewritten: config form is not reconciled to a closed choice; default-off, two-state acceptance and SEC-R11-02 pre-enable gate unchanged; no new Owner decision created",
     "C-F55-RECONCILED"),
    ("P4B-MC-03", "B-F3 final micro-correction (review of ebd55f95)",
     "Exact applicability counts: 24 REQUIRED_SECURITY / 7 REQUIRED_ARCH / 2 DEFERRED / 1 REMOVAL_VERIFICATION / 6 NOT_APPLICABLE_WITH_REASON",
     "ACCEPTED_AND_VERIFIED",
     "Full enumeration count assertion added (C-INV-GATE-APPLICABILITY); the earlier 25 REQUIRED_SECURITY statement was a reporting error; no gate disposition value modified",
     "C-INV-GATE-APPLICABILITY; C-INV-10"),
]

def build_errata():
    write_tsv("errata-disposition.tsv",
              ["errata_id", "source", "requirement", "disposition", "integrated_change", "validation_checks"],
              [dict(zip(["errata_id", "source", "requirement", "disposition", "integrated_change", "validation_checks"], r)) for r in ERRATA])
    return ERRATA


# ---------------------------------------------------------------- source manifest
def build_manifest(out_files):
    rows = []
    def add(kind, rid, location, sha, role):
        rows.append(dict(kind=kind, record_id=rid, location=location, sha256_or_url=sha, role=role))
    add("BASE_COMMIT", "product-trim base", f"git:{BASE_SHA}", BASE_SHA, "Trim decision proposal base (82 feature IDs)")
    add("FROZEN_INPUT", "P1 scope closeout", f"git:{P1_SHA}", P1_SHA, "docs/analysis/2026-11-30-scope-closeout-p1.md; docs/evidence/2026-11-30-scope-closeout-p1/ (final feature decision matrix, proposal-owner delta, trim impact, research TODOs)")
    add("FROZEN_INPUT", "P2 scope closeout (P2 Freeze)", f"git:{P2_SHA}", P2_SHA, "docs/analysis/2026-11-30-scope-closeout-p2.md; docs/evidence/2026-11-30-scope-closeout-p2/ (dependency-model, authorization-ledger, security-gate-applicability, pre-poc-decision-register, shared-poc-scope-mapping, residual-handoff, icr-e1-e2, native-capability-scope-delta, optional-activation-register)")
    add("FROZEN_INPUT", "P3 scope closeout", f"git:{P3_SHA}", P3_SHA, "docs/analysis/2026-11-30-scope-closeout-p3.md; docs/evidence/2026-11-30-scope-closeout-p3/ (shared-security-dependency-register, security-traceability, optional-activation-register, scope remapping)")
    add("FROZEN_INPUT", "ICR", f"git:{ICR_SHA}", ICR_SHA, "docs/analysis/2026-11-30-integrated-cross-review.md; docs/evidence/2026-11-30-integrated-cross-review/ (integrated decision register, security-gate mapping, shared PoC protocol/acceptance matrix, residual traceability)")
    for cid in ISSUE_15_COMMENTS:
        add("ISSUE_COMMENT", f"#15 comment {cid}", f"https://github.com/Skyline-Gazer/Suntory/issues/15#issuecomment-{cid}", "", "Issue #15 governing comment (frozen read this delivery)")
    add("ISSUE_COMMENT", f"#3 Owner Decision {ISSUE_3_OWNER}", f"https://github.com/Skyline-Gazer/Suntory/issues/3#issuecomment-{ISSUE_3_OWNER}", "", "Owner feature decision register (82 IDs + 7 TRIM-TODOs)")
    for f in out_files:
        add("DERIVED_OUTPUT", f, f"docs/evidence/2026-11-30-scope-closeout-p4-b/{f}", "(see SHA256SUMS)", "P4-B integrated deliverable")
    write_tsv("source-manifest.tsv",
              ["kind", "record_id", "location", "sha256_or_url", "role"], rows)
    return rows


def main():
    gates = build_gate_register()
    decisions = build_decision_register()
    auth = build_authorization_register()
    dep_rows = build_dependency_model(decisions)
    poc = build_poc_register()
    errata = build_errata()
    out_files = ["integrated-security-gate.tsv", "integrated-decision-register.tsv",
                 "decision-aggregate-membership.tsv", "integrated-authorization-ledger.tsv",
                 "dependency-nodes.tsv", "dependency-model.tsv", "shared-poc-register.tsv",
                 "errata-disposition.tsv"]
    build_manifest(out_files)
    print(f"gate dispositions: {len(gates)} (unique IDs: {len({g['gate_id'].rstrip('ab') for g in gates})})")
    print(f"decision rows: {len(decisions)} (original: {sum(1 for d in decisions if d['record_class']=='ORIGINAL_DECISION')}, derived: {sum(1 for d in decisions if d['record_class']!='ORIGINAL_DECISION')})")
    print(f"authorization rows: {len(auth)}")
    print(f"dependency nodes: {len(NODES)}, edges: {len(dep_rows)}")
    print(f"shared PoC rows: {len(poc)}")
    print(f"errata rows: {len(errata)}")


if __name__ == "__main__":
    sys.exit(main())
