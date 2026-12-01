#!/usr/bin/env python3
"""Negative self-tests for the Q-FIXTURE verifier.

Each case mutates a disposable copy of the committed evidence and asserts that
the verifier returns FAIL (exit 1) with a matching failure. A mutation that is
silently repaired into PASS/INCOMPLETE fails the self-test.
"""

from __future__ import annotations

import argparse
import csv
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def sha256_file(path: Path) -> str:
    import hashlib
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(65536), b""):
            digest.update(chunk)
    return digest.hexdigest()


def copy_tree(source: Path, target: Path) -> None:
    shutil.copytree(
        source, target,
        ignore=shutil.ignore_patterns("__pycache__", "*.pyc",
                                      "validation.json", "validation.log",
                                      "reproducibility.log"),
        symlinks=True,
    )


def rewrite_sums(root: Path) -> None:
    lines = []
    for line in (root / "SHA256SUMS").read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        checksum, rel = line.split("  ", 1)
        path = root / rel
        if path.is_file() and not path.is_symlink():
            checksum = sha256_file(path)
        lines.append(f"{checksum}  {rel}")
    (root / "SHA256SUMS").write_text("\n".join(lines) + "\n", encoding="utf-8")


def mutate(name: str, root: Path) -> None:
    if name == "modified_fixture":
        path = root / "fixtures/sites/single-en/content/posts/hello-world.md"
        path.write_text(path.read_text(encoding="utf-8") + "\nmutated\n",
                        encoding="utf-8")
    elif name == "missing_fixture":
        (root / "fixtures/sites/single-en/content/posts/hello-world.md").unlink()
    elif name == "unexpected_fixture":
        (root / "fixtures/sites/single-en/content/posts/extra.md").write_text(
            "unexpected\n", encoding="utf-8")
    elif name == "changed_symlink":
        link = root / "fixtures/sites/attach-ok/content/posts/ok/alias.pdf"
        link.unlink()
        os.symlink("diagram.svg", link)
    elif name == "modified_outcomes":
        path = root / "expected-outcomes.tsv"
        path.write_text(path.read_text(encoding="utf-8")
                        + "OUT-X\tFX-STATE-PUBLIC\thtml\tABSENT\tmutated\tAUTH-ICR-PUB-public\tAPPROVED\tSP-05\n",
                        encoding="utf-8")
    elif name == "modified_manifest":
        path = root / "fixture-manifest.tsv"
        path.write_text(path.read_text(encoding="utf-8")
                        + "FX-X\tstate\tsingle-en\tsites/single-en\tcontent-entry\tmutated\tAPPROVED\tSP-05\t\tYES\n",
                        encoding="utf-8")
    elif name == "checksum_drift":
        path = root / "SHA256SUMS"
        lines = path.read_text(encoding="utf-8").splitlines()
        checksum, rel = lines[0].split("  ", 1)
        lines[0] = f"{'0' * 64}  {rel}"
        path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    elif name == "silent_repair":
        path = root / "fixtures/sites/single-en/content/posts/hello-world.md"
        path.write_text(path.read_text(encoding="utf-8") + "\nmutated\n",
                        encoding="utf-8")
        rewrite_sums(root)
    elif name == "symlink_flattened":
        link = root / "fixtures/sites/attach-ok/content/posts/ok/alias.pdf"
        target = link.read_bytes()
        link.unlink()
        link.write_bytes(target)
    elif name == "symlink_target_changed":
        link = root / "fixtures/sites/attach-ok/content/posts/ok/alias.pdf"
        link.unlink()
        os.symlink("diagram.svg", link)
    elif name == "missing_control":
        (root / "FROZEN-BASELINE.json").unlink()
    elif name == "malformed_control":
        (root / "FROZEN-BASELINE.json").write_text("{not-json\n", encoding="utf-8")
    elif name == "missing_gate_assignment":
        path = root / "gate-outcome-coverage.tsv"
        lines = path.read_text(encoding="utf-8").splitlines()
        path.write_text("\n".join(lines[:-1]) + "\n", encoding="utf-8")
    elif name == "candidate_as_mandatory":
        path = root / "gate-coverage.tsv"
        lines = path.read_text(encoding="utf-8").splitlines()
        out = []
        for line in lines:
            if line.startswith("SP-01\t"):
                cols = line.split("\t")
                cols[9] = cols[9] + ",FX-ROUTER-A"
                line = "\t".join(cols)
            out.append(line)
        path.write_text("\n".join(out) + "\n", encoding="utf-8")
    elif name == "duplicate_contract_key":
        path = root / "surface-contract.tsv"
        lines = path.read_text(encoding="utf-8").splitlines()
        path.write_text("\n".join(lines + [lines[1]]) + "\n", encoding="utf-8")
    elif name == "missing_checksum":
        (root / "SHA256SUMS").unlink()
    elif name == "missing_execution_input":
        path = root / "execution-input-contract.tsv"
        lines = path.read_text(encoding="utf-8").splitlines()
        path.write_text("\n".join(
            line for line in lines if "FX-CFG-UNKNOWN-KEY" not in line
        ) + "\n", encoding="utf-8")
    elif name == "incr_empty":
        path = root / "execution-input-contract.tsv"
        lines = path.read_text(encoding="utf-8").splitlines()
        path.write_text("\n".join(
            line for line in lines if "\tSP-07-INCR\t" not in line
        ) + "\n", encoding="utf-8")
    elif name == "sp09_vacuous":
        path = root / "execution-input-contract.tsv"
        lines = path.read_text(encoding="utf-8").splitlines()
        path.write_text("\n".join(
            line for line in lines
            if not ("\tSP-09\t" in line and "RETAINED_NAVIGATION_ACCEPTANCE" in line)
        ) + "\n", encoding="utf-8")
    elif name == "candidate_as_execution_acceptance":
        path = root / "execution-input-contract.tsv"
        lines = path.read_text(encoding="utf-8").splitlines()
        out = []
        changed = False
        for line in lines:
            if not changed and "\tCANDIDATE_PROBE_HANDOFF\t" in line and "FX-ROUTER-" in line:
                line = line.replace("CANDIDATE_PROBE_HANDOFF", "RETAINED_NAVIGATION_ACCEPTANCE")
                changed = True
            out.append(line)
        path.write_text("\n".join(out) + "\n", encoding="utf-8")
    elif name == "baseline_tamper":
        path = root / "FROZEN-BASELINE.json"
        text = path.read_text(encoding="utf-8")
        text = text.replace(
            '"baseline_tree_sha256": "', '"baseline_tree_sha256": "0000'
        )
        path.write_text(text, encoding="utf-8")
    else:
        raise SystemExit(f"unknown mutation: {name}")


CASES = [
    ("modified_fixture", "FAIL", ["baseline.tree"]),
    ("missing_fixture", "FAIL", ["baseline.tree", "exception"]),
    ("unexpected_fixture", "FAIL", ["baseline.tree"]),
    ("changed_symlink", "FAIL", ["baseline.tree"]),
    ("modified_outcomes", "FAIL", ["baseline.sums", "outcomes.rows"]),
    ("modified_manifest", "FAIL", ["baseline.sums", "manifest.rows"]),
    ("checksum_drift", "FAIL", ["baseline.sums"]),
    ("silent_repair", "FAIL", ["baseline.tree", "baseline.sums"]),
    ("baseline_tamper", "FAIL", ["baseline.tree"]),
    ("symlink_flattened", "INCOMPLETE", ["symlink.environment", "baseline.tree"]),
    ("symlink_target_changed", "FAIL", ["baseline.tree", "symlink.target"]),
    ("missing_control", "FAIL", ["control.load"]),
    ("malformed_control", "FAIL", ["control.load"]),
    ("missing_gate_assignment", "FAIL", ["gate_outcome.exact"]),
    ("candidate_as_mandatory", "FAIL", ["gates.required_exact", "gates.required_not_candidate"]),
    ("duplicate_contract_key", "FAIL", ["surface_contract.unique_fixtures"]),
    ("missing_checksum", "FAIL", ["checksum.final", "exception.check_sums_and_symlinks"]),
    ("missing_execution_input", "FAIL", ["execution_input.restored"]),
    ("incr_empty", "FAIL", ["execution_input.incr"]),
    ("sp09_vacuous", "FAIL", ["execution_input.sp09"]),
    ("candidate_as_execution_acceptance", "FAIL",
     ["execution_input.sp09", "execution_input.handoff_not_binding"]),
]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", default=str(ROOT))
    parser.add_argument("--report", default=str(ROOT / "negative-self-tests.tsv"))
    args = parser.parse_args()
    root = Path(args.root).resolve()
    rows = []
    ok = True

    for name, expected_status, expected_failure in CASES:
        temp = Path(tempfile.mkdtemp(prefix=".qfix-neg-", dir=str(root.parent)))
        try:
            copy = temp / "evidence"
            copy_tree(root, copy)
            mutate(name, copy)
            proc = subprocess.run(
                [sys.executable, str(copy / "validate_fixtures.py"),
                 "--root", str(copy), "--mode", "self-test",
                 "--skip-regen", "--skip-authority"],
                capture_output=True, text=True,
            )
            lines = [line for line in proc.stdout.splitlines()
                     if line.startswith("FAIL ") or line.startswith("INCOMPLETE ")]
            matched = any(
                any(expected in line for expected in expected_failure)
                for line in lines
            )
            log_path = copy / "validation.log"
            log_ok = True
            if name == "symlink_flattened":
                log_ok = log_path.is_file() and any(
                    line.startswith("INCOMPLETE\tincomplete\t")
                    for line in log_path.read_text(encoding="utf-8").splitlines()
                )
            expected_code = {"PASS": 0, "FAIL": 1, "INCOMPLETE": 2}[expected_status]
            case_ok = proc.returncode == expected_code and matched and log_ok
            ok = ok and case_ok
            rows.append({
                "mutation": name,
                "expected_failure": ",".join(expected_failure),
                "exit_code": proc.returncode,
                "result": "PASS" if case_ok else "FAIL",
                "matched_failure": lines[0] if lines else "",
            })
        finally:
            shutil.rmtree(temp, ignore_errors=True)

    report = Path(args.report)
    with report.open("w", encoding="utf-8", newline="") as handle:
        writer = csv.DictWriter(
            handle, fieldnames=["mutation", "expected_failure", "exit_code",
                                "result", "matched_failure"],
            delimiter="\t", lineterminator="\n",
        )
        writer.writeheader()
        writer.writerows(rows)

    for row in rows:
        print(f"{row['result']}\t{row['mutation']}\t{row['matched_failure']}")
    print(f"RESULT\t{'PASS' if ok else 'FAIL'}\t{sum(r['result'] == 'PASS' for r in rows)}/{len(rows)}")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
