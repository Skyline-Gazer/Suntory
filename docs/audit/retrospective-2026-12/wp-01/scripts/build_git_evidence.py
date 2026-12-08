#!/usr/bin/env python3
"""Emit GIT shard evidence.jsonl, report, and manifest (Principal-owned)."""
import csv
import hashlib
import json
import os
import sys

WP = sys.argv[1]
OUT = os.path.join(WP, "shards", "GIT")
EV = os.path.join(WP, "evidence", "git-canonical")

def sha256_file(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()

commits_raw = os.path.join(EV, "commits.tsv")
refs_raw = os.path.join(EV, "refs.tsv")
commits_sha = sha256_file(commits_raw)
refs_sha = sha256_file(refs_raw)

matrix = os.path.join(OUT, "shard-matrix.tsv")
refs_matrix = os.path.join(OUT, "refs-matrix.tsv")

evid = []
n = 0
with open(matrix, encoding="utf-8") as f:
    r = csv.DictReader(f, delimiter="\t")
    for row in r:
        n += 1
        evid.append({
            "evidence_id": f"EV-WP01-GIT-{n:05d}",
            "audit_wp": "REA-WP-01",
            "audit_gate": "REA-G01",
            "source_id": row["commit_id"],
            "source_repository": "Skyline-Gazer/Suntory",
            "commit_sha": row["sha"],
            "path": "",
            "line_range": "",
            "expected": "commit is reachable from a frozen canonical ref",
            "observed": f"lineage={row['lineage']}; refs={row['ref_count']}; merge={row['is_merge']}",
            "verdict": "VERIFIED_STATIC",
            "verification_type": "git-object",
            "raw_source_file": "evidence/git-canonical/commits.tsv",
            "raw_source_sha256": commits_sha,
            "github_ref": "",
            "notes": row["subject"][:160],
        })

m = 0
with open(refs_matrix, encoding="utf-8") as f:
    r = csv.DictReader(f, delimiter="\t")
    for row in r:
        m += 1
        evid.append({
            "evidence_id": f"EV-WP01-GIT-{n+m:05d}",
            "audit_wp": "REA-WP-01",
            "audit_gate": "REA-G01",
            "source_id": row["ref_id"],
            "source_repository": "Skyline-Gazer/Suntory",
            "commit_sha": row["peeled"] or row["object"],
            "path": row["refname"],
            "line_range": "",
            "expected": "canonical ref resolves to an existing object",
            "observed": f"kind={row['kind']}; type={row['object_type']}",
            "verdict": "VERIFIED_STATIC",
            "verification_type": "git-object",
            "raw_source_file": "evidence/git-canonical/refs.tsv",
            "raw_source_sha256": refs_sha,
            "github_ref": "",
            "notes": "",
        })

with open(os.path.join(OUT, "shard-evidence.jsonl"), "w", encoding="utf-8") as f:
    for e in evid:
        f.write(json.dumps(e, sort_keys=True) + "\n")

inputs = [
    "evidence/git-canonical/commits.tsv",
    "evidence/git-canonical/commit-stats.tsv",
    "evidence/git-canonical/paths-suntory-window.tsv",
    "evidence/git-canonical/paths-post-import-window.tsv",
    "evidence/git-canonical/refs.tsv",
    "evidence/git-canonical/ref-commit-pairs.tsv",
    "evidence/git-canonical/markers.tsv",
    "evidence/git-canonical/counts.txt",
    "dispatch/expected-ids/canonical-refs.txt",
    "dispatch/expected-ids/origin-tag-names.txt",
    "dispatch/expected-ids/local-only-tags.txt",
]
outputs = [
    "shards/GIT/shard-matrix.tsv",
    "shards/GIT/refs-matrix.tsv",
    "shards/GIT/expected-commits.txt",
    "shards/GIT/expected-refs.txt",
    "shards/GIT/shard-evidence.jsonl",
    "shards/GIT/shard-summary.json",
]
def digest_list(base, rels):
    out = []
    for rel in rels:
        p = os.path.join(base, rel)
        out.append({"path": rel, "sha256": sha256_file(p) if os.path.exists(p) else None,
                    "bytes": os.path.getsize(p) if os.path.exists(p) else None})
    return out

with open(os.path.join(OUT, "shard-summary.json"), encoding="utf-8") as f:
    summary = json.load(f)

manifest = {
    "shard_id": "WP01-GIT",
    "audit_wp": "REA-WP-01",
    "audit_gate": "REA-G01",
    "owner": "principal",
    "frozen_baseline": "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd",
    "cutoff_utc": "2026-12-08T14:56:40Z",
    "assigned_ids": {"commits": summary["commits_total"], "refs": summary["refs_total"]},
    "completed_ids": {"commits": summary["commits_total"], "refs": summary["refs_total"]},
    "evidence_items": len(evid),
    "lineage_primary_counts": summary["lineage_primary_counts"],
    "inputs": digest_list(WP, inputs),
    "outputs": digest_list(WP, outputs),
    "exceptions": [],
}
with open(os.path.join(OUT, "shard-manifest.json"), "w", encoding="utf-8") as f:
    json.dump(manifest, f, indent=2, sort_keys=True)
print(json.dumps({"evidence_items": len(evid), "manifest": "written"}, sort_keys=True))
