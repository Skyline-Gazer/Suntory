#!/usr/bin/env python3
"""Add stored-path/digest fields to merged evidence for gzipped raw snapshots."""
import csv
import json
import os
import sys

WP = sys.argv[1]
digests = {}
with open(os.path.join(WP, "dispatch", "raw-digests.tsv"), encoding="utf-8") as f:
    for r in csv.DictReader(f, delimiter="\t"):
        digests[r["path"]] = r

path = os.path.join(WP, "evidence.jsonl")
out = []
with open(path, encoding="utf-8") as f:
    for line in f:
        line = line.strip()
        if not line:
            continue
        e = json.loads(line)
        rs = e.get("raw_source_file", "")
        # Normalize: evidence may reference the logical path.
        d = digests.get(rs)
        if d and d["storage"] == "gzip":
            e["raw_source_stored_file"] = rs + ".gz"
            e["raw_source_stored_sha256"] = d["stored_sha256"]
            e["raw_source_uncompressed_sha256"] = d["uncompressed_sha256"]
        else:
            e["raw_source_stored_file"] = rs
            e["raw_source_stored_sha256"] = e.get("raw_source_sha256", "")
        out.append(e)

with open(path, "w", encoding="utf-8") as f:
    for e in out:
        f.write(json.dumps(e, sort_keys=True) + "\n")
print("rewrote", len(out), "evidence items")
