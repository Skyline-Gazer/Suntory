"""Shared constants for REA-WP-07 Audit-06 CI/QA evidence forensics."""
from __future__ import annotations

import os

WP07_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
AUDIT_ROOT = os.path.abspath(os.path.join(WP07_ROOT, ".."))
REPO_ROOT = os.path.abspath(os.path.join(AUDIT_ROOT, "..", "..", ".."))

BASELINE_B = "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd"
BASELINE_TREE = "9a91e06e1928f55a2088b42f379e4abb22a133a6"
PRODUCT_ORIGIN_SHA = "9df2a1a2ebe895c277ea267434476acff7758fd6"
CUTOFF_UTC = "2026-12-08T14:56:40Z"
WP07_BASE_COMMIT = "9a95b560722f372b089a61d9b3ce11ce71f8552f"
SOURCE_REPO = "Skyline-Gazer/Suntory"

G01_MANIFEST_SHA256 = "545415daab0498f155fbf46ca404c526ffe68dc5da49913af931aa33ac719fc3"
G01_EVIDENCE_SHA256 = "2b619877ca616755425a0e71f6ca10f9f390f1150886c5a19183229bd22169f1"
G02_MANIFEST_SHA256 = "e89e299b01a312ffcc9987f0784fd6ebfba084b68dad2c4d951cd1d98fbab52d"
G02_EVIDENCE_SHA256 = "a0da6039ed457bdf583cda2de98813278e095bb74c2368a4af53fbac0af76ed0"
G03_MANIFEST_SHA256 = "eb32908a7324cc737917b2c59dffd93e0729cd193ede20e9e638852778262ded"
G03_EVIDENCE_SHA256 = "2b4e8093d997b047d8d97435de48b5e76fc96f4771d9c6ba585a4fd6cd4ae554"
G04_MANIFEST_SHA256 = "25b7b3eaa314748192c34d3b664d6f87bc38082d8e4983c9bbe58dc1b759fdf9"
G04_EVIDENCE_SHA256 = "06c84831935d8470b1cc64d6ba80fbb0d3f9e2e0b768480871edd0b2685b6ace"
G05_MANIFEST_SHA256 = "763b84ca3841b4212e50768d99a735a6180e336d7a0864d8ccecbc4bc8436785"
G05_EVIDENCE_SHA256 = "72a1bf7137fde3d9f947dffc52be4dd93a401fd3c8848af80a6a2529967d747e"
G06_MANIFEST_SHA256 = "eb4ec19332861a6314f88116886b0d50d6cdd32f99ef417e4bf7d008459c78d9"
G06_EVIDENCE_SHA256 = "c3503ee2a90f3a1787316aa65c9296dc07dc1725b110ddf8c84a82b479ef968f"

WP01_CI_TSV = os.path.join(
	REPO_ROOT,
	"docs/audit/retrospective-2026-12/wp-01/evidence/normalized/ci-runs.tsv",
)
WP01_CI_RAW = os.path.join(
	REPO_ROOT,
	"docs/audit/retrospective-2026-12/wp-01/dispatch/expected-ids/ci-runs.raw.jsonl",
)
WP01_PRS_TSV = os.path.join(
	REPO_ROOT,
	"docs/audit/retrospective-2026-12/wp-01/evidence/normalized/prs.tsv",
)
WP06_EXPECTED = os.path.join(
	REPO_ROOT,
	"docs/audit/retrospective-2026-12/wp-06/registers/expected-ids.json",
)
WP06_EVIDENCE = os.path.join(
	REPO_ROOT,
	"docs/audit/retrospective-2026-12/wp-06/evidence.jsonl",
)
LOGS_ARTIFACTS_INDEX = os.path.join(WP07_ROOT, "registers", "raw", "logs-artifacts-index.jsonl")
CONTROL_SPECS = os.path.join(WP07_ROOT, "registers", "control-specs.json")
CONTROL_ANCHOR = os.path.join(WP07_ROOT, "registers", "control-anchor.json")

ORCA_SESSION = "orca_session_id:3ac0e37a-387d-4161-874f-2d87818e9ac5"
PRINCIPAL_MODEL = "composer-2.5"
REL_PREFIX = "docs/audit/retrospective-2026-12/wp-07/"
WP07_PREFIX = "docs/audit/retrospective-2026-12/wp-07"

SHARD_IDS = ("E1", "E2", "E3", "E4")

FROZEN_REGISTER = os.path.join(WP07_ROOT, "registers", "frozen-expected-ids.json")
RAW_RUNS = os.path.join(WP07_ROOT, "registers", "raw", "runs-cutoff.json")
RAW_JOBS_DIR = os.path.join(WP07_ROOT, "registers", "raw", "jobs")

VERDICT_SEMANTICS = (
	"historical_verdict records the workflow/receipt outcome on the tested tree only; "
	"present_audit_verdict records this REA-WP-07 disposition; "
	"qualification != product PASS."
)