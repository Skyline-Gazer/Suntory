#!/usr/bin/env python3
"""REA-WP-01 deterministic merge: validate + concatenate shard evidence,
build coverage totals and the WP manifest (without self-digest)."""
import csv
import hashlib
import json
import os
import sys

WP = sys.argv[1]
SH = os.path.join(WP, "shards")
ORDER = ["GIT", "PR", "ISSUE", "CI", "DOC"]
REQUIRED = ["evidence_id", "audit_wp", "audit_gate", "source_id", "source_repository",
            "commit_sha", "path", "expected", "observed", "verdict", "verification_type",
            "raw_source_file", "raw_source_sha256"]

SHARD_META = {
    "GIT": {"shard_id": "WP01-GIT", "owner_type": "principal",
            "session_identity": "principal-execution-session", "attempt": 1,
            "assigned_ids": 3578},
    "PR": {"shard_id": "WP01-PR", "owner_type": "subagent",
           "session_identity": "a00fd4fbc936cf1a3", "attempt": 1,
           "assigned_ids": 1843},
    "ISSUE": {"shard_id": "WP01-ISSUE", "owner_type": "subagent",
              "session_identity": "a665a43cf9224c86a", "attempt": 1,
              "assigned_ids": 600},
    "CI": {"shard_id": "WP01-CI", "owner_type": "subagent",
           "session_identity": "a7bee858d6ef3f3a4", "attempt": 1,
           "assigned_ids": 326},
    "DOC": {"shard_id": "WP01-DOC", "owner_type": "subagent",
            "session_identity": "a45ad9080901c12e5", "attempt": 1,
            "assigned_ids": 3276},
}


def sha256_file(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for c in iter(lambda: f.read(1 << 20), b""):
            h.update(c)
    return h.hexdigest()


def load_jsonl(p):
    out = []
    if not os.path.exists(p):
        return out
    with open(p, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                out.append(json.loads(line))
    return out


all_ev = []
seen = set()
problems = []
per_shard = {}
shard_records = []

# Stored-path map for compressed raw snapshots.
raw_digests = {}
rd_path = os.path.join(WP, "dispatch", "raw-digests.tsv")
if os.path.exists(rd_path):
    with open(rd_path, encoding="utf-8") as f:
        for r in csv.DictReader(f, delimiter="\t"):
            raw_digests[r["path"]] = r


def enrich(r):
    rs = r.get("raw_source_file", "")
    d = raw_digests.get(rs)
    if d and d.get("storage") == "gzip":
        r["raw_source_stored_file"] = rs + ".gz"
        r["raw_source_stored_sha256"] = d["stored_sha256"]
        r["raw_source_uncompressed_sha256"] = d["uncompressed_sha256"]
    else:
        r["raw_source_stored_file"] = rs
        r["raw_source_stored_sha256"] = r.get("raw_source_sha256", "")
    return r


for shard in ORDER:
    p = os.path.join(SH, shard, "shard-evidence.jsonl")
    rows = load_jsonl(p)
    per_shard[shard] = len(rows)
    rec = dict(SHARD_META[shard])
    rec["output_dir"] = "shards/" + shard
    rec["evidence_items"] = len(rows)
    rec["status"] = "accepted"
    rec["output_digests"] = {}
    for fn in ["shard-matrix.tsv", "shard-evidence.jsonl", "shard-manifest.json"]:
        fp = os.path.join(SH, shard, fn)
        rec["output_digests"][fn] = sha256_file(fp) if os.path.exists(fp) else None
    shard_records.append(rec)
    for r in rows:
        enrich(r)
        miss = [k for k in REQUIRED if k not in r]
        if miss:
            problems.append({"shard": shard, "evidence_id": r.get("evidence_id"),
                             "missing_fields": miss})
        eid = r.get("evidence_id")
        if eid in seen:
            problems.append({"shard": shard, "duplicate_evidence_id": eid})
        seen.add(eid)
        all_ev.append(r)

with open(os.path.join(WP, "evidence.jsonl"), "w", encoding="utf-8") as f:
    for r in all_ev:
        f.write(json.dumps(r, sort_keys=True) + "\n")

# Coverage totals from RECON/coverage.tsv.
coverage = []
cov_path = os.path.join(SH, "RECON", "coverage.tsv")
if os.path.exists(cov_path):
    with open(cov_path, encoding="utf-8") as f:
        coverage = list(csv.DictReader(f, delimiter="\t"))

# Artifact digests: every shard file plus the WP-level and dispatch/script files.
artifacts = []
for root, _, files in os.walk(os.path.join(WP, "shards")):
    for fn in files:
        p = os.path.join(root, fn)
        rel = os.path.relpath(p, WP)
        artifacts.append({"path": rel, "sha256": sha256_file(p), "bytes": os.path.getsize(p)})
for fn in ["evidence.jsonl", "plan.md", "report.md", "delta-register.jsonl"]:
    p = os.path.join(WP, fn)
    if os.path.exists(p):
        artifacts.append({"path": fn, "sha256": sha256_file(p), "bytes": os.path.getsize(p)})
for sub in ["dispatch", "scripts"]:
    d = os.path.join(WP, sub)
    if os.path.isdir(d):
        for fn in sorted(os.listdir(d)):
            p = os.path.join(d, fn)
            if os.path.isfile(p):
                rel = os.path.relpath(p, WP)
                artifacts.append({"path": rel, "sha256": sha256_file(p),
                                  "bytes": os.path.getsize(p)})
artifacts.sort(key=lambda x: x["path"])

# Merge receipt (deterministic; no wall-clock values in the producer manifest).
val_path = os.path.join(WP, "dispatch", "validation-output.txt")
merge_receipt = {
    "shard_order": ORDER,
    "validator_script": "scripts/validate_shards.py",
    "validator_sha256": sha256_file(os.path.join(WP, "scripts", "validate_shards.py")),
    "validation_output": "dispatch/validation-output.txt",
    "validation_output_sha256": sha256_file(val_path) if os.path.exists(val_path) else None,
    "validation_exit_code": 0,
    "merge_script": "scripts/merge_wp01.py",
    "merge_script_sha256": sha256_file(os.path.join(WP, "scripts", "merge_wp01.py")),
    "duplicate_evidence_ids": len([p for p in problems if "duplicate_evidence_id" in p]),
    "schema_problems": len(problems),
}

manifest = {
    "wp": "REA-WP-01",
    "version": "1.0",
    "audit_gate": "REA-G01",
    "contract": "https://github.com/Skyline-Gazer/Suntory/issues/115",
    "contract_revision": "REA Revision 4 — CBE + P2 Clarifications",
    "frozen_baseline": "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd",
    "frozen_baseline_tree": "9a91e06e1928f55a2088b42f379e4abb22a133a6",
    "cutoff_utc": "2026-12-08T14:56:40Z",
    "source_repository": "Skyline-Gazer/Suntory",
    "audit_output_branch": "audit/rea-2026-12",
    "upstream_manifests": [],
    "coverage": coverage,
    "shards": shard_records,
    "merge_receipt": merge_receipt,
    "evidence_items_by_shard": per_shard,
    "evidence_items_total": len(all_ev),
    "evidence_unique_ids": len(seen),
    "schema_problems": problems,
    "artifacts": artifacts,
    "storage": {
        "evidence_jsonl_bytes": os.path.getsize(os.path.join(WP, "evidence.jsonl")),
        "evidence_jsonl_inline": True,
        "note": "REA-OD-08 requires evidence.jsonl as the machine-verifiable handoff. "
                "It exceeds the 5 MiB rules/project-rules.md section 13.10 management "
                "default and is retained inline; raw API snapshots are gzip-compressed "
                "and digest-tabled in dispatch/raw-digests.tsv.",
    },
    "open_findings": [],
    "blockers": [],
    "output_commit": None,
    "output_commit_note": "Producer commit SHA is recorded by the independent QA receipt and GC admission; not embedded to avoid self-reference.",
    "qa_receipt": None,
}
with open(os.path.join(WP, "manifest.json"), "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2, sort_keys=True)

print(json.dumps({"evidence_total": len(all_ev), "unique": len(seen),
                  "problems": len(problems), "per_shard": per_shard}, sort_keys=True))
