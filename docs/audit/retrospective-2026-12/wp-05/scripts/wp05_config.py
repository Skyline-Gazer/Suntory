"""Shared constants for REA-WP-05 Audit-04 implementation mapping."""
from __future__ import annotations

import os

WP05_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
AUDIT_ROOT = os.path.abspath(os.path.join(WP05_ROOT, ".."))
REPO_ROOT = os.path.abspath(os.path.join(AUDIT_ROOT, "..", "..", ".."))

BASELINE_B = "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd"
BASELINE_TREE = "9a91e06e1928f55a2088b42f379e4abb22a133a6"
PRODUCT_ORIGIN_SHA = "9df2a1a2ebe895c277ea267434476acff7758fd6"
CUTOFF_UTC = "2026-12-08T14:56:40Z"
WP05_BASE_COMMIT = "08b55414c3e1e304eadeafe26cc0e1a23554c79b"
TDD_RED_BASELINE_COMMIT = WP05_BASE_COMMIT

G01_PRODUCER = "c6065984489456d3901028f0a256385adc7509c7"
G01_MANIFEST_SHA256 = "df343d944b37d7bb3b42322c3efd22fff85e16cfd2afc5350d1f0ecb309fe598"
G01_EVIDENCE_SHA256 = "b57813528ac413e6ad9583d25ed7052cb56827ab58b74cc7e66effc533cbb5ca"

G02_PRODUCER = "84c2da120f4d99e2f43a620a73aab4758b87cf89"
G02_MANIFEST_SHA256 = "8eefa7ea6001725096da25adcfe86dfb55cb41c6260f1c0211924496436b41f5"
G02_EVIDENCE_SHA256 = "e0da15cf3179197773e206f3df4d9dcfdadb80c0beadaa7bf0397ae87f1322a0"

G03_PRODUCER = "b45d7d97a7c328ffae2cbf6e3556ed2092a70de8"
G03_MANIFEST_SHA256 = "147db135f70856578ce5572510e8625ad96be9c13ea751d487fec73d1f4fc4e6"
G03_EVIDENCE_SHA256 = "749f3dff030c7e3441471b50f1fa7c76b67e8c19a52651aa347c192a24a4266c"

G04_PRODUCER = "67fe268ea7a8e56d4441db0a2ea15e88f3169e87"  # receipt producer (handoff v5)
G04_MANIFEST_SHA256 = "25b7b3eaa314748192c34d3b664d6f87bc38082d8e4983c9bbe58dc1b759fdf9"
G04_EVIDENCE_SHA256 = "06c84831935d8470b1cc64d6ba80fbb0d3f9e2e0b768480871edd0b2685b6ace"

ROUND2_CLOSEOUT_SHA = "84e06ad5cce7da3546ef87e1f64fccbf1e654ebe"
L5_READINESS_SHA = "75e2350a23ff10fd765d4845882fe490d080a7d6"
DAG_PATH = "docs/analysis/2026-12-02-round2-neon-planning-closeout/02-corrected-execution-dag.json"

WP01_GIT_MATRIX = os.path.join(
	REPO_ROOT, "docs/audit/retrospective-2026-12/wp-01/shards/GIT/shard-matrix.tsv"
)
WP01_UNIQUE_PATHS = os.path.join(
	REPO_ROOT,
	"docs/audit/retrospective-2026-12/wp-01/attempt-02/inventories/unique-paths.txt",
)
WP01_CHANGE_PATHS = os.path.join(
	REPO_ROOT,
	"docs/audit/retrospective-2026-12/wp-01/attempt-02/inventories/change-paths-summary.tsv",
)
WP01_MERGE_PARENT = os.path.join(
	REPO_ROOT,
	"docs/audit/retrospective-2026-12/wp-01/attempt-02/inventories/merge-parent-diffs.tsv",
)
WP01_REVERTED = os.path.join(
	REPO_ROOT,
	"docs/audit/retrospective-2026-12/wp-01/attempt-02/inventories/reverted-commits.tsv",
)
WP01_RENAMED = os.path.join(
	REPO_ROOT,
	"docs/audit/retrospective-2026-12/wp-01/attempt-02/inventories/renamed-changes.tsv",
)
WP01_PRS = os.path.join(
	REPO_ROOT, "docs/audit/retrospective-2026-12/wp-01/evidence/normalized/prs.tsv"
)
WP01_PR_EVIDENCE = os.path.join(
	REPO_ROOT, "docs/audit/retrospective-2026-12/wp-01/shards/PR/shard-evidence.jsonl"
)
WP01_POST_CUTOFF = os.path.join(
	REPO_ROOT, "docs/audit/retrospective-2026-12/wp-01/dispatch/post-cutoff-delta.jsonl"
)

L5_WP_IDS = tuple(f"L5-WP-{s}" for s in ("01", "02", "03", "04", "05", "06", "07", "08", "09", "10", "11A", "11B", "11C"))

ORCA_SESSION = "orca_session_id:132afa4f-6281-46ca-abc6-843c3b33acad"
PRINCIPAL_MODEL = "composer-2.5"
REL_PREFIX = "docs/audit/retrospective-2026-12/wp-05/"
WP05_PREFIX = "docs/audit/retrospective-2026-12/wp-05"

SHARD_WRITE_ROOT = os.path.join(WP05_ROOT, "shards")

GAP_CLASSES = (
	"CHANGE_WITHOUT_AUTHORITY",
	"AUTHORITY_WITHOUT_CHANGE",
	"OUT_OF_SCOPE_WRITE",
	"CUMULATIVE_CONFLICT",
	"REVERTED_WITHOUT_RECORD",
	"UNMERGED_CANDIDATE_IN_HISTORY",
	"NON_WP_EDIT",
	"SCOPE_OVERLAP",
)