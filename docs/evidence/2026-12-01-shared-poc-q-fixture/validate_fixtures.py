#!/usr/bin/env python3
"""Q-FIXTURE validator — fail-closed, read-only verification.

Verifies the committed fixture tree and frozen checksum baseline *before* any
regeneration, regenerates only into a disposable directory, and reports
PASS / FAIL / INCOMPLETE with exit codes 0 / 1 / 2.

Partial or skipped modes never qualify Q-FIXTURE.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

SURFACES = [
    "build", "html", "dev", "list", "taxonomy", "related", "sitemap",
    "rss", "atom", "pagefind", "llms_txt", "llms_full", "mirror", "og",
    "jsonld", "index_exports", "assets", "logs_cache", "npm_tarball",
    "deploy_cache",
]
EXTRA_SURFACES = {"routes", "robots"}
ALLOWED_SURFACES = set(SURFACES) | EXTRA_SURFACES

STATUSES = {"APPROVED", "CANDIDATE", "CONFLICT"}
EXPECTATIONS = {
    "PRESENT", "ABSENT", "ERROR", "WARN", "STUB", "DEV_ONLY", "MASK",
    "PRUNE", "NO_ROUTE", "STABLE", "CHANGED", "INCOMPLETE", "NOT_VERIFIED",
    "CANDIDATE_A", "CANDIDATE_B", "CANDIDATE_C", "CANDIDATE", "CONFLICT",
}
AUTHORITY_STATUSES = {"APPROVED", "OPEN", "CONFLICT", "SUPERSEDED", "CONTEXT"}
GATE_READINESS = {"READY", "INPUTS_READY", "MISSING", "BLOCKED"}
SCOPE_STATUSES = {"COVERED", "PARTIAL", "NOT_COVERED", "OUT_OF_Q_FIXTURE_SCOPE"}
VOLATILE = {"SHA256SUMS", "validation.json", "validation.log", "reproducibility.log"}
EXCLUDED_FROM_SUMS = VOLATILE | {"FROZEN-BASELINE.json"}
SECRET_PATTERNS = [
    re.compile(r"AKIA[0-9A-Z]{16}"),
    re.compile(r"gh[pousr]_[A-Za-z0-9]{20,}"),
    re.compile(r"sk-[A-Za-z0-9]{20,}"),
    re.compile(r"xox[abp]-[A-Za-z0-9-]{10,}"),
    re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----"),
    re.compile(r"eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\."),
]
EXPECTED_RESTORED_PAIRS = {
    ("SP-02", "FX-CFG-UNKNOWN-KEY"),
    ("SP-02", "FX-CFG-BAD-YAML"),
    ("SP-02", "FX-CFG-MISSING-ROOT"),
    ("SP-02", "FX-CFG-EMPTY-ROOT"),
    ("SP-04", "FX-TRANS-V1"),
    ("SP-04", "FX-TRANS-V2"),
    ("SP-04", "FX-TRANS-V3"),
    ("SP-06", "FX-LANG-MULTI-PREFIX"),
    ("SP-06", "FX-BASE-URLS"),
    ("SP-06", "FX-TRANS-V1"),
    ("SP-06", "FX-TRANS-V2"),
    ("SP-06", "FX-TRANS-V3"),
    ("SP-07-INCR", "FX-SCALE-300"),
    ("SP-07-INCR", "FX-TRANS-V1"),
    ("SP-07-INCR", "FX-TRANS-V2"),
    ("SP-07-INCR", "FX-TRANS-V3"),
    ("SP-07-INCR", "FX-DETERMINISM"),
    ("SP-09", "FX-STATE-PUBLIC"),
    ("SP-09", "FX-LANG-MULTI-PREFIX"),
}
FREEZE_FILES = {
    "fixture-manifest.tsv": "freeze_target_manifest_sha256",
    "expected-outcomes.tsv": "freeze_target_outcomes_sha256",
    "surface-contract.tsv": "freeze_target_surface_contract_sha256",
    "gate-outcome-coverage.tsv": "freeze_target_gate_outcome_sha256",
}
SITE_CONTAINERS = {
    "SP-01": ["SITE-SINGLE-EN", "SITE-MULTI-EN-JA", "SITE-UPGRADE"],
    "SP-08": ["SITE-UPGRADE"],
    "SP-09": ["SITE-MULTI-EN-JA"],
    "SP-11": ["SITE-MULTI-EN-JA", "SITE-SCALE-300"],
}
NEGATIVE_SYMLINKS = {
    "sites/attach-symlink-out/content/posts/symlink-out/escape.pdf",
    "sites/diag-symlink-content/content/posts/link.md",
    "sites/attach-root-symlink/content",
}


class Checker:
    def __init__(self) -> None:
        self.checks: list[dict] = []
        self.symlink_flattened = False
        self.symlink_missing = False

    def check(self, name: str, ok: bool, detail: str = "") -> None:
        self.checks.append({"name": name, "ok": bool(ok), "detail": detail,
                            "kind": "check"})

    def skip(self, name: str, detail: str) -> None:
        self.checks.append({"name": name, "ok": True, "detail": detail,
                            "kind": "incomplete"})

    def failed(self) -> list[dict]:
        return [c for c in self.checks if not c["ok"]]

    def incomplete(self) -> list[dict]:
        return [c for c in self.checks if c["kind"] == "incomplete"]

    @property
    def status(self) -> str:
        if self.failed():
            return "FAIL"
        if self.incomplete():
            return "INCOMPLETE"
        return "PASS"

    @property
    def exit_code(self) -> int:
        return {"PASS": 0, "FAIL": 1, "INCOMPLETE": 2}[self.status]


def sha256_bytes(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def sha256_text(text: str) -> str:
    return sha256_bytes(text.encode("utf-8"))


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(65536), b""):
            digest.update(chunk)
    return digest.hexdigest()


def load_tsv(path: Path) -> list[dict]:
    lines = path.read_text(encoding="utf-8").splitlines()
    header = lines[0].split("\t")
    return [dict(zip(header, line.split("\t"))) for line in lines[1:] if line]


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def tree_inventory(base: Path) -> list[tuple[str, str, int]]:
    entries: list[tuple[str, str, int]] = []
    for path in sorted(base.rglob("*")):
        rel = path.relative_to(base).as_posix()
        if path.is_symlink():
            link_type = "dir" if path.resolve().is_dir() else "file"
            entries.append((rel, f"link:{link_type}:{os.readlink(path)}", 0))
        elif path.is_file():
            entries.append((rel, sha256_file(path), path.stat().st_size))
    return entries


def tree_digest(entries: list[tuple[str, str, int]]) -> str:
    digest = hashlib.sha256()
    for rel, value, size in entries:
        digest.update(f"{rel}\t{value}\t{size}\n".encode("utf-8"))
    return digest.hexdigest()


def git(root: Path, *args: str) -> subprocess.CompletedProcess:
    return subprocess.run(["git", "-C", str(root), *args],
                          capture_output=True, text=True)


def git_show(root: Path, commit: str, path: str) -> str | None:
    proc = git(root, "show", f"{commit}:{path}")
    return proc.stdout if proc.returncode == 0 else None


def repo_relative(root: Path) -> str | None:
    proc = git(root, "rev-parse", "--show-toplevel")
    if proc.returncode != 0:
        return None
    top = Path(proc.stdout.strip()).resolve()
    try:
        return root.resolve().relative_to(top).as_posix()
    except ValueError:
        return None


def extract_section(text: str, heading: str) -> str | None:
    lines = text.splitlines()
    start = None
    level = 0
    for i, line in enumerate(lines):
        if line.startswith("#") and heading in line:
            start = i
            level = len(line) - len(line.lstrip("#"))
            break
    if start is None:
        return None
    end = len(lines)
    for j in range(start + 1, len(lines)):
        if lines[j].startswith("#"):
            this_level = len(lines[j]) - len(lines[j].lstrip("#"))
            if this_level <= level:
                end = j
                break
    return "\n".join(lines[start:end])


# ---------------------------------------------------------------------------
# preflight and baseline
# ---------------------------------------------------------------------------

def check_preflight(v: Checker, root: Path) -> None:
    temp = Path(tempfile.mkdtemp(prefix=".qfix-preflight-", dir=str(root.parent)))
    try:
        target = temp / "target"
        target.write_text("x", encoding="utf-8")
        link = temp / "link"
        os.symlink("target", link)
        v.check("preflight.symlink_capability",
                link.is_symlink() and os.readlink(link) == "target",
                "checkout preserves symlinks")
        v.check("preflight.symlink_read", link.read_text(encoding="utf-8") == "x",
                "symlink target readable")
    except OSError as exc:
        v.skip("preflight.symlink_capability", f"symlink unavailable: {exc}")
    finally:
        shutil.rmtree(temp, ignore_errors=True)

    links_path = root / "SYMLINKS.tsv"
    if not links_path.is_file():
        v.check("preflight.symlink_manifest", False, "SYMLINKS.tsv missing")
    else:
        rows = load_tsv(links_path)
        flattened = []
        missing = []
        for row in rows:
            path = root / "fixtures" / row["path"]
            if path.is_symlink():
                continue
            if path.exists():
                flattened.append(row["path"])
            else:
                missing.append(row["path"])
        v.symlink_flattened = bool(flattened)
        v.symlink_missing = bool(missing)
        if flattened:
            v.skip("symlink.environment",
                   f"flattened symlink checkout; qualification INCOMPLETE ({len(flattened)} paths)")
        else:
            v.check("symlink.environment", True, "symlinks preserved")
        v.check("symlink.fixture_missing", not missing, f"missing={missing[:3]}")

    rel = repo_relative(root)
    if rel is None:
        v.skip("preflight.git", "not inside a git worktree")
    else:
        v.check("preflight.git", True, rel)


def check_baseline(v: Checker, root: Path, baseline: dict, allow_dirty: bool) -> None:
    required = {
        "review_target", "review_target_tree_sha256",
        "review_target_sha256sums_sha256", "baseline_tree_sha256",
        "baseline_sha256sums_sha256", "fixtures", "outcomes", "authority_refs",
        "files", "symlinks",
    }
    v.check("baseline.keys", required <= set(baseline),
            f"missing={sorted(required - set(baseline))}")

    rel = repo_relative(root)
    evidence_path = baseline.get("evidence_path", "")
    target = baseline.get("review_target", "")
    if rel is None:
        v.skip("baseline.review_target", "not inside a git worktree")
    else:
        old_tree = git_show(root, target, f"{evidence_path}/TREE-SHA256")
        old_sums = git_show(root, target, f"{evidence_path}/SHA256SUMS")
        v.check("baseline.review_target_commit",
                git(root, "cat-file", "-e", f"{target}^{{commit}}").returncode == 0,
                target)
        v.check("baseline.review_target_tree",
                old_tree is not None
                and old_tree.split()[0] == baseline.get("review_target_tree_sha256"),
                baseline.get("review_target_tree_sha256", ""))
        v.check("baseline.review_target_sums",
                old_sums is not None
                and sha256_text(old_sums) == baseline.get("review_target_sha256sums_sha256"),
                baseline.get("review_target_sha256sums_sha256", ""))
        if not allow_dirty:
            status = git(root, "status", "--porcelain", "--", rel)
            dirty = [
                line for line in status.stdout.splitlines()
                if not any(line.endswith(name) for name in VOLATILE)
            ]
            v.check("baseline.clean_worktree", not dirty,
                    "\n".join(dirty)[:200])
            tracked = git(root, "ls-files", "--error-unmatch",
                          "FROZEN-BASELINE.json")
            v.check("baseline.tracked", tracked.returncode == 0,
                    "FROZEN-BASELINE.json is committed")

    entries = tree_inventory(root / "fixtures")
    digest = tree_digest(entries)
    if v.symlink_flattened:
        v.skip("baseline.tree",
               "tree digest differs because symlinks are flattened; INCOMPLETE")
    else:
        v.check("baseline.tree", digest == baseline.get("baseline_tree_sha256"),
                f"{digest} == {baseline.get('baseline_tree_sha256')}")
    sums = root / "SHA256SUMS"
    v.check("baseline.sums",
            sums.is_file() and sha256_file(sums) == baseline.get("baseline_sha256sums_sha256"),
            sha256_file(sums) if sums.is_file() else "missing")


def check_freeze(v: Checker, root: Path, baseline: dict) -> None:
    required = {
        "freeze_target", "freeze_target_tree_sha256",
        "freeze_target_manifest_sha256", "freeze_target_outcomes_sha256",
        "freeze_target_surface_contract_sha256",
        "freeze_target_gate_outcome_sha256", "freeze_target_gate_outcome_rows",
        "execution_contract_rows",
    }
    v.check("freeze.keys", required <= set(baseline),
            f"missing={sorted(required - set(baseline))}")
    entries = tree_inventory(root / "fixtures")
    if v.symlink_flattened:
        v.skip("freeze.tree", "symlink checkout flattened; tree digest is INCOMPLETE")
    else:
        v.check("freeze.tree", tree_digest(entries) == baseline.get("freeze_target_tree_sha256"),
                baseline.get("freeze_target_tree_sha256", ""))
    for name, key in FREEZE_FILES.items():
        v.check(f"freeze.file[{name}]",
                sha256_file(root / name) == baseline.get(key), name)
    rows = len(load_tsv(root / "gate-outcome-coverage.tsv"))
    v.check("freeze.gate_outcome_rows",
            rows == baseline.get("freeze_target_gate_outcome_rows") == 1012,
            f"rows={rows}")
    evidence_path = baseline.get("evidence_path", "")
    target = baseline.get("freeze_target", "")
    for name, key in FREEZE_FILES.items():
        old = git_show(root, target, f"{evidence_path}/{name}")
        v.check(f"freeze.git[{name}]",
                old is not None and sha256_text(old) == baseline.get(key), name)
    v.check("freeze.execution_rows",
            baseline.get("execution_contract_rows") == 25,
            f"rows={baseline.get('execution_contract_rows')}")


def check_execution_inputs(v: Checker, root: Path, manifest: list[dict],
                           outcomes: list[dict], gate_outcomes: list[dict],
                           execution: list[dict]) -> None:
    ids = {row["fixture_id"] for row in manifest}
    classes = {"MANDATORY_EXECUTION_INPUT", "RETAINED_NAVIGATION_ACCEPTANCE",
               "CANDIDATE_PROBE_HANDOFF"}
    statuses = {"REQUIRED", "HANDOFF"}
    v.check("execution_input.rows", len(execution) == 25, f"rows={len(execution)}")
    v.check("execution_input.unique_ids",
            len({r["contract_id"] for r in execution}) == len(execution),
            "unique contract IDs")
    v.check("execution_input.fixtures_known",
            all(r["fixture_id"] in ids for r in execution),
            "all execution inputs exist in the frozen manifest")
    v.check("execution_input.classes",
            all(r["input_class"] in classes for r in execution),
            "declared input classes")
    v.check("execution_input.statuses",
            all(r["status"] in statuses for r in execution),
            "declared execution statuses")

    pairs = {(r["gate"], r["fixture_id"]) for r in execution}
    v.check("execution_input.restored", EXPECTED_RESTORED_PAIRS <= pairs,
            f"missing={sorted(EXPECTED_RESTORED_PAIRS - pairs)}")
    map_pairs = {(r["gate"], r["fixture_id"]) for r in gate_outcomes}
    independent = {p for p in EXPECTED_RESTORED_PAIRS if p not in map_pairs}
    v.check("execution_input.independent", independent == EXPECTED_RESTORED_PAIRS,
            f"still_derived={sorted(EXPECTED_RESTORED_PAIRS - independent)}")

    incr_required = [r for r in execution if r["gate"] == "SP-07-INCR"
                     and r["input_class"] == "MANDATORY_EXECUTION_INPUT"
                     and r["acceptance_plan"].strip()]
    incr_candidate = [r for r in execution if r["gate"] == "SP-07-INCR"
                      and r["input_class"] == "CANDIDATE_PROBE_HANDOFF"
                      and r["status"] == "HANDOFF"]
    v.check("execution_input.incr", len(incr_required) >= 5 and bool(incr_candidate),
            f"required={len(incr_required)} candidate={len(incr_candidate)}")

    nav = [r for r in execution if r["gate"] == "SP-09"
           and r["input_class"] == "RETAINED_NAVIGATION_ACCEPTANCE"
           and r["acceptance_plan"].strip()]
    routers = [r for r in execution if r["gate"] == "SP-09"
               and r["fixture_id"].startswith("FX-ROUTER-")
               and r["input_class"] == "CANDIDATE_PROBE_HANDOFF"
               and r["status"] == "HANDOFF"]
    v.check("execution_input.sp09", len(nav) >= 2 and len(routers) == 4,
            f"retained={len(nav)} routers={len(routers)}")
    gates = load_tsv(root / "gate-coverage.tsv")
    sp09 = next(r for r in gates if r["gate"] == "SP-09")
    required_sp09 = {x for x in sp09["required_fixtures"].split(",") if x}
    v.check("execution_input.sp09_no_c3_required",
            not any(x.startswith("FX-ROUTER-") for x in required_sp09),
            f"required={sorted(required_sp09)}")

    for row in execution:
        if row["input_class"] != "CANDIDATE_PROBE_HANDOFF":
            continue
        binding = any(
            m["gate"] == row["gate"] and m["fixture_id"] == row["fixture_id"]
            and m["classification"] == "BINDING_ACCEPTANCE"
            for m in gate_outcomes
        )
        v.check(f"execution_input.handoff_not_binding[{row['contract_id']}]",
                row["status"] == "HANDOFF" and not binding,
                row["fixture_id"])


# ---------------------------------------------------------------------------
# structure, outcomes and gates
# ---------------------------------------------------------------------------

def check_structure(v: Checker, root: Path, manifest: list[dict], outcomes: list[dict],
                    authority: list[dict], baseline: dict) -> None:
    v.check("manifest.rows", len(manifest) == baseline["fixtures"],
            f"{len(manifest)} == {baseline['fixtures']}")
    ids = [row["fixture_id"] for row in manifest]
    v.check("manifest.unique_ids", len(ids) == len(set(ids)),
            f"duplicates={len(ids) - len(set(ids))}")
    v.check("manifest.executable_column",
            all(row.get("executable") in {"YES", "NO"} for row in manifest),
            "YES/NO only")
    site_rows = [row for row in manifest if row["fixture_id"].startswith("SITE-")]
    v.check("manifest.site_containers",
            all(row["executable"] == "NO" for row in site_rows)
            and all(row["executable"] == "YES" for row in manifest
                    if row["fixture_id"] not in {r["fixture_id"] for r in site_rows}),
            "only SITE-* rows are inventory-only")

    v.check("outcomes.rows", len(outcomes) == baseline["outcomes"],
            f"{len(outcomes)} == {baseline['outcomes']}")
    oids = [row["outcome_id"] for row in outcomes]
    v.check("outcomes.unique_ids", len(oids) == len(set(oids)),
            f"duplicates={len(oids) - len(set(oids))}")
    v.check("outcomes.known_fixtures", all(row["fixture_id"] in ids for row in outcomes),
            "every outcome names a manifest fixture")

    executable = {row["fixture_id"] for row in manifest if row["executable"] == "YES"}
    with_outcome = {row["fixture_id"] for row in outcomes}
    missing = sorted(executable - with_outcome)
    v.check("outcomes.executable_coverage", not missing, f"missing={missing}")
    extra = sorted(with_outcome - executable)
    v.check("outcomes.no_container_outcomes", not extra, f"extra={extra}")

    authority_ids = {row["ref_id"] for row in authority}
    unknown = sorted({row["authority_ref"] for row in outcomes} - authority_ids)
    v.check("outcomes.authority_known", not unknown, f"unknown={unknown}")
    v.check("outcomes.status_vocabulary",
            all(row["status"] in STATUSES for row in outcomes),
            "APPROVED/CANDIDATE/CONFLICT only")
    v.check("outcomes.expectation_vocabulary",
            all(row["expectation"] in EXPECTATIONS for row in outcomes),
            "declared vocabulary only")

    keys = [(row["fixture_id"], row["surface"], row["expectation"]) for row in outcomes]
    v.check("outcomes.no_duplicate_key", len(keys) == len(set(keys)),
            f"duplicates={len(keys) - len(set(keys))}")

    contract = load_tsv(root / "surface-contract.tsv")
    contract_ids = [row["fixture_id"] for row in contract]
    v.check("surface_contract.unique_fixtures",
            len(contract_ids) == len(set(contract_ids)),
            f"duplicates={len(contract_ids) - len(set(contract_ids))}")
    duplicate_surfaces = [
        row["fixture_id"] for row in contract
        if len(row["required_surfaces"].split(";")) != len(set(row["required_surfaces"].split(";")))
    ]
    v.check("surface_contract.unique_surfaces", not duplicate_surfaces,
            f"duplicates={duplicate_surfaces[:3]}")
    contract_map = {row["fixture_id"]: set(row["required_surfaces"].split(";"))
                    for row in contract}
    v.check("surface_contract.executable_coverage",
            set(contract_map) == executable,
            f"missing={sorted(executable - set(contract_map))} extra={sorted(set(contract_map) - executable)}")
    for fixture in sorted(executable):
        actual = {row["surface"] for row in outcomes if row["fixture_id"] == fixture}
        expected = contract_map.get(fixture, set())
        v.check(f"surface_contract.exact[{fixture}]", actual == expected,
                f"actual={sorted(actual)} expected={sorted(expected)}")
    for row in manifest:
        if row["family"] == "state" and row["executable"] == "YES":
            actual = {r["surface"] for r in outcomes if r["fixture_id"] == row["fixture_id"]}
            v.check(f"state.all_surfaces[{row['fixture_id']}]",
                    actual == set(SURFACES),
                    f"count={len(actual)}")

    # gate references and fixture-to-gate consistency
    gates = load_tsv(root / "gate-coverage.tsv")
    gate_ids = {row["gate"] for row in gates}
    bad_gates = sorted({
        gate for row in manifest for gate in row["gates"].split(",") if gate and gate not in gate_ids
    })
    v.check("manifest.gate_known", not bad_gates, f"unknown={bad_gates}")
    for row in manifest:
        if row["executable"] != "YES":
            continue
        fixture_gates = {g for g in row["gates"].split(",") if g}
        outcome_gates = {
            g for o in outcomes if o["fixture_id"] == row["fixture_id"]
            for g in o["gates"].split(",") if g
        }
        if row["family"] == "state":
            v.check(f"gate.consistency[{row['fixture_id']}]",
                    fixture_gates == outcome_gates,
                    f"fixture={sorted(fixture_gates)} outcome={sorted(outcome_gates)}")
        else:
            v.check(f"gate.consistency[{row['fixture_id']}]",
                    outcome_gates <= fixture_gates,
                    f"fixture={sorted(fixture_gates)} outcome={sorted(outcome_gates)}")

    # authority status compatibility
    authority_status = {row["ref_id"]: row["authority_status"] for row in authority}
    for row in outcomes:
        status = authority_status.get(row["authority_ref"])
        if row["status"] == "APPROVED":
            ok = status in {"APPROVED", "CONTEXT"}
        elif row["status"] == "CANDIDATE":
            ok = status == "OPEN"
        else:
            ok = status == "CONFLICT"
        v.check(f"authority.compat[{row['outcome_id']}]", ok,
                f"{row['status']} vs {status}")

    v.check("candidates.od05", any(
        row["fixture_id"] == "FX-ATTACH-OK" and row["status"] == "CANDIDATE"
        for row in outcomes), "ICR-OD-05 candidate scenarios")
    v.check("candidates.od08", any(
        row["fixture_id"] == "FX-INCREMENTAL-DEFAULT" and row["status"] == "CANDIDATE"
        for row in outcomes), "ICR-OD-08 candidate scenarios")
    v.check("candidates.od10", any(
        row["fixture_id"].startswith("FX-ROUTER-") and row["status"] == "CANDIDATE"
        for row in outcomes), "ICR-OD-10 candidate scenarios")
    v.check("conflict.noindex_taxonomy", any(
        row["fixture_id"] == "FX-STATE-NOINDEX"
        and row["surface"] == "taxonomy"
        and row["status"] == "CONFLICT"
        and row["expectation"] == "CONFLICT"
        for row in outcomes), "traceable OD-03 conflict record")
    v.check("conflict.noindex_taxonomy_approved", any(
        row["fixture_id"] == "FX-STATE-NOINDEX"
        and row["surface"] == "taxonomy"
        and row["status"] == "APPROVED"
        and row["expectation"] == "ABSENT"
        for row in outcomes), "OD-C taxonomy exclusion")
    v.check("not_verified.og", any(
        row["surface"] == "og" and row["expectation"] == "NOT_VERIFIED"
        for row in outcomes), "OG OCR limitation preserved")
    v.check("not_verified.legacy_guid", any(
        row["fixture_id"] == "FX-FEED-LEGACY-GUID"
        and row["expectation"] == "NOT_VERIFIED"
        for row in outcomes), "serializer-dependent migration preserved")


def classify_outcome(outcome: dict) -> str:
    if outcome["status"] == "CANDIDATE" or outcome["expectation"].startswith("CANDIDATE"):
        return "CANDIDATE_PROBE"
    if outcome["status"] == "CONFLICT" or outcome["expectation"] == "CONFLICT":
        return "CONFLICT_HISTORY"
    if outcome["expectation"] == "NOT_VERIFIED":
        return "NOT_VERIFIED"
    return "BINDING_ACCEPTANCE"


def expand_sites(fixtures: set[str], site_expansion: list[dict], gate: str) -> set[str]:
    expanded = {f for f in fixtures if not f.startswith("SITE-")}
    for row in site_expansion:
        if row["gate"] == gate and row["site_fixture"] in fixtures:
            expanded.add(row["expanded_fixture"])
    return expanded


def check_gates(v: Checker, root: Path, manifest: list[dict], outcomes: list[dict],
                gate_outcomes: list[dict], site_expansion: list[dict]) -> None:
    gates = load_tsv(root / "gate-coverage.tsv")
    v.check("gates.rows", len(gates) == 16, f"rows={len(gates)}")
    v.check("gates.readiness", all(row["readiness"] in GATE_READINESS for row in gates),
            "declared readiness vocabulary")
    ids = {row["fixture_id"] for row in manifest}
    executable = {row["fixture_id"] for row in manifest if row["executable"] == "YES"}
    candidate_fixtures = {
        row["fixture_id"] for row in manifest if row["status"] == "CANDIDATE"
    }

    # SITE expansion must be complete and unambiguous
    derived_by_gate = {}
    for outcome in outcomes:
        for gate in outcome["gates"].split(","):
            if gate:
                derived_by_gate.setdefault(gate, set()).add(outcome["fixture_id"])
    expected_expansion = set()
    for gate, sites in SITE_CONTAINERS.items():
        derived = derived_by_gate.get(gate, set())
        for site_id in sites:
            site = next((r for r in manifest if r["fixture_id"] == site_id), None)
            if site is None:
                continue
            prefix = site["path"].rstrip("/") + "/"
            for fixture in manifest:
                if (fixture["fixture_id"] in derived
                        and (fixture["path"] == site["path"]
                             or fixture["path"].startswith(prefix))):
                    expected_expansion.add((gate, site_id, fixture["fixture_id"]))
    actual_expansion = {(r["gate"], r["site_fixture"], r["expanded_fixture"])
                        for r in site_expansion}
    v.check("site_expansion.exact", expected_expansion == actual_expansion,
            f"missing={sorted(expected_expansion - actual_expansion)[:3]} extra={sorted(actual_expansion - expected_expansion)[:3]}")
    v.check("site_expansion.unique", len(actual_expansion) == len(site_expansion),
            f"rows={len(site_expansion)}")

    # Gate -> Fixture -> Outcome map is exact and unique
    map_keys = [(r["gate"], r["fixture_id"], r["outcome_id"]) for r in gate_outcomes]
    v.check("gate_outcome.unique", len(map_keys) == len(set(map_keys)),
            f"duplicates={len(map_keys) - len(set(map_keys))}")
    expected_map = {}
    for outcome in outcomes:
        for gate in outcome["gates"].split(","):
            if gate:
                expected_map[(gate, outcome["fixture_id"], outcome["outcome_id"])] = (
                    classify_outcome(outcome), outcome["expectation"], outcome["status"]
                )
    actual_map = {
        (r["gate"], r["fixture_id"], r["outcome_id"]):
        (r["classification"], r["expectation"], r["status"])
        for r in gate_outcomes
    }
    v.check("gate_outcome.exact", expected_map == actual_map,
            f"missing={len(set(expected_map) - set(actual_map))} extra={len(set(actual_map) - set(expected_map))}")
    v.check("gate_outcome.classification",
            all(actual_map[k][0] == expected_map[k][0]
                for k in set(expected_map) & set(actual_map)),
            "classification matches status/expectation")

    sp_covered = set()
    for row in gates:
        gate = row["gate"]
        required = {x for x in row["required_fixtures"].split(",") if x}
        optional = {x for x in row["optional_fixtures"].split(",") if x}
        v.check(f"gates.fixtures_known[{gate}]",
                (required | optional) <= ids,
                f"unknown={sorted((required | optional) - ids)}")

        if gate == "Q-FIXTURE":
            expected_required = executable - candidate_fixtures
            expected_optional = executable & candidate_fixtures
            v.check("gates.qfix.required", required == expected_required,
                    f"missing={sorted(expected_required - required)[:3]}")
            v.check("gates.qfix.optional", optional == expected_optional,
                    f"missing={sorted(expected_optional - optional)[:3]}")
            continue
        if gate in {"Q-PKG", "Q-SP"}:
            continue

        map_rows = [r for r in gate_outcomes if r["gate"] == gate]
        derived = {r["fixture_id"] for r in map_rows}
        expected_required = {r["fixture_id"] for r in map_rows
                             if r["classification"] != "CANDIDATE_PROBE"}
        expected_optional = derived - expected_required
        expanded_required = expand_sites(required, site_expansion, gate)
        expanded_optional = expand_sites(optional, site_expansion, gate)
        v.check(f"gates.required_exact[{gate}]", expanded_required == expected_required,
                f"missing={sorted(expected_required - expanded_required)[:4]} extra={sorted(expanded_required - expected_required)[:4]}")
        v.check(f"gates.optional_exact[{gate}]", expanded_optional == expected_optional,
                f"missing={sorted(expected_optional - expanded_optional)[:4]} extra={sorted(expanded_optional - expected_optional)[:4]}")
        v.check(f"gates.required_not_candidate[{gate}]",
                not (expanded_required & candidate_fixtures),
                f"candidate_required={sorted(expanded_required & candidate_fixtures)}")
        v.check(f"gates.counts[{gate}]",
                int(row["binding_outcomes"]) == sum(1 for r in map_rows if r["classification"] == "BINDING_ACCEPTANCE")
                and int(row["candidate_outcomes"]) == sum(1 for r in map_rows if r["classification"] == "CANDIDATE_PROBE")
                and int(row["conflict_outcomes"]) == sum(1 for r in map_rows if r["classification"] == "CONFLICT_HISTORY")
                and int(row["not_verified_outcomes"]) == sum(1 for r in map_rows if r["classification"] == "NOT_VERIFIED"),
                gate)
        sp_covered |= expanded_required | expanded_optional

    # Q-FIXTURE global coverage never substitutes for individual SP coverage
    v.check("gates.sp_coverage", executable <= sp_covered,
            f"uncovered={sorted(executable - sp_covered)}")

    by_gate = {row["gate"]: row for row in gates}
    qpkg = by_gate["Q-PKG"]["requirement"]
    v.check("gates.qpkg.semantics",
            "C1 is the general" in qpkg and "SP-08" in qpkg and "independent" in qpkg,
            qpkg)
    sp09 = by_gate["SP-09"]["requirement"]
    v.check("gates.sp09.semantics",
            "C1" in sp09 and "C3" in sp09 and "never a minimum-PoC prerequisite" in sp09,
            sp09)
    incr = by_gate["SP-07-INCR"]["requirement"]
    v.check("gates.incr.semantics",
            "starts after" in incr and "final acceptance" in incr,
            incr)
    qfix = by_gate["Q-FIXTURE"]["requirement"]
    v.check("gates.qfix.no_candidate_dependency",
            "no candidate" in qfix and "never a substitute" in qfix, qfix)


def check_scope(v: Checker, root: Path, manifest: list[dict], outcomes: list[dict]) -> None:
    rows = load_tsv(root / "scope-coverage.tsv")
    v.check("scope.rows", len(rows) >= 20, f"rows={len(rows)}")
    ids = {row["fixture_id"] for row in manifest}
    v.check("scope.status_vocabulary",
            all(row["status"] in SCOPE_STATUSES for row in rows),
            "declared scope statuses")
    remove_rows = [row for row in rows if row["decision"].startswith("REMOVE")]
    v.check("scope.remove_rows", len(remove_rows) >= 7,
            f"remove_rows={len(remove_rows)}")
    for row in rows:
        if row["status"] == "OUT_OF_Q_FIXTURE_SCOPE":
            v.check(f"scope.out_of_scope[{row['feature_id']}]",
                    not row["fixture_id"], "no fixture claimed")
            continue
        v.check(f"scope.fixture_known[{row['feature_id']}]",
                row["fixture_id"] in ids, row["fixture_id"])
        if row["status"] in {"COVERED", "PARTIAL"}:
            matching = [
                o for o in outcomes
                if o["fixture_id"] == row["fixture_id"]
                and o["expectation"] == row["expectation"]
            ]
            v.check(f"scope.outcome[{row['feature_id']}]", bool(matching),
                    f"{row['fixture_id']} {row['expectation']}")
        if row["decision"].startswith("REMOVE") and row["status"] == "COVERED":
            v.check(f"scope.remove_absence[{row['feature_id']}]",
                    row["expectation"] in {"ABSENT", "ERROR"},
                    row["expectation"])


# ---------------------------------------------------------------------------
# authority
# ---------------------------------------------------------------------------

def check_authority(v: Checker, root: Path, authority: list[dict],
                    baseline: dict) -> None:
    v.check("authority.rows", len(authority) == baseline["authority_refs"],
            f"{len(authority)} == {baseline['authority_refs']}")
    v.check("authority.unique_refs",
            len({row["ref_id"] for row in authority}) == len(authority),
            "unique refs")
    v.check("authority.status_vocabulary",
            all(row["authority_status"] in AUTHORITY_STATUSES for row in authority),
            "declared authority statuses")
    verified = 0
    unverified = []
    for row in authority:
        kind = row["source_kind"]
        ref = row["ref_id"]
        if kind == "tsv":
            text = git_show(root, row["source_ref"], row["source_path"])
            if text is None:
                unverified.append(ref)
                continue
            line = next((ln for ln in text.splitlines()
                         if ln.split("\t", 1)[0] == row["selector"]), None)
            v.check(f"authority.row[{ref}]", line is not None
                    and sha256_text(line) == row["row_sha256"], row["selector"])
            verified += 1
        elif kind == "section":
            text = git_show(root, row["source_ref"], row["source_path"])
            if text is None:
                unverified.append(ref)
                continue
            section = extract_section(text, row["selector"])
            v.check(f"authority.section[{ref}]", section is not None
                    and sha256_text(section) == row["row_sha256"], row["selector"])
            verified += 1
        elif kind == "comment":
            path = root / row["source_path"]
            v.check(f"authority.comment[{ref}]", path.is_file()
                    and sha256_text(read_text(path)) == row["row_sha256"],
                    row["selector"])
            verified += 1
        elif kind in {"open-decision", "conflict-marker", "commit"}:
            v.check(f"authority.marker[{ref}]", bool(row["row_sha256"]), kind)
            verified += 1
        else:
            v.check(f"authority.kind[{ref}]", False, kind)
    if unverified:
        v.skip("authority.git_readback", f"unverified={unverified[:3]}")
    v.check("authority.verified_count", verified + len(unverified) == len(authority),
            f"verified={verified}/{len(authority)}")

    source = load_tsv(root / "authority" / "owner-comments" / "SOURCE.tsv")
    for row in source:
        path = root / "authority" / "owner-comments" / f"{row['comment_id']}.md"
        v.check(f"authority.comment_source[{row['comment_id']}]",
                path.is_file() and sha256_file(path) == row["sha256"],
                row["comment_id"])


# ---------------------------------------------------------------------------
# semantics
# ---------------------------------------------------------------------------

def check_single(v: Checker, root: Path) -> None:
    base = root / "fixtures" / "sites" / "single-en"
    v.check("single.no_locale_dirs",
            not (base / "content" / "en").exists()
            and not (base / "content" / "ja").exists(),
            "single-language layout")
    hello = read_text(base / "content" / "posts" / "hello-world.md")
    v.check("single.public", "POC_SENTINEL_POS_HTML" in hello, "public fixture")
    for name, flag in (("unlisted-post", "unlisted: true"),
                       ("noindex-post", "noindex: true"),
                       ("private-post", "private: true"),
                       ("draft-post", "draft: true")):
        v.check(f"single.{name}", flag in read_text(
            base / "content" / "posts" / f"{name}.md"), flag)
    v.check("single.scheduled", "published: 2027-01-01T00:00:00Z" in read_text(
        base / "content" / "posts" / "scheduled-post.md"), "future date")
    v.check("single.expired", "expiresAt: 2026-06-01T00:00:00Z" in read_text(
        base / "content" / "posts" / "expired-post.md"), "past expiry")
    bundle = base / "content" / "posts" / "bundle-post"
    v.check("single.bundle", (bundle / "index.md").is_file()
            and (bundle / "notes.pdf").is_file()
            and (bundle / "diagram.svg").is_file(), "page bundle")
    v.check("single.nested", (base / "content" / "posts" / "nested" / "2026"
                              / "deep" / "deep-path.md").is_file(), "nested path")
    v.check("single.page", (base / "content" / "pages" / "about.md").is_file(),
            "pages collection")
    ext = read_text(base / "content" / "posts" / "markdown-extensions.md")
    v.check("single.markdown_ext", ":::note" in ext and "$E=mc^2$" in ext
            and "```mermaid" in ext, "callout/math/mermaid")
    v.check("single.alias", "alias: \"/posts/old-aliased/\"" in read_text(
        base / "content" / "posts" / "aliased.md"), "alias stub")


def check_multi(v: Checker, root: Path) -> None:
    base = root / "fixtures" / "sites" / "multi-en-ja"
    v.check("multi.locale_dirs",
            (base / "content" / "en" / "posts").is_dir()
            and (base / "content" / "ja" / "posts").is_dir(), "en + ja")
    config = read_text(base / "suntory.yaml")
    v.check("multi.default_en", 'defaultLocale: "en"' in config, "default en")
    v.check("multi.default_ja", 'defaultLocale: "ja"' in read_text(
        root / "fixtures" / "sites" / "multi-default-ja" / "suntory.yaml"),
        "configurable default ja")
    v.check("base.blog", 'base: "/blog/"' in read_text(
        root / "fixtures" / "sites" / "base-blog" / "suntory.yaml"), "/blog/ base")
    en_hello = read_text(base / "content" / "en" / "posts" / "hello-world.md")
    ja_hello = read_text(base / "content" / "ja" / "posts" / "hello-world.md")
    v.check("multi.translation_pair",
            'translationKey: "hello"' in en_hello
            and 'translationKey: "hello"' in ja_hello, "pair")
    v.check("multi.partial", not (base / "content" / "ja" / "posts" / "en-only.md").exists(),
            "no fake ja counterpart")
    v.check("multi.orphan", not (base / "content" / "en" / "posts" / "ja-orphan.md").exists(),
            "no fake en counterpart")
    v.check("multi.cross_locale_slug",
            'slug: "shared"' in read_text(base / "content" / "en" / "posts" / "shared-en.md")
            and 'slug: "shared"' in read_text(base / "content" / "ja" / "posts" / "shared-ja.md"),
            "cross-locale shared slug")
    tax = read_text(base / "content" / "data" / "taxonomies.yaml")
    v.check("taxonomy.shared_labels",
            '"AI"' in tax and '"人工知能"' in tax, "shared labels")
    v.check("taxonomy.ja_only", "kagaku:" in tax and "科学" in tax, "ja-only term")
    v.check("taxonomy.free_tag", "unregistered-tag" in en_hello, "free tag")


def check_taxonomy_negatives(v: Checker, root: Path) -> None:
    collision = read_text(root / "fixtures" / "sites" / "neg-tax-collision"
                          / "content" / "data" / "taxonomies.yaml")
    v.check("taxonomy.collision", collision.count("slug: ai") == 2,
            "two terms share ai")
    v.check("taxonomy.reserved", "slug: tags" in read_text(
        root / "fixtures" / "sites" / "neg-tax-reserved"
        / "content" / "data" / "taxonomies.yaml"), "reserved segment")
    v.check("taxonomy.empty", "labels: {}" in read_text(
        root / "fixtures" / "sites" / "tax-empty"
        / "content" / "data" / "taxonomies.yaml"), "empty term")


def check_cjk(v: Checker, root: Path) -> None:
    base = root / "fixtures" / "sites" / "cjk-zh-ja"
    v.check("cjk.ja", (base / "content" / "ja" / "posts" / "cjk-ja.md").is_file(), "ja")
    v.check("cjk.zh", (base / "content" / "zh" / "posts" / "cjk-zh.md").is_file(), "zh")
    queries = load_tsv(root / "fixtures" / "matrices" / "search-queries.tsv")
    v.check("cjk.queries", len(queries) == 4, f"queries={len(queries)}")
    v.check("cjk.isolation", all("zero" in q["isolation"] or "no cross-locale" in q["isolation"]
                                 for q in queries), "isolation assertions")
    xml = read_text(root / "fixtures" / "sites" / "multi-en-ja"
                    / "content" / "en" / "posts" / "xml-escape.md")
    v.check("cjk.xml_escape", "<script>" in xml and "</script>" in xml, "escaping fixture")


def check_legacy(v: Checker, root: Path) -> None:
    base = root / "fixtures" / "sites" / "legacy-protected"
    article = read_text(base / "content" / "posts" / "legacy-encrypted.md")
    v.check("legacy.article_encrypted", "encrypted: true" in article, "legacy flag")
    v.check("legacy.article_password",
            'password: "POC_SECRET_LEGACY_PASSWORD"' in article, "synthetic password")
    v.check("legacy.article_sentinels", all(
        s in article for s in ("POC_SENTINEL_NEG_BODY", "POC_SENTINEL_NEG_DESCRIPTION",
                               "POC_SENTINEL_NEG_TAG", "POC_SENTINEL_NEG_HINT",
                               "POC_SENTINEL_NEG_LOG")), "sentinels")
    gallery = base / "content" / "albums" / "legacy-gallery"
    v.check("legacy.gallery_manifest", "POC_SENTINEL_NEG_GALLERY_MANIFEST" in read_text(
        gallery / "urls.txt"), "manifest")
    v.check("legacy.gallery_cover", "POC_SENTINEL_NEG_GALLERY_COVER" in read_text(
        gallery / "cover.svg"), "cover")
    v.check("legacy.gallery_original", "POC_SENTINEL_NEG_ATTACHMENT" in read_text(
        gallery / "originals" / "protected.pdf"), "original")
    v.check("legacy.attachment",
            (base / "content" / "posts" / "legacy-attachment"
             / "POC_SENTINEL_NEG_FILENAME.pdf").is_file(), "protected attachment")


def check_attachments(v: Checker, root: Path) -> None:
    ok = root / "fixtures" / "sites" / "attach-ok" / "content" / "posts" / "ok"
    v.check("attach.ok_bundle", (ok / "notes.pdf").is_file()
            and (ok / "diagram.svg").is_file(), "contained")
    if v.symlink_flattened:
        v.skip("attach.internal_symlink", "symlink checkout flattened; INCOMPLETE")
    else:
        v.check("attach.internal_symlink", (ok / "alias.pdf").is_symlink()
                and os.readlink(ok / "alias.pdf") == "notes.pdf", "internal link")
    v.check("attach.traversal_text", "../../../outside.pdf" in read_text(
        root / "fixtures" / "sites" / "attach-traversal" / "content" / "posts"
        / "traversal" / "index.md"), "traversal")
    v.check("attach.absolute_text", "/etc/passwd" in read_text(
        root / "fixtures" / "sites" / "attach-absolute" / "content" / "posts"
        / "absolute" / "index.md"), "absolute")
    v.check("attach.encoded_text", "..%2F..%2F..%2Foutside.pdf" in read_text(
        root / "fixtures" / "sites" / "attach-encoded" / "content" / "posts"
        / "encoded" / "index.md"), "encoded")
    out_site = root / "fixtures" / "sites" / "attach-symlink-out"
    out_link = out_site / "content" / "posts" / "symlink-out" / "escape.pdf"
    in_site = root / "fixtures" / "sites" / "attach-symlink-in"
    in_link = in_site / "content" / "posts" / "symlink-in" / "alias.pdf"
    root_site = root / "fixtures" / "sites" / "attach-root-symlink"
    if v.symlink_flattened:
        v.skip("attach.symlink_out", "symlink checkout flattened; INCOMPLETE")
        v.skip("attach.symlink_in", "symlink checkout flattened; INCOMPLETE")
        v.skip("attach.root_symlink", "symlink checkout flattened; INCOMPLETE")
    else:
        v.check("attach.symlink_out", out_link.is_symlink()
                and out_link.resolve().is_relative_to(out_site.resolve())
                and not out_link.resolve().is_relative_to((out_site / "content").resolve()),
                "escape inside site, outside content")
        v.check("attach.symlink_in", in_link.is_symlink()
                and in_link.resolve().is_relative_to((in_site / "content").resolve()),
                "internal")
        v.check("attach.root_symlink", (root_site / "content").is_symlink()
                and os.readlink(root_site / "content") == "real-content", "root link")
    v.check("attach.protected_bundle",
            (root / "fixtures" / "sites" / "attach-protected" / "content"
             / "posts" / "protected" / "secret.pdf").is_file(), "protected")


def check_transitions(v: Checker, root: Path) -> None:
    v1 = root / "fixtures" / "sites" / "trans-v1"
    v2 = root / "fixtures" / "sites" / "trans-v2"
    v3 = root / "fixtures" / "sites" / "trans-v3"
    v.check("trans.v1", all((v1 / "content" / "posts" / f"{n}.md").is_file()
                            for n in ("alpha", "beta", "gamma")), "v1")
    alpha1 = read_text(v1 / "content" / "posts" / "alpha.md")
    alpha2 = read_text(v2 / "content" / "posts" / "alpha.md")
    v.check("trans.alpha_id", 'id: "post-alpha"' in alpha1
            and 'id: "post-alpha"' in alpha2, "stable declaredId")
    v.check("trans.alpha_rename", 'slug: "alpha-renamed"' in alpha2, "rename")
    v.check("trans.v2", not (v2 / "content" / "posts" / "gamma.md").exists()
            and (v2 / "content" / "posts" / "delta.md").is_file(), "v2")
    v.check("trans.beta_unlisted", "unlisted: true" in read_text(
        v2 / "content" / "posts" / "beta.md"), "unlisted")
    v3_files = {p.name for p in (v3 / "content" / "posts").glob("*.md")}
    v.check("trans.v3", v3_files == {"beta.md", "delta.md", "epsilon.md"},
            f"files={sorted(v3_files)}")
    v.check("trans.beta_noindex", "noindex: true" in read_text(
        v3 / "content" / "posts" / "beta.md"), "noindex")
    v.check("trans.delta_private", "private: true" in read_text(
        v3 / "content" / "posts" / "delta.md"), "private")
    v.check("trans.epsilon_no_id", "id:" not in read_text(
        v3 / "content" / "posts" / "epsilon.md"), "no declaredId")


def check_upgrade(v: Checker, root: Path) -> None:
    base = root / "fixtures" / "sites" / "upgrade"
    meta = json.loads(read_text(base / "fixture.json"))
    v.check("upgrade.unchanged",
            meta.get("expected_unchanged") == ["content", "suntory.yaml", "public", "src"],
            "user data")
    v.check("upgrade.changed",
            meta.get("expected_changed") == ["package.json", "pnpm-lock.yaml"],
            "manifest/lockfile")
    config = read_text(base / "suntory.yaml")
    v.check("upgrade.removed_keys",
            "removed:" in config and "music:" in config and "gallery:" in config,
            "removed keys")
    for rel in ("content/posts/user-post.md", "public/user-asset.svg", "src/site.css",
                "package.json", "pnpm-lock.yaml"):
        v.check(f"upgrade.file[{rel}]", (base / rel).is_file(), rel)


def check_routers(v: Checker, root: Path) -> None:
    hashes = []
    for variant in ("a", "b", "c", "d"):
        base = root / "fixtures" / "sites" / f"router-{variant}"
        content = base / "content"
        digest = hashlib.sha256()
        for path in sorted(content.rglob("*")):
            if path.is_file():
                digest.update(path.relative_to(content).as_posix().encode())
                digest.update(sha256_file(path).encode())
        hashes.append(digest.hexdigest())
        meta = json.loads(read_text(base / "fixture.json"))
        v.check(f"router.meta[{variant}]", meta.get("router_variant") == variant.upper(),
                "variant metadata")
        v.check(f"router.legacy[{variant}]", "encrypted: true" in read_text(
            base / "content" / "en" / "posts" / "legacy-encrypted.md"), "legacy")
    v.check("router.identical", len(set(hashes)) == 1, "identical content")


def check_scale(v: Checker, root: Path) -> None:
    base = root / "fixtures" / "sites" / "scale-300"
    en = list((base / "content" / "en" / "posts").glob("*.md"))
    ja = list((base / "content" / "ja" / "posts").glob("*.md"))
    images = list((base / "public" / "img").glob("*.svg"))
    v.check("scale.en_300", len(en) == 300, f"count={len(en)}")
    v.check("scale.ja_50", len(ja) == 50, f"count={len(ja)}")
    v.check("scale.images", len(images) == 10, f"count={len(images)}")


def check_combos(v: Checker, root: Path) -> None:
    base = root / "fixtures" / "sites" / "state-combos" / "content" / "posts"
    checks = {
        "draft-protected": ("draft: true", "encrypted: true"),
        "noindex-protected": ("noindex: true", "encrypted: true"),
        "expired-protected": ("expiresAt: 2026-06-01T00:00:00Z", "encrypted: true"),
        "future-unlisted": ("published: 2027-03-01T00:00:00Z", "unlisted: true"),
        "private-draft": ("private: true", "draft: true"),
        "invalid-combo": ("published: not-a-date", "private: true"),
        "unknown-combo": ("unknownFlag: true", "private: true"),
    }
    for name, needles in checks.items():
        text = read_text(base / f"{name}.md")
        v.check(f"combo.{name}", all(n in text for n in needles), f"{needles}")


def check_timezone(v: Checker, root: Path) -> None:
    base = root / "fixtures" / "sites" / "timezone-tokyo"
    v.check("timezone.config", 'timezone: "Asia/Tokyo"' in read_text(
        base / "suntory.yaml"), "non-UTC site timezone")
    v.check("timezone.bare_date", "published: 2026-11-01\n" in read_text(
        base / "content" / "posts" / "bare-date.md"), "bare date")
    v.check("timezone.explicit", "published: 2026-11-01T00:00:00Z" in read_text(
        base / "content" / "posts" / "explicit-utc.md"), "explicit instant")
    v.check("timezone.expiry_not_expired", "expiresAt: 2026-12-01" in read_text(
        base / "content" / "posts" / "expiry-not-expired.md"), "local end-of-day boundary")
    v.check("timezone.expiry_expired", "expiresAt: 2026-11-30" in read_text(
        base / "content" / "posts" / "expiry-expired.md"), "expired boundary")


def check_private_preview(v: Checker, root: Path) -> None:
    default = root / "fixtures" / "sites" / "private-preview-default"
    optin = root / "fixtures" / "sites" / "private-preview-optin"
    v.check("private_preview.default_config", "devPrivatePreview: false" in read_text(
        default / "suntory.yaml"), "default off")
    v.check("private_preview.optin_config", "devPrivatePreview: true" in read_text(
        optin / "suntory.yaml"), "explicit opt-in")
    v.check("private_preview.private_flag", "private: true" in read_text(
        default / "content" / "posts" / "private-preview.md"), "private input")


def check_feed_migration(v: Checker, root: Path) -> None:
    base = root / "fixtures" / "sites" / "feed-migration"
    v.check("feed_migration.frontmatter", 'legacyGuid: "https://example.invalid/posts/old-url/"'
            in read_text(base / "content" / "en" / "posts" / "legacy-guid.md"), "legacy GUID")
    legacy = read_text(base / "legacy" / "rss.xml")
    v.check("feed_migration.legacy_feed",
            'isPermaLink="true"' in legacy
            and "https://example.invalid/posts/old-url/" in legacy, "legacy URL GUID")


def check_scope_sites(v: Checker, root: Path) -> None:
    custom = root / "fixtures" / "sites" / "custom-content-root"
    v.check("custom_root.config", 'root: "site-content"' in read_text(
        custom / "suntory.yaml"), "configurable root")
    v.check("custom_root.content", (custom / "site-content" / "posts"
                                    / "custom-root.md").is_file(), "custom root content")
    v.check("custom_root.no_default", not (custom / "content").exists(),
            "default content/ absent")
    optional = read_text(root / "fixtures" / "sites" / "optional-off" / "suntory.yaml")
    v.check("optional_off.defaults",
            "comments:" in optional and "provider: none" in optional
            and "vndb:" in optional and "enable: false" in optional, "optional defaults")
    removed = read_text(root / "fixtures" / "sites" / "removed-features" / "suntory.yaml")
    v.check("removed_features.keys", all(k in removed for k in (
        "encryption: true", "gallery: true", "sakura: true", "live2d: true",
        "spine: true", "music: true", "dynamic: true")), "removed keys")


def check_diagnostics(v: Checker, root: Path) -> None:
    base = root / "fixtures" / "sites"
    v.check("diag.unknown_config_key", "unknownKey: true" in read_text(
        base / "diag-unknown-config-key" / "suntory.yaml"), "D-01")
    v.check("diag.bad_yaml", "site: [unclosed" in read_text(
        base / "diag-bad-yaml" / "suntory.yaml"), "D-11")
    v.check("diag.deprecated_key", "legacyComments: true" in read_text(
        base / "diag-deprecated-key" / "suntory.yaml"), "D-03")
    v.check("diag.secret_literal", "POC_SENTINEL_NEG_CONFIG" in read_text(
        base / "diag-secret-literal" / "suntory.yaml"), "D-12")
    v.check("diag.missing_root", not (base / "diag-missing-root" / "content").exists(),
            "D-04")
    empty = base / "diag-empty-root" / "content"
    v.check("diag.empty_root", empty.is_dir()
            and [p.name for p in empty.iterdir()] == [".keep"], "D-05")
    v.check("diag.duplicate_locale", "locales: [en, en]" in read_text(
        base / "diag-duplicate-locale" / "suntory.yaml"), "D-10")
    v.check("diag.uppercase_locale", "locales: [EN]" in read_text(
        base / "diag-uppercase-locale" / "suntory.yaml"), "D-10")
    v.check("diag.invalid_frontmatter", "published: not-a-date" in read_text(
        base / "diag-invalid-frontmatter" / "content" / "posts" / "invalid.md"), "D-06")
    v.check("diag.unknown_frontmatter", "unknownField: true" in read_text(
        base / "diag-unknown-frontmatter" / "content" / "posts" / "unknown.md"), "D-02")
    v.check("diag.missing_schema", json.loads(read_text(
        base / "diag-missing-schema" / "fixture.json")).get("schema_state") == "absent",
        "D-13")
    v.check("diag.unreadable_provision", (root / "provision_unreadable.sh").is_file()
            and os.access(root / "provision_unreadable.sh", os.X_OK), "provision script")
    v.check("diag.bad_args", json.loads(read_text(
        base / "diag-bad-cli-args" / "fixture.json")).get("cli_args") == ["--unknown-flag"],
        "exit 64")
    v.check("diag.symlink_content", (base / "diag-symlink-content" / "content"
                                     / "posts" / "link.md").is_symlink(), "symlink entry")


def check_sentinels(v: Checker, root: Path) -> None:
    sentinels = load_tsv(root / "fixtures" / "matrices" / "surface-sentinels.tsv")
    v.check("sentinel.rows", len(sentinels) == 20, f"rows={len(sentinels)}")
    all_text = {}
    for path in sorted((root / "fixtures" / "sites").rglob("*")):
        rel = path.relative_to(root / "fixtures").as_posix()
        if path.is_file() and not path.is_symlink():
            try:
                all_text[path] = path.read_text(encoding="utf-8") + "\n" + rel
            except UnicodeDecodeError:
                all_text[path] = rel
    public_prefixes = (
        "sites/single-en/", "sites/multi-en-ja/", "sites/multi-default-ja/",
        "sites/base-blog/", "sites/cjk-zh-ja/", "sites/agent-base/",
        "sites/scale-300/", "sites/optional-off/",
    )
    protected_prefixes = (
        "sites/legacy-protected/", "sites/attach-protected/", "sites/router-",
        "sites/diag-secret-literal/", "sites/state-combos/",
    )
    for row in sentinels:
        token = row["sentinel"]
        hits = [p for p, text in all_text.items() if token in text]
        rels = [p.relative_to(root / "fixtures").as_posix() for p in hits]
        v.check(f"sentinel.present[{token}]", bool(hits), f"hits={len(hits)}")
        if row["polarity"] == "positive":
            v.check(f"sentinel.public[{token}]",
                    any(rel.startswith(public_prefixes) for rel in rels),
                    f"locations={rels[:3]}")
        else:
            v.check(f"sentinel.protected[{token}]",
                    any(rel.startswith(protected_prefixes) for rel in rels),
                    f"locations={rels[:3]}")
            leaked = [rel for rel in rels if rel.startswith(public_prefixes)]
            v.check(f"sentinel.no_public_leak[{token}]", not leaked,
                    f"leaked={leaked[:3]}")


def check_secrets(v: Checker, root: Path) -> None:
    offenders: list[str] = []
    synthetic: list[str] = []
    for path in sorted((root / "fixtures").rglob("*")):
        if not path.is_file() or path.is_symlink():
            continue
        try:
            text = path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        for pattern in SECRET_PATTERNS:
            if pattern.search(text):
                offenders.append(path.relative_to(root / "fixtures").as_posix())
        if "POC_SECRET_" in text:
            synthetic.append(path.relative_to(root / "fixtures").as_posix())
    v.check("secrets.no_real_patterns", not offenders, f"offenders={offenders}")
    allowed_prefixes = (
        "sites/legacy-protected/", "sites/attach-protected/", "sites/router-",
        "sites/state-combos/",
    )
    unexpected = [p for p in synthetic if not p.startswith(allowed_prefixes)]
    v.check("secrets.synthetic_only", not unexpected, f"unexpected={unexpected}")


def check_sums_and_symlinks(v: Checker, root: Path, baseline: dict) -> str:
    sums_path = root / "SHA256SUMS"
    sums = {}
    for line in read_text(sums_path).splitlines():
        if not line.strip():
            continue
        checksum, rel = line.split("  ", 1)
        sums[rel] = checksum
    symlink_paths = {p.relative_to(root / "fixtures").as_posix()
                     for p in (root / "fixtures").rglob("*") if p.is_symlink()}
    links = load_tsv(root / "SYMLINKS.tsv")
    manifest_symlink_paths = {row["path"] for row in links}
    v.check("sums.no_symlink_entries", not (set(sums) & symlink_paths),
            f"overlap={sorted(set(sums) & symlink_paths)}")
    actual = {}
    for path in sorted(root.rglob("*")):
        rel = path.relative_to(root).as_posix()
        if rel.startswith("fixtures/"):
            rel_fixture = rel[len("fixtures/"):]
            if rel_fixture in manifest_symlink_paths:
                continue
        if (path.is_file() and not path.is_symlink()
                and path.name not in EXCLUDED_FROM_SUMS
                and "__pycache__" not in path.parts):
            actual[rel] = sha256_file(path)
    v.check("sums.coverage", set(sums) == set(actual),
            f"missing={sorted(set(actual) - set(sums))[:3]} extra={sorted(set(sums) - set(actual))[:3]}")
    bad = [rel for rel, checksum in sums.items()
           if rel in actual and actual[rel] != checksum]
    v.check("sums.verify", not bad, f"mismatch={bad[:3]}")

    by_path = {row["path"]: row for row in links}
    v.check("symlinks.manifest_rows", len(links) == baseline["symlinks"],
            f"{len(links)} == {baseline['symlinks']}")
    if v.symlink_flattened:
        v.skip("symlinks.exact_set", "symlink checkout flattened; INCOMPLETE")
        v.skip("symlinks.identity", "symlink checkout flattened; INCOMPLETE")
    else:
        v.check("symlinks.exact_set", set(by_path) == symlink_paths,
                f"missing={sorted(symlink_paths - set(by_path))} extra={sorted(set(by_path) - symlink_paths)}")
        for rel, row in by_path.items():
            path = root / "fixtures" / rel
            target = os.readlink(path) if path.is_symlink() else None
            link_type = "dir" if path.resolve().is_dir() else "file"
            v.check(f"symlink.path[{rel}]", path.is_symlink(), rel)
            v.check(f"symlink.target[{rel}]", target == row["target"],
                    f"{target} == {row['target']}")
            v.check(f"symlink.type[{rel}]", link_type == row["link_type"], link_type)
            v.check(f"symlink.absolute[{rel}]", not (target or "").startswith("/"),
                    target or "")
            v.check(f"symlink.inside_site[{rel}]", row["inside_site"] == "YES",
                    row["inside_site"])
            expected_negative = "YES" if rel in NEGATIVE_SYMLINKS else "NO"
            v.check(f"symlink.negative[{rel}]", row["negative"] == expected_negative,
                    row["negative"])

    entries = tree_inventory(root / "fixtures")
    digest = tree_digest(entries)
    if v.symlink_flattened:
        v.skip("tree.digest", "symlink checkout flattened; tree digest is INCOMPLETE")
        v.skip("tree.counts", "symlink checkout flattened; counts are INCOMPLETE")
    else:
        text = read_text(root / "TREE-SHA256").splitlines()
        v.check("tree.digest", text[0].split()[0] == digest, digest)
        v.check("tree.file_count",
                f"files: {sum(1 for _, value, _ in entries if not value.startswith('link:'))}" == text[1],
                text[1])
        v.check("tree.symlink_count",
                f"symlinks: {sum(1 for _, value, _ in entries if value.startswith('link:'))}" == text[2],
                text[2])
    return digest


def check_unreadable(v: Checker, root: Path) -> None:
    if os.geteuid() == 0:
        v.skip("unreadable.root_bypass",
               "running as root: read denial cannot be proven; INCOMPLETE")
        return
    source = root / "fixtures" / "sites" / "diag-unreadable"
    temp = Path(tempfile.mkdtemp(prefix=".qfix-unreadable-", dir=str(root.parent)))
    try:
        copy = temp / "site"
        shutil.copytree(source, copy)
        target = copy / "content" / "posts" / "unreadable.md"
        target.chmod(0o000)
        try:
            target.read_text(encoding="utf-8")
            v.check("unreadable.read_denied", False, "mode 000 file was readable")
        except PermissionError:
            v.check("unreadable.read_denied", True, "mode 000 file denied")
        finally:
            target.chmod(0o600)
    finally:
        shutil.rmtree(temp, ignore_errors=True)


# ---------------------------------------------------------------------------
# regeneration
# ---------------------------------------------------------------------------

def check_regeneration(v: Checker, root: Path) -> None:
    temp = Path(tempfile.mkdtemp(prefix=".qfix-regen-", dir=str(root.parent)))
    try:
        for name in ("generate_fixtures.py", "validate_fixtures.py", "reproduce.sh",
                     "author_fixtures.sh", "self_test_negative.py",
                     "provision_unreadable.sh", "README.md", "fixture-spec.md",
                     "surface-contract.tsv", "negative-self-tests.tsv"):
            source = root / name
            if source.is_file():
                shutil.copy2(source, temp / name)
        if (root / "authority" / "owner-comments").is_dir():
            shutil.copytree(root / "authority" / "owner-comments",
                            temp / "authority" / "owner-comments")
        proc = subprocess.run(
            [sys.executable, str(root / "generate_fixtures.py"), "--out", str(temp)],
            cwd=str(root), capture_output=True, text=True,
        )
        v.check("regen.exit", proc.returncode == 0, proc.stderr.strip()[:400])
        if proc.returncode != 0:
            return
        expected = tree_digest(tree_inventory(root / "fixtures"))
        actual = tree_digest(tree_inventory(temp / "fixtures"))
        v.check("regen.tree", expected == actual, f"{expected} == {actual}")
        for name in ("fixture-manifest.tsv", "expected-outcomes.tsv",
                     "gate-coverage.tsv", "provenance.tsv", "scope-coverage.tsv",
                     "SYMLINKS.tsv", "TREE-SHA256", "surface-contract.tsv",
                     "gate-outcome-coverage.tsv", "site-expansion.tsv",
                     "execution-input-contract.tsv",
                     "SHA256SUMS", "FROZEN-BASELINE.json"):
            v.check(f"regen.file[{name}]",
                    (root / name).read_bytes() == (temp / name).read_bytes(), name)
        v.check("regen.authority_rows",
                (root / "authority" / "authority-rows.tsv").read_bytes()
                == (temp / "authority" / "authority-rows.tsv").read_bytes(),
                "authority/authority-rows.tsv")
    finally:
        shutil.rmtree(temp, ignore_errors=True)


# ---------------------------------------------------------------------------
# main
# ---------------------------------------------------------------------------

def run(v: Checker, fn, *args) -> None:
    try:
        fn(v, *args)
    except Exception as exc:  # a crash is a failed assertion, never PASS
        v.check(f"exception.{getattr(fn, '__name__', 'check')}", False,
                f"{type(exc).__name__}: {exc}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", default=str(Path(__file__).resolve().parent),
                        help="evidence root to validate")
    parser.add_argument("--mode", choices=["verify", "self-test"], default="verify")
    parser.add_argument("--allow-dirty", action="store_true",
                        help="allow uncommitted evidence (authoring/self-test only)")
    parser.add_argument("--skip-regen", action="store_true")
    parser.add_argument("--skip-authority", action="store_true")
    args = parser.parse_args()

    root = Path(args.root).resolve()
    if args.mode == "self-test":
        args.allow_dirty = True
    v = Checker()

    try:
        baseline = json.loads(read_text(root / "FROZEN-BASELINE.json"))
        manifest = load_tsv(root / "fixture-manifest.tsv")
        outcomes = load_tsv(root / "expected-outcomes.tsv")
        authority = load_tsv(root / "authority" / "authority-rows.tsv")
        gate_outcomes = load_tsv(root / "gate-outcome-coverage.tsv")
        site_expansion = load_tsv(root / "site-expansion.tsv")
        execution = load_tsv(root / "execution-input-contract.tsv")
    except Exception as exc:
        v.check("control.load", False, f"{type(exc).__name__}: {exc}")
        result = {
            "status": v.status, "exit_code": v.exit_code,
            "checks_total": 1, "checks_passed": 0, "checks_failed": 1,
            "checks_incomplete": 0, "failed": v.failed(), "incomplete": [],
            "tree_sha256": "", "sha256sums_sha256": "",
            "baseline_review_target": "",
        }
        (root / "validation.json").write_text(
            json.dumps(result, indent=2, sort_keys=True) + "\n", encoding="utf-8")
        (root / "validation.log").write_text(
            "FAIL\tcheck\tcontrol.load\t" + result["failed"][0]["detail"] + "\n"
            "RESULT\tFAIL\t0/1\tfailed=1 incomplete=0\n", encoding="utf-8")
        print("FAIL control.load: mandatory control file missing or malformed")
        print(result["failed"][0]["detail"])
        return 1

    run(v, check_preflight, root)
    run(v, check_baseline, root, baseline, args.allow_dirty)
    run(v, check_freeze, root, baseline)
    run(v, check_structure, root, manifest, outcomes, authority, baseline)
    run(v, check_gates, root, manifest, outcomes, gate_outcomes, site_expansion)
    run(v, check_execution_inputs, root, manifest, outcomes, gate_outcomes, execution)
    run(v, check_scope, root, manifest, outcomes)
    if args.skip_authority:
        v.skip("authority.git_readback", "skipped by request; qualification incomplete")
    else:
        run(v, check_authority, root, authority, baseline)
    for fn in (check_single, check_multi, check_taxonomy_negatives, check_cjk,
               check_legacy, check_attachments, check_transitions, check_upgrade,
               check_routers, check_scale, check_combos, check_timezone,
               check_private_preview, check_feed_migration, check_scope_sites,
               check_diagnostics, check_sentinels, check_secrets):
        run(v, fn, root)
    try:
        digest = check_sums_and_symlinks(v, root, baseline)
    except Exception as exc:
        v.check("exception.check_sums_and_symlinks", False,
                f"{type(exc).__name__}: {exc}")
        digest = ""
    run(v, check_unreadable, root)
    if args.skip_regen:
        v.skip("regen.idempotence", "skipped by request; qualification incomplete")
    else:
        run(v, check_regeneration, root)

    try:
        sums_digest = sha256_file(root / "SHA256SUMS")
    except Exception as exc:
        v.check("checksum.final", False, f"{type(exc).__name__}: {exc}")
        sums_digest = ""

    failed = v.failed()
    incomplete = v.incomplete()
    result = {
        "status": v.status,
        "exit_code": v.exit_code,
        "checks_total": len(v.checks),
        "checks_passed": sum(1 for c in v.checks if c["ok"] and c["kind"] == "check"),
        "checks_failed": len(failed),
        "checks_incomplete": len(incomplete),
        "tree_sha256": digest,
        "sha256sums_sha256": sums_digest,
        "baseline_review_target": baseline.get("review_target"),
        "execution_identity": {
            "euid": os.geteuid(),
            "egid": os.getegid(),
            "user": os.environ.get("USER", ""),
        },
        "candidate_outcomes": sum(1 for o in outcomes if o["status"] == "CANDIDATE"),
        "conflict_outcomes": sum(1 for o in outcomes if o["status"] == "CONFLICT"),
        "not_verified_outcomes": sum(1 for o in outcomes if o["expectation"] == "NOT_VERIFIED"),
        "failed": failed,
        "incomplete": incomplete,
    }
    (root / "validation.json").write_text(
        json.dumps(result, indent=2, sort_keys=True) + "\n", encoding="utf-8"
    )
    lines = []
    for c in v.checks:
        if c["kind"] == "incomplete":
            label = "INCOMPLETE"
        elif c["ok"]:
            label = "PASS"
        else:
            label = "FAIL"
        lines.append(f"{label}\t{c['kind']}\t{c['name']}\t{c['detail']}")
    lines.append(f"RESULT\t{v.status}\t{result['checks_passed']}/{len(v.checks)}"
                 f"\tfailed={len(failed)} incomplete={len(incomplete)}")
    (root / "validation.log").write_text("\n".join(lines) + "\n", encoding="utf-8")

    print(f"{v.status}: {result['checks_passed']}/{len(v.checks)} checks, "
          f"failed={len(failed)}, incomplete={len(incomplete)}")
    print(f"tree: {digest}")
    for check in failed:
        print(f"FAIL {check['name']}: {check['detail']}")
    for check in incomplete:
        print(f"INCOMPLETE {check['name']}: {check['detail']}")
    return v.exit_code


if __name__ == "__main__":
    sys.exit(main())
