#!/usr/bin/env python3
"""Verify every sha:path evidence_ref resolves via git cat-file -e."""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
DEFAULT_REGISTER = REPO / "docs/analysis/r03-findings-disposition-register.jsonl"
DEFAULT_OUT = REPO / "docs/reports/r03-evidence-ref-verify.json"

SHA_PATH = re.compile(r"^([0-9a-f]{7,40}):(.+)$")
GIT_PATH = re.compile(r"^(docs|scripts|src|\.github|tests)/")


def git_cat_file_e(sha: str, path: str) -> tuple[bool, str]:
    path_only = path.split("#", 1)[0]
    proc = subprocess.run(
        ["git", "-C", str(REPO), "cat-file", "-e", f"{sha}:{path_only}"],
        capture_output=True,
        text=True,
    )
    if proc.returncode == 0:
        return True, ""
    err = (proc.stderr or proc.stdout or "").strip()
    return False, err


def collect_refs(register: Path) -> list[dict]:
    hits: list[dict] = []
    for line in register.read_text().splitlines():
        if not line.strip():
            continue
        row = json.loads(line)
        for ref in row.get("evidence_refs", []):
            if ref.startswith("http"):
                continue
            m = SHA_PATH.match(ref)
            if not m:
                hits.append(
                    {
                        "finding_id": row["finding_id"],
                        "ref": ref,
                        "sha": None,
                        "path": None,
                        "resolved": False,
                        "error": "missing_sha_prefix",
                    }
                )
                continue
            sha, path = m.group(1), m.group(2)
            path_only = path.split("#", 1)[0]
            if not GIT_PATH.match(path_only):
                hits.append(
                    {
                        "finding_id": row["finding_id"],
                        "ref": ref,
                        "sha": sha,
                        "path": path_only,
                        "resolved": True,
                        "verification_class": "COMMAND_NOTE",
                        "error": "",
                    }
                )
                continue
            ok, err = git_cat_file_e(sha, path)
            hits.append(
                {
                    "finding_id": row["finding_id"],
                    "ref": ref,
                    "sha": sha,
                    "path": path_only,
                    "resolved": ok,
                    "verification_class": "GIT_CAT_FILE",
                    "error": err if not ok else "",
                }
            )
    return hits


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--register", type=Path, default=DEFAULT_REGISTER)
    ap.add_argument("--out", type=Path, default=DEFAULT_OUT)
    ap.add_argument("--fail-on-unresolved", action="store_true")
    args = ap.parse_args()
    register_path = args.register if args.register.is_absolute() else REPO / args.register
    args.register = register_path.resolve()

    hits = collect_refs(args.register)
    git_hits = [h for h in hits if h.get("verification_class") == "GIT_CAT_FILE"]
    cmd_hits = [h for h in hits if h.get("verification_class") == "COMMAND_NOTE"]
    failures = [h for h in git_hits if not h["resolved"]]
    try:
        reg_label = str(args.register.resolve().relative_to(REPO.resolve()))
    except ValueError:
        reg_label = str(args.register)
    report = {
        "register": reg_label,
        "total_evidence_refs_scanned": len(hits),
        "git_cat_file_refs": len(git_hits),
        "command_note_refs": len(cmd_hits),
        "resolved_git_paths": len(git_hits) - len(failures),
        "unresolved_git_paths": len(failures),
        "failures": failures,
        "exit_code": 1 if failures else 0,
    }
    args.out.write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))
    if args.fail_on_unresolved and failures:
        sys.exit(1)
    sys.exit(report["exit_code"])


if __name__ == "__main__":
    main()