#!/usr/bin/env python3
"""Parse QA receipt JSON at pinned commit (F4)."""
from __future__ import annotations

import json

from git_evidence import load_json_at, normalise_crlf, git_blob_raw
from verdicts import qa_independence_class


def parse_qa_receipt(commit: str, path: str) -> dict:
	try:
		doc = load_json_at(commit, path)
	except Exception:
		return {"parse_error": True}
	reviewer = doc.get("reviewer") or {}
	indep = doc.get("independence") or {}
	role = reviewer.get("role", "")
	overlap = indep.get("overlap", "")
	session = reviewer.get("principal_session_id") or reviewer.get("session_id") or ""
	model = reviewer.get("model_id") or ""
	harness = reviewer.get("harness") or ""
	verdict = doc.get("verdict", "")
	inputs = doc.get("immutable_inputs") or doc.get("inputs") or {}
	reviewed = (
		inputs.get("handoff_tip_commit_z")
		or inputs.get("producer_output_commit")
		or inputs.get("producer_p1_commit")
		or ""
	)
	klass = qa_independence_class(role, overlap, session, model)
	return {
		"reviewed_commit": reviewed,
		"verdict": verdict,
		"reviewer_session_id": session or "UNATTRIBUTED",
		"harness": harness,
		"model_id": model,
		"independence_class": klass,
		"independence_reason": indep.get("statement", ""),
	}


def parse_producer_output(commit: str, path: str) -> dict:
	try:
		raw = normalise_crlf(git_blob_raw(commit, path)).decode("utf-8")
		doc = json.loads(raw)
	except Exception:
		return {"kind": "producer_output", "parse_error": True}
	return {
		"kind": "producer_output",
		"artifact_type": path.rsplit("/", 1)[-1],
		"ok": doc.get("ok"),
		"check_count": doc.get("check_count"),
	}