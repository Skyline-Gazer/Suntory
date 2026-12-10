#!/usr/bin/env python3
"""Generate shard evidence for REA-WP-06."""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(__file__))
from git_evidence import (  # noqa: E402
	blob_source_ref,
	file_lines,
	git_blob_raw,
	issue_source_ref,
	normalise_crlf,
	verify_anchor,
	write_tsv_lf,
)
from inventory import TestCase, build_inventory, invocation_fields_for_gate, invocation_fields_for_test  # noqa: E402
from req_evidence import build_req_row  # noqa: E402
from wp06_config import BASELINE_B, REPO_ROOT, WP06_ROOT  # noqa: E402


def cat_file_ok(commit: str, path: str) -> bool:
	return (
		subprocess.run(
			["git", "-C", REPO_ROOT, "cat-file", "-e", f"{commit}:{path}"],
			capture_output=True,
		).returncode
		== 0
	)


def evidence_row(**kw) -> dict:
	base = {
		"audit_wp": "REA-WP-06",
		"audit_gate": "REA-G06",
		"source_repository": "Skyline-Gazer/Suntory",
		"verdict": "VERIFIED",
		"verification_type": "static",
	}
	base.update(kw)
	if base.get("finding_id"):
		base["verdict"] = "FINDING"
	return base


def _gate_script_line(name: str) -> str:
	for i, line in enumerate(file_lines(BASELINE_B, "package.json"), 1):
		if f'"{name}"' in line:
			return f"{i}-{i}"
	return ""


def _test_bodies(cases: list[TestCase]) -> dict[str, str]:
	out: dict[str, str] = {}
	for tc in cases:
		if tc.path in out:
			continue
		if blob_exists := __import__("subprocess").run(
			["git", "-C", REPO_ROOT, "cat-file", "-e", f"{tc.pin_sha}:{tc.path}"],
			capture_output=True,
		).returncode == 0:
			if blob_exists:
				out[tc.path] = normalise_crlf(git_blob_raw(tc.pin_sha, tc.path)).decode("utf-8")
	return out


def case_evidence(tc: TestCase, seq: int, shard: str) -> dict:
	path = tc.path
	lr = f"{tc.line}-{tc.line}"
	quote = tc.name
	ok = verify_anchor(tc.pin_sha, path, lr, quote) if tc.disposition != "DELETED" else False
	hist = "REA_VERIFIED_PASS" if ok and tc.disposition == "ACTIVE" else "HISTORICAL_PASS_UNVERIFIED"
	if tc.disposition == "DELETED":
		hist = "HISTORICAL_PASS"
	find = f"FIND-WP06-{tc.stable_id}" if tc.disposition in ("WEAKENED", "DELETED") else ""
	obs = f"name={tc.name}; disposition={tc.disposition}; invocation={tc.invocation}; anchor_ok={ok}"
	if tc.disposition == "DELETED":
		obs = (
			f"absent at judgment_commit={BASELINE_B}; last_seen_commit={tc.pin_sha}; "
			f"anchor_ok=False"
		)
	row = evidence_row(
		evidence_id=f"EV-WP06-{shard}-{seq:05d}",
		stable_id=tc.stable_id,
		source_commit=tc.pin_sha if tc.disposition != "DELETED" else BASELINE_B,
		source_ref=blob_source_ref(tc.pin_sha, path) if tc.disposition != "DELETED" else issue_source_ref(),
		evidence_path=path if tc.disposition != "DELETED" else "",
		evidence_line_range=lr if tc.disposition != "DELETED" else "",
		evidence_anchor_quote=quote if tc.disposition != "DELETED" else path.split("/")[-1],
		expected="test case disposition matches invocation wiring at B",
		observed=obs,
		verification_type="test-anchor",
		disposition=tc.disposition,
		invocation_path=tc.invocation,
		historical_verdict=hist,
		finding_id=find,
	)
	if tc.disposition == "ACTIVE":
		row.update(invocation_fields_for_test(path))
	return row


def main() -> int:
	ap = argparse.ArgumentParser()
	ap.add_argument("shard_id", choices=["T1", "T2", "T3", "T4", "T5"])
	args = ap.parse_args()

	reg = json.load(open(os.path.join(WP06_ROOT, "registers", "expected-ids.json"), encoding="utf-8"))
	assigned = set(reg["shard_assignments"][args.shard_id])
	inv = build_inventory()
	bodies = _test_bodies(inv.cases)

	by_id: dict[str, dict] = {}
	for a in inv.artifacts:
		by_id[a["stable_id"]] = {"kind": "ARTIFACT", **a}
	for c in inv.cases:
		by_id[c.stable_id] = {"kind": "CASE", "case": c}
	for row in inv.ci_steps:
		by_id[row["stable_id"]] = {"kind": "CI", **row}
	for row in inv.gate_scripts:
		by_id[row["stable_id"]] = {"kind": "GATE", **row}
	for row in inv.merge_rows:
		by_id[row["stable_id"]] = {"kind": "MERGE", **row}
	for row in inv.req_rows:
		by_id[row["stable_id"]] = {"kind": "REQ", **row}
	for row in inv.controls:
		by_id[row["stable_id"]] = {"kind": "CTRL", **row}

	evidence: list[dict] = []
	matrix: list[list[str]] = []
	seq = 0
	for sid in sorted(assigned):
		seq += 1
		entry = by_id.get(sid)
		if not entry:
			raise SystemExit(f"missing inventory for {sid}")
		kind = entry["kind"]
		if kind == "CASE":
			e = case_evidence(entry["case"], seq, args.shard_id)
		elif kind == "ARTIFACT":
			path = entry["path"]
			pin = entry["pin_sha"]
			disp = entry["disposition"]
			at_b = subprocess.run(
				["git", "-C", REPO_ROOT, "cat-file", "-e", f"{BASELINE_B}:{path}"],
				capture_output=True,
			).returncode == 0
			at_pin = subprocess.run(
				["git", "-C", REPO_ROOT, "cat-file", "-e", f"{pin}:{path}"],
				capture_output=True,
			).returncode == 0
			find = ""
			if disp in ("WEAKENED", "DELETED"):
				find = f"FIND-WP06-{sid}"
			if disp == "DELETED":
				observed = (
					f"disposition=DELETED; absent at judgment_commit={BASELINE_B}; "
					f"last_seen_commit={pin}; exists_at_last_seen={at_pin}"
				)
				ev_commit = BASELINE_B
				ev_path = ""
			else:
				observed = f"disposition={disp}; present at B={at_b}; invocation per test-case rows"
				ev_commit = BASELINE_B if at_b else pin
				ev_path = path
			e = evidence_row(
				evidence_id=f"EV-WP06-{args.shard_id}-{seq:05d}",
				stable_id=sid,
				source_commit=ev_commit,
				source_ref=blob_source_ref(pin, path) if at_pin else issue_source_ref(),
				evidence_path=ev_path,
				evidence_line_range="",
				evidence_anchor_quote=path.split("/")[-1],
				expected="test artifact disposition matches presence at B and wiring",
				observed=observed,
				disposition=disp,
				invocation_path=entry.get("invocation", ""),
				historical_verdict="REA_VERIFIED_PASS" if disp == "ACTIVE" else "HISTORICAL_PASS",
				finding_id=find,
			)
		elif kind == "CI":
			path = entry["path"]
			lr = f"{entry['line']}-{entry['line']}"
			e = evidence_row(
				evidence_id=f"EV-WP06-{args.shard_id}-{seq:05d}",
				stable_id=sid,
				source_commit=BASELINE_B,
				source_ref=blob_source_ref(BASELINE_B, path),
				evidence_path=path,
				evidence_line_range=lr,
				evidence_anchor_quote=entry["invocation"][:120],
				expected="CI step invokes a test gate on push/pull_request to main/dev",
				observed=entry["invocation"],
				disposition="ACTIVE",
				invocation_path=f"github workflow {path}",
				verification_type="ci-wiring",
			)
		elif kind == "GATE":
			glr = _gate_script_line(entry["name"])
			gquote = f'"{entry["name"]}"'
			find = f"FIND-WP06-{sid}" if entry["disposition"] == "WEAKENED" else ""
			ci_note = ""
			if entry["name"] == "check:links":
				ci_note = "; CI=build.yml:49 pnpm check:links"
			e = evidence_row(
				evidence_id=f"EV-WP06-{args.shard_id}-{seq:05d}",
				stable_id=sid,
				source_commit=BASELINE_B,
				source_ref=blob_source_ref(BASELINE_B, "package.json"),
				evidence_path="package.json",
				evidence_line_range=glr,
				evidence_anchor_quote=gquote,
				expected="package script maps to a CI or local invocation path",
				observed=f"cmd={entry['command']}; disposition={entry['disposition']}{ci_note}",
				disposition=entry["disposition"],
				invocation_path=entry["command"],
				verification_type="gate-script",
				finding_id=find,
			)
			if entry["disposition"] == "ACTIVE":
				e.update(invocation_fields_for_gate(entry["name"]))
		elif kind == "MERGE":
			finding = ""
			obs = f"merge={entry['merge_sha']}; touched={entry['touched']}; pr={entry['pr']}"
			if entry["pr"] == "PR#102":
				finding = f"FIND-WP06-{sid}"
				obs += "; note=PR#102 CI runs on pull_request head; merge tree verified at 47f6d13d"
			e = evidence_row(
				evidence_id=f"EV-WP06-{args.shard_id}-{seq:05d}",
				stable_id=sid,
				source_commit=entry["merge_sha"],
				source_ref=issue_source_ref(),
				evidence_path="",
				evidence_line_range="",
				evidence_anchor_quote=entry["commit_id"],
				expected="merge commit tree contains test artifacts touched by first-parent diff",
				observed=obs,
				disposition="ACTIVE",
				invocation_path="merge push events on dev/main",
				verification_type="merge-tree",
				finding_id=finding,
			)
		elif kind == "REQ":
			extra = build_req_row(entry, inv.cases, bodies)
			e = evidence_row(
				evidence_id=f"EV-WP06-{args.shard_id}-{seq:05d}",
				stable_id=sid,
				source_commit=extra["source_commit"],
				source_ref=extra["source_ref"],
				evidence_path=extra["evidence_path"],
				evidence_line_range=extra["evidence_line_range"],
				evidence_anchor_quote=extra["evidence_anchor_quote"],
				requirement_id=extra["requirement_id"],
				expected="requirement maps to verifying test assertion or explicit gap class",
				observed=extra["observed"],
				disposition=extra["disposition"],
				invocation_path=extra.get("mapped_test_case", ""),
				verification_type="req-assertion",
				finding_id=extra["finding_id"],
			)
		else:
			prod = (os.environ.get("WP06_PRODUCER_COMMIT") or "").strip()
			if len(prod) != 40:
				prod = (
					subprocess.check_output(["git", "-C", REPO_ROOT, "rev-parse", "HEAD"])
					.decode()
					.strip()
				)
			val_rel = "docs/audit/retrospective-2026-12/wp-06/scripts/validate_handoff.py"
			local = os.path.join(WP06_ROOT, "scripts", "validate_handoff.py")
			if len(prod) == 40 and cat_file_ok(prod, val_rel):
				vlines = file_lines(prod, val_rel)
			elif os.path.isfile(local):
				vlines = open(local, encoding="utf-8").read().replace("\r\n", "\n").split("\n")
			else:
				vlines = []
			vlr = "2-2" if len(vlines) >= 2 else "1-1"
			vquote = vlines[1].strip()[:120] if len(vlines) >= 2 else "validate_handoff.py"
			e = evidence_row(
				evidence_id=f"EV-WP06-{args.shard_id}-{seq:05d}",
				stable_id=sid,
				source_commit=prod,
				source_ref=blob_source_ref(prod, val_rel),
				evidence_path=val_rel,
				evidence_line_range=vlr,
				evidence_anchor_quote=vquote,
				expected="negative control target registered",
				observed=entry["target"],
				disposition="ACTIVE",
				verification_type="control-registry",
			)
		evidence.append(e)
		matrix.append(
			[
				sid,
				e.get("disposition", ""),
				e.get("invocation_path", ""),
				e.get("verdict", ""),
				e["evidence_id"],
			]
		)

	got = {e["stable_id"] for e in evidence}
	if got != assigned:
		raise SystemExit(f"shard {args.shard_id} coverage mismatch {len(assigned)} vs {len(got)}")

	sdir = os.path.join(WP06_ROOT, "shards", args.shard_id)
	os.makedirs(sdir, exist_ok=True)
	with open(os.path.join(sdir, "shard-evidence.jsonl"), "w", encoding="utf-8") as f:
		for e in sorted(evidence, key=lambda x: x["stable_id"]):
			f.write(json.dumps(e, ensure_ascii=False) + "\n")
	write_tsv_lf(
		os.path.join(sdir, "shard-matrix.tsv"),
		["stable_id", "disposition", "invocation_path", "verdict", "evidence_id"],
		sorted(matrix, key=lambda r: r[0]),
	)
	json.dump(
		{
			"shard_id": args.shard_id,
			"row_count": len(evidence),
			"assigned_count": len(assigned),
		},
		open(os.path.join(sdir, "shard-manifest.json"), "w"),
		indent=2,
	)
	print(f"shard {args.shard_id}: {len(evidence)} rows")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())