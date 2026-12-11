#!/usr/bin/env python3
"""Validate the frozen r3 denominator, anchors, captures and delivered commit."""
import argparse
import json
from pathlib import Path
import subprocess

from capture_r3 import FREEZE, RETRY_FREEZE
from generate_r3 import ADMISSION, BASELINE_B, FIREFLY_SHA, SHARDS, WP, digest, effective_register, evidence_for, read_json, read_rows
from wp09_config import REPO_ROOT, WP09_REL


def git(*argv):
    return subprocess.run(["git", "-C", REPO_ROOT, *argv], capture_output=True, check=False)


def file_at(root, path):
    file = (root / path).resolve()
    return file if file.is_relative_to(root.resolve()) and file.is_file() else None


def validate(root, commit, handoff=True):
    checks = {}
    skips = []
    errors = []

    def check(name, failures):
        checks[name] = {"ok": not failures, "failures": failures}

    frozen_files = ["scenario-register.jsonl", "expected-behavior.json", "shard-contract.json",
                    "exclusions.jsonl", "delta-register.jsonl"]
    freeze_errors = []
    for name in frozen_files:
        rel = f"scenarios/r3/{name}"
        blob = git("show", f"{FREEZE}:{WP09_REL}/{rel}")
        if not file_at(root, rel) or blob.returncode or blob.stdout != (root / rel).read_bytes():
            freeze_errors.append(rel)
    for name in ("retry-register.jsonl", "retry-plan.json"):
        rel = f"scenarios/r3/{name}"
        blob = git("show", f"{RETRY_FREEZE}:{WP09_REL}/{rel}")
        if not file_at(root, rel) or blob.returncode or blob.stdout != (root / rel).read_bytes():
            freeze_errors.append(rel)
    check("denominator_unchanged", freeze_errors)

    rows = read_rows(root / "evidence.jsonl")
    register = effective_register(root)
    contract = read_json(root / "scenarios/r3/shard-contract.json")
    expected = {row["scenario_id"]: row for row in register}
    by_id = {row.get("scenario_id"): row for row in rows}
    check("evidence_nonempty", [] if rows else ["zero evidence rows"])
    check("unique_ids", [] if len(by_id) == len(rows) == len({row.get("evidence_id") for row in rows}) and
          all(row.get("scenario_id") and row.get("evidence_id") for row in rows) else ["empty or duplicate evidence or scenario ID"])
    coverage = sorted(set(expected) ^ set(by_id), key=str)
    for shard in SHARDS:
        path = root / "shards/r3" / shard
        matrix = (path / "shard-matrix.tsv").read_text().splitlines()[1:]
        shard_rows = read_rows(path / "shard-evidence.jsonl")
        keys = [line.split("\t") for line in matrix]
        shard_expected = contract[shard]
        if [parts[0] for parts in keys] != shard_expected or [row["scenario_id"] for row in shard_rows] != shard_expected:
            coverage.append(f"{shard}: missing or reordered matrix/evidence row")
        elif any(by_id.get(row["scenario_id"]) != row or parts !=
                 [row["scenario_id"], row["dimension"], row["verdict"], row["evidence_id"]]
                 for parts, row in zip(keys, shard_rows)):
            coverage.append(f"{shard}: matrix or shard evidence differs from merged evidence")
    check("coverage_complete", coverage)

    paths, ranges, executions, raw_logs, classes, verdicts = [], [], [], [], [], []
    for row in rows:
        sid = row.get("scenario_id")
        if sid not in expected:
            continue
        scenario = expected[sid]
        if row.get("source_anchors") != scenario["sources"]:
            classes.append(f"{sid}: source anchors differ from freeze")
        anchors = [{"path": row.get("evidence_path"), "line_range": row.get("line_range"), "source_commit": row.get("source_commit")},
                   *row.get("source_anchors", [])]
        for anchor in anchors:
            sha = anchor["source_commit"]
            path = anchor["path"]
            blob = git("show", f"{sha}:{path}")
            if sha not in (BASELINE_B, FIREFLY_SHA) or blob.returncode:
                paths.append(f"{sid}: {sha}:{path}")
            else:
                bounds = anchor["line_range"]
                if (not isinstance(bounds, list) or len(bounds) != 2 or
                        not all(type(value) is int for value in bounds) or
                        not 1 <= bounds[0] <= bounds[1] <= len(blob.stdout.splitlines())):
                    ranges.append(f"{sid}: {path}:{bounds}")

        runtime = scenario["applicability"] == "runtime"
        if row.get("verification_type") != ("runtime-playwright" if runtime else "static") or (
                row.get("applicability") != scenario["applicability"] or row.get("expected") != scenario["tolerance"] or
                row.get("fixture") != scenario):
            classes.append(f"{sid}: evidence class or predicate differs from freeze")
        for role, sha in (("baseline", FIREFLY_SHA), ("candidate", BASELINE_B)):
            run = row.get("executions", {}).get(role, {})
            anchors_ok = (
                run.get("scenario_id") == sid and run.get("source_commit") == sha and
                type(run.get("exit_code")) is int and
                isinstance(run.get("command"), list) and bool(run["command"]) and
                isinstance(run.get("toolchain"), dict) and bool(run["toolchain"]) and
                all(isinstance(run.get(key), str) and run[key] for key in ("cwd", "raw_log_path", "output_sha256", "metadata_path"))
            )
            if not anchors_ok:
                executions.append(f"{sid}: {role}")
                continue
            file = file_at(root, run["raw_log_path"])
            meta = file_at(root, run["metadata_path"])
            if not file or not meta or digest(file) != run["output_sha256"]:
                raw_logs.append(f"{sid}: {role} raw log or metadata")
            if runtime:
                stderr = file_at(root, run.get("stderr_path", ""))
                if not stderr or digest(stderr) != run.get("stderr_sha256"):
                    raw_logs.append(f"{sid}: {role} stderr")
        try:
            recreated = evidence_for(root, scenario)
            if any(json.dumps(row.get(key), sort_keys=True) != json.dumps(recreated[key], sort_keys=True)
                   for key in ("verdict", "observed")):
                verdicts.append(sid)
        except (OSError, ValueError, KeyError, TypeError) as failure:
            verdicts.append(f"{sid}: {failure}")
    check("product_evidence_path_resolves", paths)
    check("product_line_range_valid", ranges)
    check("executed_row_anchors", executions)
    check("raw_log_path_resolves", raw_logs)
    check("evidence_class_applicability", classes)
    check("verdicts_reproduce", verdicts)

    manifest = read_json(root / "manifest.json")
    expected_skips = [{"scenario_id": row["scenario_id"], "verdict": row["verdict"]}
                      for row in rows if row.get("scenario_id") and row.get("verdict") in ("NOT_APPLICABLE", "UNVERIFIED")]
    check("skip_list", [] if manifest["skips"] == expected_skips else ["manifest skips differ from evidence"])
    bad_artifacts = []
    for rel, sha in manifest["artifacts"].items():
        file = file_at(root, rel)
        if not file or digest(file) != sha:
            bad_artifacts.append(rel)
    check("artifact_digests", bad_artifacts)

    if handoff:
        file = file_at(root, "handoff-commit.json")
        check("handoff_present", [] if file else ["handoff-commit.json missing"])
        binding = []
        scope = []
        if file:
            payload = read_json(file)
            for name in ("manifest", "evidence"):
                rel = f"{name}.{'json' if name == 'manifest' else 'jsonl'}"
                blob = git("show", f"{commit}:{WP09_REL}/{rel}")
                if blob.returncode or blob.stdout != (root / rel).read_bytes() or payload.get(f"{name}_sha256") != digest(root / rel):
                    binding.append(rel)
            parent = git("rev-parse", f"{commit}^").stdout.decode().strip()
            p2 = payload.get("producer_output_commit")
            modified = git("diff", "--name-only", parent, commit).stdout.decode().splitlines()
            if parent != p2 or modified != [f"{WP09_REL}/handoff-commit.json"]:
                scope.append("P2 is not the immediate parent with a handoff-only delta")
        else:
            binding.append("missing handoff")
            scope.append("missing handoff")
        changed = git("diff", "--name-only", "--no-renames", ADMISSION, commit).stdout.decode().splitlines()
        outside = [path for path in changed if not path.startswith(WP09_REL + "/") and
                   path != "docs/audit/retrospective-2026-12/wp-08/qa-receipt-r2.json"]
        if git("merge-base", "--is-ancestor", ADMISSION, commit).returncode or outside:
            scope.extend(outside or ["admission is not an ancestor"])
        check("handoff_digest_binding", binding)
        check("handoff_scope_and_ancestry", scope)
    else:
        skips += ["handoff_present", "handoff_digest_binding", "handoff_scope_and_ancestry"]
    for name, result in checks.items():
        if not result["ok"]:
            errors.append(name)
    return {"ok": not errors, "git_commit": commit, "scenario_count": len(rows), "checks": checks,
            "skipped_checks": skips, "failed_checks": errors}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=WP)
    parser.add_argument("--git-commit", required=True)
    parser.add_argument("--producer", action="store_true")
    args = parser.parse_args()
    result = validate(args.root, args.git_commit, not args.producer)
    print(json.dumps(result, indent=2))
    return 0 if result["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
