"""Shared paths and constants for REA-WP-02 Audit-01 Attempt-02."""
from __future__ import annotations

import os

WP02_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
WP02_ATTEMPT01 = os.path.abspath(os.path.join(WP02_ROOT, ".."))
AUDIT_ROOT = os.path.abspath(os.path.join(WP02_ROOT, "..", "..", ".."))
REPO_ROOT = os.path.abspath(os.path.join(AUDIT_ROOT, "..", ".."))

FIREFLY_SHA = "5de25c40cf3778451107dd2508e869536dac27ad"
FIREFLY_REPO = "CuteLeaf/Firefly"
BASELINE_B = "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd"
CUTOFF_UTC = "2026-12-08T14:56:40Z"
G01_RECEIPT = "docs/audit/retrospective-2026-12/wp-01/attempt-02/qa-receipt-v2.json"
G01_MANIFEST_SHA256 = "df343d944b37d7bb3b42322c3efd22fff85e16cfd2afc5350d1f0ecb309fe598"
G01_RECEIPT_SHA256 = "9e025b2d8c316632d9cab14ec1a39be416a78852ac2e51b958c144dc84c1793c"
MATRIX_BLOB_SHA256 = "cafde02e132502dbf12368263d7dd44be2429575"

ATTEMPT01_PRODUCER_COMMIT = "13ce9ed3bb1cd499c839628f47bd0dd9ddd973ad"
REJECTED_QA_RECEIPT_COMMIT = "51d088fcc3dec8c87eda8b279c9058b78dfaa02e"

PRODUCER_SESSION = "orca_session_id:d3028592-7670-422d-ad3a-34245e5c7eb9"
SCRATCH_ROOT = "/home/ian/workspace/rea/rea-wp-02-scratch/attempt-02-contractor"

FIREFLY_TREE = os.environ.get(
	"REA_FIREFLY_TREE",
	"/home/ian/workspace/rea/rea-wp-02-scratch/rea-wp-02-test-firefly",
)

GROUP_PREFIX_TO_SHARD = {
	"G1": "SHARD-PAGES",
	"G2": "SHARD-CONTENT",
	"G3": "SHARD-NAV",
	"G4": "SHARD-SEO",
	"G5": "SHARD-THEME",
	"G6": "SHARD-MOTION",
	"G7": "SHARD-MEDIA",
	"G8": "SHARD-EXTERNAL",
	"G9": "SHARD-PERSONAL",
	"G10": "SHARD-EXTERNAL",
	"G11": "SHARD-SECURITY",
	"G12": "SHARD-ENG",
}

FEATURE_COUNT = 82