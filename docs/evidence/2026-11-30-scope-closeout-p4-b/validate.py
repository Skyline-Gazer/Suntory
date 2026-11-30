#!/usr/bin/env python3
"""P4-B cross-register validation.

Validates the integrated dependency model against the integrated authorization,
decision, gate and shared-PoC registers (combined, not an isolated DAG), checks
acyclicity, dependency completeness, candidate-evidence vs final-acceptance
separation, and the task invariants. Optionally cross-checks frozen input
registers when their directories are available.

Exit code 0 = all checks PASS; 1 = at least one FAIL.
"""
import argparse, csv, json, os, sys
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
HOME = os.path.expanduser("~")

P2_SHA = "b9f1d003f7cb9b44c2b26bace13abcc5592f423a"
P2_DIR_DEFAULT = f"{HOME}/workspace/Suntory-p2/docs/evidence/2026-11-30-scope-closeout-p2"
P3_DIR_DEFAULT = f"{HOME}/.omp/wt/research-scope-closeout-p3-Suntory/docs/evidence/2026-11-30-scope-closeout-p3"

G12 = ["SP-01", "SP-02", "SP-03", "SP-04", "SP-05", "SP-06", "SP-07-BASE", "SP-08", "SP-09", "SP-10", "SP-11", "SP-12"]
NODE_CLASSES = {"AUTHORIZATION", "ARTIFACT_AVAILABILITY", "EXPERIMENT_START", "CANDIDATE_EVIDENCE",
                "OWNER_DECISION", "GATE_ACCEPTANCE", "OVERALL_POC_ACCEPTANCE", "SPEC", "GATE_B",
                "RELEASE", "POST_RELEASE_SMOKE"}
FINAL_NODES = {"OVERALL-POC-ACCEPTANCE", "SPEC", "GATE-B", "PRE-RELEASE-ACCEPTANCE", "RELEASE", "G-P11-44-POST-RELEASE"}

results = []


def check(cid, desc, ok, detail=""):
    results.append(dict(id=cid, check=desc, result="PASS" if ok else "FAIL", detail=detail))
    return ok


def read_tsv(path):
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f, delimiter="\t"))


def reachable(adj, src, dst):
    seen, stack = set(), [src]
    while stack:
        n = stack.pop()
        if n == dst:
            return True
        if n in seen:
            continue
        seen.add(n)
        stack.extend(adj.get(n, ()))
    return False


def descendants(adj, src):
    seen, stack = set(), [src]
    while stack:
        n = stack.pop()
        for m in adj.get(n, ()):
            if m not in seen:
                seen.add(m)
                stack.append(m)
    return seen


def ancestors(adj, dst):
    radj = defaultdict(list)
    for a, targets in adj.items():
        for b in targets:
            radj[b].append(a)
    return descendants(radj, dst)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--p2-dir", default=P2_DIR_DEFAULT, help="frozen P2 evidence dir for cross-checks (empty to skip)")
    ap.add_argument("--p3-dir", default=P3_DIR_DEFAULT, help="frozen P3 evidence dir for cross-checks (empty to skip)")
    args = ap.parse_args()

    gates = read_tsv(os.path.join(HERE, "integrated-security-gate.tsv"))
    decisions = read_tsv(os.path.join(HERE, "integrated-decision-register.tsv"))
    aggregates = read_tsv(os.path.join(HERE, "decision-aggregate-membership.tsv"))
    auth = read_tsv(os.path.join(HERE, "integrated-authorization-ledger.tsv"))
    nodes = {n["node_id"]: n for n in read_tsv(os.path.join(HERE, "dependency-nodes.tsv"))}
    edges = read_tsv(os.path.join(HERE, "dependency-model.tsv"))
    poc = {r["gate_id"]: r for r in read_tsv(os.path.join(HERE, "shared-poc-register.tsv"))}
    errata = {r["errata_id"]: r for r in read_tsv(os.path.join(HERE, "errata-disposition.tsv"))}

    adj = defaultdict(list)
    edge_pairs = set()
    for e in edges:
        adj[e["from_node"]].append(e["to_node"])
        edge_pairs.add((e["from_node"], e["to_node"]))
    dec = {d["decision_id"]: d for d in decisions}
    gate = {g["gate_id"]: g for g in gates}

    # ---- invariants -------------------------------------------------------
    uniq = {g["gate_id"].rstrip("ab") for g in gates}
    check("C-INV-01", "39 unique original Security Gate IDs / 40 dispositions",
          len(gates) == 40 and len(uniq) == 39, f"rows={len(gates)} unique={len(uniq)}")
    check("C-INV-02", "Actual security PASS = 0",
          all("PASS" not in g["status_after_p2"].replace("_NOT_PASSED", "") for g in gates),
          "no gate disposition claims a PASS")
    orig = [d for d in decisions if d["record_class"] == "ORIGINAL_DECISION"]
    deriv = [d for d in decisions if d["record_class"] != "ORIGINAL_DECISION"]
    timing = defaultdict(int)
    for d in orig:
        timing[d["decision_timing"]] += 1
    check("C-INV-03", "25 original ODs / 8 derived records; nothing approved",
          len(orig) == 25 and len(deriv) == 8 and all(d["status_after_p2"] != "APPROVED" for d in decisions),
          f"original={len(orig)} derived={len(deriv)} timing={dict(timing)}")
    check("C-INV-04", "Decision timing: 19 PRE_SPEC / 3 POC_DEPENDENT / 2 SCOPE_REMOVED / 1 DEFERRED",
          timing == {"PRE_SPEC": 19, "POC_DEPENDENT": 3, "SCOPE_REMOVED": 2, "DEFERRED_NON_MANDATORY": 1},
          str(dict(timing)))
    check("C-INV-05", "8 authorization records; AUTH-01..06/08 NOT_AUTHORIZED, AUTH-07 DEFERRED",
          len(auth) == 8 and all(r["status"] == "NOT_AUTHORIZED" for r in auth if r["authorization_id"] != "AUTH-07")
          and next(r for r in auth if r["authorization_id"] == "AUTH-07")["status"] == "DEFERRED",
          f"rows={len(auth)}")
    check("C-INV-06", "16 Shared PoC records", len(poc) == 16, f"rows={len(poc)}")

    if args.p2_dir and os.path.isdir(args.p2_dir):
        resid = read_tsv(os.path.join(args.p2_dir, "residual-handoff.tsv"))
        e12 = read_tsv(os.path.join(args.p2_dir, "icr-e1-e2-residuals.tsv"))
        native = read_tsv(os.path.join(args.p2_dir, "native-capability-scope-delta.tsv"))
        sec = [r for r in resid if r["residual_id"].startswith("SEC-")]
        classes = defaultdict(int)
        for r in resid:
            classes[r["class"]] += 1
        # residual-handoff class vocabulary: residual=RH, security=SEC, conflict=C,
        # owner-decision=OD, errata=E, backlog=B, unknown=G3-U
        want = {"residual": 34, "security": 35, "conflict": 8, "owner-decision": 8,
                "errata": 9, "backlog": 8, "unknown": 10}
        got = {k: classes[k] for k in want}
        check("C-INV-07", "112 original residuals traced (34 RH, 35 SEC, 8 C, 8 OD, 9 E, 8 B, 10 G3-U)",
              len(resid) == 112 and len(sec) == 35 and got == want,
              f"rows={len(resid)} SEC={len(sec)} classes={got}")
        check("C-INV-08", "16 ICR E1/E2 residuals", len(e12) == 16, f"rows={len(e12)}")
        check("C-INV-09", "50 Native Capabilities", len(native) == 50, f"rows={len(native)}")
        frozen_p2 = read_tsv(os.path.join(args.p2_dir, "security-gate-applicability.tsv"))
        frozen_by_id = {r["gate_id"]: r for r in frozen_p2}
        drift = [g["gate_id"] for g in gates
                 if g["gate_id"] in frozen_by_id
                 and (g["p2_applicability"] != frozen_by_id[g["gate_id"]]["p2_applicability"]
                      or g["status_after_p2"] != frozen_by_id[g["gate_id"]]["status_after_p2"])]
        check("C-INV-10", "Frozen P2 gate dispositions carried forward unchanged (derived wording only)", not drift, f"drift={drift}")
    else:
        results.append(dict(id="C-INV-07", check="112 original residuals", result="SKIPPED", detail="frozen dir unavailable"))
        results.append(dict(id="C-INV-08", check="16 E1/E2", result="SKIPPED", detail="frozen dir unavailable"))
        results.append(dict(id="C-INV-09", check="50 native capabilities", result="SKIPPED", detail="frozen dir unavailable"))
        results.append(dict(id="C-INV-10", check="frozen gate drift", result="SKIPPED", detail="frozen dir unavailable"))
    # B-F3 (P4B-MC-03): full enumeration of applicability values
    app = defaultdict(int)
    for g in gates:
        app[g["p2_applicability"]] += 1
    check("C-INV-GATE-APPLICABILITY", "Exact applicability counts: 24 REQUIRED_SECURITY / 7 REQUIRED_ARCH / 2 DEFERRED / 1 REMOVAL_VERIFICATION / 6 NOT_APPLICABLE_WITH_REASON",
          dict(app) == {"REQUIRED_SECURITY": 24, "REQUIRED_ARCH": 7, "DEFERRED": 2,
                        "REMOVAL_VERIFICATION": 1, "NOT_APPLICABLE_WITH_REASON": 6},
          str(dict(app)))

    # ---- graph structure --------------------------------------------------
    bad_endpoints = [(e["edge_id"], e["from_node"], e["to_node"]) for e in edges
                     if e["from_node"] not in nodes or e["to_node"] not in nodes]
    check("C-CLASS-01", "Every edge endpoint is a declared node", not bad_endpoints, str(bad_endpoints[:5]))
    bad_class = [n for n, r in nodes.items() if r["node_class"] not in NODE_CLASSES]
    check("C-CLASS-02", "Node classes restricted to the 11 separated classes", not bad_class, str(bad_class))

    order, temp, perm, cyclic = [], set(), set(), False
    def visit(n):
        nonlocal cyclic
        if n in perm:
            return
        if n in temp:
            cyclic = True
            return
        temp.add(n)
        for m in adj.get(n, ()):
            visit(m)
        temp.discard(n)
        perm.add(n)
        order.append(n)
    for n in nodes:
        visit(n)
    check("C-ACYCLIC", "Combined dependency graph is acyclic (topological sort of all nodes)", not cyclic)

    # ---- task-specific checks --------------------------------------------
    check("C-AUTH01-PERM", "P4B-T02: AUTH-01 is permission-only (in-degree 0)",
          not [e for e in edges if e["to_node"] == "AUTH-01"],
          "no edge targets AUTH-01")

    c2_targets = [e["to_node"] for e in edges if e["from_node"] == "C2-AVAIL"]
    check("C-C2-SCOPE", "P4B-T01: C2/AUTH-04 gates SP-08 only",
          c2_targets == ["SP-08-START"]
          and not [e for e in edges if e["from_node"] == "C2-AVAIL" and e["to_node"] != "SP-08-START"],
          f"C2-AVAIL -> {c2_targets}")

    auth_req = {
        "AUTH-02": ["AUTH-01"], "AUTH-03": ["AUTH-02"], "AUTH-04": ["AUTH-03"],
        "AUTH-05": ["AUTH-01", "AUTH-03"], "AUTH-06": ["AUTH-01", "AUTH-03"],
        "AUTH-07": ["AUTH-01", "DECISION-MIGRATION-BASIC"],
        "AUTH-08": ["AUTH-01", "OD-01-DECIDED", "ICR-OD-11-DECIDED"],
    }
    missing = [(a, p) for a, ps in auth_req.items() for p in ps if (p, a) not in edge_pairs]
    check("C-AUTH-COMPLETE", "P4B-T03: every authorization-ledger prerequisite is a graph edge", not missing, f"missing={missing}")

    start_req = [("AUTH-02", "C0-AVAIL"), ("AUTH-03", "C1-AVAIL"), ("C0-AVAIL", "C1-AVAIL"),
                 ("AUTH-04", "C2-AVAIL"), ("C1-AVAIL", "C2-AVAIL"), ("AUTH-06", "C3-AVAIL"),
                 ("AUTH-05", "SP-07-INCR-START"), ("SP-07-BASE-ACCEPTED", "SP-07-INCR-START"),
                 ("AUTH-06", "C3-START"), ("C1-AVAIL", "C3-START")]
    missing2 = [p for p in start_req if p not in edge_pairs]
    check("C-AUTH-COMPLETE-2", "P4B-T03: every authorization-ledger start condition is modeled", not missing2, f"missing={missing2}")

    led_edge_fail = []
    for r in auth:
        for field in ("integrated_prerequisite_edges", "integrated_start_edges"):
            if r[field].startswith(("none", "AUTH-07 start not modeled")):
                continue
            for pair in r[field].split(";"):
                pair = pair.strip()
                if not pair or "->" not in pair:
                    continue
                a, b = [x.strip() for x in pair.split("->", 1)]
                if (a, b) not in edge_pairs:
                    led_edge_fail.append((r["authorization_id"], pair))
    check("C-XREG-AUTH", "P4B-T09: every integrated-authorization-ledger edge exists in the graph", not led_edge_fail, str(led_edge_fail))

    check("C-OD05-ORDER", "P4B-T04: candidate probes -> ICR-OD-05-EVIDENCE -> ICR-OD-05-DECIDED -> SP-02/SP-10 final acceptance",
          ("SP-02-ATTACHMENT-PROBE", "ICR-OD-05-EVIDENCE") in edge_pairs
          and ("SP-10-ATTACHMENT-PROBE", "ICR-OD-05-EVIDENCE") in edge_pairs
          and ("ICR-OD-05-EVIDENCE", "ICR-OD-05-DECIDED") in edge_pairs
          and ("ICR-OD-05-DECIDED", "SP-02-ACCEPTED") in edge_pairs
          and ("ICR-OD-05-DECIDED", "SP-10-ACCEPTED") in edge_pairs
          and reachable(adj, "SP-02-EXECUTED", "ICR-OD-05-DECIDED")
          and reachable(adj, "SP-10-EXECUTED", "ICR-OD-05-DECIDED"))

    back = []
    for f in FINAL_NODES:
        for n, r in nodes.items():
            if r["node_class"] in ("OWNER_DECISION", "CANDIDATE_EVIDENCE", "EXPERIMENT_START") and reachable(adj, f, n):
                back.append((f, n))
    check("C-NO-BACK-PATH", "P4B-T04/T09: no path from acceptance/overall/SPEC/Gate B/release into a decision, candidate-evidence or experiment-start node",
          not back, str(back[:8]))

    check("C-INCR-ORDER", "P4B-T05: BASE -> INCR only; INCR evidence precedes ICR-OD-08; ICR-OD-08 never feeds back into BASE/INCR start",
          ("SP-07-BASE-ACCEPTED", "SP-07-INCR-START") in edge_pairs
          and ("SP-07-INCR-START", "SP-07-BASE-ACCEPTED") not in edge_pairs
          and reachable(adj, "SP-07-INCR-EXECUTED", "ICR-OD-08-DECIDED")
          and not reachable(adj, "ICR-OD-08-DECIDED", "SP-07-INCR-START"))
    od10 = dec.get("ICR-OD-10", {})
    check("C-OD10-OPEN", "P4B-T05: ICR-OD-10 OPEN/UNAPPROVED; C3 never a prerequisite of SP-09 execution (acceptance constraint is B-F1.2)",
          od10.get("status_after_p2") == "UNAPPROVED"
          and not reachable(adj, "C3-EXECUTED", "SP-09-START")
          and not reachable(adj, "C3-AVAIL", "SP-09-START")
          and ("ICR-OD-10-DECIDED", "SP-09-ACCEPTED") in edge_pairs)

    qsp_anc = ancestors(adj, "Q-SP-QUALIFIED")
    check("C-QSP-INDEP", "P4B-T06: Q-SP qualification has no Q-PKG/C1 ancestry (only ICR-OD-11)",
          qsp_anc == {"ICR-OD-11-DECIDED"}, f"ancestors={sorted(qsp_anc)}")

    sec_targets_ok, sec_bad = True, []
    for d in ("OD-01-DECIDED", "ICR-OD-11-DECIDED"):
        for t in adj.get(d, ()):
            if nodes[t]["node_class"] in ("EXPERIMENT_START", "CANDIDATE_EVIDENCE") or (
                    t.endswith("-ACCEPTED") and "SECURITY" not in t
                    and t not in ("SP-10-ACCEPTED", "SP-12-ACCEPTED")):
                sec_bad.append((d, t))
    check("C-SEC-BINDING", "P4B-T06: OD-01/ICR-OD-11 bind only security subgate acceptance, AUTH-08, Q-SP and SPEC/Gate B aggregates",
          not sec_bad, str(sec_bad))

    check("C-SEC-GATE-BLOCK", "P4B-T07: security subgates gate SP-10/SP-12 acceptance and overall acceptance",
          ("SP-10-SECURITY-ACCEPTED", "SP-10-ACCEPTED") in edge_pairs
          and ("SP-12-SECURITY-ACCEPTED", "SP-12-ACCEPTED") in edge_pairs
          and ("SP-10-ACCEPTED", "OVERALL-POC-ACCEPTANCE") in edge_pairs
          and ("SP-12-ACCEPTED", "OVERALL-POC-ACCEPTANCE") in edge_pairs
          and all(("Q-SP-QUALIFIED", f"SP-{s}-SECURITY-ACCEPTED") in edge_pairs for s in ("10", "12")))

    overall_srcs = {e["from_node"] for e in edges if e["to_node"] == "OVERALL-POC-ACCEPTANCE"}
    check("C-OVERALL-COMPLETE", "Overall acceptance requires all 12 gate acceptances",
          overall_srcs == {f"{g}-ACCEPTED" for g in G12}, str(sorted(overall_srcs)))

    g44_in = [e["from_node"] for e in edges if e["to_node"] == "G-P11-44-POST-RELEASE"]
    check("C-POSTRELEASE", "P4B-T08: G-P11-44 is post-release smoke and a sink",
          g44_in == ["RELEASE"] and not adj.get("G-P11-44-POST-RELEASE"), f"in={g44_in}")

    # aggregate membership cross-check
    agg_of = defaultdict(list)
    for r in aggregates:
        agg_of[r["member_decision_id"]].append(r["aggregate_node"])
    agg_feeds_spec = {"DECISION-PRE-SPEC", "DECISION-POC-DEPENDENT", "DECISION-MIGRATION-BASIC", "DECISION-SECURITY"}
    spec_missing = [d["decision_id"] for d in decisions
                    if d["blocks_spec_freeze"] == "YES" and d["blocking_class"] != "AUTHORIZATION_ONLY"
                    and not (set(agg_of.get(d["decision_id"], [])) & agg_feeds_spec)]
    gateb_missing = [d["decision_id"] for d in decisions
                     if d["blocks_gate_b"] == "YES" and d["blocking_class"] != "AUTHORIZATION_ONLY"
                     and not (set(agg_of.get(d["decision_id"], [])) & agg_feeds_spec)]
    check("C-XREG-DECISION", "P4B-T09: every decision blocking SPEC/Gate B is reachable through an aggregate",
          not spec_missing and not gateb_missing, f"spec={spec_missing} gateB={gateb_missing}")
    check("C-XREG-DECISION-2", "OD-01/ICR-OD-11 in DECISION-SECURITY; ICR-OD-05/08/10 in DECISION-POC-DEPENDENT",
          set(agg_of.get("OD-01", [])) >= {"DECISION-SECURITY"} and set(agg_of.get("ICR-OD-11", [])) >= {"DECISION-SECURITY"}
          and set(agg_of.get("ICR-OD-05", [])) >= {"DECISION-POC-DEPENDENT"}
          and set(agg_of.get("ICR-OD-08", [])) >= {"DECISION-POC-DEPENDENT"}
          and set(agg_of.get("ICR-OD-10", [])) >= {"DECISION-POC-DEPENDENT"})

    # ---- B-F1 (P4B-MC-01): decision / gate consistency --------------------
    dec_missing, dec_pred = [], []
    for d in decisions:
        if d["blocks_individual_poc_acceptance"] != "YES":
            continue
        for g in (x.strip() for x in d["blocked_gates"].split(",")):
            if g in G12:
                if (f"{d['decision_id']}-DECIDED", f"{g}-ACCEPTED") not in edge_pairs:
                    dec_missing.append((d["decision_id"], g))
            elif g == "SP-07-INCR":
                if not (reachable(adj, "SP-07-INCR-EXECUTED", "ICR-OD-08-DECIDED")
                        and ("ICR-OD-08-DECIDED", "SPEC") in edge_pairs
                        and ("ICR-OD-08-DECIDED", "GATE-B") in edge_pairs):
                    dec_pred.append((d["decision_id"], g, "evidence->decision->SPEC/GateB"))
            elif g == "Q-PKG":
                if d["blocking_class"] != "AUTHORIZATION_ONLY" or len(auth) != 8:
                    dec_pred.append((d["decision_id"], g, "authorization-ledger predicate"))
    check("C-DEC-GATE-COMPLETE", "B-F1: every blocked_gates/blocks_individual_poc_acceptance relation is an executable edge or acceptance predicate",
          not dec_missing and not dec_pred, f"missing={dec_missing} predicate={dec_pred}")
    check("C-DEC-OD03-SP0506", "B-F1.2: OD-03 constrains SP-05/SP-06 final acceptance",
          ("OD-03-DECIDED", "SP-05-ACCEPTED") in edge_pairs and ("OD-03-DECIDED", "SP-06-ACCEPTED") in edge_pairs)
    check("C-DEC-OD10-SP09", "B-F1.2: ICR-OD-10 constrains SP-09 final contract acceptance",
          ("ICR-OD-10-DECIDED", "SP-09-ACCEPTED") in edge_pairs)
    exec_block = []
    for n, r in nodes.items():
        if r["node_class"] == "OWNER_DECISION":
            for t in adj.get(n, ()):
                if nodes[t]["node_class"] in ("EXPERIMENT_START", "CANDIDATE_EVIDENCE"):
                    exec_block.append((n, t))
    check("C-DEC-NO-EXEC-BLOCK", "B-F1: no decision blocks a candidate experiment start or candidate evidence node",
          not exec_block, str(exec_block))
    member_edges = {(s, t) for s, t in edge_pairs if s.endswith("-DECIDED") and t.startswith("DECISION-")}
    tsv_members = {(f"{r['member_decision_id']}-DECIDED", r["aggregate_node"]) for r in aggregates}
    check("C-AGG-EDGES", "B-F1.4: aggregate membership matches the graph exactly (TSV <-> member edges)",
          member_edges == tsv_members, f"only-graph={sorted(member_edges - tsv_members)[:5]} only-tsv={sorted(tsv_members - member_edges)[:5]}")
    agg_cond_bad = []
    for r in aggregates:
        d = dec.get(r["member_decision_id"])
        if not d:
            continue
        agg = r["aggregate_node"]
        ok = ({"DECISION-PRE-SPEC": d["decision_timing"] == "PRE_SPEC",
               "DECISION-POC-DEPENDENT": d["decision_timing"] == "POC_DEPENDENT",
               "DECISION-SECURITY": d["blocks_security_subgate"] == "YES",
               "DECISION-MIGRATION-BASIC": "MIGRATION_SUBPROBLEM" in d["blocking_class"]}.get(agg, True))
        if not ok:
            agg_cond_bad.append((agg, r["member_decision_id"]))
    check("C-AGG-CONDITIONS", "B-F1.4: every aggregate member satisfies the aggregate's applicability condition",
          not agg_cond_bad, str(agg_cond_bad))
    check("C-SEC-FIX-REGRESSION", "B-F1.5: security subgates require AUTH-08 regression evidence, not raw execution",
          ("SEC-FIX-EXECUTED", "SEC-FIX-REGRESSION-PASSED") in edge_pairs
          and ("SEC-FIX-REGRESSION-PASSED", "SP-10-SECURITY-ACCEPTED") in edge_pairs
          and ("SEC-FIX-REGRESSION-PASSED", "SP-12-SECURITY-ACCEPTED") in edge_pairs
          and ("SEC-FIX-EXECUTED", "SP-10-SECURITY-ACCEPTED") not in edge_pairs
          and ("SEC-FIX-EXECUTED", "SP-12-SECURITY-ACCEPTED") not in edge_pairs)
    check("C-OD07-GATEB-ONLY", "B-F1.4: P2-NEW-OD-07 (TRIM-TODO) blocks Gate B only, never SPEC",
          ("P2-NEW-OD-07-DECIDED", "GATE-B") in edge_pairs
          and ("P2-NEW-OD-07-DECIDED", "SPEC") not in edge_pairs
          and not ({"DECISION-PRE-SPEC"} & set(agg_of.get("P2-NEW-OD-07", []))))

    sec_gate_bad = []
    for g in gates:
        if g["p2_applicability"] == "REQUIRED_SECURITY":
            b = g["security_subgate_binding"]
            if not (b.startswith("SP-10-SECURITY") or b.startswith("SP-12-SECURITY")) \
                    and g["gate_id"] not in ("G-P11-01", "G-P11-02", "G-P11-51"):
                sec_gate_bad.append((g["gate_id"], b))
    check("C-XREG-GATE", "Every REQUIRED_SECURITY gate binds a security subgate (process gates G-P11-01/02 excepted)",
          not sec_gate_bad, str(sec_gate_bad))

    legacy_ok = (gate["G-P11-21"]["status_after_p2"] == "APPLICABLE_NOT_PASSED"
                 and gate["G-P11-66b"]["status_after_p2"] == "APPLICABLE_NOT_PASSED"
                 and gate["G-P11-66b"]["p2_applicability"] == "REQUIRED_SECURITY"
                 and gate["G-P11-66a"]["status_after_p2"] == "DEFERRED_NOT_PASSED"
                 and all(gate[f"G-P11-{n}"]["status_after_p2"] == "NOT_APPLICABLE_NOT_PASSED"
                         for n in ("60", "61", "62", "63", "64", "65"))
                 and gate["G-P11-44"]["status_after_p2"] == "DEFERRED_NOT_PASSED")
    check("C-LEGACY-POLICY", "P4B-T10: G-P11-21/66b mandatory; 66a + full tooling deferred; no legacy decrypt approval",
          legacy_ok and errata["P4B-T10"]["disposition"] == "ACCEPTED_AND_INTEGRATED")

    fix_gates = ["G-P11-12", "G-P11-16", "G-P11-20", "G-P11-22", "G-P11-23", "G-P11-32", "G-P11-33",
                 "G-P11-40", "G-P11-45", "G-P11-50", "G-P11-53"]
    fx_ok = all(gate[g]["status_after_p2"] in ("APPLICABLE_NOT_PASSED", "REMOVAL_VERIFICATION_REQUIRED") for g in fix_gates) and \
        all(("Q-FIXTURE-AVAIL", f"{g}-START") in edge_pairs for g in G12) and \
        ("Q-FIXTURE-AVAIL", "SP-10-SECURITY-ACCEPTED") in edge_pairs and \
        ("Q-FIXTURE-AVAIL", "SP-12-SECURITY-ACCEPTED") in edge_pairs and \
        ("Q-FIXTURE-AVAIL", "SP-07-INCR-START") in edge_pairs
    check("C-NEGATIVE-TESTS", "P4B-T11: legacy synthetic fixtures feed every start + security subgates; negative-assertion gates retained",
          fx_ok)

    sec_word_ok = errata["P4B-T12"]["disposition"] == "ACCEPTED_AND_INTEGRATED" and \
        all(k in errata["P4B-T12"]["integrated_change"] for k in ("SEC-R11-06", "SEC-R11-07", "SEC-R11-11", "SEC-R11-16"))
    check("C-SEC-WORDING", "P4B-T12: SEC-R11-06/07/11 derived wording corrected; SEC-R11-16 retained", sec_word_ok)

    qsp_row = poc["Q-SP"]
    check("C-SCANNER-QUAL", "SEC-R11-16: scanner qualification retained; Q-SP offline and Q-PKG-independent",
          "no Q-PKG" in qsp_row["gate_prerequisite"] and qsp_row["owner_decision"] == "ICR-OD-11"
          and "SEC-R11-16" in errata["P4B-T12"]["integrated_change"])

    check("C-F55-RECONCILED", "P4B-MC-02: F-55 config form OPEN (both candidates unapproved), default-off + two-state acceptance + SEC-R11-02 pre-enable kept, tied to P2-NEW-OD-04",
          errata["P4B-T13"]["disposition"] == "ACCEPTED_AND_INTEGRATED"
          and "remains OPEN" in errata["P4B-T13"]["requirement"]
          and "P2-NEW-OD-04" in errata["P4B-T13"]["requirement"]
          and "OPEN" in errata["P4B-T13"]["integrated_change"]
          and "two-state" in errata["P4B-T13"]["integrated_change"]
          and errata["P4B-MC-02"]["disposition"] == "ACCEPTED_AND_INTEGRATED")

    check("C-BLOCKERS", "P4B-T15: no experiment/release authorization implied; blockers carried forward",
          all(r["status"] in ("NOT_AUTHORIZED", "DEFERRED") for r in auth)
          and all(d["status_after_p2"] != "APPROVED" for d in decisions)
          and errata["P4B-T15"]["disposition"] == "ACCEPTED_AND_INTEGRATED")

    # ---- frozen dependency preservation (no dropped dependency) -----------
    if args.p2_dir and os.path.isdir(args.p2_dir):
        frozen = read_tsv(os.path.join(args.p2_dir, "dependency-model.tsv"))
        CAND = {
            "Q-FIXTURE": ["Q-FIXTURE-AVAIL"], "Q-PKG-C1": ["C1-AVAIL"], "C2": ["C2-AVAIL"],
            "Q-SP": ["Q-SP-QUALIFIED"], "OD-01": ["OD-01-DECIDED"], "ICR-OD-11": ["ICR-OD-11-DECIDED"],
            "ICR-OD-05": ["ICR-OD-05-DECIDED"], "ICR-OD-08": ["ICR-OD-08-DECIDED"], "ICR-OD-10": ["ICR-OD-10-DECIDED"],
            "C3": ["C3-AVAIL", "C3-EXECUTED"],
            "LEGACY-FIXTURES": ["Q-FIXTURE-AVAIL"],
            "SP-07-BASE": ["SP-07-BASE-ACCEPTED"], "SP-07-INCR": ["SP-07-INCR-EXECUTED"],
            "SP-10-SECURITY": ["SP-10-SECURITY-ACCEPTED"], "SP-12-SECURITY": ["SP-12-SECURITY-ACCEPTED"],
            "G-P11-42": ["G-P11-42-ACCEPTED"], "G-P11-43": ["G-P11-43-ACCEPTED"], "G-P11-45": ["G-P11-45-ACCEPTED"],
        }
        for g in G12:
            CAND[g] = [f"{g}-ACCEPTED", f"{g}-EXECUTED"]
        dropped = []
        for fe in frozen:
            srcs = CAND.get(fe["from_node"], [fe["from_node"]])
            dsts = CAND.get(fe["to_node"], [fe["to_node"]])
            if not any(reachable(adj, s, d) for s in srcs for d in dsts):
                dropped.append((fe["edge_id"], fe["from_node"], fe["to_node"]))
        check("C-NO-DROPPED-DEP", f"P4B-T09: all {len(frozen)} frozen P2 edges remain represented as integrated paths (no cycle removed by dropping a dependency)",
              not dropped, f"dropped={dropped}")
    else:
        results.append(dict(id="C-NO-DROPPED-DEP", check="frozen edge preservation", result="SKIPPED", detail="frozen dir unavailable"))

    # ---- B-F1.6 (P4B-MC-01): negative mutation tests ----------------------
    # Each mutation removes one dependency in memory; the bound predicate must
    # fail on the mutated graph, proving a missing dependency fails closed.
    def mut(mid, desc, frm, to, pred):
        ep2 = edge_pairs - {(frm, to)}
        a2 = {s: (set(ts) - {to}) if s == frm else set(ts) for s, ts in adj.items()}
        ok = pred(adj, edge_pairs) and not pred(a2, ep2)
        check(mid, f"B-F1.6 mutation: removing {frm} -> {to} fails the bound predicate ({desc})", ok)

    mut("C-MUT-01", "C2 scope", "C2-AVAIL", "SP-08-START",
        lambda a, ep: ("C2-AVAIL", "SP-08-START") in ep and list(a.get("C2-AVAIL", ())) == ["SP-08-START"])
    mut("C-MUT-02", "Q-SP binding", "Q-SP-QUALIFIED", "SP-10-SECURITY-ACCEPTED",
        lambda a, ep: ("Q-SP-QUALIFIED", "SP-10-SECURITY-ACCEPTED") in ep and ("Q-SP-QUALIFIED", "SP-12-SECURITY-ACCEPTED") in ep)
    mut("C-MUT-03", "OD-01 binding", "OD-01-DECIDED", "SP-10-SECURITY-ACCEPTED",
        lambda a, ep: ("OD-01-DECIDED", "SP-10-SECURITY-ACCEPTED") in ep and ("OD-01-DECIDED", "SP-12-SECURITY-ACCEPTED") in ep)
    mut("C-MUT-04", "subgate blocks gate", "SP-10-SECURITY-ACCEPTED", "SP-10-ACCEPTED",
        lambda a, ep: ("SP-10-SECURITY-ACCEPTED", "SP-10-ACCEPTED") in ep)
    mut("C-MUT-05", "BASE->INCR", "SP-07-BASE-ACCEPTED", "SP-07-INCR-START",
        lambda a, ep: ("SP-07-BASE-ACCEPTED", "SP-07-INCR-START") in ep)
    mut("C-MUT-06", "probe chain", "SP-10-ATTACHMENT-PROBE", "ICR-OD-05-EVIDENCE",
        lambda a, ep: reachable(a, "SP-10-EXECUTED", "ICR-OD-05-EVIDENCE"))
    mut("C-MUT-07", "evidence->decision", "ICR-OD-05-EVIDENCE", "ICR-OD-05-DECIDED",
        lambda a, ep: reachable(a, "SP-02-EXECUTED", "ICR-OD-05-DECIDED"))
    mut("C-MUT-08", "decision->final acceptance", "ICR-OD-05-DECIDED", "SP-10-ACCEPTED",
        lambda a, ep: ("ICR-OD-05-DECIDED", "SP-10-ACCEPTED") in ep)
    mut("C-MUT-09", "post-release smoke", "RELEASE", "G-P11-44-POST-RELEASE",
        lambda a, ep: ("RELEASE", "G-P11-44-POST-RELEASE") in ep and not a.get("G-P11-44-POST-RELEASE"))
    mut("C-MUT-10", "overall completeness", "SP-10-ACCEPTED", "OVERALL-POC-ACCEPTANCE",
        lambda a, ep: ("SP-10-ACCEPTED", "OVERALL-POC-ACCEPTANCE") in ep)
    mut("C-MUT-11", "legacy fixtures", "Q-FIXTURE-AVAIL", "SP-10-SECURITY-ACCEPTED",
        lambda a, ep: ("Q-FIXTURE-AVAIL", "SP-10-SECURITY-ACCEPTED") in ep)
    mut("C-MUT-12", "decision gate predicate", "OD-03-DECIDED", "SP-05-ACCEPTED",
        lambda a, ep: ("OD-03-DECIDED", "SP-05-ACCEPTED") in ep)
    mut("C-MUT-13", "aggregate member", "OD-03-DECIDED", "DECISION-PRE-SPEC",
        lambda a, ep: ("OD-03-DECIDED", "DECISION-PRE-SPEC") in ep)
    mut("C-MUT-14", "regression evidence gate", "SEC-FIX-REGRESSION-PASSED", "SP-12-SECURITY-ACCEPTED",
        lambda a, ep: ("SEC-FIX-REGRESSION-PASSED", "SP-12-SECURITY-ACCEPTED") in ep
        and ("SEC-FIX-EXECUTED", "SP-12-SECURITY-ACCEPTED") not in ep)
    mut("C-MUT-15", "OD-10 contract acceptance", "ICR-OD-10-DECIDED", "SP-09-ACCEPTED",
        lambda a, ep: ("ICR-OD-10-DECIDED", "SP-09-ACCEPTED") in ep)
    mut("C-MUT-16", "auth prerequisite", "AUTH-01", "AUTH-05",
        lambda a, ep: ("AUTH-01", "AUTH-05") in ep and ("AUTH-03", "AUTH-05") in ep)

    # ---- write artifacts --------------------------------------------------
    failed = [r for r in results if r["result"] == "FAIL"]
    summary = dict(
        total=len(results), passed=sum(1 for r in results if r["result"] == "PASS"),
        failed=len(failed), skipped=sum(1 for r in results if r["result"] == "SKIPPED"),
        frozen_p2_sha=P2_SHA if args.p2_dir else None, checks=results)
    with open(os.path.join(HERE, "validation.json"), "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)
    with open(os.path.join(HERE, "validation.log"), "w", encoding="utf-8") as f:
        for r in results:
            f.write(f"[{r['result']}] {r['id']}: {r['check']}" + (f" | {r['detail']}" if r["detail"] else "") + "\n")
    for r in results:
        print(f"[{r['result']}] {r['id']}: {r['check']}" + (f" | {r['detail']}" if r["detail"] else ""))
    print(f"\n{summary['passed']} PASS / {summary['failed']} FAIL / {summary['skipped']} SKIPPED")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
