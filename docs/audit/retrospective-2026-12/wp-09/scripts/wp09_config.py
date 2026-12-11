"""Shared constants for REA-WP-09 / REA-G09."""
from __future__ import annotations

import os

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
WP09_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
AUDIT_ROOT = os.path.abspath(os.path.join(WP09_ROOT, ".."))
REPO_ROOT = os.path.abspath(os.path.join(AUDIT_ROOT, "..", "..", ".."))
WP09_REL = os.path.relpath(WP09_ROOT, REPO_ROOT).replace("\\", "/")

BASELINE_B = "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd"
FIREFLY_SHA = "5de25c40cf3778451107dd2508e869536dac27ad"
CUTOFF_UTC = "2026-12-08T14:56:40Z"
ADMISSION_BASE = "a3d4d0e589615f410bcf8678ee369dc2b9fe8d7f"

PRODUCT_SOURCE = os.environ.get(
	"REA_WP09_SOURCE",
	"/home/ian/workspace/rea/rea-wp-08-source",
)
FIREFLY_TREE = os.environ.get(
	"REA_WP09_FIREFLY",
	"/home/ian/workspace/rea/rea-wp-02-scratch/rea-wp-02-test-firefly",
)
SCRATCH_ROOT = os.environ.get(
	"REA_WP09_SCRATCH",
	os.path.join(WP09_ROOT, ".scratch"),
)

CANDIDATE_PORT = int(os.environ.get("REA_WP09_CANDIDATE_PORT", "4372"))
FIREFLY_PORT = int(os.environ.get("REA_WP09_FIREFLY_PORT", "4371"))

FROZEN_REGISTER = os.path.join(WP09_ROOT, "scenarios", "scenario-register.jsonl")
FROZEN_EXPECTED = os.path.join(WP09_ROOT, "scenarios", "expected-behavior.json")
FROZEN_EXCLUSIONS = os.path.join(WP09_ROOT, "scenarios", "exclusions.jsonl")
SHARD_CONTRACT = os.path.join(WP09_ROOT, "shards", "shard-contract.json")

UPSTREAM_MANIFEST_SHA256 = {
	"G01": "545415daab0498f155fbf46ca404c526ffe68dc5da49913af931aa33ac719fc3",
	"G02": "e89e299b01a312ffcc9987f0784fd6ebfba084b68dad2c4d951cd1d98fbab52d",
	"G03": "eb32908a7324cc737917b2c59dffd93e0729cd193ede20e9e638852778262ded",
	"G04": "25b7b3eaa314748192c34d3b664d6f87bc38082d8e4983c9bbe58dc1b759fdf9",
	"G05": "763b84ca3841b4212e50768d99a735a6180e336d7a0864d8ccecbc4bc8436785",
	"G06": "eb4ec19332861a6314f88116886b0d50d6cdd32f99ef417e4bf7d008459c78d9",
	"G07": "1fbb6729badc67d5c7fdf9d7a99a5d82d4028c2201c9fc38976e20c189b9ac28",
	"G08": "manifest digest verified at admission from wp-08/qa-receipt-r2.json producer chain",
}

SHARD_SCENARIOS = {
	"S1": "D1",
	"S2": ("D2", "D3"),
	"S3": "D4",
	"S4": ("D5", "D6"),
}


def regen_derived_only() -> bool:
	return os.environ.get("WP09_REGEN_DERIVED") == "1"


DERIVED_REL_PATHS = (
	"evidence.jsonl",
	"manifest.json",
	"report.md",
	"shards/S1/shard-evidence.jsonl",
	"shards/S1/shard-manifest.json",
	"shards/S1/shard-matrix.tsv",
	"shards/S2/shard-evidence.jsonl",
	"shards/S2/shard-manifest.json",
	"shards/S2/shard-matrix.tsv",
	"shards/S3/shard-evidence.jsonl",
	"shards/S3/shard-manifest.json",
	"shards/S3/shard-matrix.tsv",
	"shards/S4/shard-evidence.jsonl",
	"shards/S4/shard-manifest.json",
	"shards/S4/shard-matrix.tsv",
)