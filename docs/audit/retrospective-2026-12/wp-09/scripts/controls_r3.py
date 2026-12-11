#!/usr/bin/env python3
"""Exercise each validator check by mutating a separate temporary evidence copy."""
import argparse
import json
from pathlib import Path
import shutil
import tempfile

from generate_r3 import WP, read_json, read_rows, write_json, write_rows
from validate_r3 import validate

CONTROLS = {
    "denominator_unchanged": "edit frozen exclusions",
    "evidence_nonempty": "truncate merged evidence",
    "unique_ids": "duplicate a scenario row",
    "coverage_complete": "remove one row from S1 matrix",
    "product_evidence_path_resolves": "point the source anchor to an absent path",
    "product_line_range_valid": "extend the source range beyond end of file",
    "executed_row_anchors": "remove the candidate capture command",
    "raw_log_path_resolves": "append a newline to captured stdout",
    "evidence_class_applicability": "label a runtime row static",
    "verdicts_reproduce": "change a measured verdict to an incorrect value",
    "skip_list": "remove a limitation from the manifest",
    "artifact_digests": "append a newline to the generated report",
    "handoff_present": "remove the handoff file",
    "handoff_digest_binding": "change the manifest digest in the handoff",
    "handoff_scope_and_ancestry": "change the bound parent commit",
}


def mutate(root, name):
    evidence = root / "evidence.jsonl"
    handoff = root / "handoff-commit.json"
    manifest = root / "manifest.json"
    rows = read_rows(evidence)
    first = rows[0]
    if name == "denominator_unchanged":
        file = root / "scenarios/r3/exclusions.jsonl"
        file.write_bytes(file.read_bytes() + b"\n")
    elif name == "evidence_nonempty":
        evidence.write_text("")
    elif name == "unique_ids":
        write_rows(evidence, [*rows, first])
    elif name == "coverage_complete":
        matrix = root / "shards/r3/S1/shard-matrix.tsv"
        all_lines = matrix.read_text().splitlines(keepends=True)
        matrix.write_text("".join([all_lines[0], *all_lines[2:]]))
    elif name == "product_evidence_path_resolves":
        first["evidence_path"] = "src/does-not-exist.astro"
        write_rows(evidence, rows)
    elif name == "product_line_range_valid":
        first["line_range"] = [1, 9999999]
        write_rows(evidence, rows)
    elif name == "executed_row_anchors":
        del first["executions"]["candidate"]["command"]
        write_rows(evidence, rows)
    elif name == "raw_log_path_resolves":
        path = root / first["executions"]["candidate"]["raw_log_path"]
        path.write_bytes(path.read_bytes() + b"\n")
    elif name == "evidence_class_applicability":
        first["verification_type"] = "static"
        write_rows(evidence, rows)
    elif name == "verdicts_reproduce":
        first["verdict"] = "FAIL" if first["verdict"] != "FAIL" else "REA_VERIFIED_PASS"
        write_rows(evidence, rows)
    elif name == "skip_list":
        data = read_json(manifest)
        data["skips"].pop()
        write_json(manifest, data)
    elif name == "artifact_digests":
        path = root / "report.md"
        path.write_bytes(path.read_bytes() + b"\n")
    elif name == "handoff_present":
        handoff.unlink()
    elif name in ("handoff_digest_binding", "handoff_scope_and_ancestry"):
        data = read_json(handoff)
        key = "manifest_sha256" if name == "handoff_digest_binding" else "producer_output_commit"
        data[key] = "0" * len(data[key])
        write_json(handoff, data)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("commit")
    args = parser.parse_args()
    positive = validate(WP, args.commit)
    if not positive["ok"] or set(CONTROLS) != set(positive["checks"]):
        raise SystemExit(f"Positive control or check inventory failed: {positive}")
    results = []
    for name, mutation in CONTROLS.items():
        with tempfile.TemporaryDirectory(prefix="rea-wp09-r3-control-") as tmp:
            root = Path(tmp) / "wp-09"
            shutil.copytree(WP, root, ignore=shutil.ignore_patterns("__pycache__", ".scratch"))
            mutate(root, name)
            result = validate(root, args.commit)
            results.append({"control": name, "mutation": mutation, "fired": not result["checks"][name]["ok"],
                            "failed_checks": result["failed_checks"]})
    print(json.dumps({"tested_commit": args.commit, "positive": positive["ok"], "controls": results}, indent=2))
    return 0 if all(result["fired"] for result in results) else 1


if __name__ == "__main__":
    raise SystemExit(main())
