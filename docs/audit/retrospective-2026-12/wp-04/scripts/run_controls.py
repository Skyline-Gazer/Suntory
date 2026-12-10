#!/usr/bin/env python3
"""Control suite for WP-04 validator (F6)."""
from __future__ import annotations

import json
import os
import shutil
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(__file__))
from tdd_transcript_util import parse_transcript_blocks, transcript_matches_validator, transcript_path  # noqa: E402
from wp04_config import REPO_ROOT, WP04_ROOT

SCRATCH = os.environ.get("TMPDIR", "/home/ian/workspace/rea/rea-wp-04-scratch")
VALIDATE = os.path.join(WP04_ROOT, "scripts", "validate_handoff.py")


def run_validate(root: str, commit: str) -> dict:
	fd, out = tempfile.mkstemp(suffix=".json")
	os.close(fd)
	try:
		p = subprocess.run(
			["python3", VALIDATE, "--root", root, "--git-commit", commit, "--json-out", out],
			capture_output=True,
			text=True,
		)
		try:
			res = json.load(open(out, encoding="utf-8"))
		except OSError:
			res = {"ok": False, "failures": [{"check": "exec", "message": p.stderr[:400]}]}
		res["_exit"] = p.returncode
		return res
	finally:
		os.unlink(out)


def failure_checks(res: dict) -> set[str]:
	return {f["check"] for f in res.get("failures", [])}


def copy_handoff(dest_root: str) -> None:
	if os.path.isdir(dest_root):
		shutil.rmtree(dest_root)
	shutil.copytree(
		WP04_ROOT,
		dest_root,
		ignore=shutil.ignore_patterns("handoff-commit.json", "validation.json"),
	)


def main() -> int:
	producer = subprocess.check_output(["git", "-C", REPO_ROOT, "rev-parse", "HEAD"]).decode().strip()
	controls: list[dict] = []

	pos = run_validate(WP04_ROOT, producer)
	controls.append(
		{
			"control_id": "POS-validate-full-handoff",
			"expected_check": "ok",
			"observed_checks_failed": sorted(failure_checks(pos)),
			"pass": pos.get("ok") is True,
		}
	)
	tdd_reproducible = transcript_matches_validator(WP04_ROOT)
	controls.append(
		{
			"control_id": "POS-tdd-transcript-reproducible",
			"expected_check": "tdd_transcript_reproducible",
			"observed_checks_failed": [] if tdd_reproducible else ["tdd_transcript_reproducible"],
			"pass": tdd_reproducible,
		}
	)

	tmp = tempfile.mkdtemp(prefix="wp04-ctl-", dir=SCRATCH)
	try:
		root = os.path.join(tmp, "wp04")
		copy_handoff(root)
		ev = os.path.join(root, "evidence.jsonl")
		lines = open(ev, encoding="utf-8").readlines()[1:]
		open(ev, "w", encoding="utf-8").writelines(lines)
		neg = run_validate(root, producer)
		obs = failure_checks(neg)
		controls.append(
			{
				"control_id": "NEG-preserve_shard_unverified",
				"expected_check": "preserve_shard_unverified",
				"observed_checks_failed": sorted(obs),
				"pass": "preserve_shard_unverified" in obs or "anchor_in_range" in obs,
			}
		)

		copy_handoff(root)
		manifest = json.load(open(os.path.join(root, "manifest.json"), encoding="utf-8"))
		manifest["artifacts"][0]["sha256"] = "f" * 64
		json.dump(manifest, open(os.path.join(root, "manifest.json"), "w"), indent=2)
		neg2 = run_validate(root, producer)
		obs2 = failure_checks(neg2)
		controls.append(
			{
				"control_id": "NEG-manifest_digest_match",
				"expected_check": "manifest_digest_match",
				"observed_checks_failed": sorted(obs2),
				"pass": "manifest_digest_match" in obs2,
			}
		)

		copy_handoff(root)
		open(os.path.join(root, "scripts", "_unlisted_probe.txt"), "w").write("probe\n")
		neg3 = run_validate(root, producer)
		obs3 = failure_checks(neg3)
		controls.append(
			{
				"control_id": "NEG-manifest_tree_complete",
				"expected_check": "manifest_tree_complete",
				"observed_checks_failed": sorted(obs3),
				"pass": "manifest_tree_complete" in obs3,
			}
		)

		copy_handoff(root)
		src_handoff = os.path.join(WP04_ROOT, "handoff-commit.json")
		dest_handoff = os.path.join(root, "handoff-commit.json")
		if os.path.isfile(src_handoff):
			shutil.copy2(src_handoff, dest_handoff)
		else:
			json.dump(
				{
					"handoff_version": "1.0.0",
					"audit_wp": "REA-WP-04",
					"audit_gate": "REA-G04",
					"producer_output_commit": producer,
					"manifest_sha256": "0" * 64,
					"evidence_jsonl_sha256": "0" * 64,
				},
				open(dest_handoff, "w"),
				indent=2,
			)
			open(dest_handoff, "a").write("\n")
		h = json.load(open(dest_handoff, encoding="utf-8"))
		h["producer_output_commit"] = "deadbeefdeadbeefdeadbeefdeadbeefdeadbeef"
		h["manifest_sha256"] = "0" * 64
		h["evidence_jsonl_sha256"] = "0" * 64
		with open(dest_handoff, "w", encoding="utf-8") as f:
			json.dump(h, f, indent=2)
			f.write("\n")
		neg5 = run_validate(root, producer)
		obs5 = failure_checks(neg5)
		controls.append(
			{
				"control_id": "NEG-handoff_producer_match",
				"expected_check": "handoff_producer_match",
				"observed_checks_failed": sorted(obs5),
				"pass": "handoff_producer_match" in obs5,
			}
		)

		copy_handoff(root)
		rows = [json.loads(l) for l in open(os.path.join(root, "evidence.jsonl")) if l.strip()]
		cf_target = next(
			(
				r
				for r in rows
				if r.get("stable_id", "").endswith(":negative_controls")
				and r.get("stable_id", "").startswith("L5-WP-CF:")
				and r.get("verification_status") == "VERIFIED"
			),
			None,
		)
		if cf_target and "Negative Controls" in cf_target.get("evidence_anchor_quote", ""):
			wp_prefix = cf_target["stable_id"].rsplit(":", 1)[0]
			write_scope = next(
				(r for r in rows if r.get("stable_id") == f"{wp_prefix}:write_scope"),
				None,
			)
			if write_scope:
				cf_target["evidence_line_range"] = write_scope.get("evidence_line_range", "")
				cf_target["evidence_anchor_quote"] = write_scope.get("evidence_anchor_quote", "")
			with open(os.path.join(root, "evidence.jsonl"), "w", encoding="utf-8") as f:
				for r in rows:
					f.write(json.dumps(r, ensure_ascii=False) + "\n")
			neg_cf = run_validate(root, producer)
			obs_cf = failure_checks(neg_cf)
			controls.append(
				{
					"control_id": "NEG-cf_field_label_match",
					"expected_check": "cf_field_label_match",
					"observed_checks_failed": sorted(obs_cf),
					"pass": "cf_field_label_match" in obs_cf,
				}
			)

		copy_handoff(root)
		rows = [json.loads(l) for l in open(os.path.join(root, "evidence.jsonl")) if l.strip()]
		target = next(r for r in rows if r.get("verification_status") == "VERIFIED" and r.get("evidence_path"))
		target["evidence_anchor_quote"] = "THIS_QUOTE_DOES_NOT_EXIST_IN_FILE"
		with open(os.path.join(root, "evidence.jsonl"), "w", encoding="utf-8") as f:
			for r in rows:
				f.write(json.dumps(r) + "\n")
		neg4 = run_validate(root, producer)
		obs4 = failure_checks(neg4)
		controls.append(
			{
				"control_id": "NEG-anchor_in_range",
				"expected_check": "anchor_in_range",
				"observed_checks_failed": sorted(obs4),
				"pass": "anchor_in_range" in obs4,
			}
		)

		copy_handoff(root)
		tpath = transcript_path(root)
		text = open(tpath, encoding="utf-8").read()
		red_exit, red_metrics, green_exit, green_metrics = parse_transcript_blocks(text)
		if green_metrics:
			green_metrics["checks"] = int(green_metrics.get("checks", 0)) + 1
			lines = text.splitlines()
			out_lines: list[str] = []
			in_green = False
			for line in lines:
				if line.startswith("## GREEN"):
					in_green = True
					out_lines.append(line)
					continue
				if in_green and line.startswith("{") and "checks" in line:
					out_lines.append(json.dumps(green_metrics, separators=(",", ": ")))
					in_green = False
					continue
				if line.startswith("## ") and not line.startswith("## GREEN"):
					in_green = False
				out_lines.append(line)
			with open(tpath, "w", encoding="utf-8", newline="\n") as f:
				f.write("\n".join(out_lines) + "\n")
		neg_tdd = not transcript_matches_validator(root)
		controls.append(
			{
				"control_id": "NEG-tdd_transcript_current",
				"expected_check": "tdd_transcript_reproducible",
				"observed_checks_failed": [] if neg_tdd else ["tdd_transcript_reproducible"],
				"pass": neg_tdd,
			}
		)
	finally:
		shutil.rmtree(tmp, ignore_errors=True)

	out = {"controls": controls, "control_count": len(controls), "all_pass": all(c["pass"] for c in controls)}
	os.makedirs(os.path.join(WP04_ROOT, "validation"), exist_ok=True)
	with open(os.path.join(WP04_ROOT, "validation", "controls-results.json"), "w", encoding="utf-8") as f:
		json.dump(out, f, indent=2)
		f.write("\n")
	print(json.dumps(out))
	return 0 if out["all_pass"] else 1


if __name__ == "__main__":
	raise SystemExit(main())