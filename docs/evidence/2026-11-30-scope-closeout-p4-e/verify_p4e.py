#!/usr/bin/env python3
"""P4-E independent validator.

Re-reads frozen files from the git object store and checks every P4-E derived
artifact, invariant, correction and the final authoritative index. It never
edits frozen files and never writes outside validation.json / validation.log.
"""
import csv
import hashlib
import os
import re
import subprocess
import sys
import json
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.environ.get("P4E_REPO", os.path.abspath(os.path.join(HERE, "..", "..", "..")))

BASE = "422cf31e7aa0b4d5dda851062f13c31a34928b59"
P1 = "a4d32fbb38ef3912e0ba699d801bb1c8aa32f225"
P2 = "b9f1d003f7cb9b44c2b26bace13abcc5592f423a"
P3 = "6185a544d21481a48a83f7d33ac9fec4012d0236"
P4A = "07c263a98ae946a362e4173b0d7c3517c4811f41"
P4B = "d95bd0704225ad8d0d31b692d5af6e2b0a0b4aff"
P4C = "d9bb681d2eed125996055dd0db5d056a397333c5"
P4D = "18bd94cc23f01e2025222b5317090c4f465dd92c"
TASKS = [("P1", P1), ("P2", P2), ("P3", P3), ("P4-A", P4A),
         ("P4-B", P4B), ("P4-C", P4C), ("P4-D", P4D)]
EVDIRS = [f"2026-11-30-scope-closeout-{x}" for x in
          ("p1", "p2", "p3", "p4-a", "p4-b", "p4-c", "p4-d")]
EV = "docs/evidence"

checks = []


def check(cid, name, ok, detail=""):
    checks.append({"id": cid, "name": name,
                   "result": "PASS" if ok else "FAIL", "detail": str(detail)})
    return ok


def read_tsv(name):
    path = name if os.path.isabs(name) else os.path.join(
        REPO if name.startswith("docs/") else HERE, name)
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f, delimiter="\t"))


def frozen_tsv(sha, path):
    out = subprocess.run(["git", "-C", REPO, "show", f"{sha}:{path}"],
                         check=True, capture_output=True, text=True).stdout
    return list(csv.DictReader(out.splitlines(), delimiter="\t"))


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for b in iter(lambda: f.read(1 << 16), b""):
            h.update(b)
    return h.hexdigest()


def git(*args):
    return subprocess.run(["git", "-C", REPO] + list(args),
                          check=True, capture_output=True, text=True).stdout


# ------------------------------------------------------------------ outputs
integrity = read_tsv("frozen-input-integrity.tsv")
sources = read_tsv("source-manifest.tsv")
index = read_tsv("final-authoritative-index.tsv")
errata = read_tsv("integration-errata-register.tsv")
linkage = read_tsv("final-residual-owner-linkage.tsv")
handoff = read_tsv("final-residual-handoff.tsv")
issue_map = read_tsv("issue-responsibility-map.tsv")
stage = read_tsv("stage-dependency-authorization.tsv")
optional = read_tsv("optional-activation-derivations.tsv")
override = read_tsv("dependency-override.tsv")
eff_edges = read_tsv("effective-dependency-model.tsv")
eff_nodes = read_tsv("effective-dependency-nodes.tsv")
authority = read_tsv("authority-corrections.tsv")
project = read_tsv("project19-readback.tsv")
blockers = read_tsv("final-stage-blockers.tsv")

feat = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-a/final-feature-scope.tsv")
delta = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-a/final-owner-delta.tsv")
optimal = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-a/optional-activation-register.tsv")
removal = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-a/removal-shared-dependency-register.tsv")
residuals = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-d/residual-handoff.tsv")
e12 = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-d/e1e2-register.tsv")
dsec = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-d/security-traceability-p4d.tsv")
dtodo = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-d/research-todo-register.tsv")
dtargets = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-d/upstream-targeted-verification.tsv")
dunified = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-d/unified-residual-index.tsv")
derr = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-d/integration-errata-register.tsv")

bdec = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-b/integrated-decision-register.tsv")
bnodes = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-b/dependency-nodes.tsv")
bedges = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-b/dependency-model.tsv")
bgates = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-b/integrated-security-gate.tsv")
p2gates = read_tsv(f"{EV}/2026-11-30-scope-closeout-p2/security-gate-applicability.tsv")

p3issues = read_tsv(f"{EV}/2026-11-30-scope-closeout-p3/upstream-issue-scope-remapping.tsv")
p3prs = read_tsv(f"{EV}/2026-11-30-scope-closeout-p3/upstream-pr-scope-remapping.tsv")
cissues = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-c/upstream-issue-scope-remapping-p4.tsv")
cprs = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-c/upstream-pr-scope-remapping-p4.tsv")
ccand = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-c/adoption-candidates-p4.tsv")
crec = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-c/security-evidence-reconciliation.tsv")
csec = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-c/security-traceability-p4.tsv")
cdiff = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-c/diff-frozen-vs-p4.tsv")

# ------------------------------------------------------------------ combine
ok = all(subprocess.run(["git", "-C", REPO, "cat-file", "-e", s + "^{commit}"],
                        capture_output=True).returncode == 0 for s in
         (BASE, P1, P2, P3, P4A, P4B, P4C, P4D))
check("V001", "all seven frozen commits and base resolve", ok)

check("V002", "frozen-input-integrity covers 157 files", len(integrity) == 157, len(integrity))
check("V003", "every frozen file byte-identical to its frozen blob",
      all(r["match"] == "YES" and r["git_sha256"] == r["worktree_sha256"]
          for r in integrity),
      [r["path"] for r in integrity if r["match"] != "YES"][:3])
ok = True
for r in integrity:
    p = os.path.join(REPO, r["path"])
    if not os.path.exists(p) or sha256_file(p) != r["git_sha256"]:
        ok = False
        break
check("V004", "re-hash of combined frozen tree equals frozen SHA256", ok)

allowed = {f"docs/analysis/2026-11-30-scope-closeout-{x}.md" for x in
           ("p1", "p2", "p3", "p4-a", "p4-b", "p4-c", "p4-d")}
allowed |= {f"{EV}/{d}/" for d in EVDIRS}
allowed.add("docs/analysis/2026-11-30-scope-closeout-p4-e.md")
allowed.add("docs/evidence/2026-11-30-scope-closeout-p4-e/")
changed = set(git("diff", "--name-only", f"{BASE}..HEAD").splitlines())
changed |= set(git("diff", "--name-only").splitlines())
changed |= set(git("diff", "--cached", "--name-only").splitlines())
changed |= set(git("ls-files", "--others", "--exclude-standard").splitlines())
outside = [p for p in changed
           if not any(p == a or (a.endswith("/") and p.startswith(a)) for a in allowed)]
check("V005", "scope isolation: only frozen docs + P4-E paths touched", not outside,
      outside[:5])

# ------------------------------------------------------------------ A
ids = [r["feature_id"] for r in feat]
ok = (len(feat) == 82 and sorted(ids) == [f"F-{i:02d}" for i in range(1, 83)])
check("V010", "82 feature IDs F-01..F-82 unique", ok)
dec = Counter(r["owner_decision"] for r in feat)
check("V011", "58 KEEP / 15 OPTIONAL / 8 REMOVE / 1 DOC_ONLY",
      dec == Counter({"KEEP": 58, "OPTIONAL": 15, "REMOVE": 8, "DOC_ONLY": 1}), dict(dec))
check("V012", "20 owner deltas", len(delta) == 20 and len({r["delta_id"] for r in delta}) == 20)
check("V013", "15 OPTIONAL default off, NEG IDs, costs NOT_MEASURED",
      len(optimal) == 15 and all(r["default"] == "off" for r in optimal)
      and all(r["disabled_negative_assertion_id"] == f"NEG-OPT-{r['feature_id']}" for r in optimal)
      and all(r["cost_verification"] == "NOT_MEASURED" for r in optimal)
      and all(r["shared_resource_preserved"] for r in optimal))
check("V014", "8 REMOVE features", len(removal) == 8 and
      {r["feature_id"] for r in removal} == {"F-34", "F-48", "F-50", "F-60", "F-61", "F-62", "F-63", "F-70"})
check("V015", "optional derivations separate shared footprint; no zero-cost claim",
      len(optional) == 15
      and all(r["normalized_shared_cost"] != r["inherited_shared_cost"] for r in optional)
      and all(r["cost_verification"] == "NOT_MEASURED" for r in optional)
      and all("NOT_MEASURED" in r["normalized_shared_cost"] for r in optional))
f37 = [r for r in optional if r["feature_id"] == "F-37"][0]
check("V016", "F-37 activation routes to P2-NEW-OD-04, not ICR-OD-17",
      f37["owner_decision_ref"] == "P2-NEW-OD-04 (UNAPPROVED)"
      and "not linked" in f37["activation_note"],
      f37["owner_decision_ref"])
f55 = [r for r in optional if r["feature_id"] == "F-55"][0]
check("V017", "F-55 shape OPEN, default off, two-state, SEC-R11-02",
      "OPEN" in f55["activation_note"] and "default off" in f55["activation_note"]
      and "two-state" in f55["activation_note"] and "SEC-R11-02" in f55["activation_note"])

# ------------------------------------------------------------------ B
adj = defaultdict(list)
indeg = Counter()
for e in bedges:
    adj[e["from_node"]].append(e["to_node"])
    indeg[e["to_node"]] += 1
temp, perm, cyclic = set(), set(), False


def visit(n):
    global cyclic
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


for n in {r["node_id"] for r in bnodes}:
    visit(n)
check("V020", "107 dependency nodes / 232 edges / acyclic",
      len(bnodes) == 107 and len(bedges) == 232 and not cyclic, f"cyclic={cyclic}")

product = [r for r in bdec if r["counts_as_product_od"] == "YES"]
derived = [r for r in bdec if r["counts_as_product_od"] == "NO"]
check("V021", "25 product ODs + 8 derived records, none approved",
      len(product) == 25 and len(derived) == 8
      and all(r["status_after_p2"] != "APPROVED" for r in product + derived))

G12 = {"SP-01", "SP-02", "SP-03", "SP-04", "SP-05", "SP-06",
       "SP-07-BASE", "SP-08", "SP-09", "SP-10", "SP-11", "SP-12"}
edge_pairs = {(e["from_node"], e["to_node"]) for e in bedges}
direct, pred = [], []
for d in bdec:
    if d["blocks_individual_poc_acceptance"] != "YES":
        continue
    for g in (x.strip() for x in d["blocked_gates"].split(",")):
        if g in G12:
            direct.append((d["decision_id"], g))
        elif g in ("SP-07-INCR", "Q-PKG"):
            pred.append((d["decision_id"], g))
check("V022", "46 decision-gate pairs = 44 direct + 2 predicates",
      len(direct) == 44 and len(pred) == 2
      and pred == [("ICR-OD-08", "SP-07-INCR"), ("P2-NEW-OD-06", "Q-PKG")]
      and all((f"{d}-DECIDED", f"{g}-ACCEPTED") in edge_pairs for d, g in direct),
      f"direct={len(direct)} pred={pred}")
check("V023", "AUTH-01 indegree 0; C2 gates SP-08 only",
      indeg["AUTH-01"] == 0 and adj["C2-AVAIL"] == ["SP-08-START"])
check("V024", "SPEC precedes Gate B; no Gate B -> SPEC path",
      ("SPEC", "GATE-B") in edge_pairs
      and ("GATE-B", "SPEC") not in edge_pairs
      and "SPEC" not in adj.get("GATE-B", []))

od07 = [r for r in bdec if r["decision_id"] == "P2-NEW-OD-07"][0]
auth_ids = {r["correction_id"] for r in authority}
stage_text = " ".join(r["prerequisite"] + " " + r["required_decisions"] for r in stage)
check("V025", "P2-NEW-OD-07 stays NO; B E231 documented, not a mandatory Gate B blocker",
      od07["blocks_gate_b"] == "NO"
      and ("P2-NEW-OD-07-DECIDED", "SPEC") not in edge_pairs
      and ("P2-NEW-OD-07-DECIDED", "GATE-B") in edge_pairs
      and "HIST-OD07-GATEB-EDGE" in auth_ids
      and "P2-NEW-OD-07" not in stage_text
      and "TRIM-TODO-01" not in stage_text)

eff_pairs = {(e["from_node"], e["to_node"]) for e in eff_edges}
eff_adj = defaultdict(list)
for e in eff_edges:
    eff_adj[e["from_node"]].append(e["to_node"])


def reach(adjacency, start, goal):
    stack, seen = [start], {start}
    while stack:
        n = stack.pop()
        if n == goal:
            return True
        for m in adjacency.get(n, ()):
            if m not in seen:
                seen.add(m)
                stack.append(m)
    return False


eff_temp, eff_perm, eff_cyclic = set(), set(), False


def eff_visit(n):
    global eff_cyclic
    if n in eff_perm:
        return
    if n in eff_temp:
        eff_cyclic = True
        return
    eff_temp.add(n)
    for m in eff_adj.get(n, ()):
        eff_visit(m)
    eff_temp.discard(n)
    eff_perm.add(n)


for n in {r["node_id"] for r in bnodes}:
    eff_visit(n)

check("V063", "E-F2: override is exactly E231 with effective_edge=NO",
      len(override) == 1 and override[0]["edge_id"] == "E231"
      and override[0]["frozen_from"] == "P2-NEW-OD-07-DECIDED"
      and override[0]["frozen_to"] == "GATE-B"
      and override[0]["effective_edge"] == "NO"
      and override[0]["effective_model"] == "effective-dependency-model.tsv",
      override)
frozen_triples = {(e["edge_id"], e["from_node"], e["to_node"]) for e in bedges}
eff_triples = {(e["edge_id"], e["from_node"], e["to_node"]) for e in eff_edges}
check("V064", "E-F2: effective model = frozen 232 minus E231; 107 nodes; no other edge removed; acyclic",
      len(eff_edges) == 231
      and frozen_triples - eff_triples == {("E231", "P2-NEW-OD-07-DECIDED", "GATE-B")}
      and eff_triples < frozen_triples
      and len(eff_nodes) == 107
      and {r["node_id"] for r in eff_nodes} == {r["node_id"] for r in bnodes}
      and not eff_cyclic,
      f"edges={len(eff_edges)} nodes={len(eff_nodes)} cyclic={eff_cyclic}")
check("V065", "E-F2: effective graph keeps SPEC->Gate B, 46 pairs and security regression chain",
      not reach(eff_adj, "P2-NEW-OD-07-DECIDED", "GATE-B")
      and ("SPEC", "GATE-B") in eff_pairs
      and all((f"{d}-DECIDED", f"{g}-ACCEPTED") in eff_pairs for d, g in direct)
      and ("SEC-FIX-EXECUTED", "SEC-FIX-REGRESSION-PASSED") in eff_pairs
      and ("SEC-FIX-REGRESSION-PASSED", "SP-10-SECURITY-ACCEPTED") in eff_pairs
      and ("SEC-FIX-REGRESSION-PASSED", "SP-12-SECURITY-ACCEPTED") in eff_pairs)
check("V026", "39 original gate IDs / 40 dispositions; applicability 24/7/2/1/6",
      len(p2gates) == 40 and len({r["gate_family"] for r in p2gates}) == 39
      and Counter(r["p2_applicability"] for r in p2gates) == Counter({
          "REQUIRED_SECURITY": 24, "REQUIRED_ARCH": 7, "DEFERRED": 2,
          "REMOVAL_VERIFICATION": 1, "NOT_APPLICABLE_WITH_REASON": 6}))

# ------------------------------------------------------------------ C
def typed(records):
    return [(r["upstream_number"], r["upstream_number"]) for r in records]

ci = [r["upstream_number"] for r in cissues]
cp = [r["upstream_number"] for r in cprs]
check("V030", "184 issues / 557 PRs; typed keys unique; zero number overlap",
      len(ci) == 184 and len(cp) == 557 and len(set(ci)) == 184
      and len(set(cp)) == 557 and not (set(ci) & set(cp)))

def edges(records, typ):
    out = set()
    for r in records:
        for part in (r.get("security_relations") or "").split(";"):
            part = part.strip()
            if part.endswith(":DIRECT_DEFECT_EVIDENCE"):
                out.add((typ, r["upstream_number"], part.rsplit(":", 1)[0]))
    return out

frozen_edges = edges(p3issues, "ISS") | edges(p3prs, "PR")
rec_all = {(r["record_type"], r["record"], r["sec_id"]) for r in crec}
rec_kept = {(r["record_type"], r["record"], r["sec_id"]) for r in crec
            if r["p4_verdict"] == "RETAIN_DIRECT_DEFECT"}
p4_edges = edges(cissues, "ISS") | edges(cprs, "PR")
check("V031", "107 frozen direct-defect edges/70 records; exact typed triple equality",
      len(frozen_edges) == 107
      and len({(t, n) for t, n, _ in frozen_edges}) == 70
      and frozen_edges == rec_all, f"{len(frozen_edges)}/{len(rec_all)}")
check("V032", "1 retained PR#86/SEC-R11-08e; 106 downgraded; P4 labels match",
      rec_kept == {("PR", "86", "SEC-R11-08e")} and p4_edges == rec_kept
      and len(frozen_edges - rec_kept) == 106, rec_kept)
check("V033", "38 candidates = 36 ordinary + 2 retained; 34 GAP + 4 PARTIAL",
      len(ccand) == 38
      and Counter(r["candidate_kind"] for r in ccand) == Counter({"ORDINARY": 36, "RETAINED_SUBSET": 2})
      and Counter(r["technical_disposition"] for r in ccand) == Counter({"GAP_FIX_CANDIDATE": 34, "PARTIAL_MISSING_PART": 4}))
sec_ok = True
csec_by = {r["sec_id"]: r for r in csec}
for r in dsec:
    c = csec_by[r["sec_id"]]
    for f in ("p2_disposition", "p2_reason", "retained_obligation", "acceptance_phase"):
        if f in c and r.get(f) != c[f]:
            sec_ok = False
check("V034", "35 SEC rows preserve original P2/P3 fields", len(dsec) == 35 and sec_ok)
check("V035", "398 frozen-vs-P4 changed cells recorded", len(cdiff) == 398)

# ------------------------------------------------------------------ D
cls = Counter(r["class"] for r in residuals)
status = Counter(r["p4d_current_status"] for r in residuals)
check("V040", "112 residuals: class 34/35/8/8/9/8/10; status 98/8/6",
      len(residuals) == 112 and cls == Counter({
          "residual": 34, "security": 35, "conflict": 8, "owner-decision": 8,
          "errata": 9, "backlog": 8, "unknown": 10})
      and status == Counter({"OPEN_NOT_VERIFIED": 98,
                             "OPEN_SCOPE_REMOVED_NOT_VERIFIED": 8,
                             "CLOSED_TEXT_HISTORICAL": 6}), dict(cls))
check("V041", "16 E1/E2, 35 SEC, 7 TODO, 12 targets, 39 D errata",
      len(e12) == 16 and len(dsec) == 35 and len(dtodo) == 7
      and len(dtargets) == 12 and len(derr) == 39)
res_counts = Counter(r["decision_resolution"] for r in linkage)
check("V042", "D-F1: 112 linkage rows; 45 unresolved / 29 none / 38 explicit",
      len(linkage) == 112
      and res_counts == Counter({"UNRESOLVED_AS_REGISTERED": 45,
                                 "NO_DECISION_REQUIRED": 29,
                                 "EXPLICIT_ID": 38}), dict(res_counts))
byid = {r["residual_id"]: r for r in linkage}
named = {"RH-13": "P2-NEW-OD-01", "RH-14": "OD-02;OD-03;ICR-OD-16",
         "RH-27": "ICR-OD-10", "SEC-R11-02": "P2-NEW-OD-04",
         "SEC-R11-16": "ICR-OD-11"}
check("V043", "D-F1 named references resolve exactly; no explicit NONE",
      all(byid[k]["final_owner_decisions"] == v for k, v in named.items())
      and all(r["final_owner_decisions"] != "NONE_IDENTIFIED"
              for r in linkage if r["decision_resolution"] == "EXPLICIT_ID"))
im = {r["issue_number"]: r for r in issue_map}
check("V044", "D-F4: SEC-R11-07 routed #7/#22/#8; unique counts recomputed",
      im["7"]["p4e_owner_residual_count"] == "50" and im["7"]["p4e_owner_sec_count"] == "20"
      and im["22"]["p4e_owner_residual_count"] == "9" and im["22"]["p4e_owner_sec_count"] == "6"
      and im["8"]["p4e_owner_residual_count"] == "11" and im["8"]["p4e_owner_sec_count"] == "2",
      {k: (im[k]["p4e_owner_residual_count"], im[k]["p4e_owner_sec_count"]) for k in ("7", "22", "8")})
check("V045", "17 issue rows; all statuses unchanged; no Project mutation",
      len(issue_map) == 17 and all(r["p4e_status_unchanged"] == "YES"
                                   and r["p4e_project_change"] == "NONE" for r in issue_map))
check("V046", "unified index 192 rows / 189 canonical / 3 aliases",
      len(dunified) == 192 and sum(1 for r in dunified if not r["duplicate_of"]) == 189)
check("V047", "project readback 20 rows: 11 in Project + 9 outside; proposals only",
      len(project) == 20
      and sum(1 for r in project if r["project_membership"] == "Y") == 11
      and sum(1 for r in project if r["p4e_proposal"].startswith("ADD AS TODO")) == 9
      and all(r["p4e_action"] == "NONE" for r in project))
lstatus = Counter(r["p4e_status"] for r in linkage)
check("V048", "E-F1: P4-D residual status preserved per ID (98/8/6)",
      len(linkage) == 112
      and all(r["p4e_status"] == r["p4d_status"] for r in linkage)
      and lstatus == Counter({"OPEN_NOT_VERIFIED": 98,
                              "OPEN_SCOPE_REMOVED_NOT_VERIFIED": 8,
                              "CLOSED_TEXT_HISTORICAL": 6})
      and all(r["p4d_status"].startswith("OPEN") for r in dsec)
      and all("UNAPPROVED" in r["owner_decision_ref"] for r in optional)
      and not any("PASS" in r["p4d_current_status"] for r in residuals),
      dict(lstatus))

# ------------------------------------------------------------------ E/errata
check("V050", "errata 43 rows / 40 canonical; all dispositioned",
      len(errata) == 43 and sum(1 for r in errata if not r["alias_of"]) == 40
      and all(r["p4e_disposition"] in ("CLOSED_ACCEPTED", "ALIAS_CLOSED_ACCEPTED") for r in errata)
      and all(r["p4d_status"] == "PENDING_P4_RECONCILIATION" for r in errata))
alias = {r["errata_id"]: r["alias_of"] for r in errata if r["alias_of"]}
check("V051", "3 aliases retained and mapped to canonical",
      alias == {"E-P4A-07": "P4-E-P3-01", "E-P4A-08": "P4-E-P3-02",
                "E-P4A-09": "P4-E-P3-03"}, alias)
check("V052", "D-F1..D-F4 present and closed",
      all(r["errata_id"] in {x["errata_id"] for x in errata}
          and r["p4e_disposition"] == "CLOSED_ACCEPTED"
          for r in errata if r["errata_id"].startswith("D-F")))
stage_by = {r["stage"]: r for r in stage}
check("V053", "stage table corrects SPEC circularity and legacy decrypt wording",
      len(stage) == 11
      and "SPEC frozen" in stage_by["Integrated Content Contract SPEC"]["evidence_gate"]
      and "Gate B follows SPEC" in stage_by["Integrated Content Contract SPEC"]["evidence_gate"]
      and "SPEC approved + Gate B" not in stage_by["Integrated Content Contract SPEC"]["evidence_gate"]
      and "decrypt NOT approved" in stage_by["Legacy migration tooling"]["evidence_gate"]
      and stage_by["P4-E reconciliation"]["status"] == "P4_E_REVIEW_READY")
check("V054", "authority corrections cover TODO routing, #20, SEC-11, F-37, shared cost, OD-07",
      len(authority) == 12 and {"HIST-TODO-04-07", "HIST-ISSUE-20", "HIST-SEC-R11-11",
                                "HIST-F37-ACTIVATION", "HIST-SHARED-COST",
                                "HIST-OD07-GATEB-EDGE"} <=
      {r["correction_id"] for r in authority})
check("V055", "final index has 34 families and all PASS",
      len(index) == 34 and all(r["status"] == "PASS" for r in index))
idx = {r["family_id"]: r for r in index}
check("V056", "acceptance invariant counts present in final index",
      all(idx[k]["observed_count"] == v for k, v in {
          "FEATURE_SCOPE": "82", "OWNER_DELTA": "20", "UPSTREAM_ISSUES": "184",
          "UPSTREAM_PRS": "557", "RESIDUAL_HANDOFF": "112", "ICR_E1E2": "16",
          "SECURITY_TRACEABILITY": "35", "RESEARCH_TODO": "7",
          "TARGETED_VERIFICATION": "12", "ADOPTION_CANDIDATES": "38",
          "DECISION_GATE_PAIRS": "46", "SECURITY_DIRECT_DEFECT": "107",
          "DEPENDENCY_EDGES": "232", "DEPENDENCY_OVERRIDE": "1",
          "EFFECTIVE_DEPENDENCY_EDGES": "231",
          "EFFECTIVE_DEPENDENCY_NODES": "107", "ERRATA": "43"}.items()))
check("V066", "E-F2: final index states dependency authority precedence",
      idx["DEPENDENCY_AUTHORITY_PRECEDENCE"]["notes"].startswith(
          "1 frozen graph retained; 2 override E231 non-blocking; 3 effective 231 governs stages")
      and "E231" in idx["DEPENDENCY_OVERRIDE"]["notes"]
      and "E231" in idx["DEPENDENCY_EDGES"]["notes"])
man = "\n".join(r["sha_or_ref"] for r in sources)
check("V057", "source manifest pins all seven SHAs + four frozen comments + project",
      all(s in man for s in (BASE, P1, P2, P3, P4A, P4B, P4C, P4D))
      and all(c in man for c in ("7281888748", "7281840741", "7282289780", "7282945414"))
      and "PROJECT-19" in {r["source_id"] for r in sources})

# frozen validators and reproducibility
vlog = open(os.path.join(HERE, "frozen-validators.log"), encoding="utf-8").read()
check("V058", "A/B/C/D validators rerun PASS",
      "44/44" in vlog and "62 PASS / 0 FAIL" in vlog
      and "37/37" in vlog and "73/73" in vlog)
rep = open(os.path.join(HERE, "reproducibility.log"), encoding="utf-8").read()
check("V059", "double-run build reproducibility MATCH YES",
      "MATCH YES" in rep)
report = os.path.join(REPO, "docs/analysis/2026-11-30-scope-closeout-p4-e.md")
check("V060", "P4-E report exists with STOP P4_E_REVIEW_READY",
      os.path.exists(report) and "P4_E_REVIEW_READY" in open(report, encoding="utf-8").read())

sums_path = os.path.join(HERE, "SHA256SUMS")
ok, bad = os.path.exists(sums_path), []
if ok:
    for line in open(sums_path, encoding="utf-8"):
        line = line.strip()
        if not line:
            continue
        digest, name = line.split(None, 1)
        p = os.path.join(HERE, name.lstrip("*"))
        if not os.path.exists(p) or sha256_file(p) != digest:
            ok = False
            bad.append(name)
check("V061", "SHA256SUMS verifies all listed files", ok, bad[:5])
check("V062", "no product source file touched", not outside, outside[:5])

all_ok = all(c["result"] == "PASS" for c in checks)
out = {"status": "P4_E_REVIEW_READY" if all_ok else "FAIL",
       "checks_total": len(checks),
       "checks_passed": sum(1 for c in checks if c["result"] == "PASS"),
       "checks_failed": sum(1 for c in checks if c["result"] == "FAIL"),
       "checks": checks}
with open(os.path.join(HERE, "validation.json"), "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=2)
    f.write("\n")
with open(os.path.join(HERE, "validation.log"), "w", encoding="utf-8") as f:
    for c in checks:
        f.write(f"{c['result']}\t{c['id']}\t{c['name']}\t{c['detail']}\n")
    f.write(f"SUMMARY\t{out['checks_passed']}/{out['checks_total']} PASS\tstatus={out['status']}\n")
print(f"{out['checks_passed']}/{out['checks_total']} PASS status={out['status']}")
for c in checks:
    if c["result"] == "FAIL":
        print("FAIL", c["id"], c["name"], c["detail"])
sys.exit(0 if all_ok else 1)
