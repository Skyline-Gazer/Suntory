#!/usr/bin/env python3
"""REA-WP-01 GIT shard builder (Principal-owned).

Inputs (all under <wp>/evidence/git-canonical/):
  commits.tsv          sha, parents, author, email, author_date, committer_date, subject
  commit-stats.tsv     sha, files, insertions, deletions
  refs.tsv             refname, objectname, objecttype, peeled
  ref-commit-pairs.tsv refname, sha

Outputs (under <wp>/shards/GIT/):
  shard-matrix.tsv
  expected-commits.txt, expected-refs.txt
  shard-summary.json

Deterministic: stable ordering, no network, read-only git.
"""
import csv
import json
import os
import sys

WP = sys.argv[1]
EV = os.path.join(WP, "evidence", "git-canonical")
OUT = os.path.join(WP, "shards", "GIT")
os.makedirs(OUT, exist_ok=True)

ROOTS = {
    "f456ab77833a857b9d63cd544c19eb45d9588c89": "product",
    "7a847becfd9924880a560162123544a65ffc5074": "docs",
    "02b0a653142e6c04d63434ed57939fb504cda913": "orphan-legacy",
    "4ba2e8931788e97baf6d94635ea211f507941b77": "archive-v3",
}
B = "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd"
INCEPT = "9df2a1a2ebe895c277ea267434476acff7758fd6"
UPSTREAM = "5de25c40cf3778451107dd2508e869536dac27ad"

commits = {}
with open(os.path.join(EV, "commits.tsv"), encoding="utf-8") as f:
    for line in f:
        parts = line.rstrip("\n").split("\t")
        if len(parts) < 7:
            continue
        sha, parents, an, ae, ad, cd, subj = parts[:7]
        commits[sha] = {
            "parents": parents.split() if parents.strip() else [],
            "author": an, "email": ae, "author_date": ad,
            "committer_date": cd, "subject": subj,
        }

stats = {}
with open(os.path.join(EV, "commit-stats.tsv"), encoding="utf-8") as f:
    for line in f:
        p = line.rstrip("\n").split("\t")
        if len(p) >= 4:
            stats[p[0]] = (p[1], p[2], p[3])

# Ref containment index.
refs_by_commit = {}
with open(os.path.join(EV, "ref-commit-pairs.tsv"), encoding="utf-8") as f:
    for line in f:
        p = line.rstrip("\n").split("\t")
        if len(p) == 2:
            refs_by_commit.setdefault(p[1], set()).add(p[0])

# Memoized lineage: set of root-lineages reachable from a commit.
memo = {}
def lineage(sha, stack=None):
    if sha in memo:
        return memo[sha]
    if sha not in commits:
        return set()
    if stack is None:
        stack = set()
    if sha in stack:
        return set()
    stack.add(sha)
    out = set()
    if sha in ROOTS:
        out.add(ROOTS[sha])
    for p in commits[sha]["parents"]:
        out |= lineage(p, stack)
    stack.discard(sha)
    memo[sha] = out
    return out

# Stable ordering: committer_date then sha.
ordered = sorted(commits.keys(), key=lambda s: (commits[s]["committer_date"], s))

expected_commits = []
rows = []
lineage_counts = {}
in_product = 0
in_docs = 0
merge_count = 0
for i, sha in enumerate(ordered, start=1):
    cid = f"C-{i:04d}"
    c = commits[sha]
    lin = sorted(lineage(sha))
    if not lin:
        lin = ["unattributed"]
    primary = lin[0]
    lineage_counts[primary] = lineage_counts.get(primary, 0) + 1
    is_merge = "1" if len(c["parents"]) > 1 else "0"
    if is_merge == "1":
        merge_count += 1
    if "product" in lin:
        in_product += 1
    if "docs" in lin:
        in_docs += 1
    st = stats.get(sha, ("", "", ""))
    refs = sorted(refs_by_commit.get(sha, []))
    ref_sample = ";".join(refs[:3]) + (";..." if len(refs) > 3 else "")
    expected_commits.append(cid)
    rows.append([
        cid, sha, " ".join(c["parents"]), c["author"], c["author_date"],
        c["committer_date"], is_merge, st[0], st[1], st[2],
        ",".join(lin), ref_sample, len(refs), c["subject"],
    ])

with open(os.path.join(OUT, "shard-matrix.tsv"), "w", encoding="utf-8", newline="") as f:
    w = csv.writer(f, delimiter="\t", quoting=csv.QUOTE_MINIMAL, lineterminator="\n")
    w.writerow(["commit_id", "sha", "parents", "author", "author_date", "committer_date",
                "is_merge", "files_changed", "insertions", "deletions", "lineage",
                "refs_sample", "ref_count", "subject"])
    w.writerows(rows)

with open(os.path.join(OUT, "expected-commits.txt"), "w", encoding="utf-8") as f:
    f.write("\n".join(expected_commits) + "\n")

# Refs shard.
refs = []
with open(os.path.join(EV, "refs.tsv"), encoding="utf-8") as f:
    for line in f:
        p = line.rstrip("\n").split("|")
        if len(p) >= 3:
            refs.append(p)
refs.sort(key=lambda r: r[0])
ref_rows = []
for i, r in enumerate(refs, start=1):
    refname, obj, typ = r[0], r[1], r[2]
    peeled = r[3] if len(r) > 3 else ""
    kind = "tag" if refname.startswith("refs/tags/") else ("pr" if ("/pull/" in refname or "/pr/" in refname) else "branch")
    ref_rows.append([f"R-{i:04d}", refname, obj, typ, peeled, kind])
with open(os.path.join(OUT, "refs-matrix.tsv"), "w", encoding="utf-8", newline="") as f:
    w = csv.writer(f, delimiter="\t", quoting=csv.QUOTE_MINIMAL, lineterminator="\n")
    w.writerow(["ref_id", "refname", "object", "object_type", "peeled", "kind"])
    w.writerows(ref_rows)
with open(os.path.join(OUT, "expected-refs.txt"), "w", encoding="utf-8") as f:
    f.write("\n".join(r[0] for r in ref_rows) + "\n")

summary = {
    "commits_total": len(ordered),
    "refs_total": len(ref_rows),
    "merge_commits": merge_count,
    "product_lineage_commits": in_product,
    "docs_lineage_commits": in_docs,
    "non_product_commits": len(ordered) - in_product,
    "lineage_primary_counts": lineage_counts,
    "B": B, "INCEPT": INCEPT, "UPSTREAM": UPSTREAM,
}
with open(os.path.join(OUT, "shard-summary.json"), "w", encoding="utf-8") as f:
    json.dump(summary, f, indent=2, sort_keys=True)
print(json.dumps(summary, indent=2, sort_keys=True))
