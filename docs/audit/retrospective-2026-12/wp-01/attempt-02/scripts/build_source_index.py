#!/usr/bin/env python3
"""Build the complete effective source index for REA-WP-01 Attempt-02.

REUSED_VERIFIED rows reference Attempt-01 artifacts at producer commit 6082759e
by immutable path/digest (digests re-verified here). NEW_ATTEMPT02 rows enumerate
every Attempt-02 artifact. The index and the effective manifest are excluded from
self-reference.
"""
import csv, hashlib, json, os, subprocess, sys

ROOT = subprocess.run(["git", "rev-parse", "--show-toplevel"],
                      capture_output=True, text=True).stdout.strip()
WPREL = "docs/audit/retrospective-2026-12/wp-01"
WP = os.path.join(ROOT, WPREL)
A2 = os.path.join(WP, "attempt-02")
IDX = os.path.join(A2, "source-index.tsv")
PRODUCER = "6082759e0e5c680321aa3146c476b96cbdb5c692"
EXCLUDE = {"attempt-02/source-index.tsv", "attempt-02/manifest.json", "attempt-02/merge-failure.json"}

def sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for c in iter(lambda: f.read(1 << 20), b""):
            h.update(c)
    return h.hexdigest()

def rowcount(p):
    if p.endswith((".jsonl", ".tsv", ".txt", ".md", ".py", ".sh", ".mjs")):
        with open(p, "rb") as f:
            return f.read().count(b"\n")
    return ""

# keep existing REUSED_VERIFIED rows, re-verify digests
reused = []
if os.path.exists(IDX):
    with open(IDX, encoding="utf-8") as f:
        for r in csv.DictReader(f, delimiter="\t"):
            if r["status"] == "REUSED_VERIFIED":
                disk = os.path.join(ROOT, r["path"])
                actual = sha(disk)
                if actual != r["sha256"]:
                    print("FATAL reused digest mismatch:", r["path"], actual, r["sha256"], file=sys.stderr)
                    sys.exit(1)
                if int(r["bytes"]) != os.path.getsize(disk):
                    print("FATAL reused size mismatch:", r["path"], file=sys.stderr)
                    sys.exit(1)
                reused.append(r)

new = []
def add(path_abs):
    rel_root = os.path.relpath(path_abs, ROOT)
    rel_wp = os.path.relpath(path_abs, WP)
    if rel_wp in EXCLUDE:
        return
    new.append({"status": "NEW_ATTEMPT02", "immutable_source_commit": "",
                "path": rel_root, "sha256": sha(path_abs),
                "bytes": os.path.getsize(path_abs), "rows": rowcount(path_abs)})

for root, _, files in os.walk(A2):
    for fn in files:
        add(os.path.join(root, fn))
shards = os.path.join(WP, "shards")
for d in sorted(os.listdir(shards)):
    a2 = os.path.join(shards, d, "attempt-02")
    if os.path.isdir(a2):
        for root, _, files in os.walk(a2):
            for fn in files:
                add(os.path.join(root, fn))

new.sort(key=lambda r: r["path"])
with open(IDX, "w", encoding="utf-8", newline="") as f:
    w = csv.DictWriter(f, delimiter="\t", lineterminator="\n",
                       fieldnames=["status", "immutable_source_commit", "path", "sha256", "bytes", "rows"])
    w.writeheader()
    for r in reused:
        w.writerow(r)
    for r in new:
        w.writerow(r)
print(json.dumps({"reused_verified": len(reused), "new_attempt02": len(new),
                  "path": os.path.relpath(IDX, ROOT)}, sort_keys=True))
