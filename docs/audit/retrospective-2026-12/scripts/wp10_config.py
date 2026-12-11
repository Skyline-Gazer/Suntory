"""Frozen inputs for REA-WP-10 consolidation (Issue #115 REV-4)."""
from __future__ import annotations

import os

BASELINE_B = "5e14fcfa63dc930a7c91d9a1d2bf15bf5d8a39cd"
CUTOFF_UTC = "2026-12-08T14:56:40Z"
ADMISSION_TIP = "0e3bdd62b4285af19910cf9df24f8d92f40c68b3"
AUDIT_BRANCH = "audit/rea-2026-12"
SOURCE_REPO = "Skyline-Gazer/Suntory"

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
AUDIT_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
REPO_ROOT = os.path.abspath(os.path.join(AUDIT_ROOT, "..", "..", ".."))
AUDIT_REL = os.path.relpath(AUDIT_ROOT, REPO_ROOT).replace("\\", "/")
WP10_REL = f"{AUDIT_REL}/wp-10"

# Accepted QA receipts that admitted the next WP (path relative to repo root).
ACCEPTED_RECEIPTS: list[dict[str, str]] = [
	{
		"wp": "01",
		"gate": "G01",
		"path": "docs/audit/retrospective-2026-12/wp-01/attempt-02/qa-receipt-v2.json",
		"receipt_commit": "821baea5a207978f01a7cb683a2cbe908ddf6f06",
	},
	{
		"wp": "02",
		"gate": "G02",
		"path": "docs/audit/retrospective-2026-12/wp-02/qa-receipt.json",
		"receipt_commit": "51d088fcc3dec8c87eda8b279c9058b78dfaa02e",
	},
	{
		"wp": "03",
		"gate": "G03",
		"path": "docs/audit/retrospective-2026-12/wp-03/attempt-02/qa-receipt.json",
		"receipt_commit": "6de9a1df2ee59b6dce3c84743539dc4cdf1afb9d",
	},
	{
		"wp": "04",
		"gate": "G04",
		"path": "docs/audit/retrospective-2026-12/wp-04/qa-receipt-v6.json",
		"receipt_commit": "08b55414c3e1e304eadeafe26cc0e1a23554c79b",
	},
	{
		"wp": "05",
		"gate": "G05",
		"path": "docs/audit/retrospective-2026-12/wp-05/qa-receipt-v2.json",
		"receipt_commit": "da78453a970b5dea1ff2a2a86372cd6463910616",
	},
	{
		"wp": "06",
		"gate": "G06",
		"path": "docs/audit/retrospective-2026-12/wp-06/qa-receipt.json",
		"receipt_commit": "9a95b560722f372b089a61d9b3ce11ce71f8552f",
	},
	{
		"wp": "07",
		"gate": "G07",
		"path": "docs/audit/retrospective-2026-12/wp-07/qa-receipt.json",
		"receipt_commit": "2f7f1944f898f031d392583408660e2b321f8796",
	},
	{
		"wp": "08",
		"gate": "G08",
		"path": "docs/audit/retrospective-2026-12/wp-08/qa-receipt-r2.json",
		"receipt_commit": "a3d4d0e589615f410bcf8678ee369dc2b9fe8d7f",
	},
	{
		"wp": "09",
		"gate": "G09",
		"path": "docs/audit/retrospective-2026-12/wp-09/qa-receipt.json",
		"receipt_commit": "0e3bdd62b4285af19910cf9df24f8d92f40c68b3",
	},
]

DELTA_SOURCES: list[str] = [
	"wp-01/delta-register.jsonl",
	"wp-02/delta-register.jsonl",
	"wp-04/registers/delta-register.jsonl",
	"wp-05/registers/delta-register.jsonl",
	"wp-07/registers/delta-register.jsonl",
	"wp-08/registers/delta-register.jsonl",
	"wp-09/registers/delta-register.jsonl",
	"wp-09/scenarios/r3/delta-register.jsonl",
]

UPSTREAM_EVIDENCE: list[dict[str, str]] = [
	{"wp": "01", "rel": "wp-01/evidence.jsonl"},
	{"wp": "02", "rel": "wp-02/evidence.jsonl"},
	{"wp": "03", "rel": "wp-03/evidence.jsonl"},
	{"wp": "04", "rel": "wp-04/evidence.jsonl"},
	{"wp": "05", "rel": "wp-05/evidence.jsonl"},
	{"wp": "06", "rel": "wp-06/evidence.jsonl"},
	{"wp": "07", "rel": "wp-07/evidence.jsonl"},
	{"wp": "08", "rel": "wp-08/evidence.jsonl"},
	{"wp": "09", "rel": "wp-09/evidence.jsonl"},
]

UPSTREAM_MANIFESTS: list[dict[str, str]] = [
	{"wp": f"{n:02d}", "rel": f"wp-{n:02d}/manifest.json"} for n in range(1, 10)
]

PASS_VERDICTS = frozenset(
	{
		"PASS",
		"REA_VERIFIED_PASS",
		"VERIFIED",
		"HISTORICAL_PASS",
		"REA_VERIFIED_PASS",
		"N/A_BY_DESIGN",
		"SATISFIED",
		"MAPPED",
	},
)

ISOLATION_WHITELIST_OUTSIDE_WP = frozenset(
	{
		# G09 QA receipt commit added wp-08 second receipt (documented L4 in G09 QA).
		"docs/audit/retrospective-2026-12/wp-08/qa-receipt-r2.json",
	},
)

CONSOLIDATED_ARTIFACTS = [
	"README.md",
	"report.md",
	"remediation-plan.md",
	"delta-register.jsonl",
	"post-cutoff-delta-register.jsonl",
	"compliance-seal.json",
	"consolidated/criteria-evidence-index.tsv",
	"consolidated/findings-index.tsv",
	"consolidated/gate-index.tsv",
	"consolidated/coverage-table.tsv",
]