"""D1 Centralized ~/workspace/tmp policy, storage boundary checks, and D2 7-caller matrix."""
from __future__ import annotations

import os
from pathlib import Path

from devbox import install_engine as IE

FORBIDDEN_IN_WIPEABLE_TMP = {
    "pnpm-store",
    ".pnpm-store",
    "bun-cache",
    "npm-cacache",
    ".git-credentials",
    ".npmrc",
    "unique-unpushed-git-objects",
    "required-evidence-bundle",
}


def evaluate_workspace_tmp_target(target: Path) -> dict:
    home_dev = os.stat(Path.home()).st_dev
    target_stat = os.stat(target)
    fs_info = IE.check_install_target_fs(target)
    return {
        "target": str(target),
        "same_device_as_home": target_stat.st_dev == home_dev,
        "fstype": fs_info["fstype"],
        "reclaimable_area_valid": fs_info["allowed"] and (target_stat.st_dev == home_dev),
    }


def is_allowed_in_wipeable_tmp(category_or_name: str) -> dict:
    key = category_or_name.strip().lower()
    if key in FORBIDDEN_IN_WIPEABLE_TMP or any(
        tok in key for tok in ("store", "credential", "secret", "unique-unpushed", "evidence")
    ):
        return {
            "allowed": False,
            "reason": f"FORBIDDEN_IN_WIPEABLE_TMP: '{category_or_name}' must reside in persistent/protected storage",
        }
    return {"allowed": True, "reason": "EPHEMERAL_SCRATCH_ALLOWED"}


def build_seven_caller_matrix(templates_dir: Path) -> dict:
    expected = [
        ("human_shell", "human_shell.sh", "env + PATH shim (when sourced)"),
        ("omp", "omp.md", "harness instruction + TMPDIR"),
        ("cursor", "cursor.mdc", "workspace rule + TMPDIR"),
        ("antigravity", "antigravity.md", "AGENTS rule + TMPDIR"),
        ("claude", "claude.md", "CLAUDE.md rule + TMPDIR"),
        ("codex", "codex.md", "AGENTS.md rule + TMPDIR"),
        ("opencode", "opencode.md", "harness rule + TMPDIR"),
    ]
    callers = []
    for name, fname, mechanism in expected:
        p = templates_dir / fname
        callers.append({
            "caller": name,
            "template_file": str(p),
            "template_exists": p.is_file(),
            "mechanism": mechanism,
            "wrapper_adoption": "CANDIDATE_TEMPLATE_ONLY",
        })
    return {
        "callers": callers,
        "global_enforcement_claimed": False,
        "bypass_accounting": {
            "devbox_install_wrapper": "COVERED",
            "direct_native_pnpm_without_shim": "UNCOVERED",
            "absolute_path_binary_invocation": "UNCOVERED",
            "subprocess_child_install": "UNCOVERED",
        },
    }
