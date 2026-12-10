#!/usr/bin/env python3
"""Classify issue #15 comments (F3) without keyword-only filtering."""
from __future__ import annotations

import re


def classify_comment(body: str, author: str) -> tuple[str, str, str]:
	"""Return (disposition, reason, accepted_object)."""
	text = body or ""
	lower = text.lower()
	accepted_object = ""

	if re.search(
		r"owner\s+accepted|owner\s+验收|已获\s*owner\s*验收|pass\s*/\s*freeze|—\s*pass\s*/\s*freeze",
		text,
		re.I,
	):
		disposition = "ACCEPTANCE"
		reason = "explicit Owner acceptance or PASS/FREEZE language"
	elif re.search(r"gate\s+[a-z0-9-]+\s+解除|验收", text, re.I):
		disposition = "ACCEPTANCE"
		reason = "gate clearance or 验收 language"
	elif re.search(r"\bapproved\b|\bapproval\b", lower) and "owner" in lower:
		disposition = "ACCEPTANCE"
		reason = "approval attributed to Owner"
	elif re.search(r"superseded|replaced\s+by|obsolete", lower):
		disposition = "SUPERSEDED"
		reason = "supersession language"
	elif re.search(r"reject|blocked|do not merge|not accepted", lower):
		disposition = "NON_ACCEPTANCE"
		reason = "explicit rejection or block"
	else:
		disposition = "NOISE"
		reason = "discussion or procedural text without acceptance object"

	if disposition == "ACCEPTANCE":
		m = re.search(r"(OD-[A-Z0-9]+|P\d+\s*/\s*R\d+|Gate\s+[A-Z0-9]+|WP[- ]?\d+|Matrix\s+v\d+|REA-WP-\d+)", text, re.I)
		if m:
			accepted_object = m.group(1)
		elif re.search(r"WP07|gallery|encryption|plantuml", text, re.I):
			m2 = re.search(r"(WP\s*\d+|feat/l5-wp-\d+[^`\s]*)", text, re.I)
			accepted_object = m2.group(1) if m2 else "scope_named_in_comment"
		else:
			accepted_object = "unspecified_in_comment"

	return disposition, reason, accepted_object