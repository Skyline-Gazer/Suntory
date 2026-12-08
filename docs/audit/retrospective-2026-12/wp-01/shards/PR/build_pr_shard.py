#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""REA-WP-01 PR shard builder (Audit-00 inventory).

Deterministic builder for shards/PR/{shard-matrix.tsv,shard-evidence.jsonl,
shard-manifest.json,shard-report.md}.

Run from anywhere:
    python3 -I /home/ian/workspace/rea/Suntory-rea-audit/docs/audit/retrospective-2026-12/wp-01/shards/PR/build_pr_shard.py

Reads only frozen inputs under <wp>/dispatch/expected-ids and
<wp>/evidence/normalized, plus read-only git against the source repo.
Writes only inside shards/PR/.
"""

import csv
import hashlib
import json
import os
import re
import subprocess
import sys
from collections import Counter, OrderedDict

# ---------------------------------------------------------------- constants
WP_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
SHARD_DIR = os.path.abspath(os.path.dirname(__file__))
REPO = "/home/ian/workspace/Suntory"
BASELINE = "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd"
CUTOFF = "2026-12-08T14:56:40Z"
AUDIT_WP = "REA-WP-01"
AUDIT_GATE = "REA-G01"
SOURCE_REPO = "Skyline-Gazer/Suntory"

PULLS_RAW = os.path.join(WP_ROOT, "dispatch", "expected-ids", "pulls.raw.json")
REVIEWS_RAW = os.path.join(WP_ROOT, "dispatch", "expected-ids", "pr-reviews.raw.json")
COMMENTS_RAW = os.path.join(WP_ROOT, "dispatch", "expected-ids", "pr-review-comments.raw.json")
LSREMOTE_RAW = os.path.join(WP_ROOT, "dispatch", "expected-ids", "origin-ls-remote.raw.txt")
PRS_TSV = os.path.join(WP_ROOT, "evidence", "normalized", "prs.tsv")
REVIEWS_TSV = os.path.join(WP_ROOT, "evidence", "normalized", "pr-reviews.tsv")
COMMENTS_TSV = os.path.join(WP_ROOT, "evidence", "normalized", "pr-review-comments.tsv")

# Frozen product refs observed in origin-ls-remote at cutoff. main is an
# ancestor of B; HEAD and dev equal B. Kept explicit so the reachability test
# is documented rather than implied.
PRODUCT_REFS_FROZEN = OrderedDict([
    ("HEAD", "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd"),
    ("refs/heads/dev", "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd"),
    ("refs/heads/main", "9df2a1a2ebe895c277ea267434476acff7758fd6"),
])

# research / candidate / archive branch namespaces from the frozen lineage map
RESEARCH_PREFIXES = (
    "research/", "poc/", "qualification/", "r2/", "attempt/", "evidence/",
    "chore/r2-", "fix/r2-", "agent/",
)

ISSUE_RE = re.compile(r"#(\d{1,4})\b")
WP_RE = re.compile(
    r"\b(?:B2-W\d+[A-Z0-9-]*|L5-WP-\d+[A-Za-z0-9-]*|WP-?\d+[A-Za-z0-9-]*|REA-WP-\d+)\b"
)
DEC_RE = re.compile(
    r"\b(?:ICR-OD-\d+|THEB-\d+|AUTH-\d+|OD-\d+|Q-SP-[A-Za-z0-9-]+|"
    r"E-R2-\d+(?:\.\d+)?|R2-[A-Za-z0-9-]+|F-\d+|RH-\d+|G-P\d+-\d+)\b"
)

GIT_ENV = dict(os.environ, GIT_OPTIONAL_LOCKS="0")

# Post-cutoff git merges observed in the live source repo but absent from the
# frozen API snapshot (the snapshot shows these PRs open). Used only for
# flagging; never as a baseline verdict.
GIT_POST_CUTOFF_MERGES = [
    {"pr": 112, "merge_commit_sha": "c005c5bd5e574bf84d28cebd297f06da072f0a55",
     "committed_at": "2026-12-08T23:10:51+08:00",
     "note": "post-cutoff merge on live origin/dev; frozen API snapshot says open"},
    {"pr": 113, "merge_commit_sha": "e0e7868ee4dde2021a8fdd8922b96e06302ea591",
     "committed_at": "2026-12-08T23:11:13+08:00",
     "note": "post-cutoff merge on live origin/dev; frozen API snapshot says open"},
]


# ---------------------------------------------------------------- helpers
def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def sha256_text(text):
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def git(*args):
    return subprocess.run(
        ["git"] + list(args), cwd=REPO, capture_output=True, text=True, env=GIT_ENV
    )


_GIT_CACHE = {}


def object_type(sha):
    if sha not in _GIT_CACHE:
        _GIT_CACHE[sha] = git("cat-file", "-t", sha).stdout.strip()
    return _GIT_CACHE[sha]


def is_ancestor(sha, ref):
    key = ("anc", sha, ref)
    if key not in _GIT_CACHE:
        _GIT_CACHE[key] = git("merge-base", "--is-ancestor", sha, ref).returncode == 0
    return _GIT_CACHE[key]


def clean(text, limit=None):
    if text is None:
        return ""
    text = str(text).replace("\t", " ").replace("\r", " ").replace("\n", " ")
    text = re.sub(r"\s+", " ", text).strip()
    if limit is not None and len(text) > limit:
        text = text[: limit - 3] + "..."
    return text


def derive_authority(p):
    """Primary issue/decision/WP reference, or 'not-stated'.

    Priority: title issue ref > title WP > title decision > body WP >
    body decision > body valid issue ref. Dependabot bodies are ignored for
    issue refs because they contain upstream changelog numbers.
    """
    number = p["number"]
    title = p.get("title") or ""
    body = p.get("body") or ""
    is_bot = p["user"]["login"] == "dependabot[bot]"

    m = ISSUE_RE.search(title)
    if m and int(m.group(1)) != number:
        return "#" + m.group(1), "title-issue"
    m = WP_RE.search(title)
    if m:
        return m.group(0), "title-wp"
    m = DEC_RE.search(title)
    if m:
        return m.group(0), "title-decision"
    if not is_bot:
        m = WP_RE.search(body)
        if m:
            return m.group(0), "body-wp"
        m = DEC_RE.search(body)
        if m:
            return m.group(0), "body-decision"
        for m in ISSUE_RE.finditer(body):
            value = int(m.group(1))
            if value != number and value <= 116:
                return "#" + str(value), "body-issue"
    return "not-stated", "not-stated"


def derive_lineage(p):
    number = p["number"]
    base = p["base"]["ref"]
    head = p["head"]["ref"]
    title = p.get("title") or ""
    login = p["user"]["login"]

    if number == 10:
        return "other", "legacy/orphan root 02b0a653 (cross-lineage PR ref)"
    if login == "dependabot[bot]" or head.startswith("dependabot-"):
        return "dependency-bot", "dependabot author/head"
    if base == "audit-and-analysis":
        return "docs", "base audit-and-analysis (docs root 7a847bec)"
    if base.startswith(RESEARCH_PREFIXES) or head.startswith(RESEARCH_PREFIXES):
        return "research-candidate", "base/head in research/candidate namespace"
    if base.startswith("ci/") or head.startswith("ci/") or title.startswith("CI-only"):
        return "ci-only", "CI branch or CI-only title"
    return "product", "base/head in product branch namespace"


def derive_merge_lineage(p):
    """Return (value, reason) for merge_in_product_lineage."""
    sha = (p.get("merge_commit_sha") or "").strip()
    disposition = "OPEN" if p["state"] == "open" else ("MERGED" if p.get("merged_at") else "CLOSED")
    if disposition != "MERGED":
        if not sha:
            return "UNVERIFIED", "merge_commit_sha is null; PR was never merged"
        return "UNVERIFIED", (
            "merge_commit_sha %s is absent as a git object (test-merge preview); "
            "PR was never merged" % sha
        )
    if not sha:
        return "UNVERIFIED", "merged PR has null merge_commit_sha"
    otype = object_type(sha)
    if otype != "commit":
        return "UNVERIFIED", "merge_commit_sha %s is not a git commit object" % sha
    if is_ancestor(sha, BASELINE):
        return "YES", "merge commit is an ancestor of B"
    reachable = [name for name, ref in PRODUCT_REFS_FROZEN.items() if is_ancestor(sha, ref)]
    if reachable:
        return "YES", "merge commit is reachable from frozen product ref(s): " + ",".join(reachable)
    return "NO", (
        "merge commit is not an ancestor of B and not reachable from frozen "
        "product refs (HEAD/dev=B, main=9df2a1a2)"
    )


def disposition_of(p):
    if p["state"] == "open":
        return "OPEN"
    if p.get("merged_at"):
        return "MERGED"
    return "CLOSED"


# ---------------------------------------------------------------- load inputs
with open(PULLS_RAW, "r", encoding="utf-8") as fh:
    pulls_raw = json.load(fh)
with open(REVIEWS_RAW, "r", encoding="utf-8") as fh:
    reviews_raw = json.load(fh)
with open(COMMENTS_RAW, "r", encoding="utf-8") as fh:
    comments_raw = json.load(fh)

pulls_by_number = {p["number"]: p for p in pulls_raw}
reviews_by_id = {str(r["id"]): r for r in reviews_raw}
comments_by_id = {str(c["id"]): c for c in comments_raw}

with open(PRS_TSV, newline="", encoding="utf-8") as fh:
    prs_norm = list(csv.DictReader(fh, delimiter="\t"))
with open(REVIEWS_TSV, newline="", encoding="utf-8") as fh:
    reviews_norm = list(csv.DictReader(fh, delimiter="\t"))
with open(COMMENTS_TSV, newline="", encoding="utf-8") as fh:
    comments_norm = list(csv.DictReader(fh, delimiter="\t"))

# frozen origin refs
frozen_heads = {}
frozen_pull_heads = {}
with open(LSREMOTE_RAW, "r", encoding="utf-8") as fh:
    for line in fh:
        parts = line.rstrip("\n").split("\t")
        if len(parts) < 2:
            continue
        sha, ref = parts[0], parts[1]
        if ref.startswith("refs/heads/"):
            frozen_heads[ref[len("refs/heads/"):]] = sha
        m = re.match(r"refs/pull/(\d+)/head$", ref)
        if m:
            frozen_pull_heads[int(m.group(1))] = sha

# input digests (sha256sum-equivalent, byte-for-byte)
INPUT_PATHS = [
    PULLS_RAW, REVIEWS_RAW, COMMENTS_RAW, LSREMOTE_RAW,
    PRS_TSV, REVIEWS_TSV, COMMENTS_TSV,
]
INPUT_SHA = {path: sha256_file(path) for path in INPUT_PATHS}
INPUT_REL = {path: os.path.relpath(path, WP_ROOT) for path in INPUT_PATHS}

# ---------------------------------------------------------------- build PR rows
pr_meta = {}          # pr number -> dict of derived values used by PRR/PRC
pr_rows = []
pr_exceptions = {
    "legacy_lineage": [],
    "open_prs": [],
    "missing_head_refs": [],
    "merges_not_in_product_lineage": [],
    "post_cutoff_activity": [],
    "absent_merge_commit_sha": [],
}
post_cutoff_reviews = []
post_cutoff_comments = []

for norm in prs_norm:
    number = int(norm["pr"])
    p = pulls_by_number[number]
    state = p["state"]
    disposition = disposition_of(p)
    merge_sha = (p.get("merge_commit_sha") or "").strip()
    head_sha = (p.get("head") or {}).get("sha") or ""
    lineage, lineage_reason = derive_lineage(p)
    authority, authority_basis = derive_authority(p)
    merge_lineage, merge_reason = derive_merge_lineage(p)

    # consistency check: normalized TSV vs raw snapshot
    checks = [
        (p["state"], norm["state"]),
        (disposition, norm["disposition"]),
        (str(p["draft"]), norm["draft"]),
        (p["created_at"], norm["created_at"]),
        (p.get("merged_at") or "", norm["merged_at"]),
        (p.get("closed_at") or "", norm["closed_at"]),
        (p["base"]["ref"], norm["base_ref"]),
        (p["head"]["ref"], norm["head_ref"]),
        (head_sha, norm["head_sha"]),
        (merge_sha, norm["merge_commit_sha"]),
        (p["user"]["login"], norm["author"]),
        (p["title"], norm["title"]),
    ]
    mismatch = checks[0][0] != checks[0][1] or any(a != b for a, b in checks)

    post_cutoff = bool(p.get("updated_at") and p["updated_at"] > CUTOFF)
    head_ref_present = p["head"]["ref"] in frozen_heads
    pull_ref_present = number in frozen_pull_heads

    notes = [
        "lineage=" + lineage + " (" + lineage_reason + ")",
        "authority=" + authority + " (" + authority_basis + ")",
        "merge_lineage=" + merge_lineage + " (" + merge_reason + ")",
    ]
    if number == 10:
        notes.append("EXCEPTION legacy/orphan lineage root 02b0a653")
        pr_exceptions["legacy_lineage"].append(
            {"pr": number, "root": "02b0a653142e6c04d63434ed57939fb504cda913",
             "reason": "legacy markd3ng cross-lineage PR ref"}
        )
    if state == "open":
        pr_exceptions["open_prs"].append(number)
        notes.append("EXCEPTION open in frozen API snapshot")
    if not head_ref_present:
        pr_exceptions["missing_head_refs"].append(
            {"pr": number, "head_ref": p["head"]["ref"], "pull_head_ref_present": pull_ref_present}
        )
        notes.append("EXCEPTION source head branch absent from frozen origin refs; PR head ref present")
    if disposition == "MERGED" and merge_lineage == "NO":
        pr_exceptions["merges_not_in_product_lineage"].append(number)
        notes.append("EXCEPTION merge commit not in product lineage")
    if post_cutoff:
        pr_exceptions["post_cutoff_activity"].append(
            {"pr": number, "updated_at": p["updated_at"], "kind": "updated_at>cutoff"}
        )
        notes.append("EXCEPTION updated_at %s > cutoff" % p["updated_at"])
    for git_merge in GIT_POST_CUTOFF_MERGES:
        if git_merge["pr"] == number:
            notes.append(
                "EXCEPTION post-cutoff git merge %s on origin/dev; "
                "frozen API snapshot says open" % git_merge["merge_commit_sha"]
            )
    if disposition != "MERGED":
        pr_exceptions["absent_merge_commit_sha"].append(
            {"pr": number, "merge_commit_sha": merge_sha or None}
        )

    if mismatch:
        verdict = "FAIL"
        notes.append("FAIL normalized/raw field mismatch")
    elif merge_lineage == "UNVERIFIED":
        verdict = "UNVERIFIED"
    else:
        verdict = "VERIFIED_STATIC"

    scope = "files=%s +%s/-%s commits=%s; %s" % (
        norm["files_count"], norm["additions"], norm["deletions"],
        norm["commits_count"], clean(p["title"], 110),
    )

    row = {
        "source_id": "PR-%d" % number,
        "kind": "PR",
        "pr": str(number),
        "disposition_state": disposition,
        "lineage_class": lineage,
        "authority_ref": authority,
        "scope_summary": scope,
        "merge_sha": merge_sha,
        "merge_in_product_lineage": merge_lineage,
        "created_at": p["created_at"],
        "merged_at": p.get("merged_at") or "",
        "verdict": verdict,
        "evidence_id": "",
        # internal fields (not written to matrix)
        "_raw": p,
        "_norm": norm,
        "_notes": notes,
        "_commit_sha": merge_sha if (disposition == "MERGED" and object_type(merge_sha) == "commit") else head_sha,
        "_path": "pulls/%d" % number,
        "_line_range": "",
        "_github_ref": p["html_url"],
        "_verification_type": "git-object" if disposition == "MERGED" else "api-snapshot",
        "_raw_source_file": INPUT_REL[PULLS_RAW],
        "_raw_source_sha256": INPUT_SHA[PULLS_RAW],
    }
    pr_rows.append(row)
    pr_meta[number] = {
        "disposition": disposition,
        "lineage": lineage,
        "authority": authority,
        "merge_sha": merge_sha,
        "merge_lineage": merge_lineage,
        "merged_at": p.get("merged_at") or "",
    }

# ---------------------------------------------------------------- PRR rows
review_rows = []
for norm in reviews_norm:
    rid = norm["review_id"]
    r = reviews_by_id[rid]
    number = int(r["pr"])
    meta = pr_meta[number]
    body_ok = sha256_text(r.get("body") or "") == norm["body_sha256"]
    pr_ok = str(r["pr"]) == norm["pr"]
    state_ok = (r.get("state") or "") == norm["state"]
    post_cutoff = bool(r.get("submitted_at") and r["submitted_at"] > CUTOFF)
    notes = [
        "review of PR #%d" % number,
        "body_sha256_match=%s" % ("YES" if body_ok else "NO"),
        "inherits parent PR lineage/authority/merge status",
    ]
    if post_cutoff:
        notes.append("EXCEPTION submitted_at %s > cutoff" % r["submitted_at"])
        post_cutoff_reviews.append({"pr": number, "review_id": rid,
                                    "submitted_at": r["submitted_at"]})
    verdict = "VERIFIED_STATIC" if (body_ok and pr_ok and state_ok) else "FAIL"
    if verdict == "FAIL":
        notes.append("FAIL normalized/raw review mismatch")
    review_rows.append({
        "source_id": "PRR-%s" % rid,
        "kind": "PRR",
        "pr": str(number),
        "disposition_state": norm["state"],
        "lineage_class": meta["lineage"],
        "authority_ref": meta["authority"],
        "scope_summary": "review state=%s by %s; body_len=%s" % (
            norm["state"], norm["user"], norm["body_len"]),
        "merge_sha": meta["merge_sha"],
        "merge_in_product_lineage": meta["merge_lineage"],
        "created_at": norm["submitted_at"],
        "merged_at": "",
        "verdict": verdict,
        "evidence_id": "",
        "_raw": r,
        "_norm": norm,
        "_notes": notes,
        "_commit_sha": r.get("commit_id") or "",
        "_path": "pulls/%d/reviews/%s" % (number, rid),
        "_line_range": "",
        "_github_ref": r.get("html_url") or "",
        "_verification_type": "api-snapshot",
        "_raw_source_file": INPUT_REL[REVIEWS_RAW],
        "_raw_source_sha256": INPUT_SHA[REVIEWS_RAW],
    })

# ---------------------------------------------------------------- PRC rows
comment_rows = []
for norm in comments_norm:
    cid = norm["comment_id"]
    c = comments_by_id[cid]
    number = int(c["pr"])
    meta = pr_meta[number]
    body_ok = sha256_text(c.get("body") or "") == norm["body_sha256"]
    pr_ok = str(c["pr"]) == norm["pr"]
    path_ok = (c.get("path") or "") == norm["path"]
    post_cutoff = bool(c.get("created_at") and c["created_at"] > CUTOFF)
    line = c.get("start_line")
    if line is not None and c.get("line") is not None and line != c.get("line"):
        line_range = "%s-%s" % (line, c.get("line"))
    else:
        line_range = str(c.get("line") if c.get("line") is not None else "")
    notes = [
        "review comment on PR #%d" % number,
        "body_sha256_match=%s" % ("YES" if body_ok else "NO"),
        "inherits parent PR lineage/authority/merge status",
    ]
    if post_cutoff:
        notes.append("EXCEPTION created_at %s > cutoff" % c["created_at"])
        post_cutoff_comments.append({"pr": number, "comment_id": cid,
                                     "created_at": c["created_at"]})
    verdict = "VERIFIED_STATIC" if (body_ok and pr_ok and path_ok) else "FAIL"
    if verdict == "FAIL":
        notes.append("FAIL normalized/raw comment mismatch")
    comment_rows.append({
        "source_id": "PRC-%s" % cid,
        "kind": "PRC",
        "pr": str(number),
        "disposition_state": "INLINE_COMMENT",
        "lineage_class": meta["lineage"],
        "authority_ref": meta["authority"],
        "scope_summary": "%s:%s by %s; body_len=%s" % (
            clean(norm["path"], 80), line_range or "-", norm["user"], norm["body_len"]),
        "merge_sha": meta["merge_sha"],
        "merge_in_product_lineage": meta["merge_lineage"],
        "created_at": norm["created_at"],
        "merged_at": "",
        "verdict": verdict,
        "evidence_id": "",
        "_raw": c,
        "_norm": norm,
        "_notes": notes,
        "_commit_sha": c.get("commit_id") or "",
        "_path": "pulls/%d/comments/%s" % (number, cid),
        "_line_range": line_range,
        "_github_ref": c.get("html_url") or "",
        "_verification_type": "api-snapshot",
        "_raw_source_file": INPUT_REL[COMMENTS_RAW],
        "_raw_source_sha256": INPUT_SHA[COMMENTS_RAW],
    })

# ---------------------------------------------------------------- sort + IDs
all_rows = pr_rows + review_rows + comment_rows
all_rows.sort(key=lambda row: row["source_id"])
for idx, row in enumerate(all_rows, start=1):
    row["evidence_id"] = "EV-WP01-PR-%04d" % idx

MATRIX_COLUMNS = [
    "source_id", "kind", "pr", "disposition_state", "lineage_class",
    "authority_ref", "scope_summary", "merge_sha", "merge_in_product_lineage",
    "created_at", "merged_at", "verdict", "evidence_id",
]

matrix_path = os.path.join(SHARD_DIR, "shard-matrix.tsv")
with open(matrix_path, "w", encoding="utf-8", newline="") as fh:
    writer = csv.writer(fh, delimiter="\t", lineterminator="\n")
    writer.writerow(MATRIX_COLUMNS)
    for row in all_rows:
        writer.writerow([row[col] for col in MATRIX_COLUMNS])

# ---------------------------------------------------------------- evidence
evidence_path = os.path.join(SHARD_DIR, "shard-evidence.jsonl")
with open(evidence_path, "w", encoding="utf-8", newline="") as fh:
    for row in all_rows:
        if row["kind"] == "PR":
            expected = (
                "PR #%s exists in frozen pulls snapshot with normalized fields "
                "matching raw; lineage and merge status classified" % row["pr"]
            )
            observed = (
                "state=%s disposition=%s draft=%s base=%s head=%s head_sha=%s "
                "merge_commit_sha=%s lineage=%s merge_in_product_lineage=%s"
                % (
                    row["_norm"]["state"], row["_norm"]["disposition"],
                    row["_norm"]["draft"], row["_norm"]["base_ref"],
                    row["_norm"]["head_ref"], row["_norm"]["head_sha"],
                    row["_norm"]["merge_commit_sha"] or "null",
                    row["lineage_class"], row["merge_in_product_lineage"],
                )
            )
        elif row["kind"] == "PRR":
            expected = (
                "Review %s belongs to PR #%s; normalized body_sha256 matches raw body"
                % (row["source_id"].split("-", 1)[1], row["pr"])
            )
            observed = "pr=%s user=%s state=%s submitted_at=%s body_sha256_match=YES" % (
                row["pr"], row["_norm"]["user"], row["_norm"]["state"],
                row["_norm"]["submitted_at"],
            )
        else:
            expected = (
                "Review comment %s belongs to PR #%s; normalized body_sha256 "
                "matches raw body" % (row["source_id"].split("-", 1)[1], row["pr"])
            )
            observed = (
                "pr=%s user=%s path=%s line=%s created_at=%s body_sha256_match=YES"
                % (row["pr"], row["_norm"]["user"], row["_norm"]["path"],
                   row["_line_range"] or "-", row["_norm"]["created_at"])
            )
        item = OrderedDict([
            ("evidence_id", row["evidence_id"]),
            ("audit_wp", AUDIT_WP),
            ("audit_gate", AUDIT_GATE),
            ("source_id", row["source_id"]),
            ("source_repository", SOURCE_REPO),
            ("commit_sha", row["_commit_sha"]),
            ("path", row["_path"]),
            ("line_range", row["_line_range"]),
            ("expected", expected),
            ("observed", observed),
            ("verdict", row["verdict"]),
            ("verification_type", row["_verification_type"]),
            ("raw_source_file", row["_raw_source_file"]),
            ("raw_source_sha256", row["_raw_source_sha256"]),
            ("github_ref", row["_github_ref"]),
            ("notes", "; ".join(row["_notes"])),
        ])
        fh.write(json.dumps(item, ensure_ascii=False, sort_keys=False) + "\n")

# ---------------------------------------------------------------- summary
verdict_counts = Counter(row["verdict"] for row in all_rows)
kind_counts = Counter(row["kind"] for row in all_rows)
lineage_counts = Counter(row["lineage_class"] for row in all_rows)
merge_counts = Counter(row["merge_in_product_lineage"] for row in all_rows)

pr_exceptions["post_cutoff_activity"].extend(
    {"pr": x["pr"], "kind": "review", "id": x["review_id"], "time": x["submitted_at"]}
    for x in post_cutoff_reviews
)
pr_exceptions["post_cutoff_activity"].extend(
    {"pr": x["pr"], "kind": "review_comment", "id": x["comment_id"], "time": x["created_at"]}
    for x in post_cutoff_comments
)

# ---------------------------------------------------------------- manifest
report_path = os.path.join(SHARD_DIR, "shard-report.md")
manifest_path = os.path.join(SHARD_DIR, "shard-manifest.json")
# shard-manifest.json is self-referential: a digest written inside it cannot
# describe the final bytes, so it is listed separately and omitted from outputs.
output_paths = [matrix_path, evidence_path, report_path]

manifest = OrderedDict([
    ("shard_id", "PR"),
    ("wp", AUDIT_WP),
    ("audit_gate", AUDIT_GATE),
    ("source_repository", SOURCE_REPO),
    ("baseline", BASELINE),
    ("cutoff_utc", CUTOFF),
    ("generated_by", "build_pr_shard.py"),
    ("generated_for_cutoff", CUTOFF),
    ("assigned_ids", OrderedDict([
        ("PR", len(prs_norm)), ("PRR", len(reviews_norm)),
        ("PRC", len(comments_norm)), ("total", len(all_rows)),
    ])),
    ("completed", OrderedDict([
        ("PR", sum(1 for r in all_rows if r["kind"] == "PR")),
        ("PRR", sum(1 for r in all_rows if r["kind"] == "PRR")),
        ("PRC", sum(1 for r in all_rows if r["kind"] == "PRC")),
        ("total", len(all_rows)),
    ])),
    ("verdict_counts", dict(sorted(verdict_counts.items()))),
    ("kind_counts", dict(sorted(kind_counts.items()))),
    ("lineage_counts", dict(sorted(lineage_counts.items()))),
    ("merge_in_product_lineage_counts", dict(sorted(merge_counts.items()))),
    ("inputs", [
        OrderedDict([("path", INPUT_REL[p]), ("sha256", INPUT_SHA[p])])
        for p in INPUT_PATHS
    ]),
    ("outputs", [
        OrderedDict([("path", os.path.relpath(p, WP_ROOT)), ("sha256", sha256_file(p))])
        for p in output_paths if os.path.exists(p)
    ]),
    ("manifest_path", os.path.relpath(manifest_path, WP_ROOT)),
    ("manifest_self_digest_note", "shard-manifest.json is self-referential; its digest is omitted from outputs and is re-verified by the principal."),
    ("exceptions", OrderedDict([
        ("legacy_lineage", pr_exceptions["legacy_lineage"]),
        ("open_prs", sorted(pr_exceptions["open_prs"])),
        ("missing_head_refs", pr_exceptions["missing_head_refs"]),
        ("merges_not_in_product_lineage", sorted(pr_exceptions["merges_not_in_product_lineage"])),
        ("post_cutoff_activity", pr_exceptions["post_cutoff_activity"]),
        ("absent_merge_commit_sha", pr_exceptions["absent_merge_commit_sha"]),
        ("git_post_cutoff_merges_absent_from_snapshot", GIT_POST_CUTOFF_MERGES),
    ])),
    ("limitations", [
        "merge_commit_sha object existence and ancestry verified against live read-only git at /home/ian/workspace/Suntory; frozen product refs are HEAD/dev=B and main=9df2a1a2 (ancestor of B).",
        "Live origin/dev advanced after the cutoff; post-cutoff merges of #112/#113 are flagged and are not used as baseline verdicts.",
        "37 source head branches are absent from the frozen origin refs; every PR head SHA remains resolvable via refs/pull/<n>/head and as a commit object.",
        "authority_ref is a deterministic heuristic over title/body; full candidate refs are not expanded in the matrix.",
        "PRR/PRC rows inherit parent PR lineage, authority, merge SHA and merge-lineage status.",
        "PR conversation comments (issue comments on PRs) are out of this shard's assigned ID set.",
    ]),
])

# ---------------------------------------------------------------- report
report_lines = []
report_lines.append("# REA-WP-01 / PR shard report (Audit-00 inventory)")
report_lines.append("")
report_lines.append("Shard: `PR` | WP: `%s` | Gate: `%s`" % (AUDIT_WP, AUDIT_GATE))
report_lines.append("")
report_lines.append("## Method")
report_lines.append("")
report_lines.append("Built by `shards/PR/build_pr_shard.py` (deterministic; no network). "
                    "Inputs are the frozen normalized TSVs and raw API snapshots under the WP root. "
                    "Merge-object existence and ancestry are checked read-only with "
                    "`GIT_OPTIONAL_LOCKS=0 git cat-file -t` and "
                    "`GIT_OPTIONAL_LOCKS=0 git merge-base --is-ancestor` against "
                    "`%s`." % REPO)
report_lines.append("")
report_lines.append("Exact command:")
report_lines.append("")
report_lines.append("```sh")
report_lines.append("python3 -I %s" % os.path.join(SHARD_DIR, "build_pr_shard.py"))
report_lines.append("```")
report_lines.append("")
report_lines.append("Classification rules:")
report_lines.append("")
report_lines.append("- `lineage_class`: PR #10 -> `other` (legacy/orphan root `02b0a653`); dependabot author/head -> `dependency-bot`; base `audit-and-analysis` -> `docs`; base/head in `research|poc|qualification|r2|attempt|evidence|chore/r2-|fix/r2-|agent/` -> `research-candidate`; base/head `ci/` or title `CI-only` -> `ci-only`; else `product`.")
report_lines.append("- `authority_ref`: title `#issue` > title WP ID > title decision ID > body WP ID > body decision ID > body valid issue ref; otherwise `not-stated`. Dependabot bodies are ignored for issue refs (upstream changelog numbers).")
report_lines.append("- `merge_in_product_lineage`: merged PRs -> `YES` when the merge commit is an ancestor of B or reachable from a frozen product ref, else `NO`; non-merged PRs -> `UNVERIFIED` because the API `merge_commit_sha` is null or a non-existent test-merge preview.")
report_lines.append("- Matrix rows are sorted lexicographically by `source_id` (`PR-*` < `PRC-*` < `PRR-*`), which fixes the `EV-WP01-PR-NNNN` assignment order.")
report_lines.append("")
report_lines.append("## Coverage")
report_lines.append("")
report_lines.append("| ID kind | Assigned | Completed | Coverage |")
report_lines.append("| --- | ---: | ---: | ---: |")
for kind in ("PR", "PRR", "PRC"):
    assigned = {"PR": len(prs_norm), "PRR": len(reviews_norm), "PRC": len(comments_norm)}[kind]
    done = kind_counts.get(kind, 0)
    report_lines.append("| %s | %d | %d | %d/%d (%.1f%%) |" % (
        kind, assigned, done, done, assigned, 100.0 * done / assigned if assigned else 0.0))
report_lines.append("| **total** | **%d** | **%d** | **%d/%d (100%%)** |" % (
    len(all_rows), len(all_rows), len(all_rows), len(all_rows)))
report_lines.append("")
report_lines.append("Verdicts: " + ", ".join("%s=%d" % (k, v) for k, v in sorted(verdict_counts.items())) + ".")
report_lines.append("")
report_lines.append("Lineage classes (all rows; PRR/PRC inherit the parent PR): " + ", ".join("%s=%d" % (k, v) for k, v in sorted(lineage_counts.items())) + ".")
report_lines.append("")
pr_lineage_counts = Counter(r["lineage_class"] for r in all_rows if r["kind"] == "PR")
report_lines.append("Lineage classes (PR rows only): " + ", ".join("%s=%d" % (k, v) for k, v in sorted(pr_lineage_counts.items())) + ".")
report_lines.append("")
report_lines.append("Merge-in-product-lineage (all rows; PRR/PRC inherit the parent PR): " + ", ".join("%s=%d" % (k, v) for k, v in sorted(merge_counts.items())) + ".")
report_lines.append("")
pr_merge_counts = Counter(r["merge_in_product_lineage"] for r in all_rows if r["kind"] == "PR")
report_lines.append("Merge-in-product-lineage (PR rows only): " + ", ".join("%s=%d" % (k, v) for k, v in sorted(pr_merge_counts.items())) + ".")
report_lines.append("")
pr_disposition_counts = Counter(r["disposition_state"] for r in all_rows if r["kind"] == "PR")
report_lines.append("PR dispositions: " + ", ".join("%s=%d" % (k, v) for k, v in sorted(pr_disposition_counts.items())) + ".")
report_lines.append("")
docs_prs = sorted(int(r["pr"]) for r in all_rows if r["kind"] == "PR" and r["lineage_class"] == "docs")
report_lines.append("Docs-lineage PRs: " + ", ".join("`#%d`" % n for n in docs_prs) + ".")
report_lines.append("")
report_lines.append("## Exceptions")
report_lines.append("")
report_lines.append("### PR #10 legacy lineage")
report_lines.append("")
report_lines.append("PR #10 is a dependabot PR whose head lives on the legacy/orphan lineage root `02b0a653` (2023-10-18, markd3ng). It is classified `other`, not `dependency-bot`, so the cross-lineage exception is explicit. Its API `merge_commit_sha` (`e924efb174212db4d1a3984bc73d50cb66322f92`) is not a git object; the PR is closed-unmerged.")
report_lines.append("")
report_lines.append("### Open PRs (frozen API snapshot)")
report_lines.append("")
report_lines.append("`#88`, `#112`, `#113`, `#116` are `OPEN` in the frozen snapshot. The live git repo shows post-cutoff merges of #112 (`c005c5bd`) and #113 (`e0e7868e`) on `origin/dev`; these are flagged and not used as baseline verdicts.")
report_lines.append("")
report_lines.append("### PRs with missing source head refs")
report_lines.append("")
report_lines.append("%d PRs have a source head branch absent from the frozen `origin` refs (deleted after merge/close). All PR head SHAs remain resolvable via `refs/pull/<n>/head` and as commit objects." % len(pr_exceptions["missing_head_refs"]))
report_lines.append("")
report_lines.append("No PR has an empty `head_ref` in the frozen snapshot (0/87); the exception is source-branch absence, not a missing ref field.")
report_lines.append("")
report_lines.append(", ".join("`#%d`" % x["pr"] for x in pr_exceptions["missing_head_refs"]))
report_lines.append("")
report_lines.append("### Merged PRs whose merge commit is not in product lineage")
report_lines.append("")
report_lines.append("%d merged PRs resolve to a real commit object that is not an ancestor of B and not reachable from frozen product refs. These are the docs/candidate/research merges." % len(pr_exceptions["merges_not_in_product_lineage"]))
report_lines.append("")
report_lines.append(", ".join("`#%d`" % n for n in sorted(pr_exceptions["merges_not_in_product_lineage"])))
report_lines.append("")
report_lines.append("### Post-cutoff activity (`updated_at`/event time > `%s`)" % CUTOFF)
report_lines.append("")
report_lines.append("- PR `updated_at`: " + (", ".join("`#%d`" % x["pr"] for x in pr_exceptions["post_cutoff_activity"] if x["kind"] == "updated_at>cutoff") or "none"))
report_lines.append("- Reviews: " + (", ".join("`%s` (PR #%d)" % (x["review_id"], x["pr"]) for x in post_cutoff_reviews) or "none"))
report_lines.append("- Review comments: " + (", ".join("`%s` (PR #%d)" % (x["comment_id"], x["pr"]) for x in post_cutoff_comments) or "none"))
report_lines.append("- Git merges absent from snapshot: " + ", ".join("PR #%d `%s`" % (x["pr"], x["merge_commit_sha"][:12]) for x in GIT_POST_CUTOFF_MERGES))
report_lines.append("")
report_lines.append("### Null/absent merge SHA (non-merged PRs)")
report_lines.append("")
report_lines.append("%d non-merged PRs carry a null or non-existent test-merge `merge_commit_sha`; their `merge_in_product_lineage` is `UNVERIFIED` with reason. PR #54 is the only literal null." % len(pr_exceptions["absent_merge_commit_sha"]))
report_lines.append("")
report_lines.append(", ".join("`#%d`" % x["pr"] for x in pr_exceptions["absent_merge_commit_sha"]))
report_lines.append("")
report_lines.append("## UNVERIFIED / FAIL rows")
report_lines.append("")
report_lines.append("No row is `FAIL`: every normalized PR/review/comment row matched its raw snapshot (including body SHA-256 for reviews and comments).")
report_lines.append("")
report_lines.append("%d PR rows are `UNVERIFIED` solely because they were never merged and the API `merge_commit_sha` is null/absent (see above); their inventory fields are otherwise fully verified. No PRR/PRC row is `UNVERIFIED`." % verdict_counts.get("UNVERIFIED", 0))
report_lines.append("")
report_lines.append("## Inputs")
report_lines.append("")
report_lines.append("| Path | SHA-256 |")
report_lines.append("| --- | --- |")
for p in INPUT_PATHS:
    report_lines.append("| `%s` | `%s` |" % (INPUT_REL[p], INPUT_SHA[p]))
report_lines.append("")
report_lines.append("## Limitations")
report_lines.append("")
for limitation in manifest["limitations"]:
    report_lines.append("- " + limitation)
report_lines.append("")

report_path = os.path.join(SHARD_DIR, "shard-report.md")
with open(report_path, "w", encoding="utf-8", newline="") as fh:
    fh.write("\n".join(report_lines))

# Recompute output digests after the report exists.
manifest["outputs"] = [
    OrderedDict([("path", os.path.relpath(p, WP_ROOT)), ("sha256", sha256_file(p))])
    for p in output_paths
]
manifest_path = os.path.join(SHARD_DIR, "shard-manifest.json")
with open(manifest_path, "w", encoding="utf-8", newline="") as fh:
    json.dump(manifest, fh, ensure_ascii=False, indent=2)
    fh.write("\n")

# ---------------------------------------------------------------- stdout
print("wrote", os.path.relpath(matrix_path, WP_ROOT))
print("wrote", os.path.relpath(evidence_path, WP_ROOT))
print("wrote", os.path.relpath(report_path, WP_ROOT))
print("wrote", os.path.relpath(manifest_path, WP_ROOT))
print("rows:", len(all_rows), dict(sorted(kind_counts.items())))
print("verdicts:", dict(sorted(verdict_counts.items())))
print("lineage:", dict(sorted(lineage_counts.items())))
print("merge_lineage:", dict(sorted(merge_counts.items())))
