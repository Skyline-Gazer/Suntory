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
	provenance_read_path: str = ""
	provenance_read_commit: str = ""
	provenance_field: str = ""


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
	if not ancestor or not descendant:
		return False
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


def _derive_wp01(g02_commit: str, g03: DerivedReceipt) -> tuple[str, str, DerivedReceipt] | str:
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
	label = (
		f"{g03.receipt_path} @ {g03.receipt_commit[:12]}… immutable_inputs.g03_base_commit "
		f"({g02_commit[:12]}…) → maximal G01 qa-receipt"
	)
	rec = DerivedReceipt(
		wp="01",
		gate="G01",
		receipt_commit=commit,
		receipt_path=paths[0],
		derived_from_field=label,
		derived_from_commit=g02_commit,
		provenance_read_path=g03.receipt_path,
		provenance_read_commit=g03.receipt_commit,
		provenance_field="g03_base_commit",
	)
	return commit, paths[0], rec


def derive_selection() -> DerivedSelection:
	out = DerivedSelection()
	g09_path = f"{AUDIT_REL}/wp-09/qa-receipt.json"
	try:
		g09_commit = _git("log", "-1", "--format=%H", "--", g09_path)
	except subprocess.CalledProcessError:
		out.errors.append("selection_not_derivable:WP-09:missing qa-receipt")
		return out
	out.receipts.append(
		DerivedReceipt(
			wp="09",
			gate="G09",
			receipt_commit=g09_commit,
			receipt_path=g09_path,
			derived_from_field="git log -1 wp-09/qa-receipt.json (WP-10 admission tip)",
			derived_from_commit=g09_commit,
			provenance_read_path=g09_path,
			provenance_read_commit=g09_commit,
			provenance_field="",
		),
	)
	g09 = _receipt_json_at_commit(g09_commit, g09_path)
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
			derived_from_field=(
				f"{g09_path} @ {g09_commit[:12]}… immutable_inputs.admission_base "
				f"({admission_base[:12]}…) → maximal wp-08 qa-receipt"
			),
			derived_from_commit=admission_base,
			provenance_read_path=g09_path,
			provenance_read_commit=g09_commit,
			provenance_field="admission_base",
		),
	)
	chain: list[tuple[str, str]] = [
		("07", "g08_base_commit"),
		("06", "g07_base_commit"),
		("05", "g05_base_commit"),
		("04", "g05_base_commit"),
		("03", "g04_base_commit"),
		("02", "g03_base_commit"),
	]
	prev_receipt = out.receipts[-1]
	prev_commit = wp08_commit
	for wp, field in chain:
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
		label = f"{prev_receipt.receipt_path} @ {prev_commit[:12]}… immutable_inputs.{field}"
		out.receipts.append(
			DerivedReceipt(
				wp=wp,
				gate=f"G{wp.zfill(2)}",
				receipt_commit=base,
				receipt_path=path,
				derived_from_field=label,
				derived_from_commit=prev_commit,
				provenance_read_path=prev_receipt.receipt_path,
				provenance_read_commit=prev_commit,
				provenance_field=field,
			),
		)
		prev_receipt = out.receipts[-1]
		prev_commit = base
	g02_rec = out.receipt_for_wp("02")
	g03_rec = out.receipt_for_wp("03")
	if not g02_rec or not g03_rec:
		out.errors.append("selection_not_derivable:WP-01:no G02/G03")
		return out
	wp01_res = _derive_wp01(g02_rec.receipt_commit, g03_rec)
	if isinstance(wp01_res, str):
		out.errors.append(wp01_res)
		return out
	_, _, wp01_rec = wp01_res
	out.receipts.append(wp01_rec)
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
	wp_dir = parts[0]
	wp = rec.wp
	regs: list[str] = []
	if len(parts) >= 3 and parts[1].startswith("attempt-") and wp in ("01", "02"):
		regs.append(f"{wp_dir}/{parts[1]}/delta-register.jsonl")
	if wp in ("01", "02"):
		regs.append(f"{wp_dir}/delta-register.jsonl")
	if wp in ("04", "05", "07", "08", "09"):
		regs.append(f"{wp_dir}/registers/delta-register.jsonl")
	if wp == "09":
		regs.append(f"{wp_dir}/scenarios/r3/delta-register.jsonl")
	return regs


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


def bound_digest_for_evidence(wp: str, rel: str, sel: DerivedSelection) -> tuple[str, str]:
	"""Return (digest_hex, binding_description) or ('', '') if unbound."""
	rec = sel.receipt_for_wp(wp)
	if wp == "01" and rel == "wp-01/attempt-02/evidence.jsonl":
		r1 = sel.receipt_for_wp("01")
		if not r1:
			return "", ""
		try:
			payload = _receipt_json_at_commit(r1.receipt_commit, r1.receipt_path)
		except subprocess.CalledProcessError:
			return "", ""
		want = str((payload.get("immutable_inputs") or {}).get("evidence_jsonl_sha256", "")).strip()
		if want:
			return want, f"{r1.receipt_path} immutable_inputs.evidence_jsonl_sha256"
	if wp == "01" and rel == "wp-01/evidence.jsonl":
		mp = os.path.join(AUDIT_ROOT, "wp-01/manifest.json")
		if not os.path.isfile(mp):
			return "", ""
		m = json.load(open(mp, encoding="utf-8"))
		for art in m.get("artifacts") or []:
			if isinstance(art, dict) and art.get("path") == "evidence.jsonl" and art.get("sha256"):
				return str(art["sha256"]), "wp-01/manifest.json artifacts.evidence.jsonl.sha256"
		return "", ""
	if not rec:
		return "", ""
	try:
		payload = _receipt_json_at_commit(rec.receipt_commit, rec.receipt_path)
	except subprocess.CalledProcessError:
		return "", ""
	if wp == "02":
		want = str(payload.get("evidence_sha256", "")).strip()
		if want:
			return want, f"{rec.receipt_path} evidence_sha256"
		return "", ""
	ii = payload.get("immutable_inputs") or {}
	if wp in ("03", "04", "05"):
		want = str(ii.get("evidence_sha256", "")).strip()
		if want:
			return want, f"{rec.receipt_path} immutable_inputs.evidence_sha256"
	if wp in ("06", "07"):
		want = str(ii.get("evidence_sha256_at_p2", "")).strip()
		if want:
			return want, f"{rec.receipt_path} immutable_inputs.evidence_sha256_at_p2"
	if wp in ("08", "09"):
		want = str(ii.get("evidence_sha256_at_z", "")).strip()
		if want:
			return want, f"{rec.receipt_path} immutable_inputs.evidence_sha256_at_z"
	return "", ""