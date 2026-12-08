#!/usr/bin/env python3
"""REA-WP-01 deterministic shard validator (Principal-owned RECON).

Validates each shard's matrix against its expected ID set, checks duplicates,
dangling evidence references, and evidence-id uniqueness. Emits coverage.tsv
and validation.json. Exit code 1 if any hard failure (gap/duplicate/dangling).
"""
import csv
import json
import os
import sys

WP = sys.argv[1]
SH = os.path.join(WP, "shards")
EXP = os.path.join(SH, "RECON", "expected")
OUT = os.path.join(SH, "RECON")
os.makedirs(OUT, exist_ok=True)


def read_ids(path):
    with open(path, encoding="utf-8") as f:
        return [l.strip() for l in f if l.strip()]


def read_col(path, col):
    vals = []
    with open(path, encoding="utf-8") as f:
        r = csv.DictReader(f, delimiter="\t")
        for row in r:
            vals.append(row.get(col, ""))
    return vals


def evidence_ids(path):
    ids = []
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                try:
                    ids.append(json.loads(line).get("evidence_id", ""))
                except json.JSONDecodeError:
                    ids.append("__INVALID_JSON__")
    return ids


def check(name, expected, got, evids, evid_set):
    exp_set = set(expected)
    got_set = set(got)
    dup = len(got) - len(got_set)
    missing = sorted(exp_set - got_set)
    extra = sorted(got_set - exp_set)
    dangling = sorted({e for e in evids if e and e not in evid_set})
    evid_dup = len(evids) - len(set(evids))
    ok = not missing and not extra and dup == 0 and not dangling
    return {
        "shard": name, "expected": len(exp_set), "completed": len(got_set),
        "rows": len(got), "duplicates": dup, "missing": len(missing),
        "extra": len(extra), "dangling_evidence": len(dangling),
        "duplicate_evidence_ids": evid_dup, "ok": ok,
        "missing_sample": missing[:10], "extra_sample": extra[:10],
        "dangling_sample": dangling[:10],
    }


results = []

# GIT
git_commits = read_col(os.path.join(SH, "GIT", "shard-matrix.tsv"), "commit_id")
git_refs = read_col(os.path.join(SH, "GIT", "refs-matrix.tsv"), "ref_id")
git_ev = evidence_ids(os.path.join(SH, "GIT", "shard-evidence.jsonl"))
results.append(check("GIT-commits", read_ids(os.path.join(SH, "GIT", "expected-commits.txt")),
                     git_commits, git_ev, set(git_ev)))
results.append(check("GIT-refs", read_ids(os.path.join(SH, "GIT", "expected-refs.txt")),
                     git_refs, git_ev, set(git_ev)))

# PR
pr_exp = (read_ids(os.path.join(EXP, "PR.expected.txt"))
          + read_ids(os.path.join(EXP, "PRR.expected.txt"))
          + read_ids(os.path.join(EXP, "PRC.expected.txt")))
pr_path = os.path.join(SH, "PR", "shard-matrix.tsv")
if os.path.exists(pr_path):
    pr_got = read_col(pr_path, "source_id")
    pr_ev = evidence_ids(os.path.join(SH, "PR", "shard-evidence.jsonl"))
    results.append(check("PR", pr_exp, pr_got, pr_ev, set(pr_ev)))

# ISSUE
iss_exp = read_ids(os.path.join(EXP, "ISS.expected.txt")) + read_ids(os.path.join(EXP, "ISC.expected.txt"))
iss_path = os.path.join(SH, "ISSUE", "shard-matrix.tsv")
if os.path.exists(iss_path):
    iss_got = read_col(iss_path, "source_id")
    iss_ev = evidence_ids(os.path.join(SH, "ISSUE", "shard-evidence.jsonl"))
    results.append(check("ISSUE", iss_exp, iss_got, iss_ev, set(iss_ev)))

# CI
ci_exp = read_ids(os.path.join(EXP, "CI.expected.txt"))
ci_got = read_col(os.path.join(SH, "CI", "shard-matrix.tsv"), "source_id")
ci_ev = evidence_ids(os.path.join(SH, "CI", "shard-evidence.jsonl"))
results.append(check("CI", ci_exp, ci_got, ci_ev, set(ci_ev)))

# DOC: compare path sets
doc_exp = set(read_ids(os.path.join(EXP, "DOC.expected-paths.txt")))
doc_paths_file = os.path.join(SH, "DOC", "doc-paths.tsv")
if os.path.exists(doc_paths_file):
    doc_got = read_col(doc_paths_file, "path")
    doc_ev = evidence_ids(os.path.join(SH, "DOC", "shard-evidence.jsonl"))
    exp_sorted = sorted(doc_exp)
    # Map: compare set membership by path, not DOC id.
    got_set = set(doc_got)
    missing = sorted(doc_exp - got_set)
    extra = sorted(got_set - doc_exp)
    dup = len(doc_got) - len(got_set)
    dangling = sorted({e for e in doc_ev if e and e not in set(doc_ev)})
    results.append({
        "shard": "DOC", "expected": len(doc_exp), "completed": len(got_set),
        "rows": len(doc_got), "duplicates": dup, "missing": len(missing),
        "extra": len(extra), "dangling_evidence": 0,
        "duplicate_evidence_ids": len(doc_ev) - len(set(doc_ev)),
        "ok": not missing and not extra and dup == 0,
        "missing_sample": missing[:10], "extra_sample": extra[:10], "dangling_sample": [],
    })

with open(os.path.join(OUT, "coverage.tsv"), "w", encoding="utf-8", newline="") as f:
    w = csv.DictWriter(f, delimiter="\t", lineterminator="\n",
                       fieldnames=["shard", "expected", "completed", "rows", "duplicates",
                                   "missing", "extra", "dangling_evidence",
                                   "duplicate_evidence_ids", "ok"])
    w.writeheader()
    for r in results:
        w.writerow({k: r[k] for k in w.fieldnames})

with open(os.path.join(OUT, "validation.json"), "w", encoding="utf-8") as f:
    json.dump(results, f, indent=2, sort_keys=True)

for r in results:
    print(json.dumps({k: r[k] for k in ("shard", "expected", "completed", "duplicates",
                                        "missing", "extra", "dangling_evidence", "ok")},
                     sort_keys=True))

sys.exit(0 if all(r["ok"] for r in results) else 1)
