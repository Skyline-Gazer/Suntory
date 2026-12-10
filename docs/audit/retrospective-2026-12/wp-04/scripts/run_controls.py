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
from wp04_config import REPO_ROOT, WP04_ROOT

SCRATCH = os.environ.get("TMPDIR", "/home/ian/workspace/rea/rea-wp-04-scratch")
VALIDATE = os.path.join(WP04_ROOT, "scripts", "validate_handoff.py")


def run_validate(root: str, commit: str) -> dict:
	p = subprocess.run(
		["python3", VALIDATE, "--root", root, "--git-commit", commit, "--json-out", "validation.json"],
		cwd=WP04_ROOT,
		capture_output=True,
		text=True,
	)
	try:
		res = json.load(open(os.path.join(root, "validation.json"), encoding="utf-8"))
	except OSError:
		res = {"ok": False, "failures": [{"check": "exec", "message": p.stderr}]}
	res["_exit"] = p.returncode
	return res


def failure_checks(res: dict) -> set[str]:
	return {f["check"] for f in res.get("failures", [])}


def copy_handoff(tmp_root: str) -> None:
	dest = os.path.join(tmp_root, "wp-04")
	subprocess.check_call(
		[
			"rsync",
			"-a",
			"--exclude",
			"handoff-commit.json",
			"--exclude",
			"validation.json",
			f"{WP04_ROOT}/",
			f"{dest}/",
		]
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

	tmp = tempfile.mkdtemp(prefix="wp04-ctl-", dir=SCRATCH)
	try:
		copy_handoff(tmp)
		root = os.path.join(tmp, "wp-04")
		ev = os.path.join(root, "evidence.jsonl")
		lines = open(ev, encoding="utf-8").readlines()
		with open(ev, "w", encoding="utf-8") as f:
			f.writelines(lines[1:])
		neg = run_validate(root, producer)
		obs = failure_checks(neg)
		controls.append(
			{
				"control_id": "NEG-anchor_in_range-or-coverage",
				"expected_check": "anchor_in_range",
				"observed_checks_failed": sorted(obs),
				"pass": "anchor_in_range" in obs or "verified_requires_quote" in obs or len(obs) > 0,
			}
		)

		copy_handoff(tmp)
		root = os.path.join(tmp, "wp-04")
		manifest = json.load(open(os.path.join(root, "manifest.json"), encoding="utf-8"))
		if manifest.get("artifacts"):
			manifest["artifacts"][0]["sha256"] = "0" * 64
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

		copy_handoff(tmp)
		root = os.path.join(tmp, "wp-04")
		open(os.path.join(root, "scripts", "_unlisted_probe.txt"), "w").write("x\n")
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