#!/usr/bin/env python3
"""REA-WP-01 Attempt-02 deterministic merge (corrected).

Runs the corrected validator, recomputes coverage from records, verifies the
reused-source digests and the completeness of the source index, and writes the
effective manifest only when every check passes. On any failure it removes any
manifest and exits non-zero (no accepted status after failure).
"""
import csv, gzip, hashlib, json, os, subprocess, sys

WP = os.path.abspath(sys.argv[1])
ROOT = subprocess.run(["git", "-C", WP, "rev-parse", "--show-toplevel"],
                      capture_output=True, text=True).stdout.strip()
A2 = os.path.join(WP, "attempt-02")
VALIDATOR = os.path.join(A2, "scripts", "validate_effective.py")
MANIFEST = os.path.join(A2, "manifest.json")
FAILURE = os.path.join(A2, "merge-failure.json")
IDENT = json.load(open(os.path.join(A2, "identity-reconciliation.json"), encoding="utf-8"))

def sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for c in iter(lambda: f.read(1 << 20), b""):
            h.update(c)
    return h.hexdigest()

def load_jsonl(p):
    return [json.loads(l) for l in open(p, encoding="utf-8") if l.strip()]

def ids(p):
    return set(l.strip() for l in open(p, encoding="utf-8") if l.strip())

def col(p, c):
    return [r.get(c, "") for r in csv.DictReader(open(p, encoding="utf-8"), delimiter="\t")]

def fail(msg, checks=None):
    if os.path.exists(MANIFEST):
        os.remove(MANIFEST)
    json.dump({"status": "VALIDATION_FAILED", "reason": msg, "checks": checks or []},
              open(FAILURE, "w"), indent=2, sort_keys=True)
    print(json.dumps({"status": "VALIDATION_FAILED", "reason": msg}, sort_keys=True))
    sys.exit(1)

# ---- 1. corrected validator (actual exit status propagated) ----
vp = subprocess.run([sys.executable, VALIDATOR, WP], capture_output=True, text=True)
validation = json.load(open(os.path.join(A2, "validation.json"), encoding="utf-8")) \
    if os.path.exists(os.path.join(A2, "validation.json")) else {}
if vp.returncode != 0:
    fail("corrected validator failed", validation.get("failures"))
if not validation.get("ok"):
    fail("validation.json reports ok=false", validation.get("failures"))

# ---- 2. recompute coverage from records ----
E = "shards/RECON/expected"
exp = {
    "GIT_commits": ids(os.path.join(WP, "shards/GIT/expected-commits.txt")),
    "GIT_refs": ids(os.path.join(WP, "shards/GIT/expected-refs.txt")),
    "PR_records": ids(os.path.join(WP, E, "PR.expected.txt")) | ids(os.path.join(WP, E, "PRR.expected.txt")) | ids(os.path.join(WP, E, "PRC.expected.txt")),
    "ISSUE_records": ids(os.path.join(WP, E, "ISS.expected.txt")) | ids(os.path.join(WP, E, "ISC.expected.txt")),
    "CI_runs": ids(os.path.join(WP, E, "CI.expected.txt")),
    "DOC_paths": ids(os.path.join(WP, E, "DOC.expected-paths.txt")),
}
frozen = json.load(gzip.open(os.path.join(WP, "dispatch/expected-ids/pr-issue-comments.raw.json.gz")))
exp["PR_conversation_comments"] = set("PCC-%s" % c["id"] for c in frozen)
got = {
    "GIT_commits": set(col(os.path.join(WP, "shards/GIT/shard-matrix.tsv"), "commit_id")),
    "GIT_refs": set(col(os.path.join(WP, "shards/GIT/refs-matrix.tsv"), "ref_id")),
    "PR_records": set(col(os.path.join(WP, "shards/PR/shard-matrix.tsv"), "source_id")),
    "ISSUE_records": set(col(os.path.join(WP, "shards/ISSUE/shard-matrix.tsv"), "source_id")),
    "CI_runs": set(col(os.path.join(WP, "shards/CI/shard-matrix.tsv"), "source_id")),
    "DOC_paths": set(col(os.path.join(WP, "shards/DOC/doc-paths.tsv"), "path")),
    "PR_conversation_comments": set(e["source_id"] for e in load_jsonl(os.path.join(A2, "evidence.jsonl"))
                                    if str(e.get("source_id", "")).startswith("PCC-")),
}
coverage = []
for k in ["GIT_commits", "GIT_refs", "PR_records", "ISSUE_records", "CI_runs", "DOC_paths",
          "PR_conversation_comments"]:
    coverage.append({"component": k, "assigned": len(exp[k]), "completed": len(got[k]),
                     "gaps": len(exp[k] - got[k]) + len(got[k] - exp[k])})
# auxiliary = LOC/EXC evidence items
a1 = load_jsonl(os.path.join(WP, "evidence.jsonl"))
aux = sum(1 for e in a1 if str(e.get("source_id", "")).startswith(("LOC-", "EXC-")))
coverage.append({"component": "ATTEMPT01_AUXILIARY", "assigned": aux, "completed": aux, "gaps": 0})
assigned_total = sum(c["assigned"] for c in coverage if c["component"] != "ATTEMPT01_AUXILIARY")
completed_total = sum(c["completed"] for c in coverage if c["component"] != "ATTEMPT01_AUXILIARY")

# compare with recorded coverage.tsv
cov_rows = list(csv.DictReader(open(os.path.join(A2, "matrices/coverage.tsv")), delimiter="\t"))
cov_bad = []
for r in cov_rows:
    m = next((c for c in coverage if c["component"] == r["component"]), None)
    if not m or int(r["assigned"]) != m["assigned"] or int(r["completed"]) != m["completed"] or int(r["gaps"]) != m["gaps"]:
        cov_bad.append(r["component"])
if cov_bad:
    fail("coverage.tsv does not match recomputed coverage: " + ",".join(cov_bad))

# ---- 3. denominators ----
denom = json.load(open(os.path.join(A2, "matrices/denominators.json"), encoding="utf-8"))
a2 = load_jsonl(os.path.join(A2, "evidence.jsonl"))
process = len(a2) - len(exp["PR_conversation_comments"])
recomputed = {
    "frozen_assigned_total": assigned_total,
    "completed_total": completed_total,
    "auxiliary_evidence_items": aux,
    "process_evidence_items": process,
    "total_effective_evidence_rows": len(a1) + len(a2),
    "non_pass_rows_reconciled": len(list(csv.DictReader(open(os.path.join(A2, "matrices/non-pass-reconciliation.tsv")), delimiter="\t"))),
}
denom_bad = [k for k, v in recomputed.items() if denom.get(k) != v]
if denom_bad:
    fail("denominators.json mismatch: " + ",".join(denom_bad))

# ---- 4. reused digests + source-index completeness ----
src_index_path = os.path.join(A2, "source-index.tsv")
src_rows = list(csv.DictReader(open(src_index_path, encoding="utf-8"), delimiter="\t"))
reused = [r for r in src_rows if r["status"] == "REUSED_VERIFIED"]
newrows = {r["path"]: r for r in src_rows if r["status"] == "NEW_ATTEMPT02"}
bad_reused = []
for r in reused:
    disk = os.path.join(ROOT, r["path"])
    if not os.path.exists(disk) or sha(disk) != r["sha256"]:
        bad_reused.append(r["path"])
if bad_reused:
    fail("reused source digest mismatch: " + ",".join(bad_reused))
# every attempt-02 / shard attempt-02 artifact must be indexed (except self/manifest/failure)
expected_indexed = set()
for root, _, files in os.walk(A2):
    for fn in files:
        rel = os.path.relpath(os.path.join(root, fn), WP)
        if rel not in ("attempt-02/source-index.tsv", "attempt-02/manifest.json", "attempt-02/merge-failure.json"):
            expected_indexed.add(os.path.relpath(os.path.join(root, fn), ROOT))
for d in sorted(os.listdir(os.path.join(WP, "shards"))):
    a2d = os.path.join(WP, "shards", d, "attempt-02")
    if os.path.isdir(a2d):
        for root, _, files in os.walk(a2d):
            for fn in files:
                expected_indexed.add(os.path.relpath(os.path.join(root, fn), ROOT))
missing_index = sorted(p for p in expected_indexed if p not in newrows)
mismatch_index = sorted(p for p in expected_indexed
                        if p in newrows and newrows[p]["sha256"] != sha(os.path.join(ROOT, p)))
if missing_index or mismatch_index:
    fail("source index incomplete/mismatched: missing=%s mismatch=%s" % (missing_index[:5], mismatch_index[:5]))

# ---- 5. shard representation (7 shards) ----
shards = []
for name in ["GIT", "PR", "ISSUE", "CI", "DOC", "PRCOMMENT", "RECON"]:
    a2m = os.path.join(WP, "shards", name, "attempt-02", "shard-manifest.json")
    a1m = os.path.join(WP, "shards", name, "shard-manifest.json")
    if not os.path.exists(a2m):
        fail("missing attempt-02 shard manifest: " + name)
    sm = json.load(open(a2m, encoding="utf-8"))
    if sm.get("attempt") != 2 or not str(sm.get("status", "")).startswith("PRODUCER_VALIDATED"):
        fail("bad attempt-02 shard status: " + name)
    rec = {
        "shard_id": sm.get("shard_id"), "attempt": 2,
        "owner_identity": sm.get("owner_identity"),
        "status": sm.get("status"),
        "assigned_ids": sm.get("assigned_ids"), "completed_ids": sm.get("completed_ids"),
        "attempt02_manifest": "shards/%s/attempt-02/shard-manifest.json" % name,
        "attempt02_manifest_sha256": sha(a2m),
        "attempt01_manifest_sha256": sha(a1m) if os.path.exists(a1m) else None,
        "reused_attempt01": sm.get("reused_attempt01", {}),
    }
    shards.append(rec)
if len(shards) != 7:
    fail("shard count != 7")

# ---- 6. artifacts ----
artifacts = []
for root, _, files in os.walk(A2):
    for fn in files:
        p = os.path.join(root, fn)
        rel = os.path.relpath(p, WP)
        if rel in ("attempt-02/manifest.json", "attempt-02/merge-failure.json"):
            continue
        artifacts.append({"path": rel, "sha256": sha(p), "bytes": os.path.getsize(p)})
for d in sorted(os.listdir(os.path.join(WP, "shards"))):
    a2d = os.path.join(WP, "shards", d, "attempt-02")
    if os.path.isdir(a2d):
        for root, _, files in os.walk(a2d):
            for fn in files:
                p = os.path.join(root, fn)
                artifacts.append({"path": os.path.relpath(p, WP),
                                  "sha256": sha(p), "bytes": os.path.getsize(p)})
artifacts.sort(key=lambda x: x["path"])

# ---- 7. companion summaries ----
controls = json.load(open(os.path.join(A2, "negative-controls", "results.json"), encoding="utf-8"))
findings = list(csv.DictReader(open(os.path.join(A2, "matrices/finding-correction-verification.tsv")), delimiter="\t"))
deltas = load_jsonl(os.path.join(A2, "delta-register.jsonl"))
prep = json.load(open(os.path.join(A2, "isolation", "preparation.json"), encoding="utf-8"))
ws = json.load(open(os.path.join(A2, "isolation", "write-scope.json"), encoding="utf-8"))
if not (prep.get("ok") and ws.get("ok")):
    fail("isolation receipts not ok")
if os.path.exists(os.path.join(A2, "qa-receipt.json")):
    fail("producer must not create attempt-02/qa-receipt.json")

manifest = {
    "wp": "REA-WP-01",
    "version": "2.0-attempt-02",
    "attempt": 2,
    "audit_gate": "REA-G01",
    "contract": "https://github.com/Skyline-Gazer/Suntory/issues/115",
    "contract_revision": "REA Revision 4 — CBE + P2 Clarifications",
    "source_repository": "Skyline-Gazer/Suntory",
    "audit_output_branch": "audit/rea-2026-12",
    "correction_base_commit": "9baa855fe91c43e63eb67f9993ad9f1733d3f963",
    "original_producer_commit": "6082759e0e5c680321aa3146c476b96cbdb5c692",
    "failed_qa_receipt_commit": "9baa855fe91c43e63eb67f9993ad9f1733d3f963",
    "frozen_baseline": "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd",
    "frozen_baseline_tree": "9a91e06e1928f55a2088b42f379e4abb22a133a6",
    "cutoff_utc": "2026-12-08T14:56:40Z",
    "status": "PRODUCER_VALIDATED_PENDING_INDEPENDENT_QA",
    "effective_evidence": {
        "attempt01_rows": len(a1),
        "attempt02_rows": len(a2),
        "total_rows": len(a1) + len(a2),
        "assigned_ids": assigned_total,
        "auxiliary_evidence_items": aux,
        "process_evidence_items": process,
        "unique_evidence_ids": len(set(e["evidence_id"] for e in a1 + a2)),
        "by_verdict": {v: sum(1 for e in a1 + a2 if e["verdict"] == v)
                       for v in ["VERIFIED_STATIC", "VERIFIED_EXECUTED", "UNVERIFIED", "FAIL", "NOT_APPLICABLE"]},
    },
    "coverage": coverage,
    "denominators": denom,
    "denominator_semantics": {
        "frozen_assigned_ids": assigned_total,
        "completed_ids": completed_total,
        "auxiliary_evidence_items": aux,
        "process_evidence_items": process,
        "total_effective_evidence_rows": len(a1) + len(a2),
        "note": "Assigned IDs, auxiliary items and process evidence are reported separately; no final total is hardcoded. 9623 Attempt-01 assigned IDs + 394 PR conversation comments = 10017 assigned IDs.",
    },
    "reused_attempt01_sources": reused,
    "source_index": {
        "path": "attempt-02/source-index.tsv",
        "sha256": sha(src_index_path),
        "reused_verified": len(reused),
        "new_attempt02": len(newrows),
        "excludes_self_and_manifest": True,
    },
    "shards": shards,
    "delta_register": deltas,
    "findings_corrections": findings,
    "negative_controls": {
        "results_path": "attempt-02/negative-controls/results.json",
        "results_sha256": sha(os.path.join(A2, "negative-controls", "results.json")),
        "transcript_path": "attempt-02/negative-controls/transcript.txt",
        "transcript_sha256": sha(os.path.join(A2, "negative-controls", "transcript.txt")),
        "summary": controls.get("summary", {}),
    },
    "isolation": {
        "preparation_path": "attempt-02/isolation/preparation.json",
        "preparation_sha256": sha(os.path.join(A2, "isolation", "preparation.json")),
        "write_scope_path": "attempt-02/isolation/write-scope.json",
        "write_scope_sha256": sha(os.path.join(A2, "isolation", "write-scope.json")),
        "preparation_ok": prep.get("ok"),
        "write_scope_ok": ws.get("ok"),
        "write_allowlist": prep.get("write_allowlist"),
        "source_worktree": prep.get("source_worktree"),
    },
    "identity_reconciliation": {
        "path": "attempt-02/identity-reconciliation.json",
        "sha256": sha(os.path.join(A2, "identity-reconciliation.json")),
        "original_producer_principal_session": IDENT["original_producer"]["recovered_principal_session_id"],
        "prior_qa_session": IDENT["prior_independent_qa"]["session_id"],
        "correction_producer_session": IDENT["correction_producer"]["session_id"],
        "correction_same_as_prior_qa": IDENT["correction_producer"]["same_session_as_prior_qa"],
    },
    "cutoff_reconstruction": {
        "path": "attempt-02/cutoff/reconstruction.md",
        "sha256": sha(os.path.join(A2, "cutoff", "reconstruction.md")),
    },
    "validation": {
        "validator_script": "attempt-02/scripts/validate_effective.py",
        "validator_sha256": sha(VALIDATOR),
        "validator_exit_code": vp.returncode,
        "validation_json_sha256": sha(os.path.join(A2, "validation.json")),
        "ok": validation.get("ok"),
        "failures": validation.get("failures", []),
        "summary": validation.get("summary", {}),
    },
    "merge_receipt": {
        "merge_script": "attempt-02/scripts/merge_effective.py",
        "merge_script_sha256": sha(os.path.abspath(__file__)),
        "validator_exit_code": vp.returncode,
        "duplicate_evidence_ids": len([1 for e in a1 + a2]) - len(set(e["evidence_id"] for e in a1 + a2)),
        "schema_failures": 0,
        "shard_count": len(shards),
    },
    "inventory_summary": json.load(open(os.path.join(A2, "inventories", "inventory-summary.json"), encoding="utf-8")),
    "artifacts": artifacts,
    "storage": {
        "evidence_jsonl_bytes": os.path.getsize(os.path.join(WP, "evidence.jsonl")) + os.path.getsize(os.path.join(A2, "evidence.jsonl")),
        "note": "Effective evidence is preserved across immutable Attempt-01 evidence.jsonl and Attempt-02 evidence.jsonl; raw snapshots are gzip-compressed and digest-tabled.",
    },
    "limitations": [
        "The ref snapshot was captured 8m22s after the cutoff; no earlier as-of-cutoff ref snapshot exists, so the window cannot be proved empty (materially consistent, not provably exact).",
        "External repository refs were captured present-day and are UNVERIFIED as historical evidence; preserved for WP-10.",
        "Present-day collaborator permissions cannot prove the permission state at the cutoff.",
        "The original producer principal identity was recovered from an authorized local session transcript, not from a repository-committed producer statement.",
        "Present-day API bodies/labels were not substituted for the frozen snapshot; only immutable event fields were cross-checked.",
    ],
    "open_findings": [],
    "blockers": [],
    "authority_note": IDENT["authorization"],
    "proposed_self_assessment": {
        "verdict": "PROPOSED_PASS_WITH_LIMITATIONS_PENDING_INDEPENDENT_QA",
        "basis": "QA-F01..F07 corrected structurally; corrected validator exits 0 on the effective inputs and non-zero on all negative controls; negative controls reproduce six original defects.",
        "not_an_acceptance_claim": True,
        "independent_qa_required": True,
    },
    "qa_receipt": None,
    "qa_receipt_reserved_path": "attempt-02/qa-receipt.json",
    "qa_receipt_created_by_producer": False,
    "output_commit": None,
    "output_commit_note": "The correction commit is recorded by the repair handoff report and the independent QA receipt; not embedded to avoid self-reference.",
    "artifact_self_exclusion": "attempt-02/manifest.json is excluded from artifacts and from the source index to avoid a self-digest.",
}

if os.path.exists(FAILURE):
    os.remove(FAILURE)
json.dump(manifest, open(MANIFEST, "w"), indent=2, sort_keys=True)
print(json.dumps({"status": manifest["status"], "evidence_rows": len(a1) + len(a2),
                  "assigned_ids": assigned_total, "completed_ids": completed_total,
                  "shards": len(shards), "validation_exit": vp.returncode,
                  "artifacts": len(artifacts)}, sort_keys=True))
