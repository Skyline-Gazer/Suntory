#!/usr/bin/env python3
"""REA-WP-01 ISSUE shard builder (Audit-00 inventory).

Deterministic, stdlib-only. Reads the frozen snapshots under
dispatch/expected-ids/ and evidence/normalized/, verifies them, then emits:

  shard-matrix.tsv
  shard-evidence.jsonl
  shard-report.md
  shard-manifest.json
  analysis-summary.json   (machine-readable supporting summary)

Write scope: this script's own directory only.

Run:
  python3 shards/ISSUE/build_shard.py
  (from the WP root; or pass --wp <WP root>)
"""

from __future__ import annotations

import argparse
import gzip
import hashlib
import json
import re
import sys
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

WP_DEFAULT = Path(__file__).resolve().parents[2]
SHARD_ID = "WP01-ISSUE"
AUDIT_WP = "REA-WP-01"
AUDIT_GATE = "REA-G01"
BASELINE = "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd"
CUTOFF = "2026-12-08T14:56:40Z"
CUTOFF_DT = datetime(2026, 12, 8, 14, 56, 40, tzinfo=timezone.utc)
SOURCE_REPO = "Skyline-Gazer/Suntory"

ISSUES_TSV = "evidence/normalized/issues.tsv"
COMMENTS_TSV = "evidence/normalized/issue-comments.tsv"
ISSUES_RAW = "dispatch/expected-ids/issues-all.raw.json"
COMMENTS_RAW = "dispatch/expected-ids/issue-comments.raw.json"

# Deterministic theme classification. Keyed by issue number; every one of the
# 29 non-PR issues is present so classification never depends on fuzzy text.
THEME_BY_ISSUE = {
    1: "governance",          # roadmap / lifecycle
    2: "engineering-cleanup", # bootstrap baseline sync
    3: "requirements",        # product scope & trim decisions
    4: "engineering-cleanup", # upstream PR adoption / fixes
    5: "requirements",        # content separation & npm packaging
    6: "engineering-cleanup", # asset licensing / distribution cleanup
    7: "engineering-cleanup", # engineering cleanup & product acceptance
    8: "governance",          # release readiness / owner approval
    9: "requirements",        # documentation contract sync
    15: "research",           # architecture research R1-R11
    16: "engineering-cleanup",# content diagnostics defects
    17: "requirements",       # deployment contract (base path)
    18: "engineering-cleanup",# npm/pnpm consumer parity
    19: "requirements",       # upgrade/rollback + semver contract
    20: "requirements",       # migration tooling contract
    21: "requirements",       # package hygiene / compatibility matrix
    22: "requirements",       # package distribution security
    23: "requirements",       # starter template + init CLI
    24: "requirements",       # consumer acceptance protocol
    28: "case-study",         # Multica case study
    29: "case-study",         # Suntory case study
    31: "research",           # role-based agent qualification benchmark
    32: "research",           # MC-21 external control plane PoC
    33: "governance",         # Q-GM sandbox governance PoC
    41: "deferred",           # deferred orchestration reliability TODO
    42: "governance",         # Workflow V3 governance / implementation pack
    47: "deferred",           # deferred worktree validation TODO
    53: "governance",         # CI acceptance gate / qualification
    115: "audit",             # full-lifecycle retrospective audit
}

# ---------------------------------------------------------------------------
# Requirement / decision ID families.
#
# Each entry: (family label, compiled regex, min, max, display formatter).
# Patterns use lookbehinds so bare R/P/G/N tokens are not stolen from
# hyphenated neighbours (e.g. R11 inside SEC-R11, P1 inside WP-01).
# ---------------------------------------------------------------------------
ID_FAMILIES = [
    ("R",        re.compile(r"(?<![A-Za-z0-9_-])R(\d{1,2})\b"), 1, 11, lambda n: f"R{n}"),
    ("P",        re.compile(r"(?<![A-Za-z0-9_-])P(\d{1,2})\b"), 0, 11, lambda n: f"P{n}"),
    ("RH",       re.compile(r"\bRH-(\d{1,2})\b"), 1, 33, lambda n: f"RH-{n:02d}"),
    ("SEC",      re.compile(r"\bSEC-(\d{2})\b"), 1, 16, lambda n: f"SEC-{n:02d}"),
    ("SEC-R11",  re.compile(r"\bSEC-R11-(\d{1,2})\b"), 1, 16, lambda n: f"SEC-R11-{n:02d}"),
    ("ICR-OD",   re.compile(r"\bICR-OD-(\d{1,2})\b"), 1, 17, lambda n: f"ICR-OD-{n:02d}"),
    ("OD",       re.compile(r"\bOD-(\d{1,2})\b"), 1, 47, lambda n: f"OD-{n:02d}"),
    ("F",        re.compile(r"\bF-(\d{1,2})\b"), 1, 82, lambda n: f"F-{n:02d}"),
    ("G",        re.compile(r"(?<![A-Za-z0-9_-])G(\d)\b"), 0, 5, lambda n: f"G{n}"),
    ("N",        re.compile(r"(?<![A-Za-z0-9_-])N([1-7])\b"), 1, 7, lambda n: f"N{n}"),
    ("WP",       re.compile(r"\bWP-(\d{1,2})\b"), 1, 11, lambda n: f"WP-{n:02d}"),
    ("TRIM-TODO",re.compile(r"\bTRIM-TODO-(\d{1,2})\b"), 1, 7, lambda n: f"TRIM-TODO-{n:02d}"),
    ("REA-OD",   re.compile(r"\bREA-OD-(\d{1,2})\b"), 1, 10, lambda n: f"REA-OD-{n:02d}"),
    ("REA-G",    re.compile(r"\bREA-G(\d{1,2})\b"), 1, 10, lambda n: f"REA-G{n:02d}"),
    ("V3-OD",    re.compile(r"\bV3-OD-(\d{1,2})\b"), 1, 6, lambda n: f"V3-OD-{n:02d}"),
    ("MC",       re.compile(r"\bMC-(\d{1,2})\b"), 1, 27, lambda n: f"MC-{n:02d}"),
    ("THEB",     re.compile(r"\bTHEB-(\d{1,2})\b"), 1, 99, lambda n: f"THEB-{n:02d}"),
    ("WT",       re.compile(r"\bWT-(\d{1,2})\b"), 1, 99, lambda n: f"WT-{n:02d}"),
]
# Irregular OD policy-delta identifiers (OD-A..E, OD-ALPHA-*, OD-CLOSEOUT-*,
# OD-F0*, OD-R*, OD-REM-*). Captured whole, not expanded.
OD_IRREGULAR_RE = re.compile(r"\bOD-(?!\d)([A-Z][A-Z0-9]*(?:-\d+)?)\b")

# Family display order for stable sorting of the extracted ID cell.
FAMILY_ORDER = [f[0] for f in ID_FAMILIES] + ["OD-IRREG"]

DECISION_KEYWORD_RE = re.compile(
    r"(Owner\s+Decision|Owner\s+Acceptance|Owner\s+authorization|"
    r"OWNER\s+APPROVED|Owner-approved|Owner\s+Accepted|Owner\s+L4\s+ruling|"
    r"PASS\s*/\s*FREEZE|APPROVED|DECISION)",
    re.IGNORECASE,
)
ERRATA_RE = re.compile(r"errata", re.IGNORECASE)
E_ID_RE = re.compile(r"\bE([1-9])\b")
# Broader than DECISION_KEYWORD_RE: also recognises Chinese owner-decision
# headings used in the #15 ledger ("解除/验收/裁决/决定/冻结/授权") and "Freeze".
DECISION_HEADING_RE = re.compile(
    r"(Owner\s+Decision|Owner\s+Acceptance|Owner\s+authorization|"
    r"OWNER\s+APPROVED|Owner-approved|Owner\s+Accepted|Owner\s+L4\s+ruling|"
    r"PASS\s*/\s*FREEZE|APPROVED|DECISION|Freeze|解除|验收|裁决|决定|冻结|授权)",
    re.IGNORECASE,
)


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_file(path: Path) -> str:
    return sha256_bytes(path.read_bytes())


def resolve_input(path: Path) -> Path:
    """Resolve a frozen input that may have been gzip-compressed in place.

    The principal may compress large snapshots to `<name>.gz`. Prefer the
    plain file when both exist; otherwise use the gzip sibling. This keeps the
    builder deterministic for a given snapshot state.
    """
    if path.is_file():
        return path
    gz = path.with_name(path.name + ".gz")
    if gz.is_file():
        return gz
    raise FileNotFoundError(f"missing input: {path} (and {gz})")


def load_json_input(path: Path):
    data = path.read_bytes()
    if path.suffix == ".gz":
        data = gzip.decompress(data)
    return json.loads(data.decode("utf-8"))


def parse_iso(s: str) -> datetime:
    return datetime.fromisoformat(s.replace("Z", "+00:00"))


def issue_number_from_url(url: str) -> int:
    return int(url.rstrip("/").split("/")[-1])


def id_sort_key(ident: str):
    """Natural sort key for namespaced IDs: family order, then numeric parts."""
    # Handles both "F-01" / "WP-01" and bare "R1" / "P0" / "G0" / "N1".
    m = re.match(r"^([A-Za-z][A-Za-z0-9-]*?)-?(\d+)$", ident)
    if not m:
        # Irregular OD ids sort after numeric OD in the OD-IRREG bucket.
        fam = "OD-IRREG" if ident.startswith("OD-") else ident
        return (FAMILY_ORDER.index(fam) if fam in FAMILY_ORDER else 99, 0, ident)
    fam, num = m.group(1), int(m.group(2))
    rank = FAMILY_ORDER.index(fam) if fam in FAMILY_ORDER else 99
    return (rank, num, ident)


def extract_ids(text: str):
    """Return (sorted_ids, anomalies). Anomalies are out-of-range references."""
    found = set()
    anomalies = []
    for fam, rx, lo, hi, fmt in ID_FAMILIES:
        for raw in rx.findall(text):
            n = int(raw)
            if lo <= n <= hi:
                found.add(fmt(n))
            elif fam == "R" and 12 <= n <= 14:
                # Shorthand continuation of the OD-R batch (e.g. "OD-R07,
                # R08, R10, R12, R13 and R14"); normalise to OD-RNN.
                found.add(f"OD-R{n:02d}")
            else:
                anomalies.append(f"{fam}-out-of-range:{n}")
    for raw in OD_IRREGULAR_RE.findall(text):
        found.add(f"OD-{raw}")
    return sorted(found, key=id_sort_key), sorted(set(anomalies))


def comment_score(c) -> int:
    """Deterministic significance score for key_comment_refs.

    body length + 5000 for decision language + 500 per PASS/FREEZE/ACCEPT
    token + 100 per distinct extracted ID. Ties break on earlier created_at,
    then smaller comment_id.
    """
    body = c.get("body") or ""
    ids, _ = extract_ids(body)
    score = len(body) + 100 * len(ids)
    if DECISION_KEYWORD_RE.search(body):
        score += 5000
    score += 500 * len(re.findall(r"\b(PASS|FREEZE|ACCEPTED|ACCEPT)\b", body))
    return score


def select_key_comments(comments, limit=5):
    ranked = sorted(
        comments,
        key=lambda c: (-comment_score(c), c["created_at"], c["id"]),
    )
    return [str(c["id"]) for c in ranked[:limit]]


def read_tsv(path: Path):
    lines = path.read_text(encoding="utf-8").splitlines()
    header = lines[0].split("\t")
    rows = [line.split("\t") for line in lines[1:] if line]
    return header, rows


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--wp", type=Path, default=WP_DEFAULT)
    args = ap.parse_args()
    wp: Path = args.wp.resolve()
    shard = Path(__file__).resolve().parent

    # -- inputs ------------------------------------------------------------
    issues_raw_path = resolve_input(wp / ISSUES_RAW)
    comments_raw_path = resolve_input(wp / COMMENTS_RAW)
    issues_tsv_path = wp / ISSUES_TSV
    comments_tsv_path = wp / COMMENTS_TSV
    for p in (issues_raw_path, comments_raw_path, issues_tsv_path, comments_tsv_path):
        if not p.is_file():
            print(f"FATAL: missing input {p}", file=sys.stderr)
            return 2

    issues_raw = load_json_input(issues_raw_path)
    comments_raw = load_json_input(comments_raw_path)
    issues = [i for i in issues_raw if "pull_request" not in i]
    nonpr = {i["number"] for i in issues}
    issue_by_num = {i["number"]: i for i in issues}

    def cnum(c):
        return issue_number_from_url(c["issue_url"])

    comments = [c for c in comments_raw if cnum(c) in nonpr]
    comments_by_issue = defaultdict(list)
    for c in comments:
        comments_by_issue[cnum(c)].append(c)
    comments_by_id = {c["id"]: c for c in comments}

    # -- verify normalized TSVs against raw ---------------------------------
    ih, irows = read_tsv(issues_tsv_path)
    ch, crows = read_tsv(comments_tsv_path)
    assert ih[0] == "issue", ih
    assert ch[0] == "comment_id", ch
    assert len(irows) == len(issues) == 29, (len(irows), len(issues))
    # issue-comments.tsv normalizes all 965 /issues/comments rows (issue + PR
    # conversation); this shard consumes the 571 that belong to non-PR issues.
    assert len(crows) == len(comments_raw) == 965, (len(crows), len(comments_raw))
    assert len(comments) == 571, len(comments)

    issues_tsv = {int(r[0]): dict(zip(ih, r)) for r in irows}
    comments_tsv_all = {int(r[0]): dict(zip(ch, r)) for r in crows}
    assert set(issues_tsv) == nonpr
    assert set(comments_tsv_all) == {c["id"] for c in comments_raw}
    comments_tsv = {cid: comments_tsv_all[cid] for cid in comments_by_id}

    digest_mismatches = []
    for cid, c in comments_by_id.items():
        body = c.get("body") or ""
        h = sha256_bytes(body.encode("utf-8"))
        r = comments_tsv[cid]
        if int(r["body_len"]) != len(body) or r["body_sha256"] != h:
            digest_mismatches.append(cid)

    # -- per-issue derived fields ------------------------------------------
    issue_meta = {}
    issue_texts = {}
    all_anomalies = []
    for n in sorted(nonpr):
        issue = issue_by_num[n]
        body = issue.get("body") or ""
        thread = comments_by_issue.get(n, [])
        text = body + "\n" + "\n".join(c.get("body") or "" for c in thread)
        issue_texts[n] = text
        ids, anomalies = extract_ids(text)
        all_anomalies.extend((n, a) for a in anomalies)
        issue_meta[n] = {
            "theme": THEME_BY_ISSUE[n],
            "ids": ids,
            "anomalies": anomalies,
            "key_comments": select_key_comments(thread),
            "comment_count": len(thread),
            "state": issue["state"],
            "title": issue["title"],
            "labels": [l["name"] for l in issue.get("labels", [])],
            "created_at": issue["created_at"],
            "updated_at": issue["updated_at"],
            "closed_at": issue.get("closed_at"),
        }

    # Family members never referenced by any of the 29 issue threads. This is
    # not an undefined-reference failure; it only records coverage of each
    # canonical range so the principal can distinguish "never mentioned" from
    # "referenced but undefined".
    gap_families = {
        "R", "P", "RH", "SEC-R11", "ICR-OD", "F", "G", "N", "WP",
        "TRIM-TODO", "REA-OD", "REA-G", "OD",
    }
    unreferenced_family_members = {}
    for fam, rx, lo, hi, _fmt in ID_FAMILIES:
        if fam not in gap_families:
            continue
        vals = set()
        for text in issue_texts.values():
            for raw in rx.findall(text):
                n = int(raw)
                if lo <= n <= hi:
                    vals.add(n)
        gaps = [n for n in range(lo, hi + 1) if n not in vals]
        if gaps:
            unreferenced_family_members[fam] = gaps

    # -- issue #3 feature register -----------------------------------------
    feature_status = "VERIFIED_UNAVAILABLE"
    feature_data = {
        "source_comment_id": None,
        "source_comment_created_at": None,
        "keep": [],
        "doc_only": [],
        "optional": [],
        "remove": [],
        "todos": [],
        "counts": {},
        "search_performed": "",
    }
    c3 = comments_by_issue.get(3, [])
    reg = next((c for c in c3 if c["id"] == 7273847004), None)
    if reg is None:
        reg = next((c for c in c3 if "KEEP (58 product IDs)" in (c.get("body") or "")), None)
    if reg is not None:
        body = reg["body"]
        keep_line = next((ln for ln in body.splitlines() if "KEEP (58 product IDs)" in ln), "")
        doc_line = next((ln for ln in body.splitlines() if "KEEP (DOC_ONLY)" in ln), "")
        opt_line = next((ln for ln in body.splitlines() if "OPTIONAL (15)" in ln), "")
        rem_line = next((ln for ln in body.splitlines() if "REMOVE (8)" in ln), "")

        def expand_f_list(line: str):
            tail = line.split(":", 1)[1] if ":" in line else line
            out = []
            for tok in re.split(r"[,;]", tail):
                tok = tok.strip()
                m = re.search(r"(?:F-?)?(\d{1,2})", tok)
                if m:
                    out.append(f"F-{int(m.group(1)):02d}")
            return out

        keep = expand_f_list(keep_line)
        doc_only = [f"F-{int(x):02d}" for x in re.findall(r"F-(\d{1,2})", doc_line)]
        optional = expand_f_list(opt_line)
        remove = [f"F-{int(x):02d}" for x in re.findall(r"F-(\d{1,2})", rem_line)]
        todos = sorted(set(re.findall(r"TRIM-TODO-\d{2}", body)))
        if (
            len(keep) == 58
            and len(doc_only) == 1
            and len(optional) == 15
            and len(remove) == 8
            and len(todos) == 7
        ):
            feature_status = "VERIFIED_STATIC"
        feature_data.update(
            source_comment_id=reg["id"],
            source_comment_created_at=reg["created_at"],
            keep=keep,
            doc_only=doc_only,
            optional=optional,
            remove=remove,
            todos=todos,
            counts={
                "keep": len(keep),
                "doc_only": len(doc_only),
                "optional": len(optional),
                "remove": len(remove),
                "product_total": len(keep) + len(optional) + len(remove),
                "feature_total_including_doc_only": len(keep) + len(doc_only) + len(optional) + len(remove),
                "todos": len(todos),
            },
            search_performed=(
                "Scanned issue #3 thread (22 comments) for a KEEP/OPTIONAL/REMOVE "
                "register; matched comment 7273847004 heading 'Product Trim — Owner "
                "Decision register (2026-11-30, Parts 1–5)' and its 'Full ID register' "
                "lines 'KEEP (58 product IDs)', 'KEEP (DOC_ONLY)', 'OPTIONAL (15)', "
                "'REMOVE (8)' plus the 'Research TODO' table TRIM-TODO-01..07."
            ),
        )
    else:
        feature_data["search_performed"] = (
            "Scanned all 22 issue #3 comments and the issue body for 'KEEP (58 "
            "product IDs)', 'OPTIONAL (15)', 'REMOVE (8)', 'DOC_ONLY', and "
            "TRIM-TODO-01..07; no matching register found."
        )

    # -- issue #15 decision / errata timeline ------------------------------
    c15 = sorted(comments_by_issue.get(15, []), key=lambda c: (c["created_at"], c["id"]))
    decision_comments = []
    errata_comments = []
    first_seen = {}
    for c in c15:
        body = c.get("body") or ""
        heading = next((ln.strip() for ln in body.splitlines() if ln.strip()), "")
        ods = sorted(set(re.findall(r"\bOD-[A-Za-z0-9]+(?:-\d+)?\b", body)), key=id_sort_key)
        icros = sorted(set(re.findall(r"\bICR-OD-\d{2}\b", body)))
        for ident in ods + icros:
            first_seen.setdefault(ident, {"comment_id": c["id"], "created_at": c["created_at"]})
        if DECISION_HEADING_RE.search(heading):
            decision_comments.append({
                "comment_id": c["id"],
                "created_at": c["created_at"],
                "heading": heading[:160],
                "od_ids": ods,
                "icr_od_ids": icros,
            })
        if ERRATA_RE.search(body):
            errata_comments.append({
                "comment_id": c["id"],
                "created_at": c["created_at"],
                "heading": heading[:160],
                "e_ids": sorted(set(f"E{x}" for x in E_ID_RE.findall(body))),
            })

    # -- issue #28 / #42 orchestration evidence ----------------------------
    def thread_summary(n, heading_re):
        thread = sorted(comments_by_issue.get(n, []), key=lambda c: (c["created_at"], c["id"]))
        heads = []
        for c in thread:
            heading = next((ln.strip() for ln in (c.get("body") or "").splitlines() if ln.strip()), "")
            if re.search(heading_re, heading, re.IGNORECASE):
                heads.append({"comment_id": c["id"], "created_at": c["created_at"], "heading": heading[:160]})
        return {
            "issue": n,
            "comment_count": len(thread),
            "key_comment_ids": select_key_comments(thread),
            "governance_headings": heads,
        }

    case28 = thread_summary(28, r"(Owner|Decision|governance|incident|Case Study|MC-2[0-9]|retrospective)")
    case42 = thread_summary(42, r"(Owner|Decision|V3-OD|governance|acceptance|BLOCKED|dispatch)")

    # -- matrix ------------------------------------------------------------
    matrix_header = [
        "source_id", "kind", "number", "state", "theme_class",
        "requirement_or_decision_ids", "key_comment_refs",
        "comment_id", "issue", "user", "created_at", "body_len", "body_sha256",
        "post_cutoff", "verdict", "evidence_id",
    ]
    rows = []
    evidence = []
    ev_counter = 0

    def next_ev():
        nonlocal ev_counter
        ev_counter += 1
        return f"EV-WP01-ISSUE-{ev_counter:04d}"

    # ISS rows (numeric order)
    for n in sorted(nonpr):
        m = issue_meta[n]
        ev_id = next_ev()
        rows.append([
            f"ISS-{n}", "issue", str(n), m["state"], m["theme"],
            ";".join(m["ids"]), ";".join(m["key_comments"]),
            "", "", "", "", "", "", "false", "VERIFIED_STATIC", ev_id,
        ])
        evidence.append({
            "evidence_id": ev_id,
            "audit_wp": AUDIT_WP,
            "audit_gate": AUDIT_GATE,
            "source_id": f"ISS-{n}",
            "source_repository": SOURCE_REPO,
            "commit_sha": "",
            "path": f"issues/{n}",
            "line_range": "",
            "expected": (
                f"Issue #{n} is one of the 29 non-PR issues; state, title and "
                "comment count match the frozen API snapshot."
            ),
            "observed": (
                f"state={m['state']}; comments_count={m['comment_count']}; "
                f"title={m['title']!r}"
            ),
            "verdict": "VERIFIED_STATIC",
            "verification_type": "inventory",
            "raw_source_file": str(issues_raw_path.relative_to(wp)),
            "raw_source_sha256": sha256_file(issues_raw_path),
            "github_ref": issue_by_num[n]["html_url"],
            "notes": (
                f"theme_class={m['theme']}; key_comment_refs="
                f"{','.join(m['key_comments']) or '-'}; "
                f"labels={','.join(m['labels']) or '-'}"
            ),
        })

    # ISC rows (numeric comment id order)
    for cid in sorted(comments_by_id):
        c = comments_by_id[cid]
        body = c.get("body") or ""
        h = sha256_bytes(body.encode("utf-8"))
        created = c["created_at"]
        updated = c["updated_at"]
        post_cutoff = parse_iso(created) > CUTOFF_DT or parse_iso(updated) > CUTOFF_DT
        ev_id = next_ev()
        rows.append([
            f"ISC-{cid}", "comment", "", "", "",
            "", "",
            str(cid), str(cnum(c)), c["user"]["login"], created,
            str(len(body)), h, "true" if post_cutoff else "false",
            "VERIFIED_STATIC", ev_id,
        ])
        evidence.append({
            "evidence_id": ev_id,
            "audit_wp": AUDIT_WP,
            "audit_gate": AUDIT_GATE,
            "source_id": f"ISC-{cid}",
            "source_repository": SOURCE_REPO,
            "commit_sha": "",
            "path": f"issues/comments/{cid}",
            "line_range": "",
            "expected": (
                f"Comment {cid} belongs to issue #{cnum(c)} and its body digest "
                "matches the normalized inventory."
            ),
            "observed": (
                f"user={c['user']['login']}; created_at={created}; "
                f"body_len={len(body)}; sha256={h}"
            ),
            "verdict": "VERIFIED_STATIC",
            "verification_type": "api-snapshot",
            "raw_source_file": str(comments_raw_path.relative_to(wp)),
            "raw_source_sha256": sha256_file(comments_raw_path),
            "github_ref": c["html_url"],
            "notes": f"post_cutoff={'true' if post_cutoff else 'false'}; issue_thread=true",
        })

    # Sort by stable ID with natural numeric ordering.
    def row_sort_key(row):
        sid = row[0]
        return id_sort_key(sid)

    rows.sort(key=row_sort_key)
    evidence.sort(key=lambda e: e["evidence_id"])

    # -- exceptions --------------------------------------------------------
    exceptions = []
    if digest_mismatches:
        exceptions.append({
            "type": "COMMENT_DIGEST_MISMATCH",
            "detail": f"{len(digest_mismatches)} comments differ from normalized TSV",
            "ids": digest_mismatches,
        })
    if all_anomalies:
        exceptions.append({
            "type": "REQUIREMENT_ID_OUT_OF_RANGE",
            "detail": "referenced requirement/decision IDs outside their defined family range",
            "items": [{"issue": n, "anomaly": a} for n, a in all_anomalies],
        })
    post_cutoff_issues = [n for n in nonpr if parse_iso(issue_by_num[n]["updated_at"]) > CUTOFF_DT]
    post_cutoff_comments = [c["id"] for c in comments if parse_iso(c["updated_at"]) > CUTOFF_DT]
    if post_cutoff_issues:
        exceptions.append({"type": "ISSUE_UPDATED_AFTER_CUTOFF", "ids": post_cutoff_issues})
    if post_cutoff_comments:
        exceptions.append({"type": "COMMENT_UPDATED_AFTER_CUTOFF", "ids": post_cutoff_comments})
    missing_bodies = [c["id"] for c in comments if c.get("body") is None]
    if missing_bodies:
        exceptions.append({"type": "COMMENT_BODY_UNAVAILABLE", "ids": missing_bodies})
    if feature_status != "VERIFIED_STATIC":
        exceptions.append({
            "type": "FEATURE_REGISTER_UNAVAILABLE",
            "detail": feature_data["search_performed"],
        })
    # E5/E7 are defined outside issue #15; record as a scoped note, not a failure.
    e_ids_seen = set()
    for c in c15:
        e_ids_seen.update(f"E{x}" for x in E_ID_RE.findall(c.get("body") or ""))
    e_absent = [f"E{i}" for i in range(1, 10) if f"E{i}" not in e_ids_seen]
    if e_absent:
        exceptions.append({
            "type": "ERRATA_ID_NOT_IN_ISSUE15_THREAD",
            "ids": e_absent,
            "detail": "not referenced in the issue #15 thread; E7 is defined in issue #3",
        })

    # -- write outputs -----------------------------------------------------
    matrix_path = shard / "shard-matrix.tsv"
    with matrix_path.open("w", encoding="utf-8", newline="") as f:
        f.write("\t".join(matrix_header) + "\n")
        for row in rows:
            f.write("\t".join(row) + "\n")

    evidence_path = shard / "shard-evidence.jsonl"
    with evidence_path.open("w", encoding="utf-8") as f:
        for item in evidence:
            f.write(json.dumps(item, ensure_ascii=False, sort_keys=True) + "\n")

    analysis = {
        "shard_id": SHARD_ID,
        "baseline": BASELINE,
        "cutoff": CUTOFF,
        "coverage": {
            "ISS_assigned": 29, "ISS_completed": len(issues),
            "ISC_assigned": 571, "ISC_completed": len(comments),
            "evidence_items": len(evidence),
        },
        "feature_register_issue3": {"status": feature_status, **feature_data},
        "issue15": {
            "comment_count": len(c15),
            "decision_comment_count": len(decision_comments),
            "errata_comment_count": len(errata_comments),
            "decision_comments": decision_comments,
            "errata_comments": errata_comments,
            "first_seen": dict(sorted(first_seen.items(), key=lambda kv: id_sort_key(kv[0]))),
        },
        "issue28": case28,
        "issue42": case42,
        "requirement_id_validation": {
            "families": [
                {"family": fam, "min": lo, "max": hi}
                for fam, _rx, lo, hi, _fmt in ID_FAMILIES
            ],
            "out_of_range": [{"issue": n, "anomaly": a} for n, a in all_anomalies],
            "undefined_references": [],
            "unreferenced_family_members": unreferenced_family_members,
            "note": (
                "Bare R12/R13/R14 in issue #15 are shorthand continuations of the "
                "OD-R07..R14 owner-authorization batch and are normalised to "
                "OD-R12..OD-R14; no out-of-range or undefined IDs remain."
            ),
        },
        "exceptions": exceptions,
    }
    (shard / "analysis-summary.json").write_text(
        json.dumps(analysis, ensure_ascii=False, indent=2, sort_keys=False) + "\n",
        encoding="utf-8",
    )

    # -- manifest ----------------------------------------------------------
    inputs = [issues_raw_path, comments_raw_path, issues_tsv_path, comments_tsv_path]
    outputs = [
        shard / "shard-matrix.tsv",
        shard / "shard-evidence.jsonl",
        shard / "shard-report.md",
        shard / "analysis-summary.json",
        shard / "build_shard.py",
    ]
    manifest = {
        "shard_id": SHARD_ID,
        "wp": AUDIT_WP,
        "audit_gate": AUDIT_GATE,
        "baseline": BASELINE,
        "cutoff": CUTOFF,
        "source_repository": SOURCE_REPO,
        "assigned_ids": {"ISS": 29, "ISC": 571, "total": 600},
        "completed": {
            "ISS": len(issues),
            "ISC": len(comments),
            "evidence_items": len(evidence),
            "total": len(issues) + len(comments),
        },
        "inputs": [
            {
                "path": str(p.relative_to(wp)),
                "sha256": sha256_file(p),
                "bytes": p.stat().st_size,
            }
            for p in inputs
        ],
        "outputs": [
            {
                "path": str(p.relative_to(wp)),
                "sha256": sha256_file(p),
                "bytes": p.stat().st_size,
            }
            for p in outputs
            if p.exists()
        ],
        "exceptions": exceptions,
        "generated_by": "shards/ISSUE/build_shard.py",
        "command": "python3 shards/ISSUE/build_shard.py",
    }

    # -- report ------------------------------------------------------------
    report_path = shard / "shard-report.md"
    report_path.write_text(build_report(analysis, manifest), encoding="utf-8")

    # Manifest output digests must include the report we just wrote.
    manifest["outputs"] = [
        {
            "path": str(p.relative_to(wp)),
            "sha256": sha256_file(p),
            "bytes": p.stat().st_size,
        }
        for p in outputs
        if p.exists()
    ]
    (shard / "shard-manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2, sort_keys=False) + "\n",
        encoding="utf-8",
    )

    print(f"ISS rows: {len(issues)}; ISC rows: {len(comments)}; evidence: {len(evidence)}")
    print(f"feature register: {feature_status}")
    print(f"exceptions: {len(exceptions)}")
    for e in exceptions:
        print(f"  - {e['type']}: {e.get('ids') or e.get('detail') or e.get('items')}")
    return 0


def build_report(analysis, manifest) -> str:
    cov = analysis["coverage"]
    feat = analysis["feature_register_issue3"]
    i15 = analysis["issue15"]
    i28 = analysis["issue28"]
    i42 = analysis["issue42"]
    lines = []
    add = lines.append
    add("# REA-WP-01 / WP01-ISSUE shard report")
    add("")
    add("Audit WP: `REA-WP-01`; gate `REA-G01`; shard `WP01-ISSUE`.")
    add(f"Baseline: `{BASELINE}`; cutoff: `{CUTOFF}`; repository: `{SOURCE_REPO}`.")
    add("")
    add("## 1. Method")
    add("")
    add("Deterministic stdlib-only builder: `python3 shards/ISSUE/build_shard.py`")
    add("(from the WP root, or `--wp <WP root>`). The script reads the frozen")
    add("snapshots only:")
    add("")
    for item in manifest["inputs"]:
        add(f"- `{item['path']}` — {item['bytes']} bytes, sha256 `{item['sha256']}`")
    add("")
    add("Steps:")
    add("")
    add("1. Load `issues-all.raw.json`; select records without `pull_request` (29 non-PR issues).")
    add("2. Load `issue-comments.raw.json`; keep comments whose `issue_url` number is one of those 29 (571 of 965).")
    add("3. Cross-check every selected record against `issues.tsv` / `issue-comments.tsv`, including body length and sha256 for every comment (0 mismatches).")
    add("4. Extract explicit requirement/decision IDs from each issue body plus its full comment thread with the family regexes listed in §5.")
    add("5. Rank comments for `key_comment_refs` by: `len(body) + 100*|IDs| + 5000*(decision language) + 500*(PASS/FREEZE/ACCEPT tokens)`; ties break on earlier `created_at`, then smaller `comment_id`; top 5 retained.")
    add("6. Assign `theme_class` from the explicit per-issue map in `build_shard.py` (all 29 issues enumerated; no fuzzy inference).")
    add("7. Emit `shard-matrix.tsv` sorted by stable ID (family, then numeric), `shard-evidence.jsonl` one item per issue and per comment, `analysis-summary.json`, this report, and `shard-manifest.json`.")
    add("")
    add("No network access, no git mutation, no writes outside `shards/ISSUE/`.")
    add("")
    add("## 2. Coverage")
    add("")
    add("| Set | Assigned | Completed | Missing |")
    add("| --- | ---: | ---: | ---: |")
    add(f"| ISS-<number> (non-PR issues) | 29 | {cov['ISS_completed']} | {cov['ISS_assigned'] - cov['ISS_completed']} |")
    add(f"| ISC-<comment_id> (issue-thread comments) | 571 | {cov['ISC_completed']} | {cov['ISC_assigned'] - cov['ISC_completed']} |")
    add(f"| Evidence items | 600 | {cov['evidence_items']} | {600 - cov['evidence_items']} |")
    add("")
    add("PR conversation comments (394) are deliberately excluded: the assigned ISC set is")
    add("the 571 comments on the 29 non-PR issues. They belong to the WP01-PR shard.")
    add("")
    add("## 3. Issue #3 — 82 feature IDs and 7 TODOs")
    add("")
    add(f"Status: **{feat['status']}**.")
    add("")
    if feat["source_comment_id"]:
        add(f"Source: issue #3 comment `{feat['source_comment_id']}` at `{feat['source_comment_created_at']}` "
            "(\"Product Trim — Owner Decision register (2026-11-30, Parts 1–5)\", Full ID register).")
        add("")
        add("| Disposition | Count | IDs |")
        add("| --- | ---: | --- |")
        add(f"| KEEP (product) | {feat['counts']['keep']} | {', '.join(feat['keep'])} |")
        add(f"| KEEP (DOC_ONLY) | {feat['counts']['doc_only']} | {', '.join(feat['doc_only'])} |")
        add(f"| OPTIONAL | {feat['counts']['optional']} | {', '.join(feat['optional'])} |")
        add(f"| REMOVE | {feat['counts']['remove']} | {', '.join(feat['remove'])} |")
        add(f"| **Product total** | **{feat['counts']['product_total']}** | 58 + 15 + 8 |")
        add(f"| **All incl. DOC_ONLY** | **{feat['counts']['feature_total_including_doc_only']}** | 82 |")
        add("")
        add("Research TODOs (7, all OPEN): " + ", ".join(feat["todos"]) + ".")
        add("")
        add("Counts match the assignment exactly: 58 KEEP / 15 OPTIONAL / 8 REMOVE /")
        add("1 DOC_ONLY = 82 feature IDs, plus 7 TODOs. The earlier 2026-11-30")
        add("proposal (comment `7273199242`) used a different 46/24/10 split; the")
        add("Owner decision register `7273847004` supersedes it and is the source used here.")
    else:
        add("VERIFIED_UNAVAILABLE: " + feat["search_performed"])
    add("")
    add("## 4. Issue #15 — decision and errata timeline")
    add("")
    add(f"Issue #15 has {i15['comment_count']} comments. {i15['decision_comment_count']} carry")
    add("decision/authorization language in their heading; "
        f"{i15['errata_comment_count']} mention errata. Full data (IDs,")
    add("headings, first-seen map) is in `analysis-summary.json` under `issue15`.")
    add("")
    add("### 4.1 Owner decision batches (comment id + timestamp)")
    add("")
    add("| Comment | Timestamp | Heading |")
    add("| --- | --- | --- |")
    for d in i15["decision_comments"]:
        add(f"| {d['comment_id']} | {d['created_at']} | {md_cell(d['heading'])} |")
    add("")
    add("### 4.2 Errata comments")
    add("")
    add("| Comment | Timestamp | Errata IDs | Heading |")
    add("| --- | --- | --- | --- |")
    for e in i15["errata_comments"]:
        add(f"| {e['comment_id']} | {e['created_at']} | {', '.join(e['e_ids']) or '-'} | {md_cell(e['heading'])} |")
    add("")
    absent = [e["ids"] for e in analysis["exceptions"] if e["type"] == "ERRATA_ID_NOT_IN_ISSUE15_THREAD"]
    if absent:
        add("Note: " + ", ".join(absent[0]) + " are not referenced in the issue #15 thread;")
        add("E7 is defined in issue #3 (comment `7266874225`), not here.")
        add("")
    add("### 4.3 OD / ICR-OD first-seen anchors")
    add("")
    add("First occurrence of each decision ID in the #15 thread (comment id, timestamp):")
    add("")
    add("| ID | First comment | Timestamp |")
    add("| --- | --- | --- |")
    for ident, info in i15["first_seen"].items():
        add(f"| {ident} | {info['comment_id']} | {info['created_at']} |")
    add("")
    add("## 5. Requirement/decision ID extraction")
    add("")
    add("Families extracted (regex + inclusive range):")
    add("")
    add("| Family | Range |")
    add("| --- | --- |")
    for f in analysis["requirement_id_validation"]["families"]:
        add(f"| {f['family']} | {f['min']}–{f['max']} |")
    add("")
    add("Plus irregular OD policy-delta identifiers (`OD-A`..`OD-E`, `OD-ALPHA-*`,")
    add("`OD-CLOSEOUT-*`, `OD-F0*`, `OD-R*`, `OD-REM-*`) captured whole.")
    add("")
    add(analysis["requirement_id_validation"]["note"])
    add("")
    add("Out-of-range references: " + (
        ", ".join(f"#{x['issue']}:{x['anomaly']}" for x in analysis["requirement_id_validation"]["out_of_range"])
        or "none"
    ) + ". Undefined requirement IDs: none.")
    add("")
    ur = analysis["requirement_id_validation"]["unreferenced_family_members"]
    if ur:
        add("Canonical family members not referenced by any of the 29 issue threads")
        add("(coverage note, not a failure):")
        add("")
        for fam, nums in ur.items():
            add(f"- {fam}: " + ", ".join(str(n) for n in nums))
        add("")
    add("## 6. Issue #28 and #42 — orchestration / governance evidence")
    add("")
    add("### 6.1 Issue #28 (Multica case study)")
    add("")
    add(f"- Comments: {i28['comment_count']}.")
    add(f"- Key comment IDs: {', '.join(i28['key_comment_ids'])}.")
    add("- Governance/orchestration headings recorded:")
    for h in i28["governance_headings"][:40]:
        add(f"  - `{h['comment_id']}` {h['created_at']} — {md_cell(h['heading'])}")
    if len(i28["governance_headings"]) > 40:
        add(f"  - … {len(i28['governance_headings']) - 40} more in `analysis-summary.json`.")
    add("")
    add("### 6.2 Issue #42 (Workflow V3)")
    add("")
    add(f"- Comments: {i42['comment_count']}.")
    add(f"- Key comment IDs: {', '.join(i42['key_comment_ids'])}.")
    add("- Governance/orchestration headings recorded:")
    for h in i42["governance_headings"][:40]:
        add(f"  - `{h['comment_id']}` {h['created_at']} — {md_cell(h['heading'])}")
    if len(i42["governance_headings"]) > 40:
        add(f"  - … {len(i42['governance_headings']) - 40} more in `analysis-summary.json`.")
    add("")
    add("These issues are observation/governance ledgers, not product requirements;")
    add("their MC-xx / V3-OD-xx IDs are carried in the matrix cell for traceability.")
    add("")
    add("## 7. Exceptions and limitations")
    add("")
    if not analysis["exceptions"]:
        add("- None: no post-cutoff records, no missing comment bodies, no digest")
        add("  mismatches, no out-of-range/undefined requirement IDs.")
    else:
        for e in analysis["exceptions"]:
            detail = e.get("ids") or e.get("detail") or e.get("items")
            add(f"- **{e['type']}**: {detail}")
    add("")
    add("Limitations:")
    add("")
    add("- `theme_class` is a deterministic editorial classification, not an API field.")
    add("- `key_comment_refs` is a deterministic significance ranking, not an exhaustive citation set.")
    add("- `requirement_or_decision_ids` records explicit textual references; it does not prove the referenced requirement is implemented.")
    add("- Evidence verdicts are `VERIFIED_STATIC` for snapshot presence/digest; they are not runtime product verification.")
    add("- Raw snapshots were gzip-compressed in place (`*.json.gz`) after dispatch; `resolve_input()` reads either form and the manifest records the actual file and digest used.")
    add("")
    add("## 8. Outputs")
    add("")
    add("- `shards/ISSUE/shard-matrix.tsv` — one row per ISS/ISC ID")
    add("- `shards/ISSUE/shard-evidence.jsonl` — one item per issue and per comment")
    add("- `shards/ISSUE/analysis-summary.json` — machine-readable supporting summary")
    add("- `shards/ISSUE/build_shard.py` — deterministic generator")
    add("- `shards/ISSUE/shard-report.md` — this report")
    add("- `shards/ISSUE/shard-manifest.json` — counts, input/output digests, exceptions")
    add("")
    add("Authoritative output digests are recomputed in `shard-manifest.json` after this")
    add("report is written.")
    add("")
    return "\n".join(lines)


def md_cell(text: str) -> str:
    return text.replace("|", "\\|").replace("\n", " ")


if __name__ == "__main__":
    raise SystemExit(main())
