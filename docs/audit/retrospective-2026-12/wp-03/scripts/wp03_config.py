"""Shared constants for REA-WP-03 Audit-02."""
from __future__ import annotations

import os

WP03_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
AUDIT_ROOT = os.path.abspath(os.path.join(WP03_ROOT, ".."))
REPO_ROOT = os.path.abspath(os.path.join(AUDIT_ROOT, "..", "..", ".."))

BASELINE_B = "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd"
BASELINE_TREE = "9a91e06e1928f55a2088b42f379e4abb22a133a6"
CUTOFF_UTC = "2026-12-08T14:56:40Z"
G03_BASE_COMMIT = "62f8e318e3831bc37795073829d5b6193f72c145"

G01_MANIFEST_SHA256 = "df343d944b37d7bb3b42322c3efd22fff85e16cfd2afc5350d1f0ecb309fe598"
G02_MANIFEST_SHA256 = "8eefa7ea6001725096da25adcfe86dfb55cb41c6260f1c0211924496436b41f5"
G02_PRODUCER_COMMIT = "84c2da120f4d99e2f43a620a73aab4758b87cf89"

# Primary research / closeout pins (Issue #115 §9)
RESEARCH_BRIEF_SHA = "a1732e98a7297c2903807ccafd874421dc34fd04"
P2_CLOSEOUT_SHA = "b9f1d003f7cb9b44c2b26bace13abcc5592f423a"
P4_SHARED_POC_REG_SHA = "2d3be761df75c10dbc72c2dbb0c8573941d47c70"
ROUND2_CLOSEOUT_SHA = "84e06ad5cce7da3546ef87e1f64fccbf1e654ebe"

WP01_INVENTORY = os.path.join(
	REPO_ROOT,
	"docs/audit/retrospective-2026-12/wp-01/attempt-02/inventories/decision-requirement-inventory.tsv",
)
WP01_ISSUE_COMMENTS = os.path.join(
	REPO_ROOT,
	"docs/audit/retrospective-2026-12/wp-01/attempt-02/raw/api-issue-comments.jsonl",
)

P2_EVIDENCE_PREFIX = f"{P2_CLOSEOUT_SHA}:docs/evidence/2026-11-30-scope-closeout-p2"

ORCA_SESSION = "orca_session_id:80382ed4-1cc7-48bc-9b7e-ea129897fdc1"
PRINCIPAL_MODEL = "composer-2.5"

SHARD_WRITE_ROOT = os.path.join(WP03_ROOT, "shards")