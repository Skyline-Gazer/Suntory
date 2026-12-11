"""Derived verdict classification (R7) — single source for all producers."""
from __future__ import annotations


def evidence_type(
	*,
	row_kind: str,
	static_verify: bool = False,
	in_repo: bool = False,
	owner_comment: bool = False,
) -> str:
	if static_verify:
		return "static"
	if owner_comment:
		return "owner_acceptance"
	if in_repo:
		return "static"
	if row_kind in ("RUN", "JOB"):
		return "ci"
	if row_kind == "PRODUCER":
		return "reported"
	return "reported"


def historical_outcome(*, conclusion: str | None) -> str:
	c = (conclusion or "").lower()
	if c in ("failure", "timed_out", "action_required", "stale"):
		return "HISTORICAL_FAIL"
	if c in ("cancelled", "skipped"):
		return "HISTORICAL_NOT_RUN"
	if c == "success":
		return "HISTORICAL_PASS"
	return "HISTORICAL_NOT_RUN"


def tree_match_for_verdict(tree_matches_criterion: bool | str | None) -> bool | None:
	if tree_matches_criterion is True:
		return True
	if tree_matches_criterion is False:
		return False
	return None


def historical_verdict_pass(
	*,
	conclusion: str | None,
	tree_matches_criterion: bool | str | None,
) -> str:
	"""OD-07 class only when historical outcome was a pass and tree match is affirmative."""
	outcome = historical_outcome(conclusion=conclusion)
	if outcome != "HISTORICAL_PASS":
		return outcome
	if tree_match_for_verdict(tree_matches_criterion) is True:
		return "HISTORICAL_PASS"
	return "HISTORICAL_PASS_UNVERIFIED"


def present_audit_verdict(
	*,
	raw_retrieved: bool,
	historical: str,
	is_pass_class: bool = False,
) -> str:
	if not raw_retrieved:
		return "UNVERIFIED"
	if historical in ("HISTORICAL_FAIL", "HISTORICAL_NOT_RUN"):
		return "UNVERIFIED"
	if historical == "HISTORICAL_PASS_CONTRADICTED":
		return "UNVERIFIED"
	if is_pass_class:
		return "VERIFIED_STATIC"
	if historical in ("HISTORICAL_PASS", "HISTORICAL_PASS_UNVERIFIED"):
		return "VERIFIED_STATIC"
	return "UNVERIFIED"


def qa_independence_class(role: str, overlap: str | None, session: str, model: str) -> str:
	role_l = (role or "").lower()
	if overlap == "none" and ("independent" in role_l or "independent_qa" in role_l):
		return "INDEPENDENT_QA"
	if session or "composer" in (model or "").lower() or "agent" in role_l or "orca_session" in (session or ""):
		if overlap == "none" and "independent" in role_l:
			return "INDEPENDENT_QA"
		return "AGENT_PRODUCED_NOT_INDEPENDENT"
	return "UNATTRIBUTED"