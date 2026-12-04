#!/usr/bin/env python3
"""Frozen Acceptance Tests for Builder D: D1 Centralized Storage, Harness Adoption, D2 Coverage."""
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
LIB_DIR = REPO_ROOT / "lib"
sys.path.insert(0, str(LIB_DIR))


class TestLifecycleD1D2(unittest.TestCase):
    def setUp(self):
        self.td = tempfile.TemporaryDirectory(prefix="devbox_t_life_")
        self.tmp = Path(self.td.name)

    def tearDown(self):
        self.td.cleanup()

    def test_01_workspace_tmp_policy_and_boundary_enforcement(self):
        """D1: ~/workspace/tmp must be on ext4 (same dev as ~), and reject persistent/credential/git-unique storage."""
        from devbox import lifecycle_integration as LI

        policy = LI.evaluate_workspace_tmp_target(Path.home() / "workspace" / "tmp")
        self.assertTrue(policy["same_device_as_home"])
        self.assertEqual(policy["fstype"], "ext4")
        self.assertTrue(policy["reclaimable_area_valid"])

        # Boundary checks: persistent stores, credentials, unique git objects must be REJECTED inside wipeable tmp
        self.assertFalse(LI.is_allowed_in_wipeable_tmp("pnpm-store")["allowed"])
        self.assertFalse(LI.is_allowed_in_wipeable_tmp(".git-credentials")["allowed"])
        self.assertFalse(LI.is_allowed_in_wipeable_tmp("unique-unpushed-git-objects")["allowed"])
        self.assertFalse(LI.is_allowed_in_wipeable_tmp("required-evidence-bundle")["allowed"])
        self.assertTrue(LI.is_allowed_in_wipeable_tmp("ephemeral-build-scratch")["allowed"])

    def test_02_seven_caller_matrix_and_d2_uncovered_honesty(self):
        """D2: 7 callers (human + 6 harnesses) must have explicit coverage status; uncovered direct calls marked UNCOVERED."""
        from devbox import lifecycle_integration as LI

        matrix = LI.build_seven_caller_matrix(REPO_ROOT / "templates" / "harnesses")
        callers = {row["caller"]: row for row in matrix["callers"]}
        for expected in ("human_shell", "omp", "cursor", "antigravity", "claude", "codex", "opencode"):
            self.assertIn(expected, callers)
            self.assertTrue(callers[expected]["template_exists"], f"Missing template for {expected}")

        # Honest D2 bypass accounting: direct unguarded binary/subprocess calls cannot be globally blocked by wrapper/skills alone
        bypass = matrix["bypass_accounting"]
        self.assertEqual(bypass["devbox_install_wrapper"], "COVERED")
        self.assertEqual(bypass["direct_native_pnpm_without_shim"], "UNCOVERED")
        self.assertEqual(bypass["absolute_path_binary_invocation"], "UNCOVERED")
        self.assertEqual(bypass["subprocess_child_install"], "UNCOVERED")
        self.assertFalse(matrix["global_enforcement_claimed"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
