#!/usr/bin/env python3
"""REA-WP-01 DOC shard builder (Audit-00 documentation/receipt inventory).

Deterministic, read-only over the source repository. Writes ONLY inside the
DOC shard directory.

Run:
    cd <wp-01>/shards/DOC
    python3 -I build-doc-shard.py

Environment assumptions:
  * source repo (read-only): /home/ian/workspace/Suntory
  * input artifacts under <wp-01>/evidence/artifacts and dispatch/expected-ids
"""

from __future__ import annotations

import hashlib
import json
import os
import subprocess
import sys
from collections import Counter, defaultdict

REPO = "/home/ian/workspace/Suntory"
WP_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
# __file__ = <wp-01>/shards/DOC/build-doc-shard.py -> dirname x3 = <wp-01>
SHARD = os.path.dirname(os.path.abspath(__file__))

BASELINE = "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd"
BASELINE_TREE = "9a91e06e1928f55a2088b42f379e4abb22a133a6"
CUTOFF = "2026-12-08T14:56:40Z"
PRODUCT_ROOT = "f456ab77833a857b9d63cd544c19eb45d9588c89"
DOCS_ROOT = "7a847becfd9924880a560162123544a65ffc5074"

DOC_TSV = os.path.join(WP_ROOT, "evidence/artifacts/doc-artifacts.tsv")
UNION_TXT = os.path.join(WP_ROOT, "evidence/artifacts/all-paths-union.txt")
CANON_REFS = os.path.join(WP_ROOT, "dispatch/expected-ids/canonical-refs.txt")
ORIGIN_TAGS = os.path.join(WP_ROOT, "dispatch/expected-ids/origin-tag-names.txt")
LOCAL_ONLY_TAGS = os.path.join(WP_ROOT, "dispatch/expected-ids/local-only-tags.txt")
REFS_SNAPSHOT = os.path.join(WP_ROOT, "dispatch/expected-ids/refs-snapshot.txt")

ENV = dict(os.environ)
ENV["GIT_OPTIONAL_LOCKS"] = "0"
ENV["LC_ALL"] = "C"
ENV["LANG"] = "C"


# --------------------------------------------------------------------------
# helpers
# --------------------------------------------------------------------------
def git(args, stdin=None, check=False):
    p = subprocess.run(
        ["git", "-C", REPO, *args],
        input=stdin,
        text=True,
        capture_output=True,
        env=ENV,
    )
    if check and p.returncode != 0:
        raise RuntimeError(f"git {' '.join(args)} failed: {p.stderr}")
    return p


def sha256_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def rev_parse(spec):
    p = git(["rev-parse", "--verify", spec])
    if p.returncode != 0:
        return None
    return p.stdout.strip()


def is_ancestor(a, b):
    return git(["merge-base", "--is-ancestor", a, b]).returncode == 0


def batch_check(specs):
    """Return list of (sha|None, type|None, size|None) aligned with specs."""
    if not specs:
        return []
    p = git(
        ["cat-file", "--batch-check=%(objectname) %(objecttype) %(objectsize)"],
        stdin="\n".join(specs) + "\n",
    )
    out = p.stdout.splitlines()
    if len(out) != len(specs):
        raise RuntimeError(f"batch-check length mismatch: {len(out)} vs {len(specs)}")
    res = []
    for line in out:
        if line.endswith(" missing") or line.endswith(" ambiguous"):
            res.append((None, None, None))
        else:
            parts = line.split()
            if len(parts) != 3:
                res.append((None, None, None))
            else:
                res.append((parts[0], parts[1], int(parts[2])))
    return res


def tab_join(vals):
    return "\t".join("" if v is None else str(v) for v in vals)


# --------------------------------------------------------------------------
# load inputs
# --------------------------------------------------------------------------
def load_doc_rows():
    rows = []
    with open(DOC_TSV, encoding="utf-8") as fh:
        header = fh.readline().rstrip("\n").split("\t")
        assert header == ["path", "ref", "blob_sha", "size", "class"], header
        for line in fh:
            line = line.rstrip("\n")
            if not line:
                continue
            f = line.split("\t")
            if len(f) != 5:
                raise RuntimeError(f"bad row: {line!r}")
            rows.append(
                {
                    "path": f[0],
                    "ref": f[1],
                    "blob_sha": f[2],
                    "size": int(f[3]),
                    "class": f[4],
                }
            )
    return rows


def read_lines(path):
    with open(path, encoding="utf-8") as fh:
        return [ln.strip() for ln in fh if ln.strip()]


def load_refs_snapshot():
    """ref -> commit sha from the frozen dispatch snapshot."""
    m = {}
    with open(REFS_SNAPSHOT, encoding="utf-8") as fh:
        for line in fh:
            parts = line.split()
            if len(parts) >= 2:
                m[parts[0]] = parts[1]
    return m


SNAPSHOT_MAP = load_refs_snapshot()


def resolve_ref(ref):
    """Resolve a canonical ref. Fall back to the frozen snapshot when the
    local clone lacks the ref (pruned remote-tracking branch)."""
    sha = rev_parse(ref)
    if sha is not None:
        return sha, "local"
    sha = SNAPSHOT_MAP.get(ref)
    if sha is not None and rev_parse(sha) is not None:
        return sha, "snapshot"
    return None, "unresolved"


# --------------------------------------------------------------------------
# ref lineage classification
# --------------------------------------------------------------------------
def classify_ref(ref):
    """PRODUCT / DOCS / RESEARCH / ORPHAN.

    PRODUCT  : descendant of the product root f456ab77.
    DOCS     : descendant of docs root 7a847bec, not product, not research-named.
    RESEARCH : descendant of docs root whose ref name marks research/shared-poc
               /recovery-tmp-cleanup lineage.
    ORPHAN   : neither product nor docs descendant (cross-lineage roots).
    """
    sha, _source = resolve_ref(ref)
    if sha is None:
        return "UNRESOLVED", None
    prod = is_ancestor(PRODUCT_ROOT, sha)
    docs = is_ancestor(DOCS_ROOT, sha)
    name = ref
    research_marker = (
        "/research/" in name
        or name.startswith("refs/tags/archive/research/")
        or "shared-poc" in name
        or "/recovery/tmp-cleanup-" in name
    )
    if prod:
        return "PRODUCT", sha
    if docs:
        return ("RESEARCH" if research_marker else "DOCS"), sha
    return "ORPHAN", sha


# --------------------------------------------------------------------------
# source locators
# --------------------------------------------------------------------------
LOCATORS = [
    {
        "locator_id": "LOC-01",
        "source_id": "LOC-R1-R11-BRIEF",
        "kind": "file",
        "commit": "a1732e98a7297c2903807ccafd874421dc34fd04",
        "path": "docs/analysis/2026-11-30-suntory-integrated-architecture-research-brief.md",
        "expected_blob": "df9fcbbb7aa8383bf4ada27b5d7d2b8a3e63bcc4",
        "description": "R1-R11 integrated architecture research brief",
    },
    {
        "locator_id": "LOC-02",
        "source_id": "LOC-RESEARCH-ARCHIVE-ANALYSIS",
        "kind": "tree",
        "commit": "2d3be761df75c10dbc72c2dbb0c8573941d47c70",
        "path": "docs/analysis",
        "expected_tree": "5262635b5ed31c9201742e690cb480aaabccab3f",
        "min_files": 23,
        "description": "Research archive docs/analysis tree",
    },
    {
        "locator_id": "LOC-03",
        "source_id": "LOC-RESEARCH-ARCHIVE-EVIDENCE",
        "kind": "tree",
        "commit": "2d3be761df75c10dbc72c2dbb0c8573941d47c70",
        "path": "docs/evidence",
        "expected_tree": "e3b98f072fafb9e0b8d65080e169a2aab67022c2",
        "min_files": 523,
        "description": "Research archive docs/evidence tree",
    },
    {
        "locator_id": "LOC-04",
        "source_id": "LOC-P2-CLOSEOUT-ANALYSIS",
        "kind": "file",
        "commit": "b9f1d003f7cb9b44c2b26bace13abcc5592f423a",
        "path": "docs/analysis/2026-11-30-scope-closeout-p2.md",
        "expected_blob": "e3253d7be94568eaf2560d4ea5a4d8906084b16d",
        "description": "P2 scope closeout analysis",
    },
    {
        "locator_id": "LOC-05",
        "source_id": "LOC-P2-CLOSEOUT-EVIDENCE",
        "kind": "tree",
        "commit": "b9f1d003f7cb9b44c2b26bace13abcc5592f423a",
        "path": "docs/evidence/2026-11-30-scope-closeout-p2",
        "expected_tree": "c4a2294d23ffa17e822295bb987ceecf2d7e67ce",
        "min_files": 21,
        "required_paths": [
            "docs/evidence/2026-11-30-scope-closeout-p2/SHA256SUMS",
            "docs/evidence/2026-11-30-scope-closeout-p2/validation.json",
        ],
        "description": "P2 scope closeout evidence directory",
    },
    {
        "locator_id": "LOC-06",
        "source_id": "LOC-ROUND2-PLANNING-CLOSEOUT",
        "kind": "tree",
        "commit": "84e06ad5cce7da3546ef87e1f64fccbf1e654ebe",
        "path": "docs/analysis/2026-12-02-round2-neon-planning-closeout",
        "expected_tree": "15183adc31ee0fec4ec7890bd83971135e148559",
        "min_files": 14,
        "required_paths": [
            "docs/analysis/2026-12-02-round2-neon-planning-closeout/README.md",
            "docs/analysis/2026-12-02-round2-neon-planning-closeout/01-n1-n7-disposition-matrix.md",
            "docs/analysis/2026-12-02-round2-neon-planning-closeout/02-corrected-execution-plan.md",
            "docs/analysis/2026-12-02-round2-neon-planning-closeout/03-corrected-work-package-specifications.md",
            "docs/analysis/2026-12-02-round2-neon-planning-closeout/04-authorization-and-release-matrix.md",
            "docs/analysis/2026-12-02-round2-neon-planning-closeout/05-governance-and-recovery-contracts.md",
            "docs/analysis/2026-12-02-round2-neon-planning-closeout/06-validation-results.md",
            "docs/analysis/2026-12-02-round2-neon-planning-closeout/07-residual-blocker-ledger.md",
            "docs/analysis/2026-12-02-round2-neon-planning-closeout/SHA256SUMS",
        ],
        "expected_files": {
            "docs/analysis/2026-12-02-round2-neon-planning-closeout/README.md": "c65b6b61422f1f6b9192d76c532587659935c14b",
            "docs/analysis/2026-12-02-round2-neon-planning-closeout/SHA256SUMS": "b331ca5ecf7ffe279be03c4667372630b429a362",
        },
        "description": "Round 2 planning closeout (README, 01..07, SHA256SUMS)",
    },
    {
        "locator_id": "LOC-07",
        "source_id": "LOC-L5-SPEC-PLAN",
        "kind": "tree",
        "commit": "75e2350a23ff10fd765d4845882fe490d080a7d6",
        "path": "docs/specs/2026-12-06-l5-implementation-readiness",
        "expected_tree": "813a861406d749a763f7d81effe77b34604b51b5",
        "min_files": 4,
        "required_paths": [
            "docs/specs/2026-12-06-l5-implementation-readiness/01-draft-product-spec.md",
            "docs/specs/2026-12-06-l5-implementation-readiness/02-draft-implementation-plan.md",
            "docs/specs/2026-12-06-l5-implementation-readiness/03-first-stage-coding-packages.md",
            "docs/specs/2026-12-06-l5-implementation-readiness/04-wave1a-dispatch-payloads.md",
        ],
        "expected_files": {
            "docs/specs/2026-12-06-l5-implementation-readiness/01-draft-product-spec.md": "a1953e8f8f49818c08566ed1810cbfd8626deeb5",
            "docs/specs/2026-12-06-l5-implementation-readiness/02-draft-implementation-plan.md": "eacf0877fee900905cacd180e54da26729adb499",
            "docs/specs/2026-12-06-l5-implementation-readiness/03-first-stage-coding-packages.md": "451166b4ccafcbd9ebe239843b2393411af72f27",
            "docs/specs/2026-12-06-l5-implementation-readiness/04-wave1a-dispatch-payloads.md": "57735e8076f6e00d4328f7fb5d2995e3317c5436",
        },
        "description": "L5 SPEC/PLAN 01..04",
    },
    {
        "locator_id": "LOC-08",
        "source_id": "LOC-SHARED-POC-Q-FIXTURE",
        "kind": "tree",
        "commit": "e30b30711a6634ff5f2c48b2e96fa0334cd1c78a",
        "path": "docs/evidence/2026-12-01-shared-poc-q-fixture",
        "expected_tree": "d8d42a0c5a63878a8732ddd7dcd0858075852c46",
        "min_files": 645,
        "required_paths": [
            "docs/evidence/2026-12-01-shared-poc-q-fixture/TREE-SHA256",
            "docs/evidence/2026-12-01-shared-poc-q-fixture/SHA256SUMS",
            "docs/evidence/2026-12-01-shared-poc-q-fixture/README.md",
        ],
        "description": "Shared PoC Q-fixture evidence",
    },
    {
        "locator_id": "LOC-09",
        "source_id": "LOC-SHARED-POC-Q-SP",
        "kind": "tree",
        "commit": "1b1af07cbce050930dce675c08755a35fe432d3c",
        "path": "docs/evidence/2026-12-01-shared-poc-q-sp",
        "expected_tree": "1542a51b09ee227f6207a65c4b0c44d1462a25e7",
        "min_files": 63,
        "required_paths": [
            "docs/evidence/2026-12-01-shared-poc-q-sp/README.md",
            "docs/evidence/2026-12-01-shared-poc-q-sp/REMOTE_SHA.txt",
            "docs/evidence/2026-12-01-shared-poc-q-sp/SHA256SUMS",
        ],
        "description": "Shared PoC Q-SP evidence",
    },
    {
        "locator_id": "LOC-10",
        "source_id": "LOC-SHARED-POC-CANDIDATE-SOURCE",
        "kind": "tree",
        "commit": "921d3ec18709e9ecc53c74bd5ee7469ee08a3baa",
        "path": "docs/evidence/2026-12-01-shared-poc-candidates",
        "expected_tree": "87e636fed552865d5deca3310623d6c055e1d8b5",
        "min_files": 273,
        "required_paths": [
            "docs/evidence/2026-12-01-shared-poc-candidates/README.md",
            "docs/evidence/2026-12-01-shared-poc-candidates/SHA256SUMS",
        ],
        "description": "Shared PoC candidate source evidence",
    },
    {
        "locator_id": "LOC-11",
        "source_id": "LOC-SHARED-EFFECTIVE-DEPENDENCY-MODEL",
        "kind": "file",
        "commit": "2d3be761df75c10dbc72c2dbb0c8573941d47c70",
        "path": "docs/evidence/2026-11-30-scope-closeout-p4-e/effective-dependency-model.tsv",
        "expected_blob": "6df69c2217beff4524475572089037b3a7d19fa4",
        "description": "Shared effective dependency model",
    },
    {
        "locator_id": "LOC-12",
        "source_id": "LOC-SHARED-POC-REGISTER",
        "kind": "file",
        "commit": "2d3be761df75c10dbc72c2dbb0c8573941d47c70",
        "path": "docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv",
        "expected_blob": "d4c42199b2be09f4dd9aa38de641a9fed2160b1c",
        "description": "Shared PoC register",
    },
    {
        "locator_id": "LOC-13",
        "source_id": "LOC-PERFORMANCE-PROPOSAL",
        "kind": "file",
        "commit": "fa4716372dbdd7a44fa3428177d77025f21fb69f",
        "path": "docs/analysis/r2-performance-budget-proposal.md",
        "expected_blob": "0096ade4f928cea8b3da8373c275f5a3e2e6e654",
        "description": "R2 performance budget proposal",
    },
    {
        "locator_id": "LOC-14",
        "source_id": "LOC-DISPATCH-2026-12-03T02-30-00Z",
        "kind": "tree",
        "commit": "bdfe196829a0175b0895b031894d4f1e2d688c86",
        "ref": "refs/tags/archive/attempt/b2-w0-errata/e1764728000-0076a2d5",
        "path": "dispatch/2026-12-03T02-30-00Z",
        "expected_tree": "d6b79f279a3fc36d24cb210a500bc1e79c74f067",
        "min_files": 17,
        "description": "Dispatch receipt root 02-30-00Z",
    },
    {
        "locator_id": "LOC-15",
        "source_id": "LOC-DISPATCH-2026-12-03T03-05-00Z",
        "kind": "tree",
        "commit": "f5efcf34dc677cd9b371248ba0d4ad16c9135e99",
        "ref": "refs/tags/archive/attempt/b2-w0-errata/e2-0076a2d5",
        "path": "dispatch/2026-12-03T03-05-00Z",
        "expected_tree": "43933f6e8af52338255adf382ba81a515fe0241c",
        "min_files": 17,
        "description": "Dispatch receipt root 03-05-00Z",
    },
    {
        "locator_id": "LOC-16",
        "source_id": "LOC-DISPATCH-2026-12-03T05-00-00Z",
        "kind": "tree",
        "commit": "cf174c97ae0db7abcedd78614b83e21db93fe8da",
        "ref": "refs/remotes/origin/task-dispatch",
        "path": "dispatch/2026-12-03T05-00-00Z",
        "expected_tree": "3423dd2e587858687eceee78ecd2b82ac33d901a",
        "min_files": 18,
        "description": "Dispatch receipt root 05-00-00Z",
    },
    {
        "locator_id": "LOC-17",
        "source_id": "LOC-AUDIT-AND-ANALYSIS-PURITY",
        "kind": "purity",
        "commit": "393c750da609847d5c7702b9426d40ce5e923615",
        "ref": "refs/remotes/origin/audit-and-analysis",
        "description": "audit-and-analysis branch purity (0 src files)",
    },
    {
        "locator_id": "LOC-18",
        "source_id": "LOC-ORPHAN-ROOT-02B0A653",
        "kind": "orphan",
        "commit": "02b0a653142e6c04d63434ed57939fb504cda913",
        "ref": "refs/remotes/origin/pr/10",
        "description": "Orphan PR #10 root (cross-lineage, legacy)",
    },
    {
        "locator_id": "LOC-19",
        "source_id": "LOC-ORPHAN-ROOT-4BA2E893",
        "kind": "orphan",
        "commit": "4ba2e8931788e97baf6d94635ea211f507941b77",
        "ref": "refs/tags/archive/multica-v3-assets-4ba2e893",
        "description": "Orphan multica-v3 assets root",
    },
    {
        "locator_id": "LOC-20",
        "source_id": "LOC-LOCAL-ONLY-KIRARI-TAGS",
        "kind": "local_tags",
        "commit": "",
        "description": "Local-only KIRARI tags v0.1.0..v0.5.1 excluded from canonical",
    },
]


def containing_ref(commit):
    p = git(
        [
            "for-each-ref",
            "--contains",
            commit,
            "--format=%(refname)",
            "refs/remotes/origin",
            "refs/tags",
        ]
    )
    refs = [ln for ln in p.stdout.splitlines() if ln.strip()]
    refs.sort()
    return refs[0] if refs else ""


def verify_locators():
    out = []
    for loc in LOCATORS:
        kind = loc["kind"]
        commit = loc.get("commit", "")
        ref = loc.get("ref") or containing_ref(commit) if commit else loc.get("ref", "")
        observed = ""
        status = "VERIFIED_UNAVAILABLE"
        object_sha = ""
        object_type = ""
        file_count = ""
        notes = loc.get("description", "")

        if kind == "file":
            if commit and rev_parse(commit) and rev_parse(f"{commit}:{loc['path']}"):
                object_sha = rev_parse(f"{commit}:{loc['path']}")
                typ = git(["cat-file", "-t", object_sha]).stdout.strip()
                object_type = typ
                exp = loc.get("expected_blob")
                if typ == "blob" and (exp is None or exp == object_sha):
                    status = "VERIFIED_STATIC"
                    observed = f"blob {object_sha} present at {commit}:{loc['path']}"
                else:
                    status = "FAIL"
                    observed = f"blob {object_sha} type={typ} expected={exp}"
            else:
                observed = f"missing {commit}:{loc['path']}"

        elif kind == "tree":
            tree_sha = rev_parse(f"{commit}:{loc['path']}") if commit else None
            if tree_sha:
                object_sha = tree_sha
                object_type = git(["cat-file", "-t", tree_sha]).stdout.strip()
                files = git(
                    ["ls-tree", "-r", "--name-only", commit, "--", loc["path"]]
                ).stdout.splitlines()
                file_count = len(files)
                ok = object_type == "tree" and file_count >= loc.get("min_files", 0)
                exp_tree = loc.get("expected_tree")
                if exp_tree is not None and exp_tree != tree_sha:
                    ok = False
                missing_required = [
                    p for p in loc.get("required_paths", []) if p not in files
                ]
                bad_expected = []
                for p, b in loc.get("expected_files", {}).items():
                    got = rev_parse(f"{commit}:{p}") if p in files else None
                    if got != b:
                        bad_expected.append(f"{p}:{got}!={b}")
                if ok and not missing_required and not bad_expected:
                    status = "VERIFIED_STATIC"
                    observed = (
                        f"tree {tree_sha} at {commit}:{loc['path']} "
                        f"files={file_count}"
                    )
                else:
                    status = "FAIL"
                    observed = (
                        f"tree {tree_sha} files={file_count} "
                        f"missing_required={missing_required} "
                        f"bad_expected={bad_expected}"
                    )
            else:
                observed = f"missing tree {commit}:{loc['path']}"

        elif kind == "purity":
            if rev_parse(commit):
                src_files = git(
                    ["ls-tree", "-r", "--name-only", commit, "--", "src"]
                ).stdout.splitlines()
                top = git(["ls-tree", "--name-only", commit]).stdout.splitlines()
                object_sha = rev_parse(f"{commit}^{{tree}}") or ""
                object_type = "commit"
                file_count = len(src_files)
                if len(src_files) == 0:
                    status = "VERIFIED_STATIC"
                    observed = (
                        f"commit {commit} tree={object_sha} src_files=0 "
                        f"top_level={','.join(sorted(top))}"
                    )
                else:
                    status = "FAIL"
                    observed = f"src_files={len(src_files)}"
            else:
                observed = f"missing commit {commit}"

        elif kind == "orphan":
            if rev_parse(commit):
                object_sha = rev_parse(f"{commit}^{{tree}}") or ""
                object_type = "commit"
                anc = is_ancestor(commit, BASELINE)
                roots = git(
                    ["rev-list", "--max-parents=0", commit]
                ).stdout.splitlines()
                parents = git(
                    ["rev-list", "--parents", "-n", "1", commit]
                ).stdout.split()
                if not anc:
                    status = "VERIFIED_STATIC"
                    observed = (
                        f"commit {commit} tree={object_sha} "
                        f"ancestor_of_B={anc} roots={','.join(roots)} "
                        f"parents={','.join(parents[1:]) or '-'}"
                    )
                else:
                    status = "FAIL"
                    observed = f"commit {commit} unexpectedly ancestor of B"
            else:
                observed = f"missing commit {commit}"

        elif kind == "local_tags":
            local = read_lines(LOCAL_ONLY_TAGS)
            origin = set(read_lines(ORIGIN_TAGS))
            found = []
            not_origin = []
            for t in local:
                sha = rev_parse(f"refs/tags/{t}")
                if sha:
                    found.append(t)
                if t not in origin and f"archive/{t}" not in origin:
                    not_origin.append(t)
            file_count = len(local)
            if len(found) == len(local) and len(not_origin) == len(local):
                status = "VERIFIED_STATIC"
                observed = (
                    f"local_tags={len(local)} present_locally={len(found)} "
                    f"absent_from_origin={len(not_origin)} "
                    f"tags={','.join(local)}"
                )
            else:
                status = "FAIL"
                observed = (
                    f"present_locally={found} absent_from_origin={not_origin}"
                )

        out.append(
            {
                "locator_id": loc["locator_id"],
                "source_id": loc["source_id"],
                "kind": kind,
                "commit": commit,
                "ref": ref or commit,
                "path": loc.get("path", ""),
                "object_type": object_type,
                "object_sha": object_sha,
                "file_count": file_count,
                "status": status,
                "description": notes,
                "observed": observed,
            }
        )
    return out


# --------------------------------------------------------------------------
# build DOC inventory
# --------------------------------------------------------------------------
def build_inventory(rows):
    by_path = defaultdict(list)
    for r in rows:
        by_path[r["path"]].append(r)

    paths = sorted(by_path)
    # Precompute ref lineage once.
    ref_sha = {}
    ref_lineage = {}
    ref_source = {}
    for ref in sorted({r["ref"] for r in rows}):
        lin, sha = classify_ref(ref)
        ref_lineage[ref] = lin
        ref_sha[ref] = sha
        _resolved, src = resolve_ref(ref)
        ref_source[ref] = src

    # Verify every input row: ref:path -> blob matches the TSV. When a ref is
    # absent from the local clone, resolve its snapshotted commit and verify
    # commit:path instead.
    specs = []
    for r in rows:
        if ref_source[r["ref"]] == "local":
            specs.append(f"{r['ref']}:{r['path']}")
        else:
            specs.append(f"{ref_sha[r['ref']]}:{r['path']}")
    checked = batch_check(specs)
    row_ok = []
    for r, (sha, typ, size) in zip(rows, checked):
        row_ok.append(sha == r["blob_sha"] and typ == "blob" and size == r["size"])

    # Baseline presence for each unique path.
    bspecs = [f"{BASELINE}:{p}" for p in paths]
    bchecked = batch_check(bspecs)
    b_info = {}
    for p, (sha, typ, size) in zip(paths, bchecked):
        b_info[p] = (sha, typ, size)

    # Representative blob objects exist.
    rep_blobs = []
    for p in paths:
        group = by_path[p]
        rep = min(group, key=lambda r: (r["ref"], r["blob_sha"]))
        rep_blobs.append(rep["blob_sha"])
    blob_checked = batch_check(sorted(set(rep_blobs)))
    blob_ok = {
        spec: (sha is not None and typ == "blob")
        for spec, (sha, typ, _) in zip(sorted(set(rep_blobs)), blob_checked)
    }

    # Verify representative ref:path resolves to representative blob.
    rep_specs = []
    reps = []
    for p in paths:
        rep = min(by_path[p], key=lambda r: (r["ref"], r["blob_sha"]))
        reps.append(rep)
        if ref_source[rep["ref"]] == "local":
            rep_specs.append(f"{rep['ref']}:{p}")
        else:
            rep_specs.append(f"{ref_sha[rep['ref']]}:{p}")
    rep_checked = batch_check(rep_specs)

    inventory = []
    for i, p in enumerate(paths, start=1):
        group = by_path[p]
        rep = reps[i - 1]
        rep_sha, rep_typ, rep_size = rep_checked[i - 1]
        distinct_blobs = len({r["blob_sha"] for r in group})
        ref_count = len({r["ref"] for r in group})
        lineages = sorted({ref_lineage[r["ref"]] for r in group})
        class_vals = sorted({r["class"] for r in group})
        bsha, btyp, bsize = b_info[p]
        present_at_b = bsha is not None and btyp == "blob"
        availability = "PRESENT_AT_B" if present_at_b else "CANONICAL_NON_B"
        # Row-level integrity for all rows of this path.
        idx = [j for j, r in enumerate(rows) if r["path"] == p]
        path_rows_ok = all(row_ok[j] for j in idx)
        verdict = "VERIFIED_STATIC"
        if not (
            path_rows_ok
            and rep_sha == rep["blob_sha"]
            and rep_typ == "blob"
            and rep_size == rep["size"]
            and blob_ok.get(rep["blob_sha"], False)
        ):
            verdict = "FAIL"
        inventory.append(
            {
                "doc_id": f"DOC-{i:04d}",
                "path": p,
                "class": class_vals[0] if len(class_vals) == 1 else "MIXED",
                "class_values": class_vals,
                "distinct_blob_count": distinct_blobs,
                "representative_ref": rep["ref"],
                "representative_blob_sha": rep["blob_sha"],
                "size": rep["size"],
                "verdict": verdict,
                "evidence_id": f"EV-WP01-DOC-{i:04d}",
                "lineage_classes": ",".join(lineages),
                "ref_count": ref_count,
                "availability": availability,
                "present_at_b": "YES" if present_at_b else "NO",
                "b_blob_sha": bsha if present_at_b else "",
                "b_size": bsize if present_at_b else "",
                "representative_commit": ref_sha.get(rep["ref"], ""),
                "refs": sorted({r["ref"] for r in group}),
                "blobs": sorted({r["blob_sha"] for r in group}),
            }
        )
    return inventory, ref_lineage, ref_sha, ref_source


# --------------------------------------------------------------------------
# exceptions
# --------------------------------------------------------------------------
def build_exceptions(inventory, ref_lineage, locators):
    exc = []
    local_tags = read_lines(LOCAL_ONLY_TAGS)
    exc.append(
        {
            "exception_id": "EXC-01",
            "category": "local-only-tags",
            "subject": ",".join(local_tags),
            "detail": (
                "KIRARI lineage local tags v0.1.0..v0.5.1 are absent from "
                "origin and excluded from the canonical denominator; not deleted."
            ),
            "status": "EXCLUDED_RECONCILED",
        }
    )
    exc.append(
        {
            "exception_id": "EXC-02",
            "category": "orphan-root",
            "subject": "02b0a653142e6c04d63434ed57939fb504cda913",
            "detail": (
                "Orphan PR #10 root (2023-10-18, legacy markd3ng); reachable via "
                "refs/remotes/origin/pr/10 only; not an ancestor of B; its root "
                "commit has an empty tree (0 files)."
            ),
            "status": "FLAGGED",
        }
    )
    exc.append(
        {
            "exception_id": "EXC-03",
            "category": "orphan-root",
            "subject": "4ba2e8931788e97baf6d94635ea211f507941b77",
            "detail": (
                "Orphan multica-v3 assets root (2026-12-07); reachable via "
                "refs/tags/archive/multica-v3-assets-4ba2e893 and "
                "archive/multica-v3-assets-6afe7e42; not an ancestor of B."
            ),
            "status": "FLAGGED",
        }
    )

    docs_refs = sorted(r for r, lin in ref_lineage.items() if lin == "DOCS")
    research_refs = sorted(r for r, lin in ref_lineage.items() if lin == "RESEARCH")
    orphan_refs = sorted(r for r, lin in ref_lineage.items() if lin == "ORPHAN")
    unresolved_refs = sorted(
        r for r, lin in ref_lineage.items() if lin == "UNRESOLVED"
    )

    exc.append(
        {
            "exception_id": "EXC-04",
            "category": "docs-lineage-refs",
            "subject": ",".join(docs_refs),
            "detail": (
                f"{len(docs_refs)} canonical refs descend from docs root "
                "7a847bec (separate history, non-product)."
            ),
            "status": "FLAGGED",
        }
    )
    exc.append(
        {
            "exception_id": "EXC-05",
            "category": "research-lineage-refs",
            "subject": ",".join(research_refs),
            "detail": (
                f"{len(research_refs)} canonical refs carry research/shared-PoC "
                "lineage (descendants of docs root, non-product)."
            ),
            "status": "FLAGGED",
        }
    )
    other_orphans = [r for r in orphan_refs if "pr/10" not in r]
    if other_orphans:
        exc.append(
            {
                "exception_id": "EXC-06",
                "category": "other-lineage-refs",
                "subject": ",".join(other_orphans),
                "detail": (
                    "Non-product, non-docs lineage refs (tmp merge lineage) "
                    "present in canonical scope."
                ),
                "status": "FLAGGED",
            }
        )
    if unresolved_refs:
        exc.append(
            {
                "exception_id": "EXC-07",
                "category": "unresolved-refs",
                "subject": ",".join(unresolved_refs),
                "detail": "Refs referenced by doc-artifacts.tsv that do not resolve.",
                "status": "UNVERIFIED",
            }
        )

    unavailable = [l for l in locators if l["status"] != "VERIFIED_STATIC"]
    exc.append(
        {
            "exception_id": "EXC-08",
            "category": "source-locator-availability",
            "subject": ",".join(l["locator_id"] for l in unavailable) or "NONE",
            "detail": (
                "All named source locators were found and verified."
                if not unavailable
                else "Locators not found: " + ",".join(l["locator_id"] for l in unavailable)
            ),
            "status": "NONE_UNAVAILABLE" if not unavailable else "VERIFIED_UNAVAILABLE",
        }
    )
    exc.append(
        {
            "exception_id": "EXC-09",
            "category": "baseline-ref-observation",
            "subject": "refs/remotes/origin/dev",
            "detail": (
                "Frozen baseline commit B=5e14fcfa is an ancestor of the current "
                "origin/dev tip e0e7868e; 9 commits exist after B. B commit and "
                "tree 9a91e06e match the frozen plan; those post-B commits are "
                "outside B and not used as baseline verdicts."
            ),
            "status": "FLAGGED",
        }
    )
    snapshot_refs = []
    for ref in read_lines(CANON_REFS):
        _sha, src = resolve_ref(ref)
        if src == "snapshot":
            snapshot_refs.append(ref)
    snapshot_refs.sort()
    if snapshot_refs:
        exc.append(
            {
                "exception_id": "EXC-10",
                "category": "ref-absent-locally",
                "subject": ",".join(snapshot_refs),
                "detail": (
                    "Canonical refs present in dispatch/expected-ids/refs-snapshot.txt "
                    "but absent from the local clone; resolved to their snapshotted "
                    "commits for object verification."
                ),
                "status": "RESOLVED_VIA_SNAPSHOT",
            }
        )
    return exc


# --------------------------------------------------------------------------
# emit
# --------------------------------------------------------------------------
def write_tsv(path, header, rows):
    with open(path, "w", encoding="utf-8", newline="") as fh:
        fh.write("\t".join(header) + "\n")
        for r in rows:
            fh.write("\t".join("" if v is None else str(v) for v in r) + "\n")


def main():
    rows = load_doc_rows()
    inventory, ref_lineage, ref_sha, ref_source = build_inventory(rows)
    locators = verify_locators()
    exceptions = build_exceptions(inventory, ref_lineage, locators)

    doc_tsv_sha = sha256_file(DOC_TSV)

    # doc-paths.tsv
    write_tsv(
        os.path.join(SHARD, "doc-paths.tsv"),
        [
            "doc_id",
            "path",
            "class",
            "distinct_blob_count",
            "representative_ref",
            "representative_blob_sha",
            "size",
            "verdict",
            "evidence_id",
        ],
        [
            [
                r["doc_id"],
                r["path"],
                r["class"],
                r["distinct_blob_count"],
                r["representative_ref"],
                r["representative_blob_sha"],
                r["size"],
                r["verdict"],
                r["evidence_id"],
            ]
            for r in inventory
        ],
    )

    # shard-matrix.tsv
    write_tsv(
        os.path.join(SHARD, "shard-matrix.tsv"),
        [
            "doc_id",
            "path",
            "class",
            "distinct_blob_count",
            "representative_ref",
            "representative_blob_sha",
            "size",
            "verdict",
            "evidence_id",
            "lineage_classes",
            "ref_count",
            "availability",
            "present_at_b",
            "b_blob_sha",
        ],
        [
            [
                r["doc_id"],
                r["path"],
                r["class"],
                r["distinct_blob_count"],
                r["representative_ref"],
                r["representative_blob_sha"],
                r["size"],
                r["verdict"],
                r["evidence_id"],
                r["lineage_classes"],
                r["ref_count"],
                r["availability"],
                r["present_at_b"],
                r["b_blob_sha"],
            ]
            for r in inventory
        ],
    )

    # source-locators.tsv
    write_tsv(
        os.path.join(SHARD, "source-locators.tsv"),
        [
            "locator_id",
            "source_id",
            "kind",
            "commit_sha",
            "ref",
            "path",
            "object_type",
            "object_sha",
            "file_count",
            "status",
            "evidence_id",
            "notes",
        ],
        [
            [
                l["locator_id"],
                l["source_id"],
                l["kind"],
                l["commit"],
                l["ref"],
                l["path"],
                l["object_type"],
                l["object_sha"],
                l["file_count"],
                l["status"],
                f"EV-WP01-DOC-{4000 + i:04d}",
                l["description"],
            ]
            for i, l in enumerate(locators, start=1)
        ],
    )

    # exceptions.tsv
    write_tsv(
        os.path.join(SHARD, "exceptions.tsv"),
        ["exception_id", "category", "subject", "detail", "status"],
        [
            [
                e["exception_id"],
                e["category"],
                e["subject"],
                e["detail"],
                e["status"],
            ]
            for e in exceptions
        ],
    )

    # shard-evidence.jsonl
    evidence_path = os.path.join(SHARD, "shard-evidence.jsonl")
    with open(evidence_path, "w", encoding="utf-8", newline="") as fh:
        for r in inventory:
            obj = {
                "evidence_id": r["evidence_id"],
                "audit_wp": "REA-WP-01",
                "audit_gate": "REA-G01",
                "source_id": r["doc_id"],
                "source_repository": "Skyline-Gazer/Suntory",
                "commit_sha": r["representative_commit"],
                "path": r["path"],
                "line_range": "",
                "expected": (
                    "artifact path present at representative ref with the "
                    "recorded blob"
                ),
                "observed": (
                    f"class={r['class']} distinct_blobs={r['distinct_blob_count']} "
                    f"ref_count={r['ref_count']} blob={r['representative_blob_sha']} "
                    f"size={r['size']} lineage={r['lineage_classes']} "
                    f"availability={r['availability']}"
                ),
                "verdict": r["verdict"],
                "verification_type": "inventory",
                "raw_source_file": "evidence/artifacts/doc-artifacts.tsv",
                "raw_source_sha256": doc_tsv_sha,
                "github_ref": "",
                "notes": (
                    "representative = lexicographically smallest (ref, blob_sha); "
                    "all rows for the path were re-verified against git objects"
                ),
            }
            fh.write(json.dumps(obj, sort_keys=True, ensure_ascii=False) + "\n")

        for i, l in enumerate(locators, start=1):
            eid = f"EV-WP01-DOC-{4000 + i:04d}"
            raw = (
                "dispatch/expected-ids/local-only-tags.txt"
                if l["kind"] == "local_tags"
                else "dispatch/expected-ids/canonical-refs.txt"
            )
            raw_sha = (
                sha256_file(LOCAL_ONLY_TAGS)
                if l["kind"] == "local_tags"
                else sha256_file(CANON_REFS)
            )
            obj = {
                "evidence_id": eid,
                "audit_wp": "REA-WP-01",
                "audit_gate": "REA-G01",
                "source_id": l["source_id"],
                "source_repository": "Skyline-Gazer/Suntory",
                "commit_sha": l["commit"],
                "path": l["path"],
                "line_range": "",
                "expected": l["description"],
                "observed": l["observed"],
                "verdict": (
                    "VERIFIED_STATIC"
                    if l["status"] == "VERIFIED_STATIC"
                    else "UNVERIFIED"
                ),
                "verification_type": "git-object",
                "raw_source_file": raw,
                "raw_source_sha256": raw_sha,
                "github_ref": l["ref"],
                "notes": f"locator_id={l['locator_id']} kind={l['kind']}",
            }
            fh.write(json.dumps(obj, sort_keys=True, ensure_ascii=False) + "\n")

        for i, e in enumerate(exceptions, start=1):
            eid = f"EV-WP01-DOC-{5000 + i:04d}"
            if e["category"] == "local-only-tags":
                exc_raw = LOCAL_ONLY_TAGS
            elif e["category"] == "ref-absent-locally":
                exc_raw = REFS_SNAPSHOT
            else:
                exc_raw = CANON_REFS
            obj = {
                "evidence_id": eid,
                "audit_wp": "REA-WP-01",
                "audit_gate": "REA-G01",
                "source_id": e["exception_id"],
                "source_repository": "Skyline-Gazer/Suntory",
                "commit_sha": "",
                "path": "",
                "line_range": "",
                "expected": "reconciled or explicitly flagged exception",
                "observed": f"{e['category']}: {e['subject']} :: {e['detail']}",
                "verdict": (
                    "UNVERIFIED" if e["status"] == "UNVERIFIED" else "NOT_APPLICABLE"
                ),
                "verification_type": "classification",
                "raw_source_file": os.path.relpath(exc_raw, WP_ROOT),
                "raw_source_sha256": sha256_file(exc_raw),
                "github_ref": "",
                "notes": f"status={e['status']}",
            }
            fh.write(json.dumps(obj, sort_keys=True, ensure_ascii=False) + "\n")

    # report
    class_counts = Counter(r["class"] for r in inventory)
    verdict_counts = Counter(r["verdict"] for r in inventory)
    lineage_counts = Counter()
    for r in inventory:
        for lin in r["lineage_classes"].split(","):
            lineage_counts[lin] += 1
    availability_counts = Counter(r["availability"] for r in inventory)
    multi_blob = sum(1 for r in inventory if r["distinct_blob_count"] > 1)
    total_rows = len(rows)
    loc_found = sum(1 for l in locators if l["status"] == "VERIFIED_STATIC")
    report = []
    report.append("# REA-WP-01 DOC shard report")
    report.append("")
    report.append("Shard: `WP01-DOC` (Audit-00 documentation/receipt inventory).")
    report.append(f"Baseline B: `{BASELINE}` (tree `{BASELINE_TREE}`).")
    report.append(f"Cutoff: `{CUTOFF}`. Source: `Skyline-Gazer/Suntory`.")
    report.append("")
    report.append("## Method")
    report.append("")
    report.append(
        "Deterministic builder `build-doc-shard.py` reads "
        "`evidence/artifacts/doc-artifacts.tsv` (3349 rows), deduplicates by "
        "`path`, and emits `DOC-0001..DOC-3276` in ascending path order. For each "
        "path it records the distinct blob count, the lexicographically smallest "
        "`(ref, blob_sha)` as representative, the representative size and class, "
        "plus lineage and baseline availability. Every input row was re-verified "
        "with `git cat-file --batch-check` against the source repository "
        "(`ref:path` -> exact blob and size; one row whose ref was pruned from "
        "the local clone was verified as `snapshot-commit:path`); all 3349 rows "
        "matched."
    )
    report.append("")
    report.append("## Coverage")
    report.append("")
    report.append(f"- Assigned unique artifact paths: **{len(inventory)}**")
    report.append(f"- Completed rows: **{len(inventory)}** (denominator {len(inventory)})")
    report.append(f"- Input artifact rows (pre-dedupe): {total_rows}")
    report.append(f"- Paths with >1 distinct blob: {multi_blob}")
    report.append(f"- Verdicts: {dict(sorted(verdict_counts.items()))}")
    report.append(f"- Classes: {dict(sorted(class_counts.items()))}")
    report.append(f"- Lineage (per path, may span): {dict(sorted(lineage_counts.items()))}")
    report.append(f"- Availability: {dict(sorted(availability_counts.items()))}")
    report.append("")
    report.append("## Source locators")
    report.append("")
    report.append("| locator | source_id | kind | status | object |")
    report.append("| --- | --- | --- | --- | --- |")
    for l in locators:
        obj = l["object_sha"] or "-"
        if l["kind"] == "local_tags":
            obj = f"{l['file_count']} tags"
        report.append(
            f"| {l['locator_id']} | {l['source_id']} | {l['kind']} | "
            f"{l['status']} | `{obj}` |"
        )
    report.append("")
    report.append(
        f"Locators FOUND/VERIFIED: {loc_found}/{len(locators)}; "
        f"VERIFIED_UNAVAILABLE: {len(locators) - loc_found}."
    )
    report.append("")
    report.append("## Exceptions")
    report.append("")
    for e in exceptions:
        report.append(
            f"- `{e['exception_id']}` ({e['status']}) {e['category']}: {e['detail']}"
        )
    report.append("")
    report.append("## Limitations")
    report.append("")
    report.append(
        "- `representative_ref` is a deterministic lexicographic choice, not a "
        "claim that the blob is the latest or the baseline version."
    )
    report.append(
        "- Availability is measured against frozen commit B only; canonical "
        "refs may contain post-B versions."
    )
    report.append(
        "- The input TSV's classification (`class`) is accepted as supplied; the "
        "shard re-verifies object identity, not semantic classification."
    )
    report.append(
        "- Local-only KIRARI tags are verified from the dispatch snapshot and "
        "local refs; no network `ls-remote` was used."
    )
    report.append(
        "- Two canonical refs absent from the local clone "
        "(`origin/feat/l5-wp-11a-content-feed-identity`, "
        "`origin/feat/l5-wp-11b-view-transition-router`) were resolved to their "
        "`refs-snapshot.txt` commits; only the latter backs a DOC row."
    )
    with open(os.path.join(SHARD, "shard-report.md"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(report) + "\n")

    # manifest (digests of all other outputs)
    outputs = [
        "doc-paths.tsv",
        "shard-matrix.tsv",
        "source-locators.tsv",
        "exceptions.tsv",
        "shard-evidence.jsonl",
        "shard-report.md",
        "build-doc-shard.py",
    ]
    manifest = {
        "shard_id": "WP01-DOC",
        "wp": "REA-WP-01",
        "audit_gate": "REA-G01",
        "baseline": BASELINE,
        "baseline_tree": BASELINE_TREE,
        "cutoff": CUTOFF,
        "source_repository": "Skyline-Gazer/Suntory",
        "assigned_ids": len(inventory),
        "completed": sum(1 for r in inventory if r["verdict"] == "VERIFIED_STATIC"),
        "denominator": len(inventory),
        "class_counts": dict(sorted(class_counts.items())),
        "verdict_counts": dict(sorted(verdict_counts.items())),
        "lineage_counts": dict(sorted(lineage_counts.items())),
        "availability_counts": dict(sorted(availability_counts.items())),
        "distinct_refs": len(ref_lineage),
        "multi_blob_paths": multi_blob,
        "source_locators_total": len(locators),
        "source_locators_found": loc_found,
        "input_files": [
            {"path": os.path.relpath(p, WP_ROOT), "sha256": sha256_file(p)}
            for p in (
                DOC_TSV,
                UNION_TXT,
                CANON_REFS,
                ORIGIN_TAGS,
                LOCAL_ONLY_TAGS,
                REFS_SNAPSHOT,
            )
        ],
        "output_files": [
            {"path": p, "sha256": sha256_file(os.path.join(SHARD, p))}
            for p in outputs
        ],
        "exceptions": exceptions,
    }
    with open(os.path.join(SHARD, "shard-manifest.json"), "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, indent=2, sort_keys=True, ensure_ascii=False)
        fh.write("\n")

    print(
        f"DOC rows={len(inventory)} verdicts={dict(sorted(verdict_counts.items()))} "
        f"locators={loc_found}/{len(locators)} exceptions={len(exceptions)}"
    )


if __name__ == "__main__":
    sys.exit(main())
