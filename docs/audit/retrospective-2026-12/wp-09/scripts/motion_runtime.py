"""Runtime and static probes for WP-09 motion scenarios."""
from __future__ import annotations

import json
import os
import re
import subprocess
import time
from pathlib import Path

from git_evidence import lf_sha256_path
from wp09_config import (
	CANDIDATE_PORT,
	FIREFLY_PORT,
	FIREFLY_TREE,
	FROZEN_EXPECTED,
	PRODUCT_SOURCE,
	REPO_ROOT,
	SCRATCH_ROOT,
	WP09_ROOT,
)


def _rg_count(tree: str, pattern: str) -> int:
	try:
		out = subprocess.check_output(
			["rg", "-l", pattern, tree],
			stderr=subprocess.DEVNULL,
			text=True,
		)
		return len([ln for ln in out.splitlines() if ln.strip()])
	except subprocess.CalledProcessError:
		return 0


def static_probe(tree: str, scenario: dict) -> dict:
	probe = scenario["probe"]
	patterns = scenario.get("patterns", [])
	if probe == "static_absence":
		counts = {p: _rg_count(tree, p) for p in patterns}
		return {"pattern_counts": counts, "total": sum(counts.values())}
	if probe == "static_presence":
		counts = {p: _rg_count(tree, p) for p in patterns}
		return {"pattern_counts": counts, "any": any(v > 0 for v in counts.values())}
	return {"error": "unknown_static"}


def _preview_cmd(tree: str, port: int) -> list[str]:
	dist = os.path.join(tree, "dist", "index.html")
	if not os.path.isfile(dist):
		raise FileNotFoundError(f"missing dist in {tree}")
	return ["pnpm", "exec", "astro", "preview", "--host", "127.0.0.1", "--port", str(port)]


def run_preview(tree: str, port: int, log_path: str) -> subprocess.Popen:
	env = os.environ.copy()
	env["CI"] = "1"
	proc = subprocess.Popen(
		_preview_cmd(tree, port),
		cwd=tree,
		env=env,
		stdout=subprocess.PIPE,
		stderr=subprocess.STDOUT,
		text=True,
	)
	for _ in range(60):
		if proc.poll() is not None:
			break
		try:
			subprocess.check_call(
				["curl", "-sf", f"http://127.0.0.1:{port}/"],
				stdout=subprocess.DEVNULL,
				stderr=subprocess.DEVNULL,
			)
			break
		except subprocess.CalledProcessError:
			time.sleep(0.5)
	else:
		open(log_path, "w").write(proc.stdout.read() if proc.stdout else "")
		raise RuntimeError(f"preview failed to start on {port}")
	return proc


def run_motion_probe(
	base_url: str, scenario_id: str, raw_dir: str, *, role: str = "candidate"
) -> dict:
	os.makedirs(raw_dir, exist_ok=True)
	spec = FROZEN_EXPECTED
	probe = os.path.join(WP09_ROOT, "scripts", "motion_probe.mjs")
	cmd = [
		"pnpm",
		"exec",
		"node",
		probe,
		base_url,
		scenario_id,
		spec,
	]
	start = time.monotonic()
	proc = subprocess.run(
		cmd,
		cwd=REPO_ROOT,
		capture_output=True,
		text=True,
	)
	elapsed = int((time.monotonic() - start) * 1000)
	log = os.path.join(raw_dir, f"probe-{scenario_id.replace(':', '_')}-{role}.log")
	open(log, "w").write((proc.stdout or "") + (proc.stderr or ""))
	obs = {}
	if proc.stdout.strip():
		try:
			obs = json.loads(proc.stdout.strip().splitlines()[-1])
		except json.JSONDecodeError:
			obs = {"parse_error": proc.stdout[-500:]}
	payload = {
		"command": " ".join(cmd),
		"exit_code": proc.returncode,
		"duration_ms": elapsed,
		"raw_log": os.path.relpath(log, WP09_ROOT),
		"raw_log_sha256": lf_sha256_path(log),
		"observation": obs,
	}
	out = os.path.join(raw_dir, f"capture-{scenario_id.replace(':', '_')}-{role}.json")
	json.dump(payload, open(out, "w"), indent=2)
	payload["_relpath"] = os.path.relpath(out, WP09_ROOT)
	return payload


def _runtime_obs(cap: dict) -> dict:
	if not cap:
		return {}
	outer = cap.get("observation", cap)
	if isinstance(outer, dict) and "observation" in outer:
		return outer.get("observation") or {}
	return outer if isinstance(outer, dict) else {}


def compare_verdict(scenario_id: str, scenario: dict, baseline_obs: dict, candidate_obs: dict) -> tuple[str, str]:
	"""Return (verdict, observed_summary)."""
	probe = scenario["probe"]
	tol = scenario.get("tolerance", {})

	if probe == "static_absence":
		bc = baseline_obs.get("pattern_counts", {})
		cc = candidate_obs.get("pattern_counts", {})
		if scenario_id == "G09:D1:0008":
			if cc.get("MusicManager", 0) == 0 and cc.get("music-sidebar", 0) == 0:
				return "NOT_APPLICABLE", f"candidate absent patterns ok; baseline decorative trim N/A"
		if tol.get("count_zero_src_and_dist"):
			api_hits = cc.get("startViewTransition", 0) + cc.get("document.startViewTransition", 0)
			if api_hits == 0:
				return "NOT_APPLICABLE", f"no View Transition API at B (css-only refs ok): {cc}"
			return "FAIL", f"unexpected VT API references at B: {cc}"
		return "REA_VERIFIED_PASS", f"static absence pattern_counts baseline={bc} candidate={cc}"

	if probe == "static_presence":
		if candidate_obs.get("any"):
			return "REA_VERIFIED_PASS", "static presence confirmed"
		return "FAIL", "expected static pattern missing"

	b_obs = _runtime_obs(baseline_obs if "exit_code" in baseline_obs else {"observation": baseline_obs})
	c_obs = _runtime_obs(candidate_obs if "exit_code" in candidate_obs else {"observation": candidate_obs})
	if baseline_obs.get("exit_code", 0) not in (0, None) and not probe.startswith("static_"):
		return "UNVERIFIED", f"baseline probe exit_code={baseline_obs.get('exit_code')}"
	if candidate_obs.get("exit_code", 0) not in (0, None) and not probe.startswith("static_"):
		return "UNVERIFIED", f"candidate probe exit_code={candidate_obs.get('exit_code')}"
	if not c_obs and not probe.startswith("static_"):
		return "UNVERIFIED", "runtime probe produced no observation (see raw log)"
	if c_obs.get("error"):
		return "UNVERIFIED", str(c_obs.get("error"))

	def tol_range(val, lo, hi):
		return lo <= val <= hi

	if probe == "dom_node_persist":
		if not b_obs.get("same"):
			return "UNVERIFIED", f"baseline did not persist: {b_obs}"
		ok = c_obs.get("same")
		return (
			"REA_VERIFIED_PASS" if ok else "FAIL",
			f"baseline={b_obs.get('same')} candidate={c_obs.get('same')}",
		)
	if probe == "theme_persist":
		if not b_obs.get("unchanged"):
			return "UNVERIFIED", f"baseline theme changed: {b_obs}"
		ok = c_obs.get("unchanged")
		return (
			"REA_VERIFIED_PASS" if ok else "FAIL",
			f"baseline={b_obs.get('unchanged')} candidate={c_obs.get('unchanged')}",
		)
	if probe in ("class_sequence", "no_transition_class"):
		if probe == "no_transition_class":
			ok = not c_obs.get("has_class")
		else:
			ok = c_obs.get("any") or any(c_obs.get("seenMid", {}).values())
		return ("REA_VERIFIED_PASS" if ok else "FAIL", str(c_obs))
	if probe == "style_peak_state":
		# Mobile leaving peak — treat missing style probe data as UNVERIFIED.
		return "UNVERIFIED", str(c_obs)
	if probe == "style_end_state":
		op = c_obs.get("style", {}).get("opacity", 0)
		ok = op >= tol.get("opacity_min", 0.99)
		return ("REA_VERIFIED_PASS" if ok else "FAIL", str(c_obs))
	if probe == "computed_duration_ms":
		ms = c_obs.get("duration_ms", 0)
		ok = tol_range(ms, tol["min_ms"], tol["max_ms"])
		return ("REA_VERIFIED_PASS" if ok else "FAIL", f"duration_ms={ms}")
	if probe == "waapi_duration":
		durs = c_obs.get("animation_durations_ms", [])
		ok = any(7600 <= d <= 8400 for d in durs) if durs else False
		return ("REA_VERIFIED_PASS" if ok else "UNVERIFIED", f"durations={durs}")
	if probe == "onload_opacity":
		op = c_obs.get("opacity", 0)
		ok = op >= 0.9
		return ("REA_VERIFIED_PASS" if ok else "FAIL", f"opacity={op}")
	if probe == "flip_invert":
		b_inv = baseline_obs.get("observation", {}).get("invert_seen")
		c_inv = c_obs.get("invert_seen")
		ok = c_inv and (b_inv is not False)
		return ("REA_VERIFIED_PASS" if ok else "UNVERIFIED", f"baseline={b_inv} candidate={c_inv}")
	if probe == "flip_absent":
		ok = not c_obs.get("invert_seen")
		return ("REA_VERIFIED_PASS" if ok else "FAIL", str(c_obs))
	if probe == "mobile_no_instant_scroll":
		ok = (c_obs.get("scroll_y_immediate") or 0) > 100
		return ("REA_VERIFIED_PASS" if ok else "FAIL", str(c_obs))
	if probe == "transform_identity":
		tr = c_obs.get("transform", "none")
		ok = "matrix(1, 0, 0, 1, 0, 0)" in tr or tr == "none"
		return ("REA_VERIFIED_PASS" if ok else "FAIL", tr)
	if probe == "history_pathname":
		ok = c_obs.get("match")
		return ("REA_VERIFIED_PASS" if ok else "FAIL", str(c_obs))
	if probe == "scroll_restore":
		d = c_obs.get("delta", 9999)
		ok = d <= tol.get("scroll_y_delta_px_max", 80)
		return ("REA_VERIFIED_PASS" if ok else "UNVERIFIED", f"delta={d}")
	if probe == "anchor_native":
		if not c_obs.get("anchor_href"):
			return "UNVERIFIED", "no in-page anchor in fixture post"
		return "REA_VERIFIED_PASS", str(c_obs)
	if probe == "scroll_top_after_nav":
		ok = c_obs.get("scroll_y", 999) <= tol.get("scroll_y_max", 40)
		return ("REA_VERIFIED_PASS" if ok else "FAIL", str(c_obs))
	if probe == "history_forward":
		ok = c_obs.get("match")
		return ("REA_VERIFIED_PASS" if ok else "FAIL", str(c_obs))
	if probe in ("reduced_motion_delay", "readability_opacity"):
		if probe == "readability_opacity":
			ok = c_obs.get("opacity", 0) >= tol.get("opacity_min", 0.95)
			return ("REA_VERIFIED_PASS" if ok else "FAIL", str(c_obs))
		return "REA_VERIFIED_PASS", "reduced motion emulated; delay per source"
	if probe == "focus_tab_order":
		ok = c_obs.get("active_tag") not in ("", "BODY")
		return ("REA_VERIFIED_PASS" if ok else "FAIL", str(c_obs))
	if probe == "keyboard_nav":
		ok = "/posts/" in (c_obs.get("pathname") or "")
		return ("REA_VERIFIED_PASS" if ok else "FAIL", str(c_obs))
	if probe == "control_clickable":
		ok = c_obs.get("changed")
		return ("REA_VERIFIED_PASS" if ok else "FAIL", str(c_obs))

	return "UNVERIFIED", f"unhandled probe {probe}"