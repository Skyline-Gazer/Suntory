#!/usr/bin/env python3
"""Validate docs/_meta/manifest.json references and status vocabulary."""

from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from pick_impl_path import commit_changed_paths  # noqa: E402

REPO_ROOT = Path(__file__).resolve().parents[3]
MANIFEST = REPO_ROOT / "docs" / "_meta" / "manifest.json"
SHA_RE = re.compile(r"^[0-9a-f]{40}$")
LEGAL_STATUS = frozenset(
    {
        "ACCEPTED",
        "IN_PROGRESS",
        "NOT_STARTED",
        "EVIDENCE_MISSING",
        "NOT_APPLICABLE",
        "INTEGRATED_ON_DEV",
    }
)
LEGAL_IMPL_DISP = frozenset({"REAL", "NOT_APPLICABLE", "EVIDENCE_MISSING"})
FORBIDDEN_IMPL_PATHS = frozenset(
    {"docs/architecture.md", "docs/performance-baseline.md"}
)
REF_KEYS = (
    "requirements_design",
    "spec_plan",
    "implementation",
    "acceptance_contract",
    "execution_evidence",
    "independent_qa",
    "defects_remediation",
    "owner_decision",
)


def git_is_ancestor(ancestor: str, descendant: str) -> bool:
    r = subprocess.run(
        ["git", "merge-base", "--is-ancestor", ancestor, descendant],
        cwd=REPO_ROOT,
        capture_output=True,
    )
    return r.returncode == 0


def archive_reachability_heads() -> list[str]:
    r = subprocess.run(
        ["git", "for-each-ref", "--format=%(refname)", "refs/tags/archive/"],
        cwd=REPO_ROOT,
        capture_output=True,
        text=True,
        check=True,
    )
    heads: list[str] = []
    for ref in r.stdout.splitlines():
        ref = ref.strip()
        if not ref:
            continue
        p = subprocess.run(
            ["git", "rev-parse", f"{ref}^{{commit}}"],
            cwd=REPO_ROOT,
            capture_output=True,
            text=True,
        )
        if p.returncode == 0:
            heads.append(p.stdout.strip())
    return heads


def impl_sha_archive_reachable(sha: str, dev_sha: str, archive_heads: list[str]) -> bool:
    if git_is_ancestor(sha, dev_sha):
        return True
    return any(git_is_ancestor(sha, head) for head in archive_heads)


def git_cat_file(sha: str, path: str) -> bool:
    r = subprocess.run(
        ["git", "cat-file", "-e", f"{sha}:{path}"],
        cwd=REPO_ROOT,
        capture_output=True,
    )
    return r.returncode == 0


def validate_sha_path_ref(rid: str, key: str, ref: object, errors: list[str]) -> None:
    if not isinstance(ref, dict):
        errors.append(f"{rid}: refs.{key} must be object")
        return
    sha = ref.get("sha", "")
    path = ref.get("path", "")
    if not SHA_RE.match(sha):
        errors.append(f"{rid}: refs.{key}.sha not 40-hex: {sha!r}")
    if not path or path.startswith("/"):
        errors.append(f"{rid}: refs.{key}.path invalid: {path!r}")
    if SHA_RE.match(sha) and path and not git_cat_file(sha, path):
        errors.append(f"{rid}: missing object {sha}:{path}")


def validate_implementation(
    rid: str,
    ref: object,
    errors: list[str],
    *,
    dev_sha: str,
    archive_heads: list[str],
) -> None:
    if not isinstance(ref, dict):
        errors.append(f"{rid}: refs.implementation must be object")
        return
    disp = ref.get("disposition")
    if disp not in LEGAL_IMPL_DISP:
        errors.append(f"{rid}: implementation.disposition invalid: {disp!r}")
        return
    if disp == "REAL":
        sha = ref.get("sha", "")
        path = ref.get("path", "")
        if path in FORBIDDEN_IMPL_PATHS:
            errors.append(f"{rid}: implementation must not use placeholder doc {path!r}")
        if not SHA_RE.match(sha):
            errors.append(f"{rid}: implementation.sha not 40-hex: {sha!r}")
        if not path or path.startswith("/"):
            errors.append(f"{rid}: implementation.path invalid: {path!r}")
        if SHA_RE.match(sha) and path and not git_cat_file(sha, path):
            errors.append(f"{rid}: missing object {sha}:{path}")
        if SHA_RE.match(sha) and dev_sha and not impl_sha_archive_reachable(
            sha, dev_sha, archive_heads
        ):
            errors.append(
                f"{rid}: implementation.sha {sha[:12]}… not ancestor of dev or any archive/* tag"
            )
        if SHA_RE.match(sha) and path:
            changed = commit_changed_paths(sha)
            if path not in changed:
                errors.append(
                    f"{rid}: implementation.path {path!r} not in commit changed set"
                )
    elif disp == "NOT_APPLICABLE":
        if not ref.get("reason"):
            errors.append(f"{rid}: implementation.reason required for NOT_APPLICABLE")
        if ref.get("sha") or ref.get("path"):
            errors.append(f"{rid}: implementation must not set sha/path when NOT_APPLICABLE")
    elif disp == "EVIDENCE_MISSING":
        if not ref.get("reason") or not ref.get("search_record"):
            errors.append(f"{rid}: implementation requires reason and search_record when EVIDENCE_MISSING")
        if ref.get("sha") or ref.get("path"):
            errors.append(f"{rid}: implementation must not set sha/path when EVIDENCE_MISSING")


def main() -> int:
    errors: list[str] = []
    if not MANIFEST.is_file():
        print(f"ERROR: missing {MANIFEST}", file=sys.stderr)
        return 1
    data = json.loads(MANIFEST.read_text(encoding="utf-8"))
    pinned = data.get("pinned_commits") or {}
    dev_sha = str(pinned.get("dev_product") or "")
    if not SHA_RE.match(dev_sha):
        errors.append(f"pinned_commits.dev_product not 40-hex: {dev_sha!r}")
    archive_heads = archive_reachability_heads()
    if not archive_heads:
        errors.append("no refs/tags/archive/* reachability heads found")

    entries = data.get("entries")
    real_impl = 0
    reachable_impl = 0
    if not isinstance(entries, list):
        errors.append("entries must be a list")
        entries = []

    for i, row in enumerate(entries):
        rid = row.get("id", f"<index {i}>")
        status = row.get("status")
        if status not in LEGAL_STATUS:
            errors.append(f"{rid}: illegal status {status!r}")
        refs = row.get("refs")
        if not isinstance(refs, dict):
            errors.append(f"{rid}: refs must be an object with all eight fields")
            continue
        for key in REF_KEYS:
            if key not in refs:
                errors.append(f"{rid}: missing refs.{key}")
                continue
            ref = refs[key]
            if key == "implementation":
                if (
                    isinstance(ref, dict)
                    and ref.get("disposition") == "REAL"
                    and SHA_RE.match(str(ref.get("sha", "")))
                ):
                    real_impl += 1
                    sha = str(ref["sha"])
                    if dev_sha and impl_sha_archive_reachable(sha, dev_sha, archive_heads):
                        reachable_impl += 1
                validate_implementation(
                    rid, ref, errors, dev_sha=dev_sha, archive_heads=archive_heads
                )
            else:
                validate_sha_path_ref(rid, key, ref, errors)

    catalog = data.get("file_catalog") or []
    if isinstance(catalog, list):
        for j, item in enumerate(catalog):
            sha = item.get("sha", "")
            path = item.get("path", "")
            if not SHA_RE.match(sha):
                errors.append(f"file_catalog[{j}]: bad sha {sha!r}")
            elif path and not git_cat_file(sha, path):
                errors.append(f"file_catalog[{j}]: missing {sha}:{path}")

    if errors:
        print(f"verify_index: FAIL ({len(errors)} errors)", file=sys.stderr)
        for e in errors:
            print(f"  - {e}", file=sys.stderr)
        return 1
    print(
        f"verify_index: OK ({len(entries)} entries, "
        f"{len(catalog) if isinstance(catalog, list) else 0} catalog paths, "
        f"implementation reachability {reachable_impl}/{real_impl})"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())