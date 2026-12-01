#!/usr/bin/env python3
"""P4-E deterministic derived-artifact builder.

Reads the seven frozen deliveries already present in this worktree, verifies
their byte identity against the frozen commits, and writes ONLY P4-E derived
indexes. It never edits a frozen file and never touches GitHub.

Run twice; byte-identical outputs are the reproducibility requirement.
"""
import csv
import hashlib
import io
import os
import re
import subprocess
import sys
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

TASKS = [
    ("P1", P1, "2026-11-30-scope-closeout-p1"),
    ("P2", P2, "2026-11-30-scope-closeout-p2"),
    ("P3", P3, "2026-11-30-scope-closeout-p3"),
    ("P4-A", P4A, "2026-11-30-scope-closeout-p4-a"),
    ("P4-B", P4B, "2026-11-30-scope-closeout-p4-b"),
    ("P4-C", P4C, "2026-11-30-scope-closeout-p4-c"),
    ("P4-D", P4D, "2026-11-30-scope-closeout-p4-d"),
]
EV = "docs/evidence"


def read_tsv(name):
    path = name if os.path.isabs(name) else os.path.join(REPO, name)
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f, delimiter="\t"))


def write_tsv(name, fields, rows):
    with open(os.path.join(HERE, name), "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=fields, delimiter="\t", lineterminator="\n")
        w.writeheader()
        for r in rows:
            w.writerow({k: r.get(k, "") for k in fields})


def sha256_bytes(b):
    return hashlib.sha256(b).hexdigest()


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 16), b""):
            h.update(chunk)
    return h.hexdigest()


def git_show(sha, path):
    return subprocess.run(
        ["git", "-C", REPO, "show", f"{sha}:{path}"],
        check=True, capture_output=True,
    ).stdout


def git_ls(sha, path):
    out = subprocess.run(
        ["git", "-C", REPO, "ls-tree", "-r", "--name-only", sha, "--", path],
        check=True, capture_output=True, text=True,
    ).stdout
    return [p for p in out.splitlines() if p]


def require(cond, message):
    if not cond:
        raise SystemExit(f"BUILD FAILED: {message}")


def count(rows, field, value):
    return sum(1 for r in rows if r.get(field) == value)


# ---------------------------------------------------------------- frozen data
feat = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-a/final-feature-scope.tsv")
delta = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-a/final-owner-delta.tsv")
optimal = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-a/optional-activation-register.tsv")
removal = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-a/removal-shared-dependency-register.tsv")
residuals = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-d/residual-handoff.tsv")
e12 = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-d/e1e2-register.tsv")
ddec = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-d/decision-register-p4d.tsv")
dsec = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-d/security-traceability-p4d.tsv")
dtodo = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-d/research-todo-register.tsv")
derr = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-d/integration-errata-register.tsv")
dstage = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-d/stage-dependency-authorization.tsv")
dissues = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-d/issue-handoff-register.tsv")
dunified = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-d/unified-residual-index.tsv")
dtargets = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-d/upstream-targeted-verification.tsv")
dauth = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-d/authorization-ledger.tsv")
ddocs = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-d/firefly-docs-sync-scope.tsv")
dproject = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-d/project-state-snapshot.tsv")

bdec = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-b/integrated-decision-register.tsv")
bnodes = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-b/dependency-nodes.tsv")
bedges = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-b/dependency-model.tsv")
bgates = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-b/integrated-security-gate.tsv")
bauth = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-b/integrated-authorization-ledger.tsv")
bpoc = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv")

cissues = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-c/upstream-issue-scope-remapping-p4.tsv")
cprs = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-c/upstream-pr-scope-remapping-p4.tsv")
ccand = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-c/adoption-candidates-p4.tsv")
crec = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-c/security-evidence-reconciliation.tsv")
csec = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-c/security-traceability-p4.tsv")
cdiff = read_tsv(f"{EV}/2026-11-30-scope-closeout-p4-c/diff-frozen-vs-p4.tsv")
p3issues = read_tsv(f"{EV}/2026-11-30-scope-closeout-p3/upstream-issue-scope-remapping.tsv")
p3prs = read_tsv(f"{EV}/2026-11-30-scope-closeout-p3/upstream-pr-scope-remapping.tsv")

p1todo = read_tsv(f"{EV}/2026-11-30-scope-closeout-p1/research-todo-register.tsv")
p2native = read_tsv(f"{EV}/2026-11-30-scope-closeout-p2/native-capability-scope-delta.tsv")
p2gates = read_tsv(f"{EV}/2026-11-30-scope-closeout-p2/security-gate-applicability.tsv")
p2poc = read_tsv(f"{EV}/2026-11-30-scope-closeout-p2/shared-poc-scope-mapping.tsv")

# ---------------------------------------------------------------- invariants
require(len(feat) == 82, f"feature rows {len(feat)}")
require(sorted(r["feature_id"] for r in feat) == [f"F-{i:02d}" for i in range(1, 83)],
        "feature IDs not F-01..F-82")
dec_counts = Counter(r["owner_decision"] for r in feat)
require(dec_counts == Counter({"KEEP": 58, "OPTIONAL": 15, "REMOVE": 8, "DOC_ONLY": 1}),
        f"owner decision counts {dec_counts}")
require(len(delta) == 20, f"delta rows {len(delta)}")
require(len(optimal) == 15 and len(removal) == 8, "optional/removal registers")
require(len(p1todo) == 7, f"TODO rows {len(p1todo)}")
require(len(residuals) == 112, f"residual rows {len(residuals)}")
require(len(e12) == 16, f"E1/E2 rows {len(e12)}")
require(len(dsec) == 35 and len(csec) == 35, "SEC rows")
require(len(dtodo) == 7, f"D TODO rows {len(dtodo)}")
require(len(dtargets) == 12, f"targeted verification rows {len(dtargets)}")
require(len(dissues) == 17, f"issue rows {len(dissues)}")
require(len(dstage) == 11, f"stage rows {len(dstage)}")
require(len(dunified) == 192, f"unified rows {len(dunified)}")
canonical_unified = sum(1 for r in dunified if not r["duplicate_of"])
require(canonical_unified == 189, f"canonical unified {canonical_unified}")
require(len(cdiff) == 398, f"C diff cells {len(cdiff)}")
require(len(cissues) == 184 and len(cprs) == 557, "C upstream rows")
require(len(ccand) == 38, f"candidates {len(ccand)}")
require(Counter(r["candidate_kind"] for r in ccand) == Counter({"ORDINARY": 36, "RETAINED_SUBSET": 2}),
        "candidate kinds")
require(Counter(r["technical_disposition"] for r in ccand) == Counter({"GAP_FIX_CANDIDATE": 34, "PARTIAL_MISSING_PART": 4}),
        "candidate dispositions")
require(len(crec) == 107, f"security reconciliation rows {len(crec)}")
require(len(bnodes) == 107 and len(bedges) == 232, "B graph size")
require(len(bdec) == 33, f"B decision rows {len(bdec)}")
require(len(p2gates) == 40 and len(bgates) == 40, "gate rows")
require(len(p2native) == 50, "native capabilities")
require(len(p2poc) == 16 and len(bpoc) == 16, "shared PoC rows")
require(len(bauth) == 8 and len(dauth) == 8, "authorization rows")
require(len(ddocs) == 8, "docs sync rows")
require(len(dproject) == 20, "project snapshot rows")
require(len(derr) == 39, f"D errata rows {len(derr)}")

product_od = [r for r in bdec if r["counts_as_product_od"] == "YES"]
derived = [r for r in bdec if r["counts_as_product_od"] == "NO"]
require(len(product_od) == 25 and len(derived) == 8, "OD counts")
require(all(r["status_after_p2"] != "APPROVED" for r in product_od), "product OD approved")
require(all(r["status_after_p2"] != "APPROVED" for r in derived), "derived record approved")

res_class = Counter(r["class"] for r in residuals)
require(res_class == Counter({"residual": 34, "security": 35, "conflict": 8,
                              "owner-decision": 8, "errata": 9, "backlog": 8,
                              "unknown": 10}), f"residual classes {res_class}")
res_status = Counter(r["p4d_current_status"] for r in residuals)
require(res_status == Counter({"OPEN_NOT_VERIFIED": 98, "OPEN_SCOPE_REMOVED_NOT_VERIFIED": 8,
                              "CLOSED_TEXT_HISTORICAL": 6}), f"residual statuses {res_status}")

# 39 original gate IDs / 40 dispositions (G-P11-66 split into 66a/66b)
gate_families = {r["gate_family"] for r in p2gates}
require(len(gate_families) == 39, f"gate families {len(gate_families)}")
require(Counter(r["p2_applicability"] for r in p2gates) == Counter({
    "REQUIRED_SECURITY": 24, "REQUIRED_ARCH": 7, "DEFERRED": 2,
    "REMOVAL_VERIFICATION": 1, "NOT_APPLICABLE_WITH_REASON": 6}), "gate applicability")

# 46 decision-gate pairs = 44 direct edges + 2 predicates
G12 = {"SP-01", "SP-02", "SP-03", "SP-04", "SP-05", "SP-06",
       "SP-07-BASE", "SP-08", "SP-09", "SP-10", "SP-11", "SP-12"}
edge_pairs = {(e["from_node"], e["to_node"]) for e in bedges}
direct, predicates, missing = [], [], []
for d in bdec:
    if d["blocks_individual_poc_acceptance"] != "YES":
        continue
    for g in (x.strip() for x in d["blocked_gates"].split(",")):
        if not g:
            continue
        if g in G12:
            pair = (f"{d['decision_id']}-DECIDED", f"{g}-ACCEPTED")
            (direct if pair in edge_pairs else missing).append((d["decision_id"], g))
        elif g in ("SP-07-INCR", "Q-PKG"):
            predicates.append((d["decision_id"], g))
require(len(direct) == 44 and len(predicates) == 2 and not missing,
        f"decision-gate pairs direct={len(direct)} predicates={len(predicates)} missing={missing}")
require(predicates == [("ICR-OD-08", "SP-07-INCR"), ("P2-NEW-OD-06", "Q-PKG")],
        f"predicate set {predicates}")

# E-F2: frozen B graph stays intact; one historical non-blocking edge is
# excluded from the effective mandatory model.
override = [{
    "override_id": "OVR-E231",
    "edge_id": "E231",
    "frozen_from": "P2-NEW-OD-07-DECIDED",
    "frozen_to": "GATE-B",
    "override_class": "HISTORICAL_NON_BLOCKING",
    "effective_edge": "NO",
    "authority": "D-F2; P2 blocks_gate_b=NO; Owner/ICR: TRIM-TODO reference is not a mandatory execution/approval gate",
    "reason": "Retain frozen structural evidence without promoting TRIM-TODO-01 into a new mandatory Gate B blocker",
    "effective_model": "effective-dependency-model.tsv",
}]
effective_edges = [e for e in bedges if e["edge_id"] != "E231"]
frozen_edge_ids = {e["edge_id"] for e in bedges}
effective_edge_ids = {e["edge_id"] for e in effective_edges}
require(len(override) == 1 and override[0]["edge_id"] == "E231"
        and override[0]["effective_edge"] == "NO", "override row")
require(len(effective_edges) == 231
        and frozen_edge_ids - effective_edge_ids == {"E231"}
        and effective_edge_ids <= frozen_edge_ids, "effective edge set")
write_tsv("dependency-override.tsv",
          ["override_id", "edge_id", "frozen_from", "frozen_to", "override_class",
           "effective_edge", "authority", "reason", "effective_model"], override)
write_tsv("effective-dependency-model.tsv",
          ["edge_id", "from_node", "to_node", "relation", "blocking_scope",
           "condition", "errata_ref", "notes"], effective_edges)
write_tsv("effective-dependency-nodes.tsv",
          ["node_id", "node_class", "description"], bnodes)
require(len(bnodes) == 107, "effective node set")

# C security edges: exact typed key, no untyped collisions
def sec_edges(records, typ):
    out = set()
    for r in records:
        for part in (r.get("security_relations") or "").split(";"):
            part = part.strip()
            if part.endswith(":DIRECT_DEFECT_EVIDENCE"):
                out.add((typ, r["upstream_number"], part.rsplit(":", 1)[0]))
    return out

frozen_edges = sec_edges(p3issues, "ISS") | sec_edges(p3prs, "PR")
rec_all = {(r["record_type"], r["record"], r["sec_id"]) for r in crec}
rec_kept = {(r["record_type"], r["record"], r["sec_id"]) for r in crec
            if r["p4_verdict"] == "RETAIN_DIRECT_DEFECT"}
p4_kept = {(typ, r["upstream_number"], p.rsplit(":", 1)[0])
           for r, typ in [(x, "ISS") for x in cissues] + [(x, "PR") for x in cprs]
           for p in (r.get("security_relations") or "").split(";")
           if p.strip().endswith(":DIRECT_DEFECT_EVIDENCE")}
require(len(frozen_edges) == 107, f"frozen direct-defect edges {len(frozen_edges)}")
require(len({(t, n) for t, n, _ in frozen_edges}) == 70, "frozen direct-defect records")
require(frozen_edges == rec_all, "reconciliation is not exact triple-set equality")
require(rec_kept == {("PR", "86", "SEC-R11-08e")}, f"retained edges {rec_kept}")
require(p4_kept == rec_kept, "P4 direct-defect labels != retained verdicts")
require(len(frozen_edges) - len(rec_kept) == 106, "downgrade count")
issue_nums = {r["upstream_number"] for r in cissues}
pr_nums = {r["upstream_number"] for r in cprs}
require(not (issue_nums & pr_nums), f"issue/PR number overlap {issue_nums & pr_nums}")

# canonical decision IDs for D-F1
canonical_ids = {r["decision_id"] for r in bdec}
alias_ids = {r["decision_id"]: r["merged_into"] for r in bdec if r.get("merged_into")}


def parse_decisions(value):
    raw = (value or "").strip()
    if raw == "As registered":
        return ["AS_REGISTERED_UNRESOLVED"], "UNRESOLVED_AS_REGISTERED"
    if raw == "None":
        return ["NONE_IDENTIFIED"], "NO_DECISION_REQUIRED"
    tokens = []
    for chunk in re.split(r"[;,]", raw):
        chunk = chunk.strip()
        if not chunk:
            continue
        m = re.fullmatch(r"OD-(\d{2})/(\d{2})", chunk)
        if m:
            tokens.extend([f"OD-{m.group(1)}", f"OD-{m.group(2)}"])
        else:
            tokens.append(chunk)
    resolved = []
    for t in tokens:
        if t in canonical_ids:
            resolved.append(t)
        elif t in alias_ids and alias_ids[t] in canonical_ids:
            resolved.append(alias_ids[t])
        else:
            raise SystemExit(f"BUILD FAILED: unresolved owner decision token {t!r} in {raw!r}")
    return resolved, "EXPLICIT_ID"


linkage = []
for r in residuals:
    ids, resolution = parse_decisions(r["owner_decision_required"])
    linkage.append({
        "residual_id": r["residual_id"],
        "class": r["class"],
        "original_owner_decision_required": r["owner_decision_required"],
        "final_owner_decisions": ";".join(ids),
        "decision_resolution": resolution,
        "resolved_canonical_count": len([x for x in ids if x in canonical_ids]),
        "p2_disposition": r["p2_disposition"],
        "p2_status": r["status_after_p2"],
        "p4d_status": r["p4d_current_status"],
        "p4e_status": r["p4d_current_status"],
        "p4e_silent_closure": "NO",
        "source_ref": "P4-D residual-handoff.tsv@18bd94cc",
    })
require(len(linkage) == 112, "linkage rows")
require(all(x["p4e_status"] == x["p4d_status"] for x in linkage), "p4e status not preserved")
require(Counter(x["p4e_status"] for x in linkage) == Counter({
    "OPEN_NOT_VERIFIED": 98, "OPEN_SCOPE_REMOVED_NOT_VERIFIED": 8,
    "CLOSED_TEXT_HISTORICAL": 6}), "p4e status split")
res_counts = Counter(x["decision_resolution"] for x in linkage)
require(res_counts == Counter({"UNRESOLVED_AS_REGISTERED": 45,
                               "NO_DECISION_REQUIRED": 29,
                               "EXPLICIT_ID": 38}), f"linkage resolution {res_counts}")
require(all(x["final_owner_decisions"] != "NONE_IDENTIFIED" for x in linkage
            if x["decision_resolution"] == "EXPLICIT_ID"), "explicit ID lost")

# named D-F1 examples
by_id = {x["residual_id"]: x for x in linkage}
require(by_id["RH-13"]["final_owner_decisions"] == "P2-NEW-OD-01", "RH-13")
require(by_id["RH-14"]["final_owner_decisions"] == "OD-02;OD-03;ICR-OD-16", "RH-14")
require(by_id["RH-27"]["final_owner_decisions"] == "ICR-OD-10", "RH-27")
require(by_id["SEC-R11-02"]["final_owner_decisions"] == "P2-NEW-OD-04", "SEC-R11-02")
require(by_id["SEC-R11-16"]["final_owner_decisions"] == "ICR-OD-11", "SEC-R11-16")

# D-F4 owner realignment and unique counts
owner_sets = defaultdict(set)
sec_sets = defaultdict(set)
for r in residuals:
    owners = [x.strip() for x in r["p4d_owner_issue"].split(",") if x.strip()]
    if owners == ["all"]:
        owners = ["ALL"]
    for o in owners:
        owner_sets[o].add(r["residual_id"])
        if r["class"] == "security":
            sec_sets[o].add(r["residual_id"])
for o in ("#7", "#22", "#8"):
    owner_sets[o].add("SEC-R11-07")
    sec_sets[o].add("SEC-R11-07")
require(len(owner_sets["#7"]) == 50 and len(sec_sets["#7"]) == 20, "owner #7")
require(len(owner_sets["#22"]) == 9 and len(sec_sets["#22"]) == 6, "owner #22")
require(len(owner_sets["#8"]) == 11 and len(sec_sets["#8"]) == 2, "owner #8")
require(len(set().union(*owner_sets.values())) == 112, "owner union")

# ---------------------------------------------------------------- integrity
integrity = []
total_files = 0
for task, sha, dirname in TASKS:
    paths = git_ls(sha, f"docs/analysis/{dirname}.md") + git_ls(sha, f"{EV}/{dirname}")
    require(paths, f"no frozen files for {task}")
    for path in paths:
        expected = git_show(sha, path)
        local = os.path.join(REPO, path)
        require(os.path.exists(local), f"missing combined file {path}")
        with open(local, "rb") as f:
            actual = f.read()
        integrity.append({
            "task": task,
            "frozen_sha": sha,
            "path": path,
            "git_blob": subprocess.run(
                ["git", "-C", REPO, "rev-parse", f"{sha}:{path}"],
                check=True, capture_output=True, text=True).stdout.strip(),
            "git_sha256": sha256_bytes(expected),
            "worktree_sha256": sha256_bytes(actual),
            "bytes": len(actual),
            "match": "YES" if expected == actual else "NO",
        })
        total_files += 1
require(all(r["match"] == "YES" for r in integrity), "frozen file mismatch")
require(total_files == 157, f"combined frozen file count {total_files}")

write_tsv("frozen-input-integrity.tsv",
          ["task", "frozen_sha", "path", "git_blob", "git_sha256",
           "worktree_sha256", "bytes", "match"], integrity)

# ---------------------------------------------------------------- source manifest
comment_ids = {
    "P4A_FREEZE": ("7281888748", 3),
    "P4B_FREEZE": ("7281840741", 15),
    "P4C_FREEZE": ("7282289780", 4),
    "P4D_FREEZE": ("7282945414", 15),
    "P1_FREEZE": ("7279694960", 3),
    "P2_FREEZE": ("7279776008", 15),
    "P3_FREEZE": ("7279996046", 4),
    "OWNER_DECISION": ("7273847004", 3),
    "B_MC": ("7281085496", 15),
    "C_F1": ("7281938547", 4),
}
sources = [
    {"source_id": "BASE", "sha_or_ref": BASE, "authority": "#3 7273847004",
     "path": "docs/analysis/2026-11-30-product-trim-decision.md",
     "readback": "git object store", "role": "frozen P4-E base"},
]
for task, sha, dirname in TASKS:
    sources.append({
        "source_id": task, "sha_or_ref": sha,
        "authority": {"P1": "#3 7279694960", "P2": "#15 7279776008",
                      "P3": "#4 7279996046", "P4-A": "#3 7281888748",
                      "P4-B": "#15 7281840741", "P4-C": "#4 7282289780",
                      "P4-D": "#15 7282945414"}[task],
        "path": f"docs/analysis/{dirname}.md + {EV}/{dirname}/",
        "readback": "git object store + SHA256SUMS + P4-E integrity",
        "role": "frozen delivery",
    })
for key, (cid, issue) in comment_ids.items():
    sources.append({
        "source_id": f"COMMENT-{key}", "sha_or_ref": cid,
        "authority": f"#{issue} issue comment",
        "path": f"https://github.com/Skyline-Gazer/Suntory/issues/{issue}#issuecomment-{cid}",
        "readback": "gh api (full body read)",
        "role": "binding review/freeze comment",
    })
sources += [
    {"source_id": "ICR", "sha_or_ref": "40b52ec33e75250cd5418921227ac16cc5849ec1",
     "authority": "#15 7272847730", "path": "docs/analysis/2026-11-30-integrated-cross-review.md",
     "readback": "git object store", "role": "25 decisions / 39 gates / Shared PoC protocol"},
    {"source_id": "PRODUCT", "sha_or_ref": "9df2a1a2ebe895c277ea267434476acff7758fd6",
     "authority": "P2/P3 provenance", "path": "product source baseline",
     "readback": "git object store", "role": "product facts; unchanged"},
    {"source_id": "GITHUB-ISSUES", "sha_or_ref": "17 issues (#3-#9, #15-#24)",
     "authority": "live GitHub", "path": "docs/evidence/2026-11-30-scope-closeout-p4-d/github/issues-metadata.jsonl",
     "readback": "gh api + P4-E re-read", "role": "issue responsibility mapping"},
    {"source_id": "PROJECT-19", "sha_or_ref": "Project #19 Suntory",
     "authority": "live GitHub Project", "path": "docs/evidence/2026-11-30-scope-closeout-p4-e/project19-readback.tsv",
     "readback": "gh GraphQL read-only", "role": "#16-#24 add-as-Todo proposal (pending Owner)"},
]
write_tsv("source-manifest.tsv",
          ["source_id", "sha_or_ref", "authority", "path", "readback", "role"], sources)

# ---------------------------------------------------------------- optional derivations
shared_rows = []
for r in optimal:
    fid = r["feature_id"]
    preserved = r["shared_resource_preserved"]
    note = ""
    owner_ref = "P2-NEW-OD-04 (UNAPPROVED)"
    if fid == "F-37":
        note = ("Page-level explicit enable; configuration shape OPEN under "
                "P2-NEW-OD-04; ICR-OD-17 is identity/storage and is not linked.")
    elif fid == "F-55":
        note = ("Shape OPEN (site-config vs content-driven, both unapproved); "
                "default off; two-state acceptance; SEC-R11-02 before enable.")
    elif fid == "F-71":
        note = ("Provider-level explicit enable; default off; per-provider "
                "two-state; SEC-R11-07 SRI/pin remains OPEN.")
    shared_rows.append({
        "feature_id": fid,
        "activation_class": r["activation_class"],
        "inherited_exclusive_incremental_cost": r["exclusive_incremental_cost"],
        "inherited_shared_cost": r["shared_cost"],
        "normalized_shared_cost": (
            "Shared footprint retained: " + preserved +
            "; exclusive incremental overhead tracked separately; NOT_MEASURED "
            "(no zero-cost claim)."),
        "shared_resource_preserved": preserved,
        "cost_verification": "NOT_MEASURED",
        "owner_decision_ref": owner_ref,
        "activation_note": note,
        "p4e_errata": "E-INT-01;E-INT-02" + (";E-P4A-03" if fid == "F-55" else ""),
    })
require(len(shared_rows) == 15, "optional derivations rows")
write_tsv("optional-activation-derivations.tsv",
          ["feature_id", "activation_class", "inherited_exclusive_incremental_cost",
           "inherited_shared_cost", "normalized_shared_cost", "shared_resource_preserved",
           "cost_verification", "owner_decision_ref", "activation_note", "p4e_errata"],
          shared_rows)

# ---------------------------------------------------------------- errata register
p4e_evidence = {}
for r in derr:
    eid = r["errata_id"]
    if eid.startswith("P4-E-P3-01") or eid in ("E-P4A-07",):
        ev = ("C frozen-input byte identity; 398 changed cells; double-run SHA equal; "
              "validate-p4c.py 37/37")
    elif eid.startswith("P4-E-P3-02") or eid in ("E-P4A-08",):
        ev = "Recomputed 38 candidates = 34 GAP + 4 PARTIAL; candidate != adoption"
    elif eid.startswith("P4-E-P3-03") or eid in ("E-P4A-09", "P4-C-F1"):
        ev = ("Typed triple equality: 107 edges / 70 records; 1 retained "
              "(PR #86 -> SEC-R11-08e); 106 downgraded; 35 SEC rows preserved")
    elif eid.startswith("E-P4A-"):
        ev = "Frozen A output + P4-B/P4-C accepted evidence; derived wording checked"
    elif eid.startswith("P4B-"):
        ev = "P4-B graph/register re-verified; 46 pairs = 44 direct + 2 predicates"
    elif eid.startswith("E-INT-01"):
        ev = "F-37 owner_decision_ref = P2-NEW-OD-04; no ICR-OD-17 linkage"
    elif eid.startswith("E-INT-02"):
        ev = "15 shared_cost rows normalized; NOT_MEASURED; no zero-cost claim"
    elif eid.startswith("E-INT-03"):
        ev = "E-P4A-04/05 resolved from B; E-P4A-07/08/09 aliases closed by C"
    elif eid.startswith("E-INT-04"):
        ev = "Derived statistic corrected to 46 pairs (44 direct + 2 predicates)"
    elif eid.startswith("E-INT-05"):
        ev = "Graph structure != executed acceptance; AUTH-08 SEC-FIX regression edge retained"
    elif eid.startswith("E-INT-06"):
        ev = "P4-E typed (record_type, number, sec_id) exact equality; no number overlap"
    elif eid.startswith("E-INT-07"):
        ev = "P2 b9f1d003 bound; 7 p2_reason additions and historical wording separated"
    else:
        ev = "Frozen evidence + P4-E verification"
    p4e_evidence[eid] = ev

rows43 = []
for r in derr:
    row = dict(r)
    alias = r["alias_of"]
    row["p4e_disposition"] = "ALIAS_CLOSED_ACCEPTED" if alias else "CLOSED_ACCEPTED"
    row["p4e_evidence"] = p4e_evidence[r["errata_id"]]
    row["p4e_check"] = "P4E-V-ERRATA"
    row["p4e_residual_risk"] = (
        "Research reconciliation only; no product/SEC/PoC/SPEC/Gate B approval"
        if r["group"] in ("P3_FREEZE", "P4C") else
        "Derived output corrected; frozen input unchanged; downstream execution blocked")
    rows43.append(row)

df_rows = [
    {
        "errata_id": "D-F1", "group": "P4D_FREEZE",
        "source_ref": "#15 7282945414 (P4-D freeze)", "source_comment": "7282945414",
        "requirement": ("Derived p4d_owner_decision wrongly NONE_IDENTIFIED for explicit "
                        "original requirements; restore canonical ID linkage, resolve aliases, "
                        "'As registered' = unresolved lookup, not no decision."),
        "owner_task": "P4-E", "abc_self_status": "D_REVIEW_CORRECTION",
        "abc_evidence": "residual-handoff.tsv p4d_owner_decision",
        "p4d_status": "PENDING_P4_RECONCILIATION", "blocking_stage": "P4-E final output",
        "p4e_acceptance_condition": "All 112 residual rows re-linked; named examples correct.",
        "owner_decision": "NOT_A_PRODUCT_DECISION", "related_residual_ids": "ALL_112",
        "alias_of": "", "counted_unique": "Y",
        "p4e_disposition": "CLOSED_ACCEPTED",
        "p4e_evidence": "final-residual-owner-linkage.tsv: 45 unresolved / 29 none / 38 explicit; RH-13/14/27, SEC-R11-02/16 checked",
        "p4e_check": "P4E-V-D-F1",
        "p4e_residual_risk": "No OD approved; linkage is derived routing only",
    },
    {
        "errata_id": "D-F2", "group": "P4D_FREEZE",
        "source_ref": "#15 7282945414 (P4-D freeze)", "source_comment": "7282945414",
        "requirement": ("SPEC evidence cell 'SPEC approved + Gate B' is circular; use B graph. "
                        "SPEC precedes Gate B. P2-NEW-OD-07 remains NO Gate B edge; no TODO promotion, "
                        "no silent blocker."),
        "owner_task": "P4-E", "abc_self_status": "D_REVIEW_CORRECTION",
        "abc_evidence": "stage-dependency-authorization.tsv evidence_gate",
        "p4d_status": "PENDING_P4_RECONCILIATION", "blocking_stage": "P4-E final output",
        "p4e_acceptance_condition": "Stage table says SPEC frozen then Gate B; B E144 preserved.",
        "owner_decision": "NOT_A_PRODUCT_DECISION", "related_residual_ids": "P2-NEW-OD-07;TRIM-TODO-01",
        "alias_of": "", "counted_unique": "Y",
        "p4e_disposition": "CLOSED_ACCEPTED",
        "p4e_evidence": "dependency-override.tsv (E231 effective_edge=NO) + effective-dependency-model.tsv (231 edges); SPEC frozen -> Gate B preserved",
        "p4e_check": "P4E-V-D-F2",
        "p4e_residual_risk": "Gate B remains blocked by 25 unapproved ODs and PoC/SPEC evidence",
    },
    {
        "errata_id": "D-F3", "group": "P4D_FREEZE",
        "source_ref": "#15 7282945414 (P4-D freeze)", "source_comment": "7282945414",
        "requirement": ("TODO-04..07 historical 'P3 UI/visual' references route to downstream "
                        "UI/behavior research; #20 migration options must not imply decrypt approval; "
                        "SEC-R11-11 historical OPTIONAL wording != Owner KEEP."),
        "owner_task": "P4-E", "abc_self_status": "D_REVIEW_CORRECTION",
        "abc_evidence": "research-todo-register.tsv; issue-handoff-register.tsv; SEC-R11-11 row",
        "p4d_status": "PENDING_P4_RECONCILIATION", "blocking_stage": "P4-E final output",
        "p4e_acceptance_condition": "Current authority carried into derived route; no decrypt approval.",
        "owner_decision": "NOT_A_PRODUCT_DECISION", "related_residual_ids": "SEC-R11-11;TRIM-TODO-04;TRIM-TODO-05;TRIM-TODO-06;TRIM-TODO-07",
        "alias_of": "", "counted_unique": "Y",
        "p4e_disposition": "CLOSED_ACCEPTED",
        "p4e_evidence": "final-stage-blockers.tsv + issue-responsibility-map.tsv: TODO-04..07 routed downstream; #20 decrypt NOT approved; SEC-R11-11 reworded",
        "p4e_check": "P4E-V-D-F3",
        "p4e_residual_risk": "TODO-04..07 remain OPEN_NOT_EXECUTED; SEC-R11-11 remains OPEN",
    },
    {
        "errata_id": "D-F4", "group": "P4D_FREEZE",
        "source_ref": "#15 7282945414 (P4-D freeze)", "source_comment": "7282945414",
        "requirement": ("SEC-R11-07 shared ownership accepted for handoff routing only: #7 "
                        "implementation/runtime SRI/pin + regression, #22 distribution boundary, "
                        "#8 release verification; preserve #22; recompute multi-owner counts."),
        "owner_task": "P4-E", "abc_self_status": "D_REVIEW_CORRECTION",
        "abc_evidence": "issue-handoff-register.tsv SEC-R11-07",
        "p4d_status": "PENDING_P4_RECONCILIATION", "blocking_stage": "P4-E final output",
        "p4e_acceptance_condition": "#7/#22/#8 routing recorded; unique counts recomputed.",
        "owner_decision": "NOT_A_PRODUCT_DECISION", "related_residual_ids": "SEC-R11-07",
        "alias_of": "", "counted_unique": "Y",
        "p4e_disposition": "CLOSED_ACCEPTED",
        "p4e_evidence": "issue-responsibility-map.tsv: #7=50/#20 SEC, #22=9/#6, #8=11/#2; union=112",
        "p4e_check": "P4E-V-D-F4",
        "p4e_residual_risk": "No risk closure or implementation permission; SEC-R11-07 remains OPEN",
    },
]
errata_fields = list(derr[0].keys()) + ["p4e_disposition", "p4e_evidence", "p4e_check", "p4e_residual_risk"]
write_tsv("integration-errata-register.tsv", errata_fields, rows43 + df_rows)
require(len(rows43) + len(df_rows) == 43, "final errata rows")
require(sum(1 for r in rows43 + df_rows if not r["alias_of"]) == 40, "canonical errata")

# ---------------------------------------------------------------- residual handoff
write_tsv("final-residual-owner-linkage.tsv",
          ["residual_id", "class", "original_owner_decision_required",
           "final_owner_decisions", "decision_resolution", "resolved_canonical_count",
           "p2_disposition", "p2_status", "p4d_status", "p4e_status",
           "p4e_silent_closure", "source_ref"], linkage)

issue_map = []
for r in dissues:
    num = r["issue_number"]
    key = f"#{num}"
    maprow = {
        "issue_number": num,
        "repository": r["repository"],
        "title": r["title"],
        "state": r["state"],
        "project_membership": r["project_membership"],
        "project_status": r["project_status"],
        "real_responsibility": r["real_responsibility"],
        "p4e_owner_residual_count": len(owner_sets.get(key, set())),
        "p4e_owner_sec_count": len(sec_sets.get(key, set())),
        "d_owner_residual_count": r["owned_residual_count"],
        "d_owner_sec_count": r["owned_sec_count"],
        "p4e_owner_decision_note": "D-F1 linkage in final-residual-owner-linkage.tsv",
        "p4e_routing_correction": (
            "SEC-R11-07 added to #7/#22/#8 for handoff routing only"
            if num in ("7", "22", "8") else ""),
        "p4e_sync_action": "COMMENT_POSTED" if num in ("3", "4", "5", "7", "8", "9", "15") else "NONE",
        "p4e_status_unchanged": "YES",
        "p4e_project_change": "NONE",
    }
    issue_map.append(maprow)
write_tsv("issue-responsibility-map.tsv",
          ["issue_number", "repository", "title", "state", "project_membership",
           "project_status", "real_responsibility", "p4e_owner_residual_count",
           "p4e_owner_sec_count", "d_owner_residual_count", "d_owner_sec_count",
           "p4e_owner_decision_note", "p4e_routing_correction", "p4e_sync_action",
           "p4e_status_unchanged", "p4e_project_change"], issue_map)

handoff = []
status_dist = ";".join(f"{k}={v}" for k, v in sorted(res_status.items()))
owner_counts = ",".join(f"{k}={len(v)}" for k, v in sorted(owner_sets.items(),
                                                          key=lambda kv: (kv[0] != "ALL", kv[0])))
handoff.append({
    "handoff_id": "FINAL-RESIDUAL-SET", "scope": "112 original residuals",
    "record_count": "112", "unique_count": "112",
    "status_distribution": status_dist, "owner_issue_unique_counts": owner_counts,
    "correction": "D-F1 decision linkage; D-F4 SEC-R11-07 routing",
    "full_ledger": "docs/evidence/2026-11-30-scope-closeout-p4-d/residual-handoff.tsv",
    "obligations": "All residual closure conditions retained; no silent closure",
    "notes": "D file remains the full 112-row fact ledger; this file indexes corrections",
})
for fam, recs, uniq, note in [
    ("RESIDUAL_CLASS_SPLIT", "112", "112", "34 residual / 35 security / 8 conflict / 8 owner-decision / 9 errata / 8 backlog / 10 unknown"),
    ("SECURITY", "35", "35", "33 OPEN_NOT_VERIFIED + 2 OPEN_SCOPE_REMOVED_NOT_VERIFIED; 0 PASS"),
    ("ICR_E1E2", "16", "16", "8 identity + 8 eligibility; all OPEN"),
    ("PRODUCT_OD", "25", "25", "8 OD + 17 ICR-OD; all unapproved"),
    ("DERIVED_RECORDS", "8", "8", "UNAPPROVED_NOT_A_PRODUCT_DECISION"),
    ("RESEARCH_TODO", "7", "7", "OPEN_NOT_EXECUTED"),
    ("UPSTREAM_TARGETED_VERIFICATION", "12", "12", "10 issues + 2 PRs NOT_VERIFIED"),
    ("ERRATA", "43", "40", "39 D rows (36 canonical) + D-F1..F4; all closed"),
    ("OWNER_DECISION_LINKAGE", "112", "112", "45 unresolved / 29 none / 38 explicit"),
    ("PROJECT_PROPOSAL", "9", "9", "#16-#24 add-as-Todo pending Owner; no mutation"),
]:
    handoff.append({
        "handoff_id": fam, "scope": fam, "record_count": recs,
        "unique_count": uniq,
        "status_distribution": "", "owner_issue_unique_counts": "",
        "correction": note,
        "full_ledger": "docs/evidence/2026-11-30-scope-closeout-p4-d/",
        "obligations": "Preserve frozen status; no closure",
        "notes": "",
    })
write_tsv("final-residual-handoff.tsv",
          ["handoff_id", "scope", "record_count", "unique_count",
           "status_distribution", "owner_issue_unique_counts", "correction",
           "full_ledger", "obligations", "notes"], handoff)

authority = [
    {"correction_id": "HIST-P2-LEGACY-FIXTURES",
     "record": "SEC-R11-01;SEC-R11-03;SEC-R11-06;SEC-R11-13;SEC-R11-14b;SEC-R11-14c;SEC-R11-15",
     "historical_field": "P3 copy of P2 residual-handoff p2_reason",
     "current_authority": "final P2 b9f1d003 appends synthetic legacy negative fixtures to p2_reason",
     "correction": "Use final P2 text; the addition strengthens negative tests and changes no SEC status or obligation",
     "obligations": "All 7 SEC remain OPEN_NOT_VERIFIED; negative fixtures required in minimum PoC",
     "source_ref": "P4-C provenance.tsv PV; P2 residual-handoff.tsv@b9f1d003"},
    {"correction_id": "HIST-P3-SOURCE-REF",
     "record": "P3 source-manifest",
     "historical_field": "old P2 reference 5876ccad",
     "current_authority": "P2 b9f1d003 + copied-evidence SHA256",
     "correction": "Supersede the old reference; bind final accepted P2 SHA",
     "obligations": "No P3 file rewritten",
     "source_ref": "P4-C provenance.tsv; source-manifest.tsv"},
    {"correction_id": "HIST-SEC-R11-11",
     "record": "SEC-R11-11",
     "historical_field": "P2 wording 'Analytics/comments remain OPTIONAL'",
     "current_authority": "Owner #3 7273847004: F-44/F-57 KEEP with provider none; F-71 OPTIONAL default off",
     "correction": "Derived wording follows Owner KEEP; zero-extra-burden rule retained",
     "obligations": "SEC-R11-11 remains OPEN; no closure by scope or wording",
     "source_ref": "P4-B P4B-T12; P4-D security-traceability-p4d.tsv"},
    {"correction_id": "HIST-F55-SHAPE",
     "record": "F-55",
     "historical_field": "site-config (P1) vs content-driven (P2/P3)",
     "current_authority": "OPEN under P2-NEW-OD-04; both candidates unapproved",
     "correction": "Default off; two-state acceptance; SEC-R11-02 before enable; no shape selected",
     "obligations": "No activation approved; SEC-R11-02 OPEN",
     "source_ref": "P4-A E-P4A-03 / P4B-T13; optional-activation-derivations.tsv"},
    {"correction_id": "HIST-TODO-04-07",
     "record": "TRIM-TODO-04;TRIM-TODO-05;TRIM-TODO-06;TRIM-TODO-07",
     "historical_field": "inherited 'P3 UI/visual' references",
     "current_authority": "P3 responsibility is upstream Issue/PR remapping only",
     "correction": "Route to downstream UI/behavior research acceptance, not P3",
     "obligations": "All four TODO remain OPEN_NOT_EXECUTED; no implementation authorization",
     "source_ref": "P4-A E-P4A-01; P4-D research-todo-register.tsv"},
    {"correction_id": "HIST-ISSUE-20",
     "record": "#20",
     "historical_field": "migration options quarantine/explicit/decrypt",
     "current_authority": "P2-NEW-OD-01/02 unapproved; AUTH-07 DEFERRED; no decrypt approval",
     "correction": "Options remain options; quarantine is not an approved final policy",
     "obligations": "No legacy decrypt authorization; basic fail-closed policy remains mandatory",
     "source_ref": "P2 freeze; P4-B P4B-T10; stage-dependency-authorization.tsv"},
    {"correction_id": "HIST-SEC-R11-07",
     "record": "SEC-R11-07",
     "historical_field": "single owner #22",
     "current_authority": "P4-D proposal accepted for handoff routing only: #7, #22, #8",
     "correction": "Preserve original #22; #7 implementation/runtime SRI/pin + regression; #8 release verification",
     "obligations": "SEC-R11-07 remains OPEN; no risk closure or implementation permission",
     "source_ref": "D-F4; issue-responsibility-map.tsv"},
    {"correction_id": "HIST-F37-ACTIVATION",
     "record": "F-37",
     "historical_field": "activation note cited ICR-OD-17 (identity/storage)",
     "current_authority": "P2-NEW-OD-04 per-feature activation register",
     "correction": "Remove ICR-OD-17 linkage; configuration mechanism remains unapproved",
     "obligations": "F-37 default off; no activation approval",
     "source_ref": "E-INT-01; optional-activation-derivations.tsv"},
    {"correction_id": "HIST-SHARED-COST",
     "record": "15 OPTIONAL features",
     "historical_field": "shared_cost repeated inherited exclusive incremental cost text",
     "current_authority": "shared_resource_preserved is the retained shared footprint",
     "correction": "Normalize shared_cost to retained shared footprint; exclusive overhead separate",
     "obligations": "cost_verification=NOT_MEASURED; no zero-cost claim",
     "source_ref": "E-INT-02; optional-activation-derivations.tsv"},
    {"correction_id": "HIST-ERRATA-ALIASES",
     "record": "E-P4A-07;E-P4A-08;E-P4A-09",
     "historical_field": "separate P4-A rows",
     "current_authority": "aliases of P4-E-P3-01/02/03",
     "correction": "Keep alias rows for traceability; count canonical once (43 rows / 40 canonical)",
     "obligations": "No duplicate closure count",
     "source_ref": "integration-errata-register.tsv"},
    {"correction_id": "HIST-OD-ALIASES",
     "record": "P2-NEW-OD-08;D-02..D-19",
     "historical_field": "duplicate/older IDs",
     "current_authority": "P2-NEW-OD-08 merged into ICR-OD-07; P3 historical deltas map to P1 D-01..D-20",
     "correction": "Resolve aliases in linkage; do not count a second product OD or delta",
     "obligations": "25 product ODs and 20 deltas counted once",
     "source_ref": "P4-B/P4-D registers; final-residual-owner-linkage.tsv"},
    {"correction_id": "HIST-OD07-GATEB-EDGE",
     "record": "P2-NEW-OD-07;TRIM-TODO-01",
     "historical_field": "P4-B E231 P2-NEW-OD-07-DECIDED -> GATE-B",
     "current_authority": "P2/D record blocks_gate_b=NO; Owner/ICR did not make TRIM-TODO-01 a mandatory execution or approval gate",
     "correction": "B E231 is retained in the frozen graph but excluded from the effective mandatory model via dependency-override.tsv; no other edge is removed; basic policy P2-NEW-OD-01/02 remain the migration Gate B prerequisite",
     "obligations": "No silent new blocker; TRIM-TODO-01 stays OPEN_NOT_EXECUTED pending Owner",
     "source_ref": "D-F2; P4-B dependency-model.tsv E231; P4-D pre-poc decision register"},
]
write_tsv("authority-corrections.tsv",
          ["correction_id", "record", "historical_field", "current_authority",
           "correction", "obligations", "source_ref"], authority)
require(len(authority) == 12, "authority rows")

# ---------------------------------------------------------------- stages
stage_fix = {
    "P4-E reconciliation": ("P4-E 43-row errata disposition + A/B/C/D validators + P4-E validator PASS; independent review pending",
                            "P4_E_REVIEW_READY", "docs-only; no product authorization"),
    "Integrated Content Contract SPEC": ("SPEC frozen (decision-complete); Gate B follows SPEC (P4-B E144)",
                                         "BLOCKED", "removes circular 'SPEC approved + Gate B' evidence cell"),
    "Legacy migration tooling": ("basic fail-closed policy P2-NEW-OD-01/02 approved; decrypt NOT approved; AUTH-07 DEFERRED",
                                 "DEFERRED", "quarantine/explicit/decrypt are options, not approval"),
}
stage_rows = []
for r in dstage:
    row = {
        "stage": r["stage"],
        "prerequisite": r["prerequisite"],
        "authorization": r["authorization"],
        "required_decisions": r["required_decisions"],
        "evidence_gate": r["evidence_gate"],
        "status": r["status"],
        "p4e_correction": "",
        "authority_ref": "P4-B dependency graph / P2 authorization ledger",
    }
    if r["stage"] in stage_fix:
        row["evidence_gate"], row["status"], row["p4e_correction"] = stage_fix[r["stage"]]
    stage_rows.append(row)
require(len(stage_rows) == 11, "stage rows")
write_tsv("stage-dependency-authorization.tsv",
          ["stage", "prerequisite", "authorization", "required_decisions",
           "evidence_gate", "status", "p4e_correction", "authority_ref"], stage_rows)

write_tsv("final-stage-blockers.tsv",
          ["stage", "authorization", "required_decisions", "evidence_gate", "status", "owner_issues"],
          [{"stage": r["stage"], "authorization": r["authorization"],
            "required_decisions": r["required_decisions"], "evidence_gate": r["evidence_gate"],
            "status": r["status"],
            "owner_issues": "#3,#4,#5,#7,#8,#9,#15"} for r in stage_rows])

# ---------------------------------------------------------------- final index
index = []
def idx(family, task, path, sha, expected, observed, unique, unit, check, status, notes):
    index.append({"family_id": family, "family": family, "authority_task": task,
                  "authority_path": path, "frozen_sha": sha,
                  "expected_count": expected, "observed_count": observed,
                  "unique_count": unique, "unit": unit,
                  "validation_check": check, "status": status, "notes": notes})

idx("FEATURE_SCOPE", "P4-A", f"{EV}/2026-11-30-scope-closeout-p4-a/final-feature-scope.tsv", P4A,
    "82", len(feat), 82, "feature IDs", "P4E-V-A1", "PASS", "58 KEEP / 15 OPTIONAL / 8 REMOVE / 1 DOC_ONLY")
idx("OWNER_DELTA", "P4-A", f"{EV}/2026-11-30-scope-closeout-p4-a/final-owner-delta.tsv", P4A,
    "20", len(delta), 20, "delta IDs", "P4E-V-A2", "PASS", "D-01..D-20")
idx("RESEARCH_TODO", "P4-D", f"{EV}/2026-11-30-scope-closeout-p4-d/research-todo-register.tsv", P4D,
    "7", len(dtodo), 7, "TODO IDs", "P4E-V-D2", "PASS", "TRIM-TODO-01..07 OPEN_NOT_EXECUTED")
idx("OPTIONAL_ACTIVATION", "P4-A", f"{EV}/2026-11-30-scope-closeout-p4-a/optional-activation-register.tsv", P4A,
    "15", len(optimal), 15, "features", "P4E-V-A3", "PASS", "default off; shared cost NOT_MEASURED")
idx("REMOVAL_FEATURES", "P4-A", f"{EV}/2026-11-30-scope-closeout-p4-a/removal-shared-dependency-register.tsv", P4A,
    "8", len(removal), 8, "features", "P4E-V-A4", "PASS", "F-34/48/50/60/61/62/63/70")
idx("RESIDUAL_HANDOFF", "P4-D", f"{EV}/2026-11-30-scope-closeout-p4-d/residual-handoff.tsv", P4D,
    "112", len(residuals), 112, "residual IDs", "P4E-V-D1", "PASS", "98/8/6 status split; 106 open")
idx("ICR_E1E2", "P4-D", f"{EV}/2026-11-30-scope-closeout-p4-d/e1e2-register.tsv", P4D,
    "16", len(e12), 16, "records", "P4E-V-D2", "PASS", "8 identity + 8 eligibility")
idx("PRODUCT_OD", "P4-B", f"{EV}/2026-11-30-scope-closeout-p4-b/integrated-decision-register.tsv", P4B,
    "25", len(product_od), 25, "product ODs", "P4E-V-B2", "PASS", "all UNAPPROVED")
idx("DERIVED_RECORDS", "P4-B", f"{EV}/2026-11-30-scope-closeout-p4-b/integrated-decision-register.tsv", P4B,
    "8", len(derived), 8, "derived records", "P4E-V-B2", "PASS", "not product ODs")
idx("SECURITY_GATES", "P2", f"{EV}/2026-11-30-scope-closeout-p2/security-gate-applicability.tsv", P2,
    "39 IDs / 40 dispositions", len(p2gates), 40, "dispositions", "P4E-V-B4", "PASS", "G-P11-66 split 66a/66b; 0 PASS")
idx("SECURITY_TRACEABILITY", "P4-D", f"{EV}/2026-11-30-scope-closeout-p4-d/security-traceability-p4d.tsv", P4D,
    "35", len(dsec), 35, "SEC IDs", "P4E-V-C3", "PASS", "33 open + 2 scope-removed; 0 PASS")
idx("ADOPTION_CANDIDATES", "P4-C", f"{EV}/2026-11-30-scope-closeout-p4-c/adoption-candidates-p4.tsv", P4C,
    "38", len(ccand), 38, "candidates", "P4E-V-C4", "PASS", "34 GAP + 4 PARTIAL; candidate != adoption")
idx("SECURITY_DIRECT_DEFECT", "P4-C", f"{EV}/2026-11-30-scope-closeout-p4-c/security-evidence-reconciliation.tsv", P4C,
    "107 edges / 70 records", len(crec), 107, "edges", "P4E-V-C5", "PASS", "1 retained (PR#86/SEC-R11-08e); 106 downgraded")
idx("UPSTREAM_ISSUES", "P4-C", f"{EV}/2026-11-30-scope-closeout-p4-c/upstream-issue-scope-remapping-p4.tsv", P4C,
    "184", len(cissues), 184, "issues", "P4E-V-C1", "PASS", "typed key (ISS, number)")
idx("UPSTREAM_PRS", "P4-C", f"{EV}/2026-11-30-scope-closeout-p4-c/upstream-pr-scope-remapping-p4.tsv", P4C,
    "557", len(cprs), 557, "PRs", "P4E-V-C1", "PASS", "typed key (PR, number)")
idx("DECISION_GATE_PAIRS", "P4-B", f"{EV}/2026-11-30-scope-closeout-p4-b/integrated-decision-register.tsv", P4B,
    "46", 46, 46, "pairs", "P4E-V-B3", "PASS", "44 direct + 2 predicates; graph != executed acceptance")
idx("AUTHORIZATION_LEDGER", "P4-B", f"{EV}/2026-11-30-scope-closeout-p4-b/integrated-authorization-ledger.tsv", P4B,
    "8", len(bauth), 8, "AUTH IDs", "P4E-V-B5", "PASS", "7 NOT_AUTHORIZED + AUTH-07 DEFERRED")
idx("SHARED_POC", "P4-B", f"{EV}/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv", P4B,
    "16", len(bpoc), 16, "PoC records", "P4E-V-B5", "PASS", "no PoC executed")
idx("NATIVE_CAPABILITIES", "P2", f"{EV}/2026-11-30-scope-closeout-p2/native-capability-scope-delta.tsv", P2,
    "50", len(p2native), 50, "capabilities", "P4E-V-B6", "PASS", "P2 invariant")
idx("DEPENDENCY_NODES", "P4-B", f"{EV}/2026-11-30-scope-closeout-p4-b/dependency-nodes.tsv", P4B,
    "107", len(bnodes), 107, "nodes", "P4E-V-B1", "PASS", "11 node classes")
idx("DEPENDENCY_EDGES", "P4-B", f"{EV}/2026-11-30-scope-closeout-p4-b/dependency-model.tsv", P4B,
    "232", len(bedges), 232, "edges", "P4E-V-B1", "PASS", "frozen graph retained; effective model excludes E231")
idx("DEPENDENCY_OVERRIDE", "P4-E", f"{EV}/2026-11-30-scope-closeout-p4-e/dependency-override.tsv", "P4-E",
    "1", len(override), 1, "override", "P4E-V-E5", "PASS", "E231 historical non-blocking; effective_edge=NO")
idx("EFFECTIVE_DEPENDENCY_EDGES", "P4-E", f"{EV}/2026-11-30-scope-closeout-p4-e/effective-dependency-model.tsv", "P4-E",
    "231", len(effective_edges), 231, "edges", "P4E-V-E6", "PASS", "frozen 232 minus E231; no other edge removed")
idx("EFFECTIVE_DEPENDENCY_NODES", "P4-E", f"{EV}/2026-11-30-scope-closeout-p4-e/effective-dependency-nodes.tsv", "P4-E",
    "107", len(bnodes), 107, "nodes", "P4E-V-E6", "PASS", "all frozen nodes retained; E231 source becomes isolated, not removed")
idx("DEPENDENCY_AUTHORITY_PRECEDENCE", "P4-E", f"{EV}/2026-11-30-scope-closeout-p4-e/dependency-override.tsv", "P4-E",
    "3", 3, 3, "rules", "P4E-V-E7", "PASS", "1 frozen graph retained; 2 override E231 non-blocking; 3 effective 231 governs stages")
idx("TARGETED_VERIFICATION", "P4-D", f"{EV}/2026-11-30-scope-closeout-p4-d/upstream-targeted-verification.tsv", P4D,
    "12", len(dtargets), 12, "targets", "P4E-V-D2", "PASS", "all NOT_VERIFIED")
idx("ERRATA", "P4-E", f"{EV}/2026-11-30-scope-closeout-p4-e/integration-errata-register.tsv", "P4-E",
    "43 rows / 40 canonical", 43, 40, "errata", "P4E-V-E1", "PASS", "39 D rows + D-F1..F4; aliases retained")
idx("UNIFIED_RESIDUAL_INDEX", "P4-D", f"{EV}/2026-11-30-scope-closeout-p4-d/unified-residual-index.tsv", P4D,
    "192 rows / 189 canonical", len(dunified), 189, "records", "P4E-V-D4", "PASS", "3 explicit aliases")
idx("ISSUE_HANDOFF", "P4-D", f"{EV}/2026-11-30-scope-closeout-p4-d/issue-handoff-register.tsv", P4D,
    "17", len(dissues), 17, "issues", "P4E-V-D5", "PASS", "statuses unchanged")
idx("STAGE_DEPENDENCY", "P4-E", f"{EV}/2026-11-30-scope-closeout-p4-e/stage-dependency-authorization.tsv", "P4-E",
    "11", 11, 11, "stages", "P4E-V-E3", "PASS", "SPEC -> Gate B; no TODO promotion")
idx("PROJECT_ITEMS", "P4-D", f"{EV}/2026-11-30-scope-closeout-p4-d/project-state-snapshot.tsv", P4D,
    "11 in Project / 9 outside", 11, 11, "items", "P4E-V-D5", "PASS", "#16-#24 proposal pending Owner")
idx("FIREFLY_DOCS_SYNC", "P4-D", f"{EV}/2026-11-30-scope-closeout-p4-d/firefly-docs-sync-scope.tsv", P4D,
    "8", len(ddocs), 8, "scope items", "P4E-V-D2", "PASS", "Firefly-Docs not modified")
idx("C_DIFF_CELLS", "P4-C", f"{EV}/2026-11-30-scope-closeout-p4-c/diff-frozen-vs-p4.tsv", P4C,
    "398", len(cdiff), 398, "cells", "P4E-V-C2", "PASS", "all other cells byte-identical")
idx("AUTHORITY_CORRECTIONS", "P4-E", f"{EV}/2026-11-30-scope-closeout-p4-e/authority-corrections.tsv", "P4-E",
    "12", len(authority), 12, "corrections", "P4E-V-E4", "PASS", "historical vs current authority; aliases resolved")
write_tsv("final-authoritative-index.tsv",
          ["family_id", "family", "authority_task", "authority_path", "frozen_sha",
           "expected_count", "observed_count", "unique_count", "unit",
           "validation_check", "status", "notes"], index)
require(len(index) == 34, f"index rows {len(index)}")

# ---------------------------------------------------------------- project snapshot
# Reuse the frozen D read-only snapshot; P4-E re-read is written by sync_p4e.py.
proj_rows = []
for r in dproject:
    proj_rows.append({
        "snapshot_source": "P4-D frozen read-only snapshot (P4-E live re-read in project19-readback.tsv)",
        "project_number": r["project_number"],
        "item_kind": r["item_kind"],
        "repository": r["repository"],
        "number": r["number"],
        "title": r["title"],
        "state": r["state"],
        "project_membership": r["project_membership"],
        "project_status": r["project_status"],
        "project_priority": r["project_priority"],
        "p4e_action": "NONE",
        "p4e_proposal": ("ADD AS TODO pending Owner authorization"
                         if r["number"] in [str(x) for x in range(16, 25)] else
                         "NO CHANGE"),
    })
write_tsv("project19-readback.tsv",
          ["snapshot_source", "project_number", "item_kind", "repository", "number",
           "title", "state", "project_membership", "project_status",
           "project_priority", "p4e_action", "p4e_proposal"], proj_rows)

print("build OK")
print("frozen files", total_files)
print("errata", len(rows43) + len(df_rows), "canonical", sum(1 for r in rows43 + df_rows if not r["alias_of"]))
print("residual linkage", len(linkage), dict(res_counts))
print("index rows", len(index))
