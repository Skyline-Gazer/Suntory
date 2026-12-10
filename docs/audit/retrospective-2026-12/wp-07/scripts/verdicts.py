"""Derived verdict classification (R7) — single source for all producers."""
from __future__ import annotations


def evidence_type(
	*,
	row_kind: str,
	rerun: bool = False,
	in_repo: bool = False,
	owner_comment: bool = False,
) -> str:
	if rerun:
		return "independent_rerun"
	if owner_comment:
		return "owner_acceptance"
	if in_repo:
		return "static"
	if row_kind in ("RUN", "JOB"):
		return "ci"
	return "reported"


def historical_verdict(
	*,
	conclusion: str | None,
	tree_fetchable: bool,
	tree_matches_criterion: bool,
) -> str:
	if conclusion in (None, "", "neutral", "skipped", "cancelled"):
		return "HISTORICAL_PASS_UNVERIFIED"
	if conclusion == "success" and tree_fetchable and tree_matches_criterion:
		return "HISTORICAL_PASS"
	if conclusion == "success":
		return "HISTORICAL_PASS_UNVERIFIED"
	if conclusion in ("failure", "timed_out", "action_required", "stale"):
		return "HISTORICAL_PASS_CONTRADICTED"
	return "HISTORICAL_PASS_UNVERIFIED"


def present_audit_verdict(
	*,
	raw_retrieved: bool,
	reconciled_wp01: bool,
	historical: str,
	rerun_ok: bool | None = None,
) -> str:
	if rerun_ok is True:
		return "REA_VERIFIED_PASS"
	if not raw_retrieved:
		return "UNVERIFIED"
	if not reconciled_wp01:
		return "UNVERIFIED"
	if historical == "HISTORICAL_PASS_CONTRADICTED":
		return "UNVERIFIED"
	if historical in ("HISTORICAL_PASS", "HISTORICAL_PASS_UNVERIFIED"):
		return "VERIFIED_STATIC" if raw_retrieved else "UNVERIFIED"
	return "UNVERIFIED"


def qa_independence_class(producer_role: str, reviewer_overlap: str | None) -> str:
	if reviewer_overlap == "none" and producer_role.startswith("independent"):
		return "INDEPENDENT_QA"
	if "agent" in producer_role.lower() or "composer" in producer_role.lower():
		return "AGENT_PRODUCED_NOT_INDEPENDENT"
	return "UNATTRIBUTED"