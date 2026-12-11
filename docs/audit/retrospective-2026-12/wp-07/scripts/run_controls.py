#!/usr/bin/env python3
"""Negative/positive controls for WP-07 validator (F6/F9)."""
from __future__ import annotations

import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(__file__))
from wp07_config import REPO_ROOT, WP07_ROOT

SCRATCH = os.environ.get("TMPDIR", "/home/ian/workspace/tmp/scratch/audit-archive/wp07-principal")
VALIDATE = os.path.join(WP07_ROOT, "scripts", "validate_handoff.py")
STALE_UNREACHABLE = "6b98b2c9442aa56d3d97f855e942aaa007b6c61c"


def run_validate(root: str, commit: str, *, require_handoff: bool = False) -> dict:
	fd, out = tempfile.mkstemp(suffix=".json")
	os.close(fd)
	try:
		cmd = ["python3", VALIDATE, "--root", root, "--git-commit", commit, "--json-out", out]
		if require_handoff:
			cmd.append("--require-handoff")
		subprocess.run(cmd, capture_output=True, text=True)
		return json.load(open(out, encoding="utf-8"))
	finally:
		os.unlink(out)


def failure_checks(res: dict) -> set[str]:
	return {f["check"] for f in res.get("failures", [])}


def sha_text(s: str) -> str:
	return hashlib.sha256(s.encode()).hexdigest()


def copy_handoff(dest: str) -> None:
	if os.path.isdir(dest):
		shutil.rmtree(dest)
	shutil.copytree(WP07_ROOT, dest, ignore=shutil.ignore_patterns("handoff-commit.json"))


def main() -> int:
	if len(sys.argv) != 2:
		raise SystemExit("usage: run_controls.py <at_commit>")
	at_commit = sys.argv[1].strip()
	if len(at_commit) != 40:
		raise SystemExit("at_commit must be a 40-char git SHA")
	os.makedirs(SCRATCH, exist_ok=True)
	controls: list[dict] = []

	pos = run_validate(WP07_ROOT, at_commit)
	controls.append(
		{
			"control_id": "POS-validate-full-handoff",
			"expected_check": "ok",
			"mutation": "none",
			"pass": pos.get("ok") is True,
			"observed_checks_failed": sorted(failure_checks(pos)),
			"failure_output_sha256": sha_text(json.dumps(pos.get("failures", []))),
		}
	)

	tmp = tempfile.mkdtemp(prefix="wp07-ctl-", dir=SCRATCH)
	try:
		root = os.path.join(tmp, "wp07")
		copy_handoff(root)
		ev = os.path.join(root, "evidence.jsonl")
		lines = open(ev, encoding="utf-8").readlines()
		open(ev, "w", encoding="utf-8").writelines(lines[1:])
		neg = run_validate(root, at_commit)
		controls.append(
			{
				"control_id": "NEG-coverage_set_equality",
				"expected_check": "coverage_set_equality",
				"mutation": "drop first evidence row",
				"pass": "coverage_set_equality" in failure_checks(neg),
				"observed_checks_failed": sorted(failure_checks(neg)),
				"failure_output_sha256": sha_text(json.dumps(neg.get("failures", []))),
			}
		)

		copy_handoff(root)
		manifest = json.load(open(os.path.join(root, "manifest.json"), encoding="utf-8"))
		manifest["artifacts"].append({"path": "validation/phantom.txt", "bytes": 0, "sha256": "0" * 64})
		json.dump(manifest, open(os.path.join(root, "manifest.json"), "w"), indent=2)
		neg2 = run_validate(root, at_commit)
		controls.append(
			{
				"control_id": "NEG-manifest_digest_blob",
				"expected_check": "manifest_digest_blob_commit",
				"mutation": "phantom manifest artifact",
				"pass": "manifest_digest_blob_commit" in failure_checks(neg2),
				"observed_checks_failed": sorted(failure_checks(neg2)),
				"failure_output_sha256": sha_text(json.dumps(neg2.get("failures", []))),
			}
		)

		copy_handoff(root)
		ev_path = os.path.join(root, "evidence.jsonl")
		evlines = open(ev_path, encoding="utf-8").readlines()
		for i, line in enumerate(evlines):
			row = json.loads(line)
			if row.get("stable_id", "").startswith("RUN:") and row.get("historical_verdict") == "HISTORICAL_FAIL":
				row["historical_verdict"] = "HISTORICAL_PASS"
				evlines[i] = json.dumps(row, sort_keys=True) + "\n"
				break
		else:
			raise SystemExit("no HISTORICAL_FAIL RUN row for NEG-verdict_derivation")
		open(ev_path, "w", encoding="utf-8").writelines(evlines)
		neg3 = run_validate(root, at_commit)
		controls.append(
			{
				"control_id": "NEG-verdict_derivation",
				"expected_check": "verdict_derivation",
				"mutation": "corrupt RUN historical_verdict",
				"pass": "verdict_derivation" in failure_checks(neg3),
				"observed_checks_failed": sorted(failure_checks(neg3)),
				"failure_output_sha256": sha_text(json.dumps(neg3.get("failures", []))),
			}
		)

		copy_handoff(root)
		ev_path = os.path.join(root, "evidence.jsonl")
		evlines = open(ev_path, encoding="utf-8").readlines()
		for i, line in enumerate(evlines):
			row = json.loads(line)
			if row.get("stable_id", "").startswith("RUN:"):
				row["source_commit"] = ""
				evlines[i] = json.dumps(row, sort_keys=True) + "\n"
				break
		open(ev_path, "w", encoding="utf-8").writelines(evlines)
		neg_sc = run_validate(root, at_commit)
		controls.append(
			{
				"control_id": "NEG-source_commit_path",
				"expected_check": "source_commit_path",
				"mutation": "blank RUN source_commit",
				"pass": "source_commit_path" in failure_checks(neg_sc),
				"observed_checks_failed": sorted(failure_checks(neg_sc)),
				"failure_output_sha256": sha_text(json.dumps(neg_sc.get("failures", []))),
			}
		)

		copy_handoff(root)
		ev_path = os.path.join(root, "evidence.jsonl")
		evlines = open(ev_path, encoding="utf-8").readlines()
		for i, line in enumerate(evlines):
			row = json.loads(line)
			if row.get("stable_id", "").startswith("CTRL:"):
				row["source_commit"] = STALE_UNREACHABLE
				evlines[i] = json.dumps(row, sort_keys=True) + "\n"
				break
		open(ev_path, "w", encoding="utf-8").writelines(evlines)
		neg_ca = run_validate(root, at_commit)
		controls.append(
			{
				"control_id": "NEG-control_anchor_on_branch",
				"expected_check": "control_anchor_on_branch",
				"mutation": "CTRL row source_commit off-branch",
				"pass": "control_anchor_on_branch" in failure_checks(neg_ca),
				"observed_checks_failed": sorted(failure_checks(neg_ca)),
				"failure_output_sha256": sha_text(json.dumps(neg_ca.get("failures", []))),
			}
		)

		copy_handoff(root)
		hand = {
			"audit_wp": "REA-WP-07",
			"producer_output_commit": "0" * 40,
			"manifest_sha256": "0" * 64,
			"evidence_sha256": "0" * 64,
		}
		json.dump(hand, open(os.path.join(root, "handoff-commit.json"), "w"), indent=2)
		neg4 = run_validate(root, at_commit, require_handoff=True)
		controls.append(
			{
				"control_id": "NEG-handoff_digest_binding",
				"expected_check": "handoff_digest_binding",
				"mutation": "bogus handoff producer commit",
				"pass": "handoff_digest_binding" in failure_checks(neg4),
				"observed_checks_failed": sorted(failure_checks(neg4)),
				"failure_output_sha256": sha_text(json.dumps(neg4.get("failures", []))),
			}
		)

		copy_handoff(root)
		from git_evidence import blob_sha256  # noqa: E402
		from wp07_config import REL_PREFIX  # noqa: E402

		ms = blob_sha256(at_commit, REL_PREFIX + "manifest.json")
		es = blob_sha256(at_commit, REL_PREFIX + "evidence.jsonl")
		hand2 = {
			"audit_wp": "REA-WP-07",
			"audit_gate": "REA-G07",
			"producer_output_commit": at_commit,
			"manifest_sha256": ms or "0" * 64,
			"evidence_sha256": es or "0" * 64,
		}
		hand2["manifest_sha256"] = "0" * 64
		json.dump(hand2, open(os.path.join(root, "handoff-commit.json"), "w"), indent=2)
		neg5 = run_validate(root, at_commit, require_handoff=True)
		controls.append(
			{
				"control_id": "NEG-handoff_binds_delivered_tip",
				"expected_check": "handoff_binds_delivered_tip",
				"mutation": "corrupt handoff manifest_sha256",
				"pass": "handoff_binds_delivered_tip" in failure_checks(neg5),
				"observed_checks_failed": sorted(failure_checks(neg5)),
				"failure_output_sha256": sha_text(json.dumps(neg5.get("failures", []))),
			}
		)
	finally:
		shutil.rmtree(tmp)

	payload = {
		"at_commit": at_commit,
		"controls": controls,
		"pass_count": sum(1 for c in controls if c["pass"]),
	}
	valdir = os.path.join(WP07_ROOT, "validation")
	os.makedirs(valdir, exist_ok=True)
	json.dump(payload, open(os.path.join(valdir, "controls-results.json"), "w"), indent=2)
	open(os.path.join(valdir, "tdd-transcript.txt"), "w").write(
		"CLASSIFICATION=NOT_VERIFIED_ORDER\nG07-r2 remediation generators\n"
	)
	return 0 if all(c["pass"] for c in controls) else 1


if __name__ == "__main__":
	raise SystemExit(main())