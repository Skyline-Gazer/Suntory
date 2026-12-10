"""Shared constants for REA-WP-06 Audit-05 test contracts."""
from __future__ import annotations

import os

WP06_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
AUDIT_ROOT = os.path.abspath(os.path.join(WP06_ROOT, ".."))
REPO_ROOT = os.path.abspath(os.path.join(AUDIT_ROOT, "..", "..", ".."))

BASELINE_B = "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd"
BASELINE_TREE = "9a91e06e1928f55a2088b42f379e4abb22a133a6"
PRODUCT_ORIGIN_SHA = "9df2a1a2ebe895c277ea267434476acff7758fd6"
CUTOFF_UTC = "2026-12-08T14:56:40Z"
WP06_BASE_COMMIT = "da78453a970b5dea1ff2a2a86372cd6463910616"
TDD_RED_BASELINE_COMMIT = WP06_BASE_COMMIT

G01_MANIFEST_SHA256 = "df343d944b37d7bb3b42322c3efd22fff85e16cfd2afc5350d1f0ecb309fe598"
G01_EVIDENCE_SHA256 = "b57813528ac413e6ad9583d25ed7052cb56827ab58b74cc7e66effc533cbb5ca"
G02_MANIFEST_SHA256 = "8eefa7ea6001725096da25adcfe86dfb55cb41c6260f1c0211924496436b41f5"
G02_EVIDENCE_SHA256 = "e0da15cf3179197773e206f3df4d9dcfdadb80c0beadaa7bf0397ae87f1322a0"
G03_MANIFEST_SHA256 = "147db135f70856578ce5572510e8625ad96be9c13ea751d487fec73d1f4fc4e6"
G03_EVIDENCE_SHA256 = "749f3dff030c7e3441471b50f1fa7c76b67e8c19a52651aa347c192a24a4266c"
G04_MANIFEST_SHA256 = "25b7b3eaa314748192c34d3b664d6f87bc38082d8e4983c9bbe58dc1b759fdf9"
G04_EVIDENCE_SHA256 = "06c84831935d8470b1cc64d6ba80fbb0d3f9e2e0b768480871edd0b2685b6ace"
G05_MANIFEST_SHA256 = "763b84ca3841b4212e50768d99a735a6180e336d7a0864d8ccecbc4bc8436785"
G05_EVIDENCE_SHA256 = "72a1bf7137fde3d9f947dffc52be4dd93a401fd3c8848af80a6a2529967d747e"

G02_PRODUCER = "84c2da120f4d99e2f43a620a73aab4758b87cf89"
G03_PRODUCER = "b45d7d97a7c328ffae2cbf6e3556ed2092a70de8"
G04_PRODUCER = "67fe268ea7a8e56d4441db0a2ea15e88f3169e87"

WP02_REGISTER = "docs/audit/retrospective-2026-12/wp-02/matrices/01-feature-register.tsv"
WP03_EVIDENCE = "docs/audit/retrospective-2026-12/wp-03/evidence.jsonl"
WP04_EVIDENCE = "docs/audit/retrospective-2026-12/wp-04/evidence.jsonl"

VERDICT_SEMANTICS = (
	"verdict=FINDING when finding_id is set (criterion not satisfied or unwired); "
	"verdict=VERIFIED when the row's disposition is accurately recorded with no finding_id."
)

WP01_PRODUCT_COMMITS = os.path.join(
	REPO_ROOT,
	"docs/audit/retrospective-2026-12/wp-01/evidence/git-canonical/sets/product.txt",
)
WP01_MERGE_PARENT = os.path.join(
	REPO_ROOT,
	"docs/audit/retrospective-2026-12/wp-01/attempt-02/inventories/merge-parent-diffs.tsv",
)
WP01_CI = os.path.join(
	REPO_ROOT,
	"docs/audit/retrospective-2026-12/wp-01/evidence/normalized/ci-runs.tsv",
)
WP01_PRS = os.path.join(
	REPO_ROOT, "docs/audit/retrospective-2026-12/wp-01/evidence/normalized/prs.tsv"
)
WP02_FEATURES = os.path.join(
	REPO_ROOT,
	"docs/audit/retrospective-2026-12/wp-02/matrices/01-feature-register.tsv",
)
WP03_EXPECTED = os.path.join(
	REPO_ROOT, "docs/audit/retrospective-2026-12/wp-03/registers/expected-ids.json"
)
WP04_EXPECTED = os.path.join(
	REPO_ROOT, "docs/audit/retrospective-2026-12/wp-04/registers/expected-ids.json"
)

ORCA_SESSION = "orca_session_id:5cff98f0-6e8f-4521-9b27-d14bb8ced1de"
PRINCIPAL_MODEL = "composer-2.5"
REL_PREFIX = "docs/audit/retrospective-2026-12/wp-06/"
WP06_PREFIX = "docs/audit/retrospective-2026-12/wp-06"

SHARD_IDS = ("T1", "T2", "T3", "T4", "T5")