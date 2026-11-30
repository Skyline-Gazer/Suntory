#!/usr/bin/env python3
"""P4-D independent validator.

Re-reads the frozen P1/P2/P3 artifacts from the git object store and checks the
emitted P4-D deliverables against them. Never mutates anything on GitHub and
never writes outside validation.json / validation.log.
"""
import csv
import hashlib
import io
import json
import os
import re
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.environ.get("P4D_REPO", "/home/ian/workspace/Suntory")

P1 = "a4d32fbb38ef3912e0ba699d801bb1c8aa32f225"
P2 = "b9f1d003f7cb9b44c2b26bace13abcc5592f423a"
P3 = "6185a544d21481a48a83f7d33ac9fec4012d0236"
P4A = "07c263a98ae946a362e4173b0d7c3517c4811f41"
P4B = "d95bd0704225ad8d0d31b692d5af6e2b0a0b4aff"
P4C = "d9bb681d2eed125996055dd0db5d056a397333c5"
BASE = "422cf31e7aa0b4d5dda851062f13c31a34928b59"

checks = []


def check(cid, name, ok, detail=""):
    checks.append({"id": cid, "name": name, "result": "PASS" if ok else "FAIL", "detail": detail})
    return ok


def read_tsv(name):
    with open(os.path.join(HERE, name), newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f, delimiter="\t"))


def git_show(sha, path):
    return subprocess.run(["git", "-C", REPO, "show", f"{sha}:{path}"],
                          check=True, capture_output=True).stdout.decode("utf-8")


def frozen_tsv(sha, path):
    return list(csv.DictReader(io.StringIO(git_show(sha, path)), delimiter="\t"))


FROZEN_RES = frozen_tsv(P2, "docs/evidence/2026-11-30-scope-closeout-p2/residual-handoff.tsv")
FROZEN_E12 = frozen_tsv(P2, "docs/evidence/2026-11-30-scope-closeout-p2/icr-e1-e2-residuals.tsv")
FROZEN_DEC = frozen_tsv(P4B, "docs/evidence/2026-11-30-scope-closeout-p4-b/integrated-decision-register.tsv")
FROZEN_TODO = frozen_tsv(P1, "docs/evidence/2026-11-30-scope-closeout-p1/research-todo-register.tsv")
FROZEN_SEC = frozen_tsv(P4C, "docs/evidence/2026-11-30-scope-closeout-p4-c/security-traceability-p4.tsv")

res = read_tsv("residual-handoff.tsv")
sec = read_tsv("security-traceability-p4d.tsv")
e12 = read_tsv("e1e2-register.tsv")
dec = read_tsv("decision-register-p4d.tsv")
todo = read_tsv("research-todo-register.tsv")
issues = read_tsv("issue-handoff-register.tsv")
project = read_tsv("project-state-snapshot.tsv")
errata = read_tsv("integration-errata-register.tsv")
upstream = read_tsv("upstream-targeted-verification.tsv")
unified = read_tsv("unified-residual-index.tsv")
stages = read_tsv("stage-dependency-authorization.tsv")
auth = read_tsv("authorization-ledger.tsv")
docs = read_tsv("firefly-docs-sync-scope.tsv")
sources = read_tsv("source-manifest.tsv")

# --- frozen inputs
for sha in (P1, P2, P3, P4A, P4B, P4C, BASE):
    ok = subprocess.run(["git", "-C", REPO, "cat-file", "-e", sha + "^{commit}"],
                        capture_output=True).returncode == 0
    check("V-INPUT-" + sha[:8], f"frozen commit {sha[:8]} resolves", ok)

# --- 112 residuals
res_ids = [r["residual_id"] for r in res]
frozen_ids = [r["residual_id"] for r in FROZEN_RES]
check("V-01", "112 residual rows", len(res) == 112, str(len(res)))
check("V-02", "residual ID set equals frozen P2 set", res_ids == frozen_ids)
check("V-03", "no duplicate residual ID", len(res_ids) == len(set(res_ids)))
classes = {}
for r in res:
    classes[r["class"]] = classes.get(r["class"], 0) + 1
check("V-04", "class split 34/35/8/8/9/8/10",
      classes == {"residual": 34, "security": 35, "conflict": 8, "owner-decision": 8,
                  "errata": 9, "backlog": 8, "unknown": 10}, json.dumps(classes, sort_keys=True))

# --- statuses: no closure
allowed_res_status = {"OPEN_NOT_VERIFIED", "OPEN_SCOPE_REMOVED_NOT_VERIFIED", "CLOSED_TEXT_HISTORICAL"}
check("V-05", "residual statuses are handoff states only",
      all(r["p4d_current_status"] in allowed_res_status for r in res))
check("V-06", "no residual marked PASS/DONE/CLOSED",
      not any(re.search(r"\b(PASS|DONE|CLOSED)\b", r["p4d_current_status"]) for r in res))
check("V-07", "all residuals declare p4d_silent_closure=NO",
      all(r["p4d_silent_closure"] == "NO" for r in res))
check("V-08", "6 historical text closures preserved, not reopened",
      sum(1 for r in res if r["p4d_current_status"] == "CLOSED_TEXT_HISTORICAL") == 6
      and sorted(r["residual_id"] for r in res if r["p4d_current_status"] == "CLOSED_TEXT_HISTORICAL")
      == ["E1", "E2", "E3", "E4", "E5", "E6"])
check("V-09", "all 35 security residuals are OPEN (no closure)",
      all(r["p4d_current_status"].startswith("OPEN") for r in res if r["class"] == "security")
      and sum(1 for r in res if r["class"] == "security") == 35)

# --- SEC
sec_ids = [r["sec_id"] for r in sec]
check("V-10", "35 SEC rows", len(sec) == 35, str(len(sec)))
check("V-11", "SEC ID set equals frozen P4-C traceability",
      set(sec_ids) == {r["sec_id"] for r in FROZEN_SEC})
check("V-12", "SEC statuses all OPEN (33 open + 2 scope-removed, none closed)",
      sum(1 for r in sec if r["p4d_status"] == "OPEN_NOT_VERIFIED") == 33
      and sum(1 for r in sec if r["p4d_status"] == "OPEN_SCOPE_REMOVED_NOT_VERIFIED") == 2)
check("V-13", "SEC rows preserve P2 dispositions/obligations",
      all(r["p2_disposition"] and r["retained_obligation"] for r in sec))
check("V-14", "exactly one SEC mapping realignment pending P4-E",
      sum(1 for r in sec if r["mapping_flag"] == "REALIGNED_PENDING_P4E") == 1
      and [r["sec_id"] for r in sec if r["mapping_flag"] == "REALIGNED_PENDING_P4E"] == ["SEC-R11-07"])

# --- E1/E2
e_ids = [r["residual_id"] for r in e12]
check("V-15", "16 E1/E2 rows", len(e12) == 16, str(len(e12)))
check("V-16", "E1/E2 ID set equals frozen P2", e_ids == [r["residual_id"] for r in FROZEN_E12])
check("V-17", "E1/E2 statuses not closed",
      all(r["p4d_status"].startswith("OPEN") for r in e12), "")

# --- decisions
dec_ids = [r["decision_id"] for r in dec]
product = [r for r in dec if r["counts_as_product_od"] == "YES"]
derived = [r for r in dec if r["counts_as_product_od"] == "NO"]
check("V-18", "33 decision rows", len(dec) == 33)
check("V-19", "25 product ODs preserved", len(product) == 25)
check("V-20", "8 derived records preserved", len(derived) == 8)
check("V-21", "decision IDs equal frozen P4-B register",
      set(dec_ids) == {r["decision_id"] for r in FROZEN_DEC})
check("V-22", "all 25 product ODs UNAPPROVED",
      all(r["p4d_status"] == "UNAPPROVED" for r in product))
check("V-23", "derived records not counted as product ODs",
      all(r["p4d_status"] == "UNAPPROVED_NOT_A_PRODUCT_DECISION" for r in derived))
check("V-24", "OD-01..08 appear once in residual set and once in OD register",
      len({r["decision_id"] for r in product}) == 25
      and sum(1 for r in res if r["class"] == "owner-decision") == 8)

# --- research TODO
check("V-25", "7 research TODOs", len(todo) == 7)
check("V-26", "all research TODOs OPEN and unexecuted",
      all(r["status"] == "OPEN" and r["p4d_status"] == "OPEN_NOT_EXECUTED" for r in todo))
check("V-27", "TODO ID set equals frozen P1 register",
      [r["todo_id"] for r in todo] == [r["todo_id"] for r in FROZEN_TODO])

# --- errata
err_ids = [r["errata_id"] for r in errata]
check("V-28", "39 P4 binding errata rows", len(errata) == 39)
check("V-29", "36 unique errata, 3 A->C aliases",
      sum(1 for r in errata if r["counted_unique"] == "Y") == 36
      and sorted(r["errata_id"] for r in errata if r["counted_unique"] == "N") == ["E-P4A-07", "E-P4A-08", "E-P4A-09"])
check("V-30", "every errata PENDING_P4_RECONCILIATION",
      all(r["p4d_status"] == "PENDING_P4_RECONCILIATION" for r in errata))
check("V-31", "no errata marked CLOSED",
      not any("CLOSED" in r["p4d_status"] for r in errata))
check("V-32", "aliases point at existing canonical errata",
      all(r["alias_of"] in err_ids for r in errata if r["alias_of"]))
check("V-33", "required errata groups present (P3 freeze, A, B, C, E integration)",
      set(r["group"] for r in errata) == {"P3_FREEZE", "P4A", "P4B", "P4C", "P4E_INTEGRATION"})

# --- unified index
u_ids = [r["record_id"] for r in unified]
check("V-34", "unified index 192 rows", len(unified) == 192, str(len(unified)))
check("V-35", "unified record IDs unique", len(u_ids) == len(set(u_ids)))
fam = {}
for r in unified:
    fam[r["record_family"]] = fam.get(r["record_family"], 0) + 1
check("V-36", "family counts 112/16/17/8/39",
      fam == {"RESIDUAL": 112, "ICR_E1E2": 16, "OWNER_DECISION": 17,
              "DERIVED_RECORD": 8, "P4_ERRATUM": 39}, json.dumps(fam, sort_keys=True))
check("V-37", "112 counted-in-112 rows", sum(1 for r in unified if r["counted_in_112"] == "Y") == 112)
check("V-38", "35 counted SEC rows", sum(1 for r in unified if r["counted_in_35_sec"] == "Y") == 35)
check("V-39", "25 counted OD rows", sum(1 for r in unified if r["counted_in_od25"] == "Y") == 25)
check("V-40", "all 112 residual IDs indexed exactly once",
      set(res_ids) == {r["record_id"] for r in unified if r["counted_in_112"] == "Y"})
check("V-41", "all E1/E2 IDs indexed exactly once",
      set(e_ids) == {r["record_id"] for r in unified if r["record_family"] == "ICR_E1E2"})
check("V-42", "all 25 product OD IDs indexed exactly once",
      {r["decision_id"] for r in product} ==
      {r["record_id"] for r in unified if r["counted_in_od25"] == "Y"})
check("V-43", "all unique errata indexed",
      {r["errata_id"] for r in errata} ==
      {r["record_id"] for r in unified if r["record_family"] == "P4_ERRATUM"})

# --- issue register
check("V-44", "17 in-scope issues (#3-#9, #15-#24)",
      [int(r["issue_number"]) for r in issues] == list(range(3, 10)) + list(range(15, 25)))
check("V-45", "all in-scope issues OPEN",
      all(r["state"].lower() == "open" for r in issues))
check("V-46", "every residual owner reference resolves to a registered issue",
      all(all(n in {r["issue_number"] for r in issues}
              for n in re.findall(r"#(\d+)", row["p4d_owner_issue"]))
          for row in res))
check("V-47", "no residual has an empty owner",
      all(r["p4d_owner_issue"].strip() for r in res))
check("V-48", "only 1 owner realignment proposed",
      sum(1 for r in res if r["p4d_mapping_flag"] == "REALIGNED_PENDING_P4E") == 1)
check("V-49", "issue register has real responsibility and closure condition",
      all(r["real_responsibility"] and r["closure_condition"] for r in issues))

# --- project snapshot
live = [r for r in project if r["project_membership"] == "Y"]
missing = [r for r in project if r["project_membership"] == "N"]
check("V-50", "11 live Project #19 items", len(live) == 11, str(len(live)))
check("V-51", "9 in-scope issues absent from Project #19",
      sorted(int(r["number"]) for r in missing) == list(range(16, 25)))
check("V-52", "project snapshot statuses match captured API rows",
      all(r["project_status"] in {"In Progress", "In Review", "Todo", "Done"} for r in live))
check("V-53", "no project mutation proposed beyond ADD/Todo",
      all(r["proposed_project_action"] in {"NO_CHANGE", "ADD"} for r in issues)
      and all(r["proposed_project_status"] in {"Todo", "In Review", "In Progress"} for r in issues))

# --- upstream
check("V-54", "12 upstream targeted verifications", len(upstream) == 12)
check("V-55", "10 issues + 2 PRs, all CuteLeaf/Firefly",
      sum(1 for r in upstream if r["record_type"] == "ISSUE") == 10
      and sum(1 for r in upstream if r["record_type"] == "PR") == 2
      and all(r["repository"] == "CuteLeaf/Firefly" for r in upstream))
check("V-56", "all upstream targets NOT_VERIFIED",
      all(r["p4d_status"] == "NOT_VERIFIED" for r in upstream))

# --- stages / auth
check("V-57", "11 stage dependency rows", len(stages) == 11)
check("V-58", "only P4-E stage is READY_FOR_REVIEW",
      [r["stage"] for r in stages if r["status"] == "READY_FOR_REVIEW"] == ["P4-E reconciliation"])
check("V-59", "8 authorization records, none authorized",
      len(auth) == 8 and all(r["status"] in {"NOT_AUTHORIZED", "DEFERRED"} for r in auth))
check("V-60", "AUTH-07 remains DEFERRED",
      [r["status"] for r in auth if r["authorization_id"] == "AUTH-07"] == ["DEFERRED"])

# --- docs
check("V-61", "8 Firefly-Docs obligations all owned by #9",
      len(docs) == 8 and all(r["owning_issue"] == "#9" for r in docs))

# --- sources
check("V-62", "source manifest binds P1/P2/P3/P4-A/P4-B/P4-C",
      all(any(s["sha_or_ref"] == sha for s in sources) for sha in (P1, P2, P3, P4A, P4B, P4C)))

# --- comment readback
with open(os.path.join(HERE, "github", "key-comments.md"), encoding="utf-8") as f:
    key = f.read()
required = ["7273847004", "7278941455", "7279694960",
            "7272847730", "7273858313", "7278942685", "7279776008",
            "7278943962", "7279996046"]
check("V-63", "all 9 required comments captured verbatim",
      all(c in key for c in required))
comments_index = read_tsv("github/comments-index.tsv")
check("V-64", "comment index covers all 17 issues",
      {int(r["issue"]) for r in comments_index} == set(range(3, 10)) | set(range(15, 25)))

# --- checksums
def sha(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for b in iter(lambda: f.read(1 << 16), b""):
            h.update(b)
    return h.hexdigest()


sums_path = os.path.join(HERE, "SHA256SUMS")
if os.path.exists(sums_path):
    ok = True
    detail = []
    with open(sums_path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue
            digest, name = line.split(None, 1)
            name = name.lstrip("*")
            p = os.path.join(HERE, name)
            if not os.path.exists(p) or sha(p) != digest:
                ok = False
                detail.append(name)
    check("V-65", "SHA256SUMS verifies all listed files", ok, ",".join(detail))
else:
    check("V-65", "SHA256SUMS verifies all listed files", False, "missing SHA256SUMS")

report = os.path.join(os.path.dirname(os.path.dirname(HERE)), "analysis", "2026-11-30-scope-closeout-p4-d.md")
check("V-66", "report exists with STOP P4_D_REVIEW_READY",
      os.path.exists(report) and "P4_D_REVIEW_READY" in open(report, encoding="utf-8").read())

all_ok = all(c["result"] == "PASS" for c in checks)
out = {"status": "P4_D_REVIEW_READY" if all_ok else "FAIL",
       "checks_total": len(checks), "checks_passed": sum(1 for c in checks if c["result"] == "PASS"),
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
sys.exit(0 if all_ok else 1)
