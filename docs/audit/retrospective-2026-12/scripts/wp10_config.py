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
		"path": "docs/audit/retrospective-2026-12/wp-02/attempt-04/qa-receipt.json",
		"receipt_commit": "62f8e318e3831bc37795073829d5b6193f72c145",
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
	"wp-01/attempt-02/delta-register.jsonl",
	"wp-02/delta-register.jsonl",
	"wp-02/attempt-04/delta-register.jsonl",
	"wp-04/registers/delta-register.jsonl",
	"wp-05/registers/delta-register.jsonl",
	"wp-07/registers/delta-register.jsonl",
	"wp-08/registers/delta-register.jsonl",
	"wp-09/registers/delta-register.jsonl",
	"wp-09/scenarios/r3/delta-register.jsonl",
]

UPSTREAM_EVIDENCE: list[dict[str, str]] = [
	{
		"wp": "01",
		"rel": "wp-01/evidence.jsonl",
		"selection_rule": "G01 attempt-01 corpus (9652 rows); unioned with attempt-02 correction per G01 receipt manifest effective set",
	},
	{
		"wp": "01",
		"rel": "wp-01/attempt-02/evidence.jsonl",
		"selection_rule": "G01 accepted correction attempt-02 (412 rows); zero evidence_id overlap with attempt-01",
	},
	{
		"wp": "02",
		"rel": "wp-02/attempt-04/evidence.jsonl",
		"selection_rule": "G02 accepted receipt @ 62f8e318e (PASS); next gate G03 immutable_inputs.g03_base_commit points at this attempt",
	},
	{
		"wp": "03",
		"rel": "wp-03/attempt-02/evidence.jsonl",
		"selection_rule": "G03 accepted receipt @ 6de9a1df (PASS_WITH_LIMITATIONS); supersedes rejected attempt-01 root evidence.jsonl",
	},
	{"wp": "04", "rel": "wp-04/evidence.jsonl", "selection_rule": "G04 accepted receipt @ 08b55414c (handoff tip for G05)"},
	{"wp": "05", "rel": "wp-05/evidence.jsonl", "selection_rule": "G05 accepted receipt @ da78453a (handoff tip for G06)"},
	{"wp": "06", "rel": "wp-06/evidence.jsonl", "selection_rule": "G06 accepted receipt @ 9a95b560 (handoff tip for G07)"},
	{"wp": "07", "rel": "wp-07/evidence.jsonl", "selection_rule": "G07 accepted receipt @ 2f7f1944 (handoff tip for G08)"},
	{"wp": "08", "rel": "wp-08/evidence.jsonl", "selection_rule": "G08 accepted receipt @ a3d4d0e5 (handoff tip for G09)"},
	{"wp": "09", "rel": "wp-09/evidence.jsonl", "selection_rule": "G09 accepted receipt @ 0e3bdd62b (admission tip for WP-10)"},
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