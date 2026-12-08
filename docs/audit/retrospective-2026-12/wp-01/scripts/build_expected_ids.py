#!/usr/bin/env python3
"""Build expected ID sets for PR / ISSUE / CI / DOC shards from frozen snapshots."""
import csv
import json
import os
import sys

WP = sys.argv[1]
NORM = os.path.join(WP, "evidence", "normalized")
RAW = os.path.join(WP, "dispatch", "expected-ids")
OUT = os.path.join(WP, "shards", "RECON", "expected")
os.makedirs(OUT, exist_ok=True)


def read_tsv(name):
    p = os.path.join(NORM, name)
    with open(p, encoding="utf-8") as f:
        return list(csv.DictReader(f, delimiter="\t"))


def write(name, ids):
    with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
        f.write("\n".join(ids) + "\n")
    print(name, len(ids))


# PR
prs = read_tsv("prs.tsv")
write("PR.expected.txt", [f"PR-{r['pr']}" for r in sorted(prs, key=lambda x: int(x['pr']))])
# PRR
revs = read_tsv("pr-reviews.tsv")
write("PRR.expected.txt", [f"PRR-{r['review_id']}" for r in sorted(revs, key=lambda x: int(x['review_id']))])
# PRC
rcs = read_tsv("pr-review-comments.tsv")
write("PRC.expected.txt", [f"PRC-{r['comment_id']}" for r in sorted(rcs, key=lambda x: int(x['comment_id']))])

# ISSUE / ISC
issues = read_tsv("issues.tsv")
issue_nums = {r["issue"] for r in issues}
write("ISS.expected.txt", [f"ISS-{n}" for n in sorted(issue_nums, key=int)])
ics = read_tsv("issue-comments.tsv")
isc = [f"ISC-{r['comment_id']}" for r in ics if r["issue"] in issue_nums]
write("ISC.expected.txt", sorted(isc, key=lambda s: int(s.split("-")[1])))

# CI
runs = read_tsv("ci-runs.tsv")
write("CI.expected.txt", [f"CI-{r['run_id']}" for r in sorted(runs, key=lambda x: int(x['run_id']))])

# DOC: unique canonical artifact paths (docs/, case-studies/, dispatch/)
art = os.path.join(WP, "evidence", "artifacts", "doc-artifacts.tsv")
paths = set()
with open(art, encoding="utf-8") as f:
    for i, line in enumerate(f):
        if i == 0:
            continue
        p = line.split("\t", 1)[0]
        if p:
            paths.add(p)
with open(os.path.join(OUT, "DOC.expected-paths.txt"), "w", encoding="utf-8") as f:
    f.write("\n".join(sorted(paths)) + "\n")
print("DOC.expected-paths.txt", len(paths))

summary = {
    "PR": len(prs), "PRR": len(revs), "PRC": len(rcs),
    "ISS": len(issue_nums), "ISC": len(isc), "CI": len(runs), "DOC": len(paths),
}
with open(os.path.join(OUT, "expected-summary.json"), "w", encoding="utf-8") as f:
    json.dump(summary, f, indent=2, sort_keys=True)
print(json.dumps(summary, sort_keys=True))
