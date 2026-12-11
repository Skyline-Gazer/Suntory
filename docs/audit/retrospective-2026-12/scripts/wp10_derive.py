"""Derive accepted upstream selection from QA receipt chain (no ACCEPTED_* config reads)."""
from __future__ import annotations

import json
import os
import re
import subprocess
from dataclasses import dataclass, field
from typing import Any

_SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
AUDIT_ROOT = os.path.abspath(os.path.join(_SCRIPT_DIR, ".."))
REPO_ROOT = os.path.abspath(os.path.join(AUDIT_ROOT, "..", "..", ".."))
AUDIT_REL = os.path.relpath(AUDIT_ROOT, REPO_ROOT).replace("\\", "/")

QA_RECEIPT_RE = re.compile(r"qa-receipt[^/]*\.json$", re.I)


@dataclass
class DerivedReceipt:
	wp: str
	gate: str
	receipt_commit: str
	receipt_path: str
	derived_from_field: str
	derived_from_commit: str


@dataclass
class DerivedSelection:
	receipts: list[DerivedReceipt] = field(default_factory=list)
	evidence_by_wp: dict[str, list[str]] = field(default_factory=dict)
	delta_register_paths: list[str] = field(default_factory=list)
	errors: list[str] = field(default_factory=list)

	def receipt_for_wp(self, wp: str) -> DerivedReceipt | None:
		for r in self.receipts:
			if r.wp == wp:
				return r
		return None


def _git(*args: str) -> str:
	return subprocess.check_output(["git", "-C", REPO_ROOT, *args], text=True).strip()


def _is_ancestor(ancestor: str, descendant: str) -> bool:
	return (
		subprocess.run(
			["git", "-C", REPO_ROOT, "merge-base", "--is-ancestor", ancestor, descendant],
			capture_output=True,
		).returncode
		== 0
	)


def _receipt_paths_in_commit(commit: str) -> list[str]:
	names = [
		ln.strip()
		for ln in subprocess.check_output(
			["git", "-C", REPO_ROOT, "show", "--name-only", "--pretty=format:", commit],
			text=True,
		).splitlines()
		if ln.strip()
	]
	return [n for n in names if QA_RECEIPT_RE.search(n) and f"{AUDIT_REL}/wp-" in n]


def _maximal_qa_receipt_commits(
	wp: str,
	*,
	before_commit: str,
	after_commit: str | None = None,
) -> list[str]:
	prefix = f"{AUDIT_REL}/wp-{wp}/"
	raw = subprocess.check_output(
		["git", "-C", REPO_ROOT, "log", "--format=%H", before_commit, "--", prefix],
		text=True,
	).splitlines()
	candidates: list[str] = []
	for sha in raw:
		if not _is_ancestor(sha, before_commit):
			continue
		if after_commit and not _is_ancestor(after_commit, sha):
			continue
		if _receipt_paths_in_commit(sha):
			candidates.append(sha)
	# Keep only maximal commits (no other candidate is a descendant).
	maximal: list[str] = []
	for sha in candidates:
		if any(_is_ancestor(sha, other) and sha != other for other in candidates):
			continue
		maximal.append(sha)
	return maximal


def _receipt_json_at_commit(commit: str, path: str) -> dict[str, Any]:
	text = subprocess.check_output(
		["git", "-C", REPO_ROOT, "show", f"{commit}:{path}"],
		text=True,
	)
	return json.loads(text)


def _derive_wp01(g02_commit: str) -> tuple[str, str, str] | str:
	"""Return (commit, path, field_desc) or error token."""
	maximal = _maximal_qa_receipt_commits("01", before_commit=g02_commit)
	exclude: set[str] = set()
	for sha in maximal:
		for rp in _receipt_paths_in_commit(sha):
			try:
				payload = _receipt_json_at_commit(sha, rp)
			except subprocess.CalledProcessError:
				continue
			failed = str((payload.get("immutable_inputs") or {}).get("failed_qa_receipt_commit", "")).strip()
			if failed:
				exclude.add(failed)
	filtered = [s for s in maximal if s not in exclude]
	if len(filtered) != 1:
		return f"selection_not_derivable:WP-01:maximal_qa={len(filtered)} after exclude failed={sorted(exclude)[:2]}"
	commit = filtered[0]
	paths = _receipt_paths_in_commit(commit)
	if len(paths) != 1:
		return f"selection_not_derivable:WP-01:qa_paths={len(paths)}"
	return commit, paths[0], f"maximal qa-receipt ancestor of G02 base {g02_commit[:12]}…"


def derive_selection() -> DerivedSelection:
	out = DerivedSelection()
	# WP-09 tip: receipt commit that adds G09 qa-receipt (admission tip).
	g09_path = f"{AUDIT_REL}/wp-09/qa-receipt.json"
	try:
		g09_commit = _git("log", "-1", "--format=%H", "--", g09_path)
	except subprocess.CalledProcessError:
		out.errors.append("selection_not_derivable:WP-09:missing qa-receipt")
		return out
	g09 = json.load(open(os.path.join(REPO_ROOT, g09_path), encoding="utf-8"))
	out.receipts.append(
		DerivedReceipt(
			wp="09",
			gate="G09",
			receipt_commit=g09_commit,
			receipt_path=g09_path,
			derived_from_field="git log -1 wp-09/qa-receipt.json (WP-10 admission tip)",
			derived_from_commit=g09_commit,
		),
	)
	admission_base = str((g09.get("immutable_inputs") or {}).get("admission_base", "")).strip()
	if not admission_base:
		out.errors.append("selection_not_derivable:WP-08:missing G09 admission_base")
		return out
	wp08_max = _maximal_qa_receipt_commits("08", before_commit=g09_commit, after_commit=admission_base)
	if len(wp08_max) != 1:
		out.errors.append(
			f"selection_not_derivable:WP-08:qa_receipts={len(wp08_max)} pin={admission_base[:12]}",
		)
		return out
	wp08_commit = wp08_max[0]
	wp08_paths = _receipt_paths_in_commit(wp08_commit)
	if len(wp08_paths) != 1:
		out.errors.append(f"selection_not_derivable:WP-08:paths={len(wp08_paths)}")
		return out
	wp08_path = wp08_paths[0]
	out.receipts.append(
		DerivedReceipt(
			wp="08",
			gate="G08",
			receipt_commit=wp08_commit,
			receipt_path=wp08_path,
			derived_from_field="G09 immutable_inputs.admission_base → maximal wp-08 qa-receipt before G09 tip",
			derived_from_commit=admission_base,
		),
	)
	chain: list[tuple[str, str, str]] = [
		("07", "G09", "g08_base_commit"),
		("06", "G08", "g07_base_commit"),
		("05", "G07", "g05_base_commit"),
		("04", "G06", "g05_base_commit"),
		("03", "G05", "g04_base_commit"),
		("02", "G04", "g03_base_commit"),
	]
	prev_receipt = out.receipts[-1]
	prev_commit = wp08_commit
	for wp, parent_gate, field in chain:
		payload = _receipt_json_at_commit(prev_commit, prev_receipt.receipt_path)
		base = str((payload.get("immutable_inputs") or {}).get(field, "")).strip()
		if not base:
			out.errors.append(f"selection_not_derivable:WP-{wp}:missing {field} on {prev_receipt.receipt_path}")
			return out
		paths = _receipt_paths_in_commit(base)
		if len(paths) != 1:
			out.errors.append(f"selection_not_derivable:WP-{wp}:commit {base[:12]} qa_paths={len(paths)}")
			return out
		path = paths[0]
		out.receipts.append(
			DerivedReceipt(
				wp=wp,
				gate=f"G{wp.zfill(2)}",
				receipt_commit=base,
				receipt_path=path,
				derived_from_field=f"{parent_gate} immutable_inputs.{field}",
				derived_from_commit=prev_commit,
			),
		)
		prev_receipt = out.receipts[-1]
		prev_commit = base
	g02_rec = out.receipt_for_wp("02")
	if not g02_rec:
		out.errors.append("selection_not_derivable:WP-01:no G02")
		return out
	wp01_res = _derive_wp01(g02_rec.receipt_commit)
	if isinstance(wp01_res, str):
		out.errors.append(wp01_res)
		return out
	commit, path, field_desc = wp01_res
	out.receipts.append(
		DerivedReceipt(
			wp="01",
			gate="G01",
			receipt_commit=commit,
			receipt_path=path,
			derived_from_field=field_desc,
			derived_from_commit=g02_rec.receipt_commit,
		),
	)
	out.receipts.sort(key=lambda r: r.wp)
	for rec in out.receipts:
		out.evidence_by_wp.setdefault(rec.wp, []).extend(_derive_evidence_paths(rec))
	for rec in out.receipts:
		for reg in _derive_delta_registers(rec):
			if reg not in out.delta_register_paths:
				out.delta_register_paths.append(reg)
	return out


def _derive_evidence_paths(rec: DerivedReceipt) -> list[str]:
	if rec.wp == "01":
		return ["wp-01/evidence.jsonl", "wp-01/attempt-02/evidence.jsonl"]
	rel = rec.receipt_path
	if not rel.startswith(AUDIT_REL + "/"):
		return []
	sub = rel[len(AUDIT_REL) + 1 :]
	parts = sub.split("/")
	if len(parts) >= 3 and parts[1].startswith("attempt-"):
		return [f"{parts[0]}/{parts[1]}/evidence.jsonl"]
	return [f"{parts[0]}/evidence.jsonl"]


def _derive_delta_registers(rec: DerivedReceipt) -> list[str]:
	sub = rec.receipt_path
	if not sub.startswith(AUDIT_REL + "/"):
		return []
	rel = sub[len(AUDIT_REL) + 1 :]
	parts = rel.split("/")
	wp = parts[0]
	found: list[str] = []
	if len(parts) >= 3 and parts[1].startswith("attempt-"):
		attempt_reg = f"{wp}/{parts[1]}/delta-register.jsonl"
		if os.path.isfile(os.path.join(AUDIT_ROOT, attempt_reg)):
			found.append(attempt_reg)
	root_reg = f"{wp}/delta-register.jsonl"
	if os.path.isfile(os.path.join(AUDIT_ROOT, root_reg)):
		found.append(root_reg)
	registers = f"{wp}/registers/delta-register.jsonl"
	if os.path.isfile(os.path.join(AUDIT_ROOT, registers)):
		found.append(registers)
	if rec.wp == "09":
		scn = f"{wp}/scenarios/r3/delta-register.jsonl"
		if os.path.isfile(os.path.join(AUDIT_ROOT, scn)):
			found.append(scn)
	return found


def delta_ids_from_derived(sel: DerivedSelection) -> set[str]:
	ids: set[str] = set()
	for rel in sel.delta_register_paths:
		path = os.path.join(AUDIT_ROOT, rel)
		if not os.path.isfile(path):
			continue
		for ln in open(path, encoding="utf-8"):
			if not ln.strip():
				continue
			row = json.loads(ln)
			did = row.get("delta_id") or row.get("id")
			if did:
				ids.add(str(did))
	return ids


def allowed_upstream_rel(sel: DerivedSelection) -> frozenset[str]:
	rels: set[str] = set()
	for specs in sel.evidence_by_wp.values():
		rels.update(specs)
	return frozenset(rels)