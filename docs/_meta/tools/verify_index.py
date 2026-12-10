#!/usr/bin/env python3
"""Validate docs/_meta/manifest.json references and status vocabulary."""

from __future__ import annotations

import json
import re
import subprocess
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]
MANIFEST = REPO_ROOT / "docs" / "_meta" / "manifest.json"
SHA_RE = re.compile(r"^[0-9a-f]{40}$")
LEGAL_STATUS = frozenset(
    {"ACCEPTED", "IN_PROGRESS", "NOT_STARTED", "EVIDENCE_MISSING", "NOT_APPLICABLE"}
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


def git_cat_file(sha: str, path: str) -> bool:
    r = subprocess.run(
        ["git", "cat-file", "-e", f"{sha}:{path}"],
        cwd=REPO_ROOT,
        capture_output=True,
    )
    return r.returncode == 0


def main() -> int:
    errors: list[str] = []
    if not MANIFEST.is_file():
        print(f"ERROR: missing {MANIFEST}", file=sys.stderr)
        return 1
    data = json.loads(MANIFEST.read_text(encoding="utf-8"))
    entries = data.get("entries")
    if not isinstance(entries, list):
        errors.append("entries must be a list")
        entries = []

    for i, row in enumerate(entries):
        rid = row.get("id", f"<index {i}>")
        status = row.get("status")
        if status not in LEGAL_STATUS:
            errors.append(f"{rid}: illegal status {status!r}")
        refs = row.get("refs") or {}
        for key in REF_KEYS:
            ref = refs.get(key)
            if ref is None:
                continue
            if not isinstance(ref, dict):
                errors.append(f"{rid}: refs.{key} must be object")
                continue
            sha = ref.get("sha", "")
            path = ref.get("path", "")
            if not SHA_RE.match(sha):
                errors.append(f"{rid}: refs.{key}.sha not 40-hex: {sha!r}")
            if not path or path.startswith("/"):
                errors.append(f"{rid}: refs.{key}.path invalid: {path!r}")
            branch_hint = ref.get("branch")
            if branch_hint and branch_hint in (sha, path):
                errors.append(f"{rid}: refs.{key} must not use branch as SHA")
            if SHA_RE.match(sha) and path and not git_cat_file(sha, path):
                errors.append(f"{rid}: missing object {sha}:{path}")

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
        f"{len(catalog) if isinstance(catalog, list) else 0} catalog paths)"
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())