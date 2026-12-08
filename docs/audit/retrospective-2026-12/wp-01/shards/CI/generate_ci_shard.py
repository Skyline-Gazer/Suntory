#!/usr/bin/env python3
"""REA-WP-01 / WP01-CI shard generator.

Deterministic inventory of all 326 GitHub Actions workflow runs assigned to
WP01-CI. Reads only frozen inputs under the WP root and performs read-only git
queries against the source worktree. Writes only inside this shard directory.

Run:
    python3 -I generate_ci_shard.py
"""

from __future__ import annotations

import csv
import hashlib
import json
import os
import subprocess
import sys
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path

SHARD_DIR = Path(__file__).resolve().parent
WP_ROOT = SHARD_DIR.parents[1]
REPO = Path("/home/ian/workspace/Suntory")
BASELINE = "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd"
CUTOFF = "2026-12-08T14:56:40Z"
SOURCE_REPO = "Skyline-Gazer/Suntory"

INPUTS = {
    "ci_runs_tsv": WP_ROOT / "evidence/normalized/ci-runs.tsv",
    "ci_runs_raw": WP_ROOT / "dispatch/expected-ids/ci-runs.raw.jsonl",
    "canonical_commits": WP_ROOT / "evidence/git-canonical/commits.tsv",
    "pulls_raw": WP_ROOT / "dispatch/expected-ids/pulls.raw.json",
}

GIT_ENV = dict(os.environ, GIT_OPTIONAL_LOCKS="0")


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def tsv_safe(value: object) -> str:
    text = "" if value is None else str(value)
    return text.replace("\t", " ").replace("\r", " ").replace("\n", " ")


def parse_ts(value: str) -> datetime:
    return datetime.strptime(value, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)


def git(args: list[str]) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["git", *args],
        cwd=REPO,
        env=GIT_ENV,
        capture_output=True,
        text=True,
        check=False,
    )


def load_canonical_commits() -> set[str]:
    commits: set[str] = set()
    with INPUTS["canonical_commits"].open(newline="") as fh:
        for line in fh:
            line = line.rstrip("\n")
            if not line:
                continue
            commits.add(line.split("\t", 1)[0])
    return commits


def load_raw_runs() -> tuple[dict[str, dict], dict[str, str], dict[str, int]]:
    by_id: dict[str, dict] = {}
    line_sha: dict[str, str] = {}
    line_no: dict[str, int] = {}
    with INPUTS["ci_runs_raw"].open("rb") as fh:
        for idx, raw in enumerate(fh, start=1):
            digest = sha256_bytes(raw)
            obj = json.loads(raw.decode("utf-8"))
            run_id = str(obj["id"])
            by_id[run_id] = obj
            line_sha[run_id] = digest
            line_no[run_id] = idx
    return by_id, line_sha, line_no


def load_pull_maps() -> tuple[dict[str, list[int]], dict[str, list[int]]]:
    pulls = json.loads(INPUTS["pulls_raw"].read_text())
    branch_to_pr: dict[str, list[int]] = defaultdict(list)
    sha_to_pr: dict[str, list[int]] = defaultdict(list)
    for pr in pulls:
        head = pr.get("head") or {}
        number = int(pr["number"])
        ref = head.get("ref")
        sha = head.get("sha")
        if ref:
            branch_to_pr[ref].append(number)
        if sha:
            sha_to_pr[sha].append(number)
    return (
        {k: sorted(set(v)) for k, v in branch_to_pr.items()},
        {k: sorted(set(v)) for k, v in sha_to_pr.items()},
    )


def classify(status: str, conclusion: str) -> tuple[str, str]:
    """Return (verdict, reason). Success is a workflow outcome, never a product PASS."""
    if status == "completed" and conclusion == "success":
        return (
            "VERIFIED_STATIC",
            "workflow run completed with conclusion=success (event occurred; "
            "workflow outcome only, not a product PASS)",
        )
    if conclusion == "failure":
        return (
            "FAIL",
            "workflow conclusion=failure at tested SHA (product/check defect "
            "indicated; job logs are not in the snapshot, so root cause is not "
            "independently verified)",
        )
    if conclusion == "cancelled":
        return (
            "UNVERIFIED",
            "workflow conclusion=cancelled (infrastructure/superseded run, no "
            "product verdict; not a product defect)",
        )
    if conclusion == "startup_failure":
        return (
            "UNVERIFIED",
            "workflow conclusion=startup_failure (workflow startup/configuration "
            "failure, no job executed; infrastructure/configuration, not a "
            "product defect)",
        )
    if status != "completed" or conclusion == "":
        return (
            "UNVERIFIED",
            "run not completed at snapshot (status=%s, conclusion absent); no "
            "product verdict" % (status or "unknown"),
        )
    return (
        "UNVERIFIED",
        "unrecognised status/conclusion (status=%s, conclusion=%s)"
        % (status, conclusion),
    )


def main() -> int:
    rows: list[dict[str, str]] = []
    with INPUTS["ci_runs_tsv"].open(newline="") as fh:
        reader = csv.DictReader(fh, delimiter="\t")
        expected_fields = [
            "run_id", "workflow_id", "workflow", "event", "status", "conclusion",
            "head_sha", "head_branch", "run_number", "run_attempt", "created_at",
            "updated_at", "url",
        ]
        if reader.fieldnames != expected_fields:
            print("unexpected ci-runs.tsv header: %r" % (reader.fieldnames,), file=sys.stderr)
            return 2
        rows = [dict(r) for r in reader]

    raw_by_id, raw_line_sha, raw_line_no = load_raw_runs()
    canonical = load_canonical_commits()
    branch_to_pr, sha_to_pr = load_pull_maps()

    assigned = {f"CI-{r['run_id']}" for r in rows}
    if len(rows) != 326 or len(assigned) != 326:
        print("assigned-id set mismatch: rows=%d unique=%d" % (len(rows), len(assigned)), file=sys.stderr)
        return 2
    if set(raw_by_id) != {r["run_id"] for r in rows}:
        print("raw/normalized run-id sets differ", file=sys.stderr)
        return 2

    # Cross-check normalized fields against the raw snapshot.
    for r in rows:
        raw = raw_by_id[r["run_id"]]
        if raw["head_sha"] != r["head_sha"] or raw["name"] != r["workflow"]:
            print("raw/normalized mismatch for %s" % r["run_id"], file=sys.stderr)
            return 2
        if (raw.get("conclusion") or "") != r["conclusion"]:
            print("raw/normalized conclusion mismatch for %s" % r["run_id"], file=sys.stderr)
            return 2

    rows.sort(key=lambda r: int(r["run_id"]))

    # Git: verify object existence for every unique tested SHA. For SHAs absent
    # from the frozen canonical commit list, prove orphan status via ref containment.
    unique_shas = sorted({r["head_sha"] for r in rows})
    object_exists: dict[str, bool] = {}
    refs_containing: dict[str, list[str]] = {}
    for sha in unique_shas:
        probe = git(["cat-file", "-e", sha + "^{commit}"])
        object_exists[sha] = probe.returncode == 0
        if sha not in canonical:
            refs = git(["for-each-ref", "--contains", sha, "--format=%(refname)"])
            refs_containing[sha] = [
                line for line in refs.stdout.splitlines() if line.strip()
            ]

    cutoff_dt = parse_ts(CUTOFF)

    matrix_rows: list[dict[str, str]] = []
    evidence_items: list[dict] = []
    for seq, r in enumerate(rows, start=1):
        run_id = r["run_id"]
        sha = r["head_sha"]
        event = r["event"]
        conclusion = r["conclusion"]
        status = r["status"]

        in_canonical_list = sha in canonical
        tested_sha_canonical = in_canonical_list and object_exists.get(sha, False)

        # Map the tested artifact: PR for pull_request events, commit otherwise.
        if event == "pull_request":
            pr_numbers = branch_to_pr.get(r["head_branch"], [])
            if not pr_numbers:
                pr_numbers = sha_to_pr.get(sha, [])
            if pr_numbers:
                mapped = ",".join("PR#%d" % n for n in pr_numbers)
            else:
                mapped = "commit:" + sha
        else:
            mapped = "commit:" + sha

        post_cutoff = parse_ts(r["created_at"]) > cutoff_dt
        verdict, reason = classify(status, conclusion)

        if not tested_sha_canonical:
            reason += "; tested SHA is not in the frozen canonical commit set (orphan evidence)"
            if not object_exists.get(sha, False):
                reason += "; git object is absent from the source worktree"
            elif not refs_containing.get(sha):
                reason += "; no canonical ref contains the object"

        evidence_id = "EV-WP01-CI-%04d" % seq
        source_id = "CI-" + run_id

        matrix_rows.append({
            "source_id": source_id,
            "run_id": run_id,
            "workflow": r["workflow"],
            "event": event,
            "status": status,
            "conclusion": conclusion,
            "head_sha": sha,
            "head_branch": r["head_branch"],
            "run_number": r["run_number"],
            "run_attempt": r["run_attempt"],
            "created_at": r["created_at"],
            "tested_sha_canonical": "true" if tested_sha_canonical else "false",
            "mapped_pr_or_commit": mapped,
            "post_cutoff": "true" if post_cutoff else "false",
            "verdict": verdict,
            "evidence_id": evidence_id,
        })

        observed = (
            "status=%s; conclusion=%s; event=%s; head_sha=%s; head_branch=%s; "
            "run_number=%s; run_attempt=%s; created_at=%s; updated_at=%s"
            % (status, conclusion or "(none)", event, sha, r["head_branch"],
               r["run_number"], r["run_attempt"], r["created_at"], r["updated_at"])
        )
        expected = (
            "workflow run %s is recorded in the frozen CI inventory; a success "
            "conclusion is a workflow outcome only and is not a product PASS"
            % run_id
        )
        notes_parts = [reason]
        if not tested_sha_canonical:
            notes_parts.append(
                "object_exists=%s; canonical_refs_containing=%d"
                % (object_exists.get(sha, False), len(refs_containing.get(sha, [])))
            )
        if r["updated_at"] > CUTOFF:
            notes_parts.append("updated_at is after cutoff but created_at is not")
        evidence_items.append({
            "evidence_id": evidence_id,
            "audit_wp": "REA-WP-01",
            "audit_gate": "REA-G01",
            "source_id": source_id,
            "source_repository": SOURCE_REPO,
            "commit_sha": sha,
            "path": "/repos/%s/actions/runs/%s" % (SOURCE_REPO, run_id),
            "line_range": "",
            "expected": expected,
            "observed": observed,
            "verdict": verdict,
            "verification_type": "api-snapshot" if verdict == "VERIFIED_STATIC" else "classification",
            "raw_source_file": "dispatch/expected-ids/ci-runs.raw.jsonl",
            "raw_source_sha256": sha256_file(INPUTS["ci_runs_raw"]),
            "raw_source_key": run_id,
            "raw_source_line_number": raw_line_no[run_id],
            "raw_source_line_sha256": raw_line_sha[run_id],
            "github_ref": r["url"],
            "notes": "; ".join(notes_parts),
            "run_id": run_id,
            "workflow": r["workflow"],
            "event": event,
            "status": status,
            "conclusion": conclusion,
            "head_branch": r["head_branch"],
            "tested_sha_canonical": tested_sha_canonical,
            "mapped_pr_or_commit": mapped,
            "post_cutoff": post_cutoff,
        })

    # --- shard-matrix.tsv ---
    matrix_header = [
        "source_id", "run_id", "workflow", "event", "status", "conclusion",
        "head_sha", "head_branch", "run_number", "run_attempt", "created_at",
        "tested_sha_canonical", "mapped_pr_or_commit", "post_cutoff", "verdict",
        "evidence_id",
    ]
    matrix_text = "\t".join(matrix_header) + "\n" + "".join(
        "\t".join(tsv_safe(row[c]) for c in matrix_header) + "\n"
        for row in matrix_rows
    )
    (SHARD_DIR / "shard-matrix.tsv").write_text(matrix_text, encoding="utf-8")

    # --- shard-evidence.jsonl ---
    evidence_text = "".join(
        json.dumps(item, sort_keys=True, ensure_ascii=False) + "\n"
        for item in evidence_items
    )
    (SHARD_DIR / "shard-evidence.jsonl").write_text(evidence_text, encoding="utf-8")

    # --- summaries ---
    conclusion_counts = Counter(r["conclusion"] or "(none)" for r in rows)
    event_counts = Counter(r["event"] for r in rows)
    workflow_counts = Counter(r["workflow"] for r in rows)
    verdict_counts = Counter(row["verdict"] for row in matrix_rows)

    non_success = [row for row in matrix_rows if row["conclusion"] != "success"]
    noncanonical = [row for row in matrix_rows if row["tested_sha_canonical"] != "true"]
    post_cutoff_rows = [row for row in matrix_rows if row["post_cutoff"] == "true"]

    report_lines: list[str] = []
    add = report_lines.append
    add("# WP01-CI shard report — Audit-00 CI run inventory")
    add("")
    add("- Audit WP: `REA-WP-01` (gate `REA-G01`)")
    add("- Shard: `WP01-CI`")
    add("- Baseline B: `%s`" % BASELINE)
    add("- Cutoff (UTC): `%s`" % CUTOFF)
    add("- Source repository: `%s`" % SOURCE_REPO)
    add("- Assigned ID set: `CI-<run_id>` for every run in `evidence/normalized/ci-runs.tsv` (326)")
    add("")
    add("## Method")
    add("")
    add("1. Read the 326 normalized rows from `evidence/normalized/ci-runs.tsv` and the")
    add("   matching raw objects from `dispatch/expected-ids/ci-runs.raw.jsonl`; keyed by")
    add("   `run_id` and cross-checked for `head_sha`, workflow name and conclusion.")
    add("2. Canonical tested-SHA test: `head_sha` must appear in the frozen canonical")
    add("   commit list `evidence/git-canonical/commits.tsv` (3309 commits reachable from")
    add("   the 269 canonical origin heads/tags/PR refs) and the git object must exist in")
    add("   `/home/ian/workspace/Suntory` (`git cat-file -e`, `GIT_OPTIONAL_LOCKS=0`).")
    add("   For SHAs outside that list, `git for-each-ref --contains` is run to prove that")
    add("   no canonical ref contains them.")
    add("3. PR mapping: `pull_request` runs map to `PR#<n>` through the frozen PR snapshot")
    add("   (`pulls.raw.json`) by head branch, falling back to head SHA; `push` and")
    add("   `dynamic` runs map to `commit:<sha>`.")
    add("4. `post_cutoff` compares `created_at` with the cutoff. Verdict policy:")
    add("   `success` -> `VERIFIED_STATIC` (workflow event occurred; explicitly **not** a")
    add("   product PASS); `failure` -> `FAIL`; `cancelled`, `startup_failure`, empty/null")
    add("   conclusion -> `UNVERIFIED` with an infrastructure/incomplete-run reason.")
    add("5. Rows are sorted by `run_id`; evidence IDs `EV-WP01-CI-0001`..`0326` follow the")
    add("   same order.")
    add("")
    add("Coverage: **326 / 326** assigned IDs completed (0 unverified for lack of an")
    add("anchor; every run is represented).")
    add("")
    add("## Counts by conclusion")
    add("")
    add("| conclusion | count |")
    add("| --- | ---: |")
    for key, count in sorted(conclusion_counts.items()):
        add("| `%s` | %d |" % (key, count))
    add("")
    add("## Counts by event")
    add("")
    add("| event | count |")
    add("| --- | ---: |")
    for key, count in sorted(event_counts.items()):
        add("| `%s` | %d |" % (key, count))
    add("")
    add("## Counts by workflow")
    add("")
    add("| workflow | count |")
    add("| --- | ---: |")
    for key, count in sorted(workflow_counts.items(), key=lambda kv: (-kv[1], kv[0])):
        add("| %s | %d |" % (tsv_safe(key).replace("|", "\\|"), count))
    add("")
    add("## Verdict counts")
    add("")
    add("| verdict | count |")
    add("| --- | ---: |")
    for key, count in sorted(verdict_counts.items()):
        add("| `%s` | %d |" % (key, count))
    add("")
    add("## Non-success runs (%d)" % len(non_success))
    add("")
    add("| run_id | head_sha | conclusion | workflow | event | verdict | reason |")
    add("| --- | --- | --- | --- | --- | --- | --- |")
    for row in non_success:
        item = next(e for e in evidence_items if e["evidence_id"] == row["evidence_id"])
        add("| %s | `%s` | `%s` | %s | %s | `%s` | %s |" % (
            row["run_id"], row["head_sha"], row["conclusion"] or "(none)",
            tsv_safe(row["workflow"]).replace("|", "\\|"), row["event"],
            row["verdict"], item["notes"].replace("|", "\\|")))
    add("")
    add("## Runs whose tested SHA is not canonical (%d)" % len(noncanonical))
    add("")
    if noncanonical:
        add("| run_id | head_sha | head_branch | workflow | event | conclusion | git evidence |")
        add("| --- | --- | --- | --- | --- | --- | --- |")
        for row in noncanonical:
            sha = row["head_sha"]
            git_note = (
                "object_exists=%s; canonical_refs_containing=%d"
                % (object_exists.get(sha, False), len(refs_containing.get(sha, [])))
            )
            add("| %s | `%s` | `%s` | %s | %s | `%s` | %s |" % (
                row["run_id"], sha, row["head_branch"],
                tsv_safe(row["workflow"]).replace("|", "\\|"), row["event"],
                row["conclusion"] or "(none)", git_note))
    else:
        add("None.")
    add("")
    add("## Post-cutoff runs (created_at > %s): %d" % (CUTOFF, len(post_cutoff_rows)))
    add("")
    if post_cutoff_rows:
        for row in post_cutoff_rows:
            add("- `%s` created_at=`%s` head_sha=`%s`" % (row["run_id"], row["created_at"], row["head_sha"]))
    else:
        add("None. Three runs were created at `2026-12-08T14:56:38Z` (2 seconds before")
        add("the cutoff) and updated after it; by the contract's `created_at` rule they")
        add("are in scope, not post-cutoff. Run `48087446927` was still `in_progress` with")
        add("no conclusion at snapshot and is marked `UNVERIFIED`.")
    add("")
    add("## Limitations")
    add("")
    add("- The snapshot has no job logs or check-run details. A `failure` conclusion is")
    add("  recorded as `FAIL` but its root cause is not independently verified here.")
    add("- `success` is a workflow conclusion, not evidence that product acceptance")
    add("  criteria passed; no green run is treated as a product PASS.")
    add("- `cancelled` runs are treated as infrastructure/superseded cancellations")
    add("  (`UNVERIFIED`), not product defects. `startup_failure` is treated as an")
    add("  infrastructure/configuration failure (`UNVERIFIED`).")
    add("- PR mapping uses the frozen PR head snapshot. Runs on earlier commits of a PR")
    add("  map through the head branch, which is stable in this snapshot; branch")
    add("  `ci/r2-candidate-verification-base` maps to PR#63 and PR#64.")
    add("- Orphan tested SHA `8a092dce5776dc3d618b59b5629c49fb9f20966e` (2 runs) exists in")
    add("  the git object database but no canonical ref contains it at the snapshot.")
    add("")
    add("## Reproduction")
    add("")
    add("```sh")
    add("python3 -I %s" % (SHARD_DIR / "generate_ci_shard.py"))
    add("```")
    (SHARD_DIR / "shard-report.md").write_text("\n".join(report_lines) + "\n", encoding="utf-8")

    # --- shard-manifest.json ---
    def file_meta(path: Path) -> dict:
        return {
            "path": str(path.relative_to(WP_ROOT)),
            "sha256": sha256_file(path),
            "bytes": path.stat().st_size,
        }

    output_paths = [
        SHARD_DIR / "shard-matrix.tsv",
        SHARD_DIR / "shard-evidence.jsonl",
        SHARD_DIR / "shard-report.md",
    ]
    manifest = {
        "shard_id": "WP01-CI",
        "wp": "REA-WP-01",
        "audit_gate": "REA-G01",
        "baseline": BASELINE,
        "cutoff_utc": CUTOFF,
        "source_repository": SOURCE_REPO,
        "assigned_ids": len(assigned),
        "completed": len(matrix_rows),
        "coverage": {
            "numerator": len(matrix_rows),
            "denominator": len(assigned),
            "unverified_for_missing_anchor": 0,
        },
        "counts": {
            "by_conclusion": dict(sorted(conclusion_counts.items())),
            "by_event": dict(sorted(event_counts.items())),
            "by_workflow": dict(sorted(workflow_counts.items())),
            "by_verdict": dict(sorted(verdict_counts.items())),
        },
        "non_success_run_ids": [row["run_id"] for row in non_success],
        "non_canonical_sha_runs": [
            {
                "run_id": row["run_id"],
                "head_sha": row["head_sha"],
                "head_branch": row["head_branch"],
                "conclusion": row["conclusion"],
            }
            for row in noncanonical
        ],
        "post_cutoff_run_ids": [row["run_id"] for row in post_cutoff_rows],
        "exceptions": [
            "No job logs or check-run details are present in the frozen snapshot; "
            "failure root causes are not independently verified.",
            "Run 48087446927 was in_progress with no conclusion at snapshot and is "
            "UNVERIFIED.",
            "Tested SHA 8a092dce5776dc3d618b59b5629c49fb9f20966e (runs 46496243516, "
            "46496243535) exists in the git object database but is not reachable from "
            "any canonical ref at the snapshot; it is retained as orphan evidence.",
            "Three runs created at 2026-12-08T14:56:38Z were updated after the cutoff "
            "but are in scope by the created_at rule.",
        ],
        "input_files": [file_meta(p) for p in INPUTS.values()],
        "output_files": [file_meta(p) for p in output_paths],
        "generator": file_meta(SHARD_DIR / "generate_ci_shard.py"),
        "generator_command": "python3 -I %s" % (SHARD_DIR / "generate_ci_shard.py"),
    }
    (SHARD_DIR / "shard-manifest.json").write_text(
        json.dumps(manifest, sort_keys=True, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    print("wrote %d rows; verdicts=%s" % (len(matrix_rows), dict(sorted(verdict_counts.items()))))
    print("non-success=%d non-canonical=%d post-cutoff=%d"
          % (len(non_success), len(noncanonical), len(post_cutoff_rows)))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
