"""Shared constants for REA-WP-08 / REA-G08."""
from __future__ import annotations

import os

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
WP08_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
AUDIT_ROOT = os.path.abspath(os.path.join(WP08_ROOT, ".."))
REPO_ROOT = os.path.abspath(os.path.join(AUDIT_ROOT, "..", "..", ".."))
WP08_REL = os.path.relpath(WP08_ROOT, REPO_ROOT).replace("\\", "/")

# Exported for validators
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))

BASELINE_B = "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd"
FIREFLY_SHA = "5de25c40cf3778451107dd2508e869536dac27ad"
CUTOFF_UTC = "2026-12-08T14:56:40Z"
ADMISSION_BASE = "2f7f1944f898f031d392583408660e2b321f8796"

PERF_PROPOSAL_SHA = "fa4716372dbdd7a44fa3428177d77025f21fb69f"
OWNER_L4_COMMENT_ID = "7468573713"

PRODUCT_SOURCE = os.environ.get(
	"REA_WP08_SOURCE",
	"/home/ian/workspace/rea/rea-wp-08-source",
)
FIREFLY_TREE = os.environ.get(
	"REA_WP08_FIREFLY",
	"/home/ian/workspace/rea/rea-wp-02-scratch/rea-wp-02-test-firefly",
)
SCRATCH_ROOT = os.environ.get(
	"REA_WP08_SCRATCH",
	os.path.join(WP08_ROOT, ".scratch"),
)

WP02_REGISTER = os.path.join(
	REPO_ROOT, "docs/audit/retrospective-2026-12/wp-02/matrices/01-feature-register.tsv"
)
WP02_MATRIX_RAW = os.path.join(
	REPO_ROOT, "docs/audit/retrospective-2026-12/wp-02/raw/final-feature-decision-matrix.tsv"
)

UPSTREAM_MANIFEST_SHA256 = {
	"G01": "545415daab0498f155fbf46ca404c526ffe68dc5da49913af931aa33ac719fc3",
	"G02": "e89e299b01a312ffcc9987f0784fd6ebfba084b68dad2c4d951cd1d98fbab52d",
	"G03": "eb32908a7324cc737917b2c59dffd93e0729cd193ede20e9e638852778262ded",
	"G04": "25b7b3eaa314748192c34d3b664d6f87bc38082d8e4983c9bbe58dc1b759fdf9",
	"G05": "763b84ca3841b4212e50768d99a735a6180e336d7a0864d8ccecbc4bc8436785",
	"G06": "eb4ec19332861a6314f88116886b0d50d6cdd32f99ef417e4bf7d008459c78d9",
	"G07": "1fbb6729badc67d5c7fdf9d7a99a5d82d4028c2201c9fc38976e20c189b9ac28",
}

UPSTREAM_EVIDENCE_SHA256 = {
	"G01": "2b619877ca616755425a0e71f6ca10f9f390f1150886c5a19183229bd22169f1",
	"G02": "a0da6039ed457bdf583cda2de98813278e095bb74c2368a4af53fbac0af76ed0",
	"G03": "2b4e8093d997b047d8d97435de48b5e76fc96f4771d9c6ba585a4fd6cd4ae554",
	"G04": "06c84831935d8470b1cc64d6ba80fbb0d3f9e2e0b768480871edd0b2685b6ace",
	"G05": "72a1bf7137fde3d9f947dffc52be4dd93a401fd3c8848af80a6a2529967d747e",
	"G06": "c3503ee2a90f3a1787316aa65c9296dc07dc1725b110ddf8c84a82b479ef968f",
	"G07": "81222f3df3c521902cff82c62edd74b0df3306d6b3c9db4fd02141c443f77c78",
}

SHARD_CRITERIA = {
	"E1": "func",
	"E2": ("sec", "a11y"),
	"E3": ("perf", "deploy"),
}

FROZEN_DENOMINATOR = os.path.join(WP08_ROOT, "criteria", "criterion-denominator.json")
FROZEN_REGISTER = os.path.join(WP08_ROOT, "criteria", "criterion-register.jsonl")

# R2: regenerate derived artifacts from committed raw observations only (no rebuild).
def regen_derived_only() -> bool:
	return os.environ.get("WP08_REGEN_DERIVED") == "1"

# Paths under wp-08 that regen may rewrite (committed raw under shards/*/raw is excluded).
DERIVED_REL_PATHS = (
	"evidence.jsonl",
	"manifest.json",
	"report.md",
	"performance/measurements.json",
	"shards/E1/shard-evidence.jsonl",
	"shards/E1/shard-manifest.json",
	"shards/E1/shard-matrix.tsv",
	"shards/E2/shard-evidence.jsonl",
	"shards/E2/shard-manifest.json",
	"shards/E2/shard-matrix.tsv",
	"shards/E3/shard-evidence.jsonl",
	"shards/E3/shard-manifest.json",
	"shards/E3/shard-matrix.tsv",
)