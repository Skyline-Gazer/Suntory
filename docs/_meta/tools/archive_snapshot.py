#!/usr/bin/env python3
"""
Deterministic helper: given a WP/GATE id and source commit, record minimal evidence
pointers in the manifest and a local snapshot ledger (SHA + path only; no blob copy).

Second run with identical inputs must not change tracked files (idempotent).
"""

from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]
MANIFEST = REPO_ROOT / "docs" / "_meta" / "manifest.json"
SNAPSHOTS = REPO_ROOT / "docs" / "_meta" / "snapshots"
SHA_LEN = 40


def git_show_bytes(sha: str, repo_path: str) -> bytes | None:
    r = subprocess.run(
        ["git", "show", f"{sha}:{repo_path}"],
        cwd=REPO_ROOT,
        capture_output=True,
    )
    return r.stdout if r.returncode == 0 else None


def load_manifest() -> dict:
    return json.loads(MANIFEST.read_text(encoding="utf-8"))


def save_manifest(data: dict) -> bool:
    new_body = json.dumps(data, indent=2, sort_keys=True) + "\n"
    old_body = MANIFEST.read_text(encoding="utf-8") if MANIFEST.is_file() else ""
    if new_body == old_body:
        return False
    MANIFEST.write_text(new_body, encoding="utf-8")
    return True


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
        help="repo path at source-sha to snapshot (repeatable)",
    )
    p.add_argument("--status", help="override status if provided")
    args = p.parse_args()
    if len(args.source_sha) != SHA_LEN:
        print("ERROR: --source-sha must be 40 hex chars", file=sys.stderr)
        return 1

    if not MANIFEST.is_file():
        print(f"ERROR: missing {MANIFEST}", file=sys.stderr)
        return 1

    data = load_manifest()
    row = find_entry(data, args.id)
    if row is None:
        print(f"ERROR: unknown entry id {args.id}", file=sys.stderr)
        return 1

    snap_dir = SNAPSHOTS / args.id.replace("/", "_")
    snap_dir.mkdir(parents=True, exist_ok=True)
    ledger_path = snap_dir / "snapshot-manifest.json"
    records: list[dict] = []
    manifest_fields_touched = False

    for repo_path in args.evidence_path:
        raw = git_show_bytes(args.source_sha, repo_path)
        if raw is None:
            print(f"ERROR: cannot read {args.source_sha}:{repo_path}", file=sys.stderr)
            return 1
        records.append(
            {
                "source_sha": args.source_sha,
                "source_path": repo_path,
                "sha256": hashlib.sha256(raw).hexdigest(),
                "bytes": len(raw),
            }
        )
        ref = row.setdefault("refs", {})
        existing = ref.get("execution_evidence") or {}
        if existing.get("sha") != args.source_sha or existing.get("path") != repo_path:
            ref["execution_evidence"] = {"sha": args.source_sha, "path": repo_path}
            manifest_fields_touched = True

    if args.status and row.get("status") != args.status:
        row["status"] = args.status
        manifest_fields_touched = True
    if row.get("source_commit") != args.source_sha:
        row["source_commit"] = args.source_sha
        manifest_fields_touched = True

    snap_meta = {
        "entry_id": args.id,
        "source_commit": args.source_sha,
        "artifacts": records,
    }
    new_body = json.dumps(snap_meta, indent=2, sort_keys=True) + "\n"
    ledger_changed = not ledger_path.exists() or ledger_path.read_text(encoding="utf-8") != new_body
    if ledger_changed:
        ledger_path.write_text(new_body, encoding="utf-8")

    changed = manifest_fields_touched and save_manifest(data)
    state = "updated" if changed or ledger_changed else "unchanged"
    print(f"archive_snapshot: {state} {args.id} ({len(records)} artifact(s))")
    return 0


if __name__ == "__main__":
    sys.exit(main())