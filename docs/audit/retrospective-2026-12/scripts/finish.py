#!/usr/bin/env python3
"""REA-WP-10 delivery: regen, handoff binding, validation capture."""
from __future__ import annotations

import argparse
import json
import os
import subprocess
import sys

SCRIPT_DIR = os.path.dirname(__file__)
AUDIT_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
REPO_ROOT = os.path.abspath(os.path.join(AUDIT_ROOT, "..", "..", ".."))
AUDIT_REL = os.path.relpath(AUDIT_ROOT, REPO_ROOT).replace("\\", "/")
WP10_REL = f"{AUDIT_REL}/wp-10"


def git(*args: str) -> str:
	return subprocess.check_output(["git", "-C", REPO_ROOT, *args], text=True).strip()


def run_p2_validation(p2_commit: str) -> None:
	out = os.path.join(AUDIT_ROOT, "wp-10/validation/validation.json")
	os.makedirs(os.path.dirname(out), exist_ok=True)
	subprocess.check_call(
		[
			sys.executable,
			os.path.join(SCRIPT_DIR, "validate_wp10.py"),
			"--git-commit",
			p2_commit,
			"--json-out",
			out,
			"--record-git-commit",
			p2_commit,
		],
		cwd=SCRIPT_DIR,
	)


def run_step(step: str) -> None:
	if step in ("regen", "all"):
		subprocess.check_call([sys.executable, os.path.join(SCRIPT_DIR, "consolidate_all.py")], cwd=SCRIPT_DIR)
	if step in ("controls", "all"):
		subprocess.check_call([sys.executable, os.path.join(SCRIPT_DIR, "controls_wp10.py")], cwd=SCRIPT_DIR)
	if step == "precheck":
		run_p2_validation(git("rev-parse", "HEAD"))
	if step == "validate":
		out = os.path.join(AUDIT_ROOT, "wp-10/validation/validation.json")
		os.makedirs(os.path.dirname(out), exist_ok=True)
		subprocess.check_call(
			[
				sys.executable,
				os.path.join(SCRIPT_DIR, "validate_wp10.py"),
				"--require-handoff",
				"--git-commit",
				"HEAD",
				"--json-out",
				out,
			],
			cwd=SCRIPT_DIR,
		)


def write_handoff(producer_commit: str) -> str:
	from wp10_io import sha256_file  # noqa: E402

	man_sha = sha256_file(os.path.join(AUDIT_ROOT, "wp-10/manifest.json"))
	ev_sha = sha256_file(os.path.join(AUDIT_ROOT, "wp-10/evidence.jsonl"))
	payload = {
		"audit_wp": "REA-WP-10",
		"audit_gate": "REA-G10",
		"producer_output_commit": producer_commit,
		"manifest_sha256": man_sha,
		"evidence_sha256": ev_sha,
	}
	path = os.path.join(AUDIT_ROOT, "wp-10/handoff-commit.json")
	with open(path, "w", encoding="utf-8") as f:
		json.dump(payload, f, indent=2, sort_keys=True)
		f.write("\n")
	subprocess.check_call(
		["git", "-C", REPO_ROOT, "add", f"{WP10_REL}/handoff-commit.json"],
	)
	subprocess.check_call(
		["git", "-C", REPO_ROOT, "commit", "-m", "chore(audit): WP-10 handoff-commit binding (G10 Z)"],
	)
	z_commit = git("rev-parse", "HEAD")
	subprocess.check_call(
		[
			sys.executable,
			os.path.join(SCRIPT_DIR, "validate_wp10.py"),
			"--require-handoff",
			"--git-commit",
			z_commit,
		],
		cwd=SCRIPT_DIR,
	)
	return z_commit


def main() -> int:
	p = argparse.ArgumentParser()
	p.add_argument(
		"--step",
		default="all",
		choices=["regen", "controls", "precheck", "validate", "handoff", "all"],
	)
	args = p.parse_args()
	if args.step == "handoff":
		parent = git("rev-parse", "HEAD")
		write_handoff(parent)
		return 0
	if args.step == "all":
		stale_handoff = os.path.join(AUDIT_ROOT, "wp-10/handoff-commit.json")
		if os.path.isfile(stale_handoff):
			os.remove(stale_handoff)
	run_step(args.step if args.step != "all" else "all")
	if args.step == "all":
		status = git("status", "--porcelain")
		if status.strip():
			subprocess.check_call(["git", "-C", REPO_ROOT, "add", "-A", "--", AUDIT_REL])
			staged = subprocess.run(
				["git", "-C", REPO_ROOT, "diff", "--cached", "--quiet"],
				check=False,
			).returncode
			if staged == 0:
				print("nothing to commit")
			else:
				subprocess.check_call(
					["git", "-C", REPO_ROOT, "commit", "-m", "docs(audit): REA-WP-10 deterministic consolidation (G10 producer)"],
				)
		p1 = git("rev-parse", "HEAD")
		run_p2_validation(p1)
		val_rel = f"{WP10_REL}/validation/validation.json"
		if git("status", "--porcelain", "--", val_rel).strip():
			subprocess.check_call(["git", "-C", REPO_ROOT, "add", val_rel])
			subprocess.check_call(
				["git", "-C", REPO_ROOT, "commit", "-m", "docs(audit): WP-10 validation receipt (G10 P2)"],
			)
		p1 = git("rev-parse", "HEAD")
		write_handoff(p1)
	porcelain = git("status", "--porcelain")
	if porcelain.strip():
		raise SystemExit(f"tree not clean after finish:\n{porcelain}")
	print("finish ok")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())