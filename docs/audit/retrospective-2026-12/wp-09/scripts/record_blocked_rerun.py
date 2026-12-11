#!/usr/bin/env python3
"""Preserve checkpoint diagnostics without promoting them to producer evidence."""
import argparse
from collections import Counter
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess

from wp09_config import BASELINE_B, FIREFLY_SHA, FIREFLY_TREE, PRODUCT_SOURCE, REPO_ROOT, WP09_REL, WP09_ROOT

CHECKPOINT = "d46658ee9e1a139b523b82f15baea2558c8349f1"
FREEZE = "e31ce28aff1a3ac3801d99cecc0a5294625dbdbb"
ADMISSION = "029ab03acdac518ccf8c3a708c47a8a7c2da8a04"
CAPTURE = re.compile(r"(?:capture-|probe-)G09_D[1-6]_\d{4}-(?:baseline|candidate)\.(?:json|log)")
STATIC_CAPTURES = {"capture-G09_D1_0008.json", "capture-G09_D5_0003.json", "capture-G09_D6_0003.json"}


def sha256(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def run(argv, cwd=REPO_ROOT):
    proc = subprocess.run(argv, cwd=cwd, text=True, capture_output=True, check=False)
    return {"command": argv, "cwd": str(cwd), "exit_code": proc.returncode,
            "stdout": proc.stdout, "stderr": proc.stderr}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("scratch", type=Path, help="Parent of the detached diagnostic and validator worktrees")
    args = parser.parse_args()
    root = Path(WP09_ROOT)
    scratch = args.scratch
    source = scratch / "audit" / WP09_REL
    dest = root / "validation" / "blocked-r2"
    dest.mkdir(parents=True, exist_ok=True)

    for name in ("checkpoint-validator.json", "validator.log", "validator-exit-code.txt",
                 "validator-status-before.txt", "validator-status-after.txt", "checkpoint-controls.json",
                 "checkpoint-regen.log", "checkpoint-regen-exit-code.txt", "checkpoint-regen-status.txt"):
        if (scratch / name).is_file():
            shutil.copyfile(scratch / name, dest / name)

    checks = [
        run(["git", "ls-remote", "origin", "refs/heads/audit/rea-2026-12"]),
        run(["git", "cat-file", "-e", f"{BASELINE_B}^{{commit}}"]),
        run(["git", "rev-parse", f"{BASELINE_B}^{{tree}}", f"{FIREFLY_SHA}^{{tree}}"]),
        run(["git", "merge-base", "--is-ancestor", BASELINE_B, ADMISSION]),
        run(["git", "merge-base", "--is-ancestor", ADMISSION, CHECKPOINT]),
        run(["git", "diff", FREEZE, CHECKPOINT, "--", f"{WP09_REL}/scenarios/expected-behavior.json"]),
        run(["git", "show", f"{FIREFLY_SHA}:astro.config.mjs"]),
        run(["git", "grep", "-nF", "startViewTransition", BASELINE_B, "--", "src", "astro.config.mjs"]),
        run(["rg", "--no-ignore", "-lF", "startViewTransition", f"{PRODUCT_SOURCE}/dist"]),
        run(["node", "--version"]),
        run(["pnpm", "--version"]),
        run(["node", "-p", 'require("@playwright/test/package.json").version']),
    ]
    for tree, pin in ((FIREFLY_TREE, FIREFLY_SHA), (PRODUCT_SOURCE, BASELINE_B)):
        for argv in (["rev-parse", "HEAD"], ["diff", "--stat", pin, "HEAD"],
                     ["diff", "--name-status", pin, "HEAD"], ["diff", "--exit-code", pin, "HEAD"],
                     ["diff", "--exit-code"], ["diff", "--cached", "--exit-code"],
                     ["status", "--porcelain=v1", "--untracked-files=all"], ["clean", "-ndx"]):
            checks.append(run(["env", "GIT_OPTIONAL_LOCKS=0", "git", *argv], tree))
    (dest / "checks.json").write_text(json.dumps(checks, indent=2) + "\n")

    observations = []
    completed = []
    for shard in ("S1", "S2", "S3", "S4"):
        if not (scratch / f"{shard}.done").is_file():
            continue
        completed.append(shard)
        source_shard = source / "shards" / shard
        dest_shard = dest / shard
        dest_shard.mkdir(exist_ok=True)
        shutil.copyfile(scratch / f"{shard}.log", dest_shard / "runner.log")
        shutil.copyfile(source_shard / "shard-matrix.tsv", dest_shard / "diagnostic-matrix.tsv")
        for path in sorted((source_shard / "raw").glob("*")):
            if path.name in STATIC_CAPTURES:
                shutil.copyfile(path, dest_shard / path.name)
                continue
            if not CAPTURE.fullmatch(path.name):
                continue
            target = dest_shard / path.name
            shutil.copyfile(path, target)
            if path.suffix == ".json":
                capture = json.loads(path.read_text())
                envelope = capture["observation"]
                obs = envelope.get("observation", {})
                observations.append({
                    "artifact": target.relative_to(dest).as_posix(),
                    "scenario": envelope.get("scenario_id", path.name.split("-")[1].replace("_", ":")),
                    "command": capture["command"], "working_directory": str(scratch / "audit"),
                    "exit_code": capture["exit_code"], "observation": obs,
                    "parse_error": envelope.get("parse_error"),
                })
    (dest / "observations.json").write_text(json.dumps(observations, indent=2) + "\n")

    artifacts = {p.relative_to(dest).as_posix(): sha256(p) for p in sorted(dest.rglob("*"))
                 if p.is_file() and p.name not in {"digests.json", "report.md"}}
    (dest / "digests.json").write_text(json.dumps(artifacts, indent=2) + "\n")
    runtime = Counter(row["scenario"].split(":")[1] for row in observations)
    errors = [row for row in observations if row["exit_code"] or row["parse_error"] or row["observation"].get("error")]
    rows = [
        "# REA-G09 r2 diagnostic stop",
        "",
        f"Checkpoint `{CHECKPOINT}` descends from admission tip `{ADMISSION}`.",
        f"The scenario freeze was `{FREEZE}` with 34 scenarios.",
        "",
        "## Gate blockers",
        "",
        "- The checkpoint validator exited 1 in a clean detached worktree. It reported stored FAIL verdicts that recomputed as UNVERIFIED. The earlier validation receipt cannot establish verdict reproducibility at this checkpoint.",
        "- G09:D1:0001 cites Firefly `astro.config.mjs` lines 209–216 for Swup container behavior. Those lines configure code rendering. The Swup container list at lines 122–134 explicitly includes `#left-sidebar-dynamic`, which the probe treats as persistent by comparing ID strings. Replacement nodes can have the same ID.",
        "- G09:D5:0003 changed its match predicate after the initial captures. The amended check still cannot establish absence in the build. The diagnostic scan found the API symbol in the shipped Swup bundle. Presence in that bundle also cannot establish invocation on the navigation path.",
        "- The shipped coverage control injects a failure through its command-line flag. It leaves the matrix intact. The diagnostic controls below mutate copies of the checkpoint inputs.",
        "",
        "## Diagnostic rerun",
        "",
        "The detached rerun reused the existing built Firefly and Suntory trees. Both Git pins resolve and both tracked trees are clean. Their ignored build, cache and dependency directories make them test inputs only. The inherited harness reused those directories and ports across shards. The probes do not collect the required timed keyframes, event order or full computed styles. Diagnostic logs are retained with digests. They do not substantiate product PASS or FAIL verdicts.",
        f"Completed diagnostic shards: {', '.join(completed) or 'none'}. Per-shard diagnostic matrices record the raw harness labels for troubleshooting.",
        "",
        "| Dimension | Fresh role captures | Product scenarios UNVERIFIED |",
        "| --- | ---: | ---: |",
    ]
    for dim, count in (("D1", 8), ("D2", 6), ("D3", 4), ("D4", 8), ("D5", 4), ("D6", 4)):
        rows.append(f"| {dim} | {runtime[dim]} | {count} |")
    rows += [
        "",
        f"Probe command failures, parse failures or explicit browser observation errors total {len(errors)}.",
        "Every affected scenario retains its original ID. The source of each expected behavior and the applicability of the unsupported-browser path require disposition before a new valid measurement round can establish equivalence.",
        "",
    ]
    if errors:
        rows += ["### Capture errors", ""]
        for error in errors:
            message = (error["observation"].get("error") or error["parse_error"] or
                       f"exit {error['exit_code']}")
            title = message.splitlines()[0].replace("`", "'")
            rows.append(f"- `{error['scenario']}` returned `{title}`. [{error['artifact']}]({error['artifact']})")
        rows.append("")
    if (dest / "checkpoint-controls.json").is_file():
        rows += ["## Diagnostic validator controls", "",
                 "| Mutation | Check | Detected |", "| --- | --- | --- |"]
        for result in json.loads((dest / "checkpoint-controls.json").read_text()):
            detected = "Yes" if result["observed_expected_rejection"] else "No"
            rows.append(f"| {result['control']} | {result['expected_check']} | {detected} |")
        rows += ["", "The checkpoint also fails the unmodified verdict reproduction check. "
                 "Its changed-verdict control therefore cannot establish a green-to-red transition.", ""]
    if (dest / "checkpoint-regen-status.txt").is_file():
        paths = (dest / "checkpoint-regen-status.txt").read_text().splitlines()
        rows += [f"Regeneration on the checkpoint changed {len(paths)} tracked artifacts. "
                 "The fixed-point check failed.", ""]
    rows += ["G09 is blocked on audit evidence integrity. No replacement handoff or independent acceptance is claimed.", ""]
    (dest / "report.md").write_text("\n".join(rows))


if __name__ == "__main__":
    main()
