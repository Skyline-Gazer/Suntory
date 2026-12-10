#!/usr/bin/env python3
"""Pick a representative repo path introduced/changed at a commit (not package.json filler)."""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]


def commit_changed_paths(sha: str) -> set[str]:
    return set(paths_at_commit(sha))


def paths_at_commit(sha: str) -> list[str]:
    for args in (
        ["git", "diff-tree", "--no-commit-id", "--name-only", "-r", "-m", "--first-parent", sha],
        ["git", "diff-tree", "--no-commit-id", "--name-only", "-r", sha],
        ["git", "show", "--name-only", "--pretty=format:", "-m", "--first-parent", sha],
    ):
        r = subprocess.run(args, cwd=REPO, capture_output=True, text=True)
        if r.returncode != 0:
            continue
        paths = [p.strip() for p in r.stdout.splitlines() if p.strip()]
        if paths:
            return paths
    return []


def path_exists(sha: str, path: str) -> bool:
    r = subprocess.run(
        ["git", "cat-file", "-e", f"{sha}:{path}"],
        cwd=REPO,
        capture_output=True,
    )
    return r.returncode == 0


def pick_impl_path(sha: str) -> str:
    paths = paths_at_commit(sha)
    prefs = (
        "scripts/",
        "src/",
        "packages/",
        "shared-poc/",
        "suntory-theme/",
        "evidence/",
        "docs/",
        "dispatch/",
    )
    for pref in prefs:
        for p in paths:
            if p.startswith(pref) and p != "package.json" and path_exists(sha, p):
                return p
    for p in paths:
        if p != "package.json" and not p.endswith("/") and path_exists(sha, p):
            return p
    if path_exists(sha, "package.json"):
        return "package.json"
    return paths[0] if paths else "package.json"


if __name__ == "__main__":
    print(pick_impl_path(sys.argv[1]))