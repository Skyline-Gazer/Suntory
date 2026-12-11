"""Upstream verdict vocabulary → WP-10 consolidation classes (read-only interpretation)."""
from __future__ import annotations

from typing import Any

# Sources cited in report § Verdict vocabulary mapping.
VERDICT_MAPPING_SOURCES: list[dict[str, str]] = [
	{
		"wp": "01",
		"source": "docs/audit/retrospective-2026-12/wp-01/shards/SHARD-CONTRACT.md",
		"field": "verdict",
		"pass": "VERIFIED_STATIC, VERIFIED_RUNTIME",
		"open": "UNVERIFIED, FAIL, NOT_APPLICABLE",
	},
	{
		"wp": "02",
		"source": "docs/audit/retrospective-2026-12/wp-02/shards/SHARD-CONTRACT.md (same verdict enum as G01)",
		"field": "verdict",
		"pass": "VERIFIED_STATIC",
		"open": "(none in delivered evidence)",
	},
	{
		"wp": "03",
		"source": "docs/audit/retrospective-2026-12/wp-03/attempt-02/evidence.jsonl",
		"field": "verification_status + disposition; criteria-index `verdict`=verification_status, `disposition`=disposition",
		"pass": "verification_status=VERIFIED (including NO_FINDING and UNVERIFIED-P2-REGISTER inventory rows)",
		"open": "disposition=FINDING or verification_status=UNVERIFIED with applicability≠research_only inventory-only",
	},
	{
		"wp": "04",
		"source": "docs/audit/retrospective-2026-12/wp-04/evidence.jsonl + wp-04/qa-receipt-v3.json limitations",
		"field": "verification_status (no verdict column)",
		"pass": "VERIFIED; planning_anchor UNVERIFIED on CROSS:G03-210-UNVERIFIED-PRESERVED (inherited G03, not WP-04 defect)",
		"open": "UNVERIFIED (except preservation anchor above)",
	},
	{
		"wp": "05",
		"source": "docs/audit/retrospective-2026-12/wp-05/evidence.jsonl",
		"field": "verdict",
		"pass": "VERIFIED",
		"open": "FINDING",
	},
	{
		"wp": "06",
		"source": "docs/audit/retrospective-2026-12/wp-06/evidence.jsonl",
		"field": "verdict",
		"pass": "VERIFIED",
		"open": "FINDING",
	},
	{
		"wp": "07",
		"source": "docs/audit/retrospective-2026-12/wp-07/evidence.jsonl",
		"field": "verdict",
		"pass": "VERIFIED_STATIC, VERIFIED",
		"open": "UNVERIFIED",
	},
	{
		"wp": "08",
		"source": "docs/audit/retrospective-2026-12/wp-08/evidence.jsonl",
		"field": "verdict",
		"pass": "REA_VERIFIED_PASS",
		"open": "FAIL, UNVERIFIED, NOT_COMPARABLE, NOT_APPLICABLE",
	},
	{
		"wp": "09",
		"source": "docs/audit/retrospective-2026-12/wp-09/evidence.jsonl",
		"field": "verdict",
		"pass": "REA_VERIFIED_PASS",
		"open": "UNVERIFIED, NOT_APPLICABLE",
	},
]

PASS_VERDICTS_EXPLICIT = frozenset(
	{
		"PASS",
		"REA_VERIFIED_PASS",
		"VERIFIED",
		"VERIFIED_STATIC",
		"VERIFIED_RUNTIME",
		"HISTORICAL_PASS",
		"N/A_BY_DESIGN",
		"SATISFIED",
		"MAPPED",
		"VERIFIED_AS_DISCLOSED_LIMITATION",
	},
)

OPEN_FINDING_VERDICTS = frozenset(
	{
		"FINDING",
		"UNVERIFIED",
		"FAIL",
		"NOT_APPLICABLE",
		"NOT_COMPARABLE",
	},
)

REMEDIATION_VERDICTS = frozenset(
	{
		"FINDING",
		"UNVERIFIED",
		"FAIL",
		"NOT_COMPARABLE",
	},
)


def effective_verdict(wp: str, row: dict[str, Any]) -> tuple[str, str]:
	"""Return (display_verdict, classification) where classification is pass|open|schema_gap."""
	raw = str(row.get("verdict") or "").strip()
	if wp == "03":
		vs = str(row.get("verification_status", "")).strip()
		disp = str(row.get("disposition", "")).strip()
		applic = str(row.get("applicability", "")).strip()
		if disp == "FINDING":
			return ("FINDING", "open")
		if vs == "UNVERIFIED":
			return ("UNVERIFIED", "open")
		if vs == "VERIFIED" and disp == "UNVERIFIED-P2-REGISTER" and applic == "research_only":
			return ("VERIFIED", "pass")
		if vs == "VERIFIED" and disp == "NO_FINDING":
			return ("VERIFIED", "pass")
		if vs:
			return (vs, "pass" if vs in PASS_VERDICTS_EXPLICIT else "open")
		return ("", "schema_gap")
	if wp == "04":
		vs = str(row.get("verification_status", "")).strip()
		sid = str(
			row.get("stable_id") or row.get("criterion_id") or row.get("scenario_id") or "",
		).strip()
		vtype = str(row.get("verification_type", "")).strip()
		if (
			sid == "CROSS:G03-210-UNVERIFIED-PRESERVED"
			or (vtype == "planning_anchor" and vs == "UNVERIFIED")
		):
			return ("PRESERVED_UNVERIFIED", "pass")
		if not vs:
			return ("", "schema_gap")
		if vs in PASS_VERDICTS_EXPLICIT:
			return (vs, "pass")
		if vs in OPEN_FINDING_VERDICTS:
			return (vs, "open")
		return (vs, "open" if vs else "schema_gap")
	if raw:
		if raw in PASS_VERDICTS_EXPLICIT or raw.startswith("PASS"):
			return (raw, "pass")
		if raw in OPEN_FINDING_VERDICTS:
			return (raw, "open")
		return (raw, "open")
	vs = str(row.get("verification_status", "")).strip()
	if vs:
		if vs in PASS_VERDICTS_EXPLICIT:
			return (vs, "pass")
		return (vs, "open")
	return ("", "schema_gap")


def criteria_index_verdict(wp: str, row: dict[str, Any]) -> str:
	"""Column stored in consolidated/criteria-evidence-index.tsv `verdict` field."""
	if wp == "03":
		return str(row.get("verification_status", "")).strip()
	if wp == "04":
		return str(row.get("verification_status", "")).strip()
	display, cls = effective_verdict(wp, row)
	if cls == "schema_gap":
		return ""
	if not str(row.get("verdict") or "").strip():
		return display
	return str(row.get("verdict", "")).strip()


def criteria_index_disposition(wp: str, row: dict[str, Any]) -> str:
	if wp == "03":
		return str(row.get("disposition", "")).strip()
	if wp == "04":
		sid = str(row.get("stable_id") or row.get("criterion_id") or "").strip()
		if sid == "CROSS:G03-210-UNVERIFIED-PRESERVED":
			return "PRESERVED_G03_INHERITED"
	return ""


def is_findings_index_row(wp: str, row: dict[str, Any]) -> bool:
	if is_open_finding_row(wp, row):
		return True
	v, _ = effective_verdict(wp, row)
	return wp == "04" and v == "PRESERVED_UNVERIFIED"


def preserved_unverified_summary(wp: str, row: dict[str, Any]) -> str:
	if wp != "04":
		return ""
	return (
		"Inherited G03 210 UNVERIFIED preserved read-only (wp-04/qa-receipt-v6: not a recoverable WP-04 omission). "
		+ str(row.get("claim_quote", ""))[:200]
	)


def is_remediation_row(wp: str, row: dict[str, Any]) -> bool:
	v, cls = effective_verdict(wp, row)
	return cls == "open" and v in REMEDIATION_VERDICTS and v != "NOT_APPLICABLE"


def is_open_finding_row(wp: str, row: dict[str, Any]) -> bool:
	v, cls = effective_verdict(wp, row)
	return cls == "open" and v in OPEN_FINDING_VERDICTS


def summarize_verdicts() -> dict[str, Any]:
	"""Aggregate effective verdict counts per WP (streaming caller supplies rows)."""
	return {}