#!/usr/bin/env python3
"""REA-WP-01 Attempt-02 effective validator (corrected).

Validates the *effective* handoff = reused Attempt-01 evidence + Attempt-02
evidence, with real checks: shard presence, exact expected/completed sets,
matrix->evidence resolution, global uniqueness, OD-04 schema, anchor/digest
verification, non-PASS preservation, and denominator recomputation.

Exit 0 only if every check passes; exit 1 on any integrity failure.
Writes attempt-02/validation.json.
"""
import csv, json, os, sys, hashlib, gzip, re, collections

WP = os.path.abspath(sys.argv[1])
A2 = os.path.join(WP, "attempt-02")
RESULT = {"checks": [], "failures": []}
REQ_SHARDS = ["GIT", "PR", "ISSUE", "CI", "DOC", "RECON", "PRCOMMENT"]

def fail(check, msg):
    RESULT["failures"].append({"check": check, "message": msg})
    RESULT["checks"].append({"check": check, "ok": False, "message": msg})

def ok(check, msg=""):
    RESULT["checks"].append({"check": check, "ok": True, "message": msg})

def sha_file(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for c in iter(lambda: f.read(1 << 20), b""):
            h.update(c)
    return h.hexdigest()

def load_jsonl(p):
    return [json.loads(l) for l in open(p, encoding="utf-8") if l.strip()]

def read_ids(p):
    return set(l.strip() for l in open(p, encoding="utf-8") if l.strip())

def read_col(p, col):
    return [r.get(col, "") for r in csv.DictReader(open(p, encoding="utf-8"), delimiter="\t")]

# ---------- load ----------
a1_ev = load_jsonl(os.path.join(WP, "evidence.jsonl"))
a2_ev = load_jsonl(os.path.join(A2, "evidence.jsonl"))
eff = a1_ev + a2_ev

# ---------- 1. required artifacts and shards ----------
required_a1 = ["evidence.jsonl", "manifest.json", "dispatch/raw-digests.tsv",
               "shards/GIT/shard-matrix.tsv", "shards/GIT/refs-matrix.tsv",
               "shards/GIT/expected-commits.txt", "shards/GIT/expected-refs.txt",
               "shards/PR/shard-matrix.tsv", "shards/ISSUE/shard-matrix.tsv",
               "shards/CI/shard-matrix.tsv", "shards/DOC/doc-paths.tsv"]
missing_a1 = [p for p in required_a1 if not os.path.exists(os.path.join(WP, p))]
(fail if missing_a1 else ok)("required_attempt01_artifacts", str(missing_a1))
required_a2 = ["evidence.jsonl", "inventories/inventory-summary.json", "matrices/denominators.json",
               "matrices/coverage.tsv", "matrices/non-pass-reconciliation.tsv",
               "delta-register.jsonl", "plan.md"]
missing_a2 = [p for p in required_a2 if not os.path.exists(os.path.join(A2, p))]
(fail if missing_a2 else ok)("required_attempt02_artifacts", str(missing_a2))
missing_shards = [s for s in REQ_SHARDS if not os.path.exists(os.path.join(WP, "shards", s))]
(fail if missing_shards else ok)("required_shards", str(missing_shards))
# every required shard must have an attempt-01 or attempt-02 manifest
no_manifest = []
for s in REQ_SHARDS:
    if not (os.path.exists(os.path.join(WP, "shards", s, "shard-manifest.json")) or
            os.path.exists(os.path.join(WP, "shards", s, "attempt-02", "shard-manifest.json"))):
        no_manifest.append(s)
(fail if no_manifest else ok)("shard_manifests", str(no_manifest))

# Fail closed immediately if any mandatory artifact/shard is absent: do not
# attempt to read matrices that do not exist and never report success.
if RESULT["failures"]:
    RESULT["summary"] = {"failures": len(RESULT["failures"]), "early_exit": "required_artifacts"}
    RESULT["ok"] = False
    json.dump(RESULT, open(os.path.join(A2, "validation.json"), "w"), indent=2, sort_keys=True)
    print(json.dumps(RESULT["summary"], sort_keys=True))
    sys.exit(1)

# ---------- 2. exact expected/completed sets ----------
shard_sets = {}
# GIT commits/refs
exp_c = read_ids(os.path.join(WP, "shards/GIT/expected-commits.txt"))
got_c = set(read_col(os.path.join(WP, "shards/GIT/shard-matrix.tsv"), "commit_id"))
exp_r = read_ids(os.path.join(WP, "shards/GIT/expected-refs.txt"))
got_r = set(read_col(os.path.join(WP, "shards/GIT/refs-matrix.tsv"), "ref_id"))
for name, e, g in [("GIT-commits", exp_c, got_c), ("GIT-refs", exp_r, got_r)]:
    shard_sets[name] = (e, g)
    (fail if (e - g or g - e) else ok)(name, f"expected={len(e)} got={len(g)} missing={len(e-g)} extra={len(g-e)}")
# PR/ISSUE/CI
def exp_union(prefixes):
    s = set()
    for p in prefixes:
        s |= read_ids(os.path.join(WP, "shards/RECON/expected", p))
    return s
for name, expf, matrix in [
    ("PR", ["PR.expected.txt", "PRR.expected.txt", "PRC.expected.txt"], "shards/PR/shard-matrix.tsv"),
    ("ISSUE", ["ISS.expected.txt", "ISC.expected.txt"], "shards/ISSUE/shard-matrix.tsv"),
    ("CI", ["CI.expected.txt"], "shards/CI/shard-matrix.tsv")]:
    e = exp_union(expf); g = set(read_col(os.path.join(WP, matrix), "source_id"))
    shard_sets[name] = (e, g)
    (fail if (e - g or g - e) else ok)(name, f"expected={len(e)} got={len(g)} missing={len(e-g)} extra={len(g-e)}")
# DOC
e = read_ids(os.path.join(WP, "shards/RECON/expected/DOC.expected-paths.txt"))
g = set(read_col(os.path.join(WP, "shards/DOC/doc-paths.tsv"), "path"))
shard_sets["DOC"] = (e, g)
(fail if (e - g or g - e) else ok)("DOC", f"expected={len(e)} got={len(g)} missing={len(e-g)} extra={len(g-e)}")
# PRCOMMENT expected from frozen raw snapshot
prc_raw = json.load(gzip.open(os.path.join(WP, "dispatch/expected-ids/pr-issue-comments.raw.json.gz")))
exp_pc = set("PCC-%s" % c["id"] for c in prc_raw)
got_pc = set(e["source_id"] for e in a2_ev if str(e.get("source_id", "")).startswith("PCC-"))
shard_sets["PRCOMMENT"] = (exp_pc, got_pc)
(fail if (exp_pc - got_pc or got_pc - exp_pc) else ok)("PRCOMMENT", f"expected={len(exp_pc)} got={len(got_pc)} missing={len(exp_pc-got_pc)} extra={len(got_pc-exp_pc)}")

# ---------- 3. matrix -> evidence resolution ----------
a1_ids = set(e["evidence_id"] for e in a1_ev)
a2_ids = set(e["evidence_id"] for e in a2_ev)
dangling = []
for shard, matrix in [("PR", "shards/PR/shard-matrix.tsv"), ("ISSUE", "shards/ISSUE/shard-matrix.tsv"),
                      ("CI", "shards/CI/shard-matrix.tsv"), ("DOC", "shards/DOC/doc-paths.tsv")]:
    for eid in read_col(os.path.join(WP, matrix), "evidence_id"):
        if eid and eid not in a1_ids:
            dangling.append((shard, eid))
# GIT expected IDs must appear as evidence source_ids
a1_src = set(str(e.get("source_id", "")) for e in a1_ev)
for eid in (exp_c | exp_r):
    if eid not in a1_src:
        dangling.append(("GIT", eid))
(fail if dangling else ok)("matrix_to_evidence", f"dangling={len(dangling)} sample={dangling[:5]}")

# ---------- 4. global uniqueness and conflicts ----------
all_ids = [e["evidence_id"] for e in eff]
dups = [k for k, v in collections.Counter(all_ids).items() if v > 1]
(fail if dups else ok)("evidence_id_unique", f"duplicates={len(dups)} sample={dups[:5]}")
# canonical entity ID uniqueness within inventories
def uniq_col(path, col):
    vals = read_col(os.path.join(A2, path), col)
    d = [k for k, v in collections.Counter(vals).items() if v > 1]
    return len(vals), d
for path, col, name in [("inventories/wp-inventory.tsv", "stable_id", "wp"),
                        ("inventories/gate-inventory.tsv", "stable_id", "gate"),
                        ("inventories/gate-edge-inventory.tsv", "stable_id", "edge"),
                        ("inventories/decision-requirement-inventory.tsv", "stable_id", "decision"),
                        ("inventories/test-inventory.tsv", "stable_id", "test")]:
    n, d = uniq_col(path, col)
    (fail if d else ok)(f"unique_{name}_ids", f"rows={n} duplicates={len(d)} {d[:5]}")
# conflicting mapping: same source_id -> multiple evidence rows (allowed many-to-many) but
# same evidence_id must not map to different source_id (enforced by uniqueness above).

# ---------- 5. schema (OD-04) ----------
REQ = ["evidence_id", "audit_wp", "audit_gate", "source_id", "source_repository",
       "commit_sha", "path", "expected", "observed", "verdict", "verification_type",
       "raw_source_file", "raw_source_sha256"]
ALLOWED = {"VERIFIED_STATIC", "VERIFIED_EXECUTED", "UNVERIFIED", "FAIL", "NOT_APPLICABLE"}
schema_bad = []
eid_re = re.compile(r"^EV-WP01-[A-Z0-9]+-\d{4,5}$")
def check_schema(e, strict_nonapp):
    """strict_nonapp=True for Attempt-02 rows (explicit nonapp_fields required).
    Attempt-01 rows are frozen; their non-commit anchors are path/notes-based."""
    miss = [k for k in REQ if k not in e]
    if miss:
        return "missing:" + ",".join(miss)
    if e["verdict"] not in ALLOWED:
        return "bad_verdict:" + str(e["verdict"])
    if not eid_re.match(str(e["evidence_id"])):
        return "bad_id_format"
    if not re.fullmatch(r"[0-9a-f]{64}", str(e["raw_source_sha256"])):
        return "bad_raw_sha"
    if not e.get("commit_sha") and not (e.get("nonapp_fields") or {}).get("commit_sha"):
        if strict_nonapp:
            return "empty_commit_sha_without_explicit_nonapp"
        noncommit_anchor = bool(e.get("path")) or bool(str(e.get("notes", "")).strip()) \
            or e["verdict"] == "NOT_APPLICABLE" or str(e.get("source_id", "")).startswith(("LOC-", "EXC-"))
        if not noncommit_anchor:
            return "empty_commit_sha_without_anchor"
    if e["verdict"] != "VERIFIED_STATIC" and not str(e.get("observed", "")).strip():
        return "nonpass_without_observed"
    if e["verdict"] == "NOT_APPLICABLE" and not (e.get("nonapp_fields") or e.get("notes")):
        return "na_without_justification"
    return None
for e in a1_ev:
    r = check_schema(e, False)
    if r: schema_bad.append((e.get("evidence_id"), r))
for e in a2_ev:
    r = check_schema(e, True)
    if r: schema_bad.append((e.get("evidence_id"), r))
(fail if schema_bad else ok)("schema", f"problems={len(schema_bad)} sample={schema_bad[:5]}")

# ---------- 6. anchor / digest verification ----------
cache = {}
ucache = {}
def verify_anchor(path, expected_stored, expected_uncompressed=None):
    ap = os.path.join(WP, path)
    if not os.path.exists(ap):
        return False, "missing_file:" + path
    if ap not in cache:
        cache[ap] = sha_file(ap)
    if expected_stored and cache[ap] != expected_stored:
        return False, "sha_mismatch:" + path
    if expected_uncompressed and path.endswith(".gz"):
        if ap not in ucache:
            with gzip.open(ap, "rb") as f:
                ucache[ap] = hashlib.sha256(f.read()).hexdigest()
        if ucache[ap] != expected_uncompressed:
            return False, "uncompressed_sha_mismatch:" + path
    return True, ""
anchor_bad = []
for e in eff:
    stored_file = e.get("raw_source_stored_file") or e.get("raw_source_file")
    stored_sha = e.get("raw_source_stored_sha256") or e.get("raw_source_sha256")
    uncomp = e.get("raw_source_uncompressed_sha256") if e.get("raw_source_stored_file") else None
    okk, msg = verify_anchor(stored_file, stored_sha, uncomp)
    if not okk:
        anchor_bad.append((e["evidence_id"], msg))
(fail if anchor_bad else ok)("anchors", f"bad={len(anchor_bad)} sample={anchor_bad[:5]}")

# ---------- 7. non-PASS preservation ----------
a1_nonpass = set(e["evidence_id"] for e in a1_ev if e["verdict"] != "VERIFIED_STATIC")
a1_nonpass_verdict = {e["evidence_id"]: e["verdict"] for e in a1_ev if e["verdict"] != "VERIFIED_STATIC"}
recon = list(csv.DictReader(open(os.path.join(A2, "matrices/non-pass-reconciliation.tsv")), delimiter="\t"))
recon_ids = set(r["original_evidence_id"] for r in recon)
missing_rec = a1_nonpass - recon_ids
extra_rec = recon_ids - a1_nonpass
unpreserved = [r["original_evidence_id"] for r in recon if r.get("preserved") != "true"]
verdict_changed = [r["original_evidence_id"] for r in recon
                   if a1_nonpass_verdict.get(r["original_evidence_id"]) != r["original_verdict"]]
ok_np = not (missing_rec or extra_rec or unpreserved or verdict_changed)
(fail if not ok_np else ok)("non_pass_preservation",
    f"original={len(a1_nonpass)} reconciled={len(recon_ids)} missing={len(missing_rec)} extra={len(extra_rec)} unpreserved={len(unpreserved)} verdict_changed={len(verdict_changed)}")

# ---------- 8. denominators recomputed and consistent ----------
denom = json.load(open(os.path.join(A2, "matrices/denominators.json")))
assigned = {
    "GIT_commits": len(exp_c), "GIT_refs": len(exp_r), "PR_records": len(shard_sets["PR"][0]),
    "ISSUE_records": len(shard_sets["ISSUE"][0]), "CI_runs": len(shard_sets["CI"][0]),
    "DOC_paths": len(shard_sets["DOC"][0]), "PR_conversation_comments": len(exp_pc),
}
assigned_total = sum(assigned.values())
completed_total = sum(len(shard_sets[k][1]) for k in
                      ["GIT-commits","GIT-refs","PR","ISSUE","CI","DOC","PRCOMMENT"])
aux = sum(1 for e in a1_ev if str(e.get("source_id", "")).startswith(("LOC-", "EXC-")))
disp = collections.Counter(e["verdict"] for e in eff)
denom_bad = []
if denom["frozen_assigned_total"] != assigned_total: denom_bad.append("assigned_total")
if denom["completed_total"] != completed_total: denom_bad.append("completed_total")
if denom["auxiliary_evidence_items"] != aux: denom_bad.append("auxiliary")
if denom["total_effective_evidence_rows"] != len(eff): denom_bad.append("effective_rows")
if denom["non_pass_rows_reconciled"] != len(recon_ids): denom_bad.append("non_pass_reconciled")
if dict(denom["disposition_counts"]) != dict(disp): denom_bad.append("disposition_counts")
if denom["unresolved_coverage_gaps"] != (assigned_total - completed_total): denom_bad.append("gaps")
(fail if denom_bad else ok)("denominator_consistency",
    f"recomputed assigned={assigned_total} completed={completed_total} aux={aux} rows={len(eff)}; mismatches={denom_bad}")

# ---------- emit ----------
RESULT["summary"] = {
    "effective_evidence_rows": len(eff), "attempt01_rows": len(a1_ev), "attempt02_rows": len(a2_ev),
    "assigned_total": assigned_total, "completed_total": completed_total,
    "auxiliary": aux, "non_pass_reconciled": len(recon_ids),
    "failures": len(RESULT["failures"]),
}
RESULT["ok"] = len(RESULT["failures"]) == 0
json.dump(RESULT, open(os.path.join(A2, "validation.json"), "w"), indent=2, sort_keys=True)
print(json.dumps(RESULT["summary"], sort_keys=True))
sys.exit(0 if RESULT["ok"] else 1)
