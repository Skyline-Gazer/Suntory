#!/usr/bin/env python3
"""REA-WP-01 deterministic normalizer.

Reads frozen raw snapshots (GitHub REST JSON) and emits compact TSVs.
No network. Stable ordering. Writes only under the given output directory.

Usage: python3 -I normalize.py <raw_dir> <out_dir>
"""
import json
import os
import sys
import hashlib
import csv

RAW, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)


def load_json(name):
    p = os.path.join(RAW, name)
    if not os.path.exists(p) or os.path.getsize(p) == 0:
        return None
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def load_jsonl(name):
    p = os.path.join(RAW, name)
    rows = []
    if not os.path.exists(p):
        return rows
    with open(p, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                rows.append(json.loads(line))
    return rows


def digest(s):
    if s is None:
        s = ""
    return hashlib.sha256(s.encode("utf-8", "replace")).hexdigest()


def write_tsv(name, header, rows):
    p = os.path.join(OUT, name)
    with open(p, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, delimiter="\t", quoting=csv.QUOTE_MINIMAL, lineterminator="\n")
        w.writerow(header)
        for r in rows:
            w.writerow(r)
    print(f"{name}\t{len(rows)}")


# --- PRs ---
pulls = load_json("pulls.raw.json") or []
pulls.sort(key=lambda x: x["number"])
files_by_pr = {}
for r in load_jsonl("pr-files.raw.jsonl"):
    files_by_pr.setdefault(r["pr"], []).append(r)
commits_by_pr = {}
for r in load_jsonl("pr-commits.raw.jsonl"):
    commits_by_pr.setdefault(r["pr"], []).append(r)

pr_rows = []
for p in pulls:
    n = p["number"]
    fs = files_by_pr.get(n, [])
    cs = commits_by_pr.get(n, [])
    pr_rows.append([
        n,
        p.get("state"),
        "MERGED" if p.get("merged_at") else ("CLOSED" if p.get("state") == "closed" else "OPEN"),
        p.get("draft", False),
        p.get("created_at"),
        p.get("merged_at") or "",
        p.get("closed_at") or "",
        p.get("base", {}).get("ref", ""),
        p.get("head", {}).get("ref", ""),
        p.get("head", {}).get("sha", ""),
        (p.get("merge_commit_sha") or ""),
        (p.get("user") or {}).get("login", ""),
        len(fs),
        sum(f.get("additions", 0) for f in fs),
        sum(f.get("deletions", 0) for f in fs),
        len(cs),
        ",".join(sorted({l["name"] for l in p.get("labels", [])})),
        p.get("html_url", ""),
        p.get("title", ""),
    ])
write_tsv("prs.tsv", [
    "pr", "state", "disposition", "draft", "created_at", "merged_at", "closed_at",
    "base_ref", "head_ref", "head_sha", "merge_commit_sha", "author",
    "files_count", "additions", "deletions", "commits_count", "labels", "url", "title",
], pr_rows)

pr_file_rows = []
for n in sorted(files_by_pr):
    for f in sorted(files_by_pr[n], key=lambda x: x.get("filename", "")):
        pr_file_rows.append([n, f.get("status"), f.get("filename"), f.get("additions", 0),
                             f.get("deletions", 0), f.get("changes", 0), f.get("previous_filename", "")])
write_tsv("pr-files.tsv", ["pr", "status", "filename", "additions", "deletions", "changes", "previous_filename"], pr_file_rows)

pr_commit_rows = []
for n in sorted(commits_by_pr):
    for c in commits_by_pr[n]:
        msg = (c.get("commit") or {}).get("message", "")
        pr_commit_rows.append([n, c.get("sha"), msg.splitlines()[0] if msg else ""])
write_tsv("pr-commits.tsv", ["pr", "sha", "subject"], pr_commit_rows)

# --- PR reviews / comments ---
revs = load_json("pr-reviews.raw.json") or []
rev_rows = []
for r in sorted(revs, key=lambda x: (x.get("pr", 0), x.get("id", 0))):
    rev_rows.append([r.get("pr"), r.get("id"), (r.get("user") or {}).get("login", ""),
                     r.get("state"), r.get("submitted_at"), len(r.get("body") or ""),
                     digest(r.get("body") or "")])
write_tsv("pr-reviews.tsv", ["pr", "review_id", "user", "state", "submitted_at", "body_len", "body_sha256"], rev_rows)

rcs = load_json("pr-review-comments.raw.json") or []
rc_rows = []
for c in sorted(rcs, key=lambda x: (x.get("pr", 0), x.get("id", 0))):
    body = c.get("body") or ""
    rc_rows.append([c.get("pr"), c.get("id"), (c.get("user") or {}).get("login", ""),
                    c.get("path", ""), c.get("line") or c.get("original_line") or "",
                    c.get("created_at"), len(body), digest(body)])
write_tsv("pr-review-comments.tsv", ["pr", "comment_id", "user", "path", "line", "created_at", "body_len", "body_sha256"], rc_rows)

# --- Issues ---
all_issues = load_json("issues-all.raw.json") or []
issues = [i for i in all_issues if "pull_request" not in i]
issues.sort(key=lambda x: x["number"])
issue_rows = []
for i in issues:
    issue_rows.append([i["number"], i.get("state"), i.get("created_at"), i.get("closed_at") or "",
                       (i.get("user") or {}).get("login", ""), i.get("comments", 0),
                       ",".join(sorted({l["name"] for l in i.get("labels", [])})),
                       i.get("html_url", ""), i.get("title", "")])
write_tsv("issues.tsv", ["issue", "state", "created_at", "closed_at", "author", "comments_count", "labels", "url", "title"], issue_rows)

ics = load_json("issue-comments.raw.json") or []
ic_rows = []
for c in sorted(ics, key=lambda x: x.get("id", 0)):
    body = c.get("body") or ""
    issue_url = c.get("issue_url", "")
    issue_num = issue_url.rsplit("/", 1)[-1] if issue_url else ""
    ic_rows.append([c.get("id"), issue_num, (c.get("user") or {}).get("login", ""),
                    c.get("created_at"), c.get("updated_at"), len(body), digest(body)])
write_tsv("issue-comments.tsv", ["comment_id", "issue", "user", "created_at", "updated_at", "body_len", "body_sha256"], ic_rows)

# --- CI runs ---
runs = load_jsonl("ci-runs.raw.jsonl")
run_rows = []
for r in sorted(runs, key=lambda x: x.get("id", 0)):
    run_rows.append([r.get("id"), r.get("workflow_id"), r.get("name"), r.get("event"),
                     r.get("status"), r.get("conclusion") or "", r.get("head_sha"),
                     r.get("head_branch") or "", r.get("run_number"), r.get("run_attempt"),
                     r.get("created_at"), r.get("updated_at"), r.get("html_url")])
write_tsv("ci-runs.tsv", ["run_id", "workflow_id", "workflow", "event", "status", "conclusion",
                          "head_sha", "head_branch", "run_number", "run_attempt", "created_at",
                          "updated_at", "url"], run_rows)

# --- Summary counts ---
summary = {
    "pulls": len(pulls),
    "pr_merged": sum(1 for p in pulls if p.get("merged_at")),
    "pr_open": sum(1 for p in pulls if p.get("state") == "open"),
    "pr_closed_unmerged": sum(1 for p in pulls if p.get("state") == "closed" and not p.get("merged_at")),
    "pr_files": sum(len(v) for v in files_by_pr.values()),
    "pr_commits": sum(len(v) for v in commits_by_pr.values()),
    "pr_reviews": len(revs),
    "pr_review_comments": len(rcs),
    "issues": len(issues),
    "issue_comments": len(ics),
    "ci_runs": len(runs),
}
with open(os.path.join(OUT, "normalize-summary.json"), "w", encoding="utf-8") as f:
    json.dump(summary, f, indent=2, sort_keys=True)
print(json.dumps(summary, sort_keys=True))
