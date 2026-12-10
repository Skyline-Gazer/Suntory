#!/usr/bin/env python3
"""
Deterministic helper: given a WP/GATE id and source commit, record minimal evidence
pointers in a local snapshot ledger (SHA + path only; no blob copy).

Does not rewrite unrelated manifest refs; optional --status updates entry status only.
Second run with identical inputs must not change tracked files (idempotent fixed point).
"""

from __future__ import annotations

import argparse
import hashlib
import subprocess
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]
SNAPSHOTS = REPO_ROOT / "docs" / "_meta" / "snapshots"
SHA_LEN = 40

sys.path.insert(0, str(Path(__file__).resolve().parent))
from manifest_io import load_manifest, write_manifest, write_json_file  # noqa: E402


def git_show_bytes(sha: str, repo_path: str) -> bytes | None:
    r = subprocess.run(
        ["git", "show", f"{sha}:{repo_path}"],
        cwd=REPO_ROOT,
        capture_output=True,
    )
    return r.stdout if r.returncode == 0 else None


def find_entry(data: dict, entry_id: str) -> dict | None:
    for row in data.get("entries", []):
        if row.get("id") == entry_id:
            return row
    return None


def main() -> int:
    p = argparse.ArgumentParser(description="Archive minimal evidence snapshot for one index row")
    p.add_argument("--id", required=True, help="manifest entry id (e.g. REA-WP-04)")
    p.add_argument("--source-sha", required=True, help="40-char commit for evidence paths")
    p.add_argument(
        "--evidence-path",
        action="append",
        default=[],
        help="repo path at source-sha to record in snapshot ledger (repeatable)",
    )
    p.add_argument("--status", help="override manifest entry status when provided")
    args = p.parse_args()
    if len(args.source_sha) != SHA_LEN:
        print("ERROR: --source-sha must be 40 hex chars", file=sys.stderr)
        return 1

    data = load_manifest()
    row = find_entry(data, args.id)
    if row is None:
        print(f"ERROR: unknown entry id {args.id}", file=sys.stderr)
        return 1

    snap_dir = SNAPSHOTS / args.id.replace("/", "_")
    ledger_path = snap_dir / "snapshot-manifest.json"
    records: list[dict] = []

    for repo_path in args.evidence_path:
        raw = git_show_bytes(args.source_sha, repo_path)
        if raw is None:
            print(f"ERROR: cannot read {args.source_sha}:{repo_path}", file=sys.stderr)
            return 1
        records.append(
            {
                "bytes": len(raw),
                "sha256": hashlib.sha256(raw).hexdigest(),
                "source_path": repo_path,
                "source_sha": args.source_sha,
            }
        )

    manifest_changed = False
    if args.status is not None and row.get("status") != args.status:
        row["status"] = args.status
        manifest_changed = write_manifest(data)

    snap_meta = {
        "artifacts": records,
        "entry_id": args.id,
        "source_commit": args.source_sha,
    }
    ledger_changed = write_json_file(ledger_path, snap_meta)

    state = "updated" if manifest_changed or ledger_changed else "unchanged"
    print(f"archive_snapshot: {state} {args.id} ({len(records)} artifact(s))")
    return 0


if __name__ == "__main__":
    sys.exit(main())