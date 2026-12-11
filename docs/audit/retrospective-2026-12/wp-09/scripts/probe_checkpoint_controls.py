#!/usr/bin/env python3
"""Exercise the checkpoint validator with modified evidence in temporary copies."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

from wp09_config import WP09_REL

CONTROLS = {
    "empty-evidence": "evidence_nonempty",
    "missing-id": "scenario_id_required",
    "duplicate-row": "duplicate_scenario",
    "missing-capture": "evidence_path_resolves",
    "dropped-scenario": "coverage_complete",
    "missing-handoff": "handoff_present",
    "changed-digest": "handoff_digest_binding",
    "changed-verdict": "verdicts_reproduce",
}


def mutate(root, control):
    evidence = root / "evidence.jsonl"
    handoff = root / "handoff-commit.json"
    rows = [json.loads(line) for line in evidence.read_text().splitlines()]
    if control == "empty-evidence":
        rows.clear()
    elif control == "missing-id":
        del rows[0]["scenario_id"]
    elif control == "duplicate-row":
        rows.append(rows[0].copy())
    elif control == "missing-capture":
        rows[0]["evidence_path"] = "missing.json"
    elif control == "dropped-scenario":
        rows.pop(0)
    elif control == "missing-handoff":
        handoff.unlink()
    elif control == "changed-digest":
        data = json.loads(handoff.read_text())
        data["manifest_sha256"] = "0" * 64
        handoff.write_text(json.dumps(data))
    elif control == "changed-verdict":
        rows[0]["verdict"] = "INVALID_NEGATIVE_CONTROL"
    evidence.write_text("".join(json.dumps(row) + "\n" for row in rows))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("checkout", type=Path)
    parser.add_argument("commit")
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    wp = args.checkout / WP09_REL
    results = []
    with TemporaryDirectory(prefix="rea-wp09-controls-") as tmp:
        for control, expected in CONTROLS.items():
            root = Path(tmp) / control
            shutil.copytree(wp, root)
            mutate(root, control)
            output = Path(tmp) / f"{control}.json"
            cmd = [sys.executable, str(wp / "scripts/validate_handoff.py"), "--root", str(root),
                   "--git-commit", args.commit, "--require-handoff", "--json-out", str(output)]
            proc = subprocess.run(cmd, cwd=args.checkout, capture_output=True, text=True)
            payload = json.loads(output.read_text()) if output.exists() else {}
            failures = payload.get("failures", [])
            expected_rejection = any(row["check"] == expected and
                                     (control != "changed-verdict" or
                                      "INVALID_NEGATIVE_CONTROL" in row["message"]) for row in failures)
            results.append({"control": control, "expected_check": expected, "command": cmd,
                            "exit_code": proc.returncode, "failures": failures, "stderr": proc.stderr,
                            "observed_expected_rejection": proc.returncode == 1 and expected_rejection})
    args.output.write_text(json.dumps(results, indent=2) + "\n")


if __name__ == "__main__":
    main()
