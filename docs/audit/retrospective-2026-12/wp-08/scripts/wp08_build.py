"""Deterministic build receipts and dist metrics for WP-08 (G1)."""
from __future__ import annotations

import hashlib
import json
import os
import re
import subprocess
import time
from pathlib import Path

from git_evidence import lf_sha256_path, normalise_crlf


def lockfile_sha256(tree: str) -> str:
	p = os.path.join(tree, "pnpm-lock.yaml")
	return hashlib.sha256(normalise_crlf(open(p, "rb").read())).hexdigest()


def run_install_and_build(
	tree: str,
	*,
	base: str | None,
	receipt_path: str,
	env_transcript_path: str,
) -> dict:
	"""Write machine-stable receipt JSON and optional environment transcript (paths only in transcript)."""
	env = os.environ.copy()
	env["SUNTORY_BUILD_INSTANT"] = "2026-01-01T00:00:00Z"
	if base:
		env["ASTRO_BASE"] = base
	start = time.monotonic()
	with open(env_transcript_path, "w", encoding="utf-8") as tlog:
		inst = subprocess.run(
			["devbox-install", "install"],
			cwd=tree,
			env=env,
			capture_output=True,
			text=True,
		)
		tlog.write(inst.stdout or "")
		tlog.write(inst.stderr or "")
		proc = subprocess.run(
			["pnpm", "build"],
			cwd=tree,
			env=env,
			capture_output=True,
			text=True,
		)
		tlog.write(proc.stdout or "")
		tlog.write(proc.stderr or "")
	elapsed = round(time.monotonic() - start, 3)
	warnings = len(re.findall(r"(?i)warn", (proc.stdout or "") + (proc.stderr or "")))
	receipt = {
		"command": "pnpm build",
		"install_command": "devbox-install install",
		"install_exit_code": inst.returncode,
		"build_exit_code": proc.returncode,
		"astro_base": base or "/",
		"suntory_build_instant": env["SUNTORY_BUILD_INSTANT"],
		"lockfile_sha256": lockfile_sha256(tree),
		"warning_line_count": warnings,
		"wall_seconds_sample": elapsed,
	}
	json.dump(receipt, open(receipt_path, "w"), indent=2)
	receipt["wall_seconds_sample"] = elapsed
	return receipt


def dist_file_manifest(dist: Path) -> dict[str, str]:
	out: dict[str, str] = {}
	if not dist.is_dir():
		return out
	for p in sorted(dist.rglob("*")):
		if p.is_file():
			rel = str(p.relative_to(dist)).replace("\\", "/")
			out[rel] = hashlib.sha256(normalise_crlf(p.read_bytes())).hexdigest()
	return out


def collect_dist_metrics(tree: str) -> dict:
	dist = Path(tree) / "dist"
	manifest = dist_file_manifest(dist)
	pagefind = sum(p.stat().st_size for p in (dist / "pagefind").rglob("*") if p.is_file()) if (dist / "pagefind").is_dir() else 0
	post_html: list[int] = []
	for p in dist.rglob("*.html"):
		rel = str(p.relative_to(dist)).replace("\\", "/")
		if rel.startswith("posts/") and "/index.html" in rel or re.match(r"posts/[^/]+/index\.html$", rel):
			post_html.append(p.stat().st_size)
		elif rel.startswith("posts/") and rel.endswith(".html"):
			post_html.append(p.stat().st_size)
	# posts/*/index.html pattern
	post_html = []
	for p in dist.glob("posts/*/index.html"):
		post_html.append(p.stat().st_size)
	post_max = max(post_html) if post_html else 0
	post_max_rel = ""
	if post_html:
		for p in dist.glob("posts/*/index.html"):
			if p.stat().st_size == post_max:
				post_max_rel = f"dist/{p.relative_to(dist)}".replace("\\", "/")
				break
	post_median = sorted(post_html)[len(post_html) // 2] if post_html else 0

	router_assets: list[str] = []
	loaded_router_js: list[str] = []
	for p in dist.rglob("*.js"):
		name = p.name.lower()
		if "swup" in name or "client-router" in name:
			router_assets.append(str(p.relative_to(dist)))
	for html in dist.rglob("*.html"):
		text = html.read_text(encoding="utf-8", errors="ignore")
		for m in re.finditer(r'<script[^>]+src="([^"]+)"', text):
			src = m.group(1)
			if "swup" in src.lower() or "ClientRouter" in src:
				loaded_router_js.append(f"{html.relative_to(dist)}:{src}")

	return {
		"dist_file_count": len(manifest),
		"dist_manifest_sha256": hashlib.sha256(
			json.dumps(manifest, sort_keys=True).encode("utf-8")
		).hexdigest(),
		"pagefind_total_bytes": pagefind,
		"post_html_count": len(post_html),
		"post_html_max_bytes": post_max,
		"post_html_max_rel": post_max_rel,
		"post_html_median_bytes": post_median,
		"router_named_chunks": router_assets,
		"html_script_refs_router": loaded_router_js,
		"html_page_count": sum(1 for _ in dist.rglob("*.html")),
	}


def median_build_metrics(tree: str, raw_dir: str, *, bases: list[str | None], samples: int = 3) -> dict:
	"""Run N builds at root, return median statistics and per-sample metrics."""
	os.makedirs(raw_dir, exist_ok=True)
	all_samples: list[dict] = []
	for i in range(samples):
		receipt = os.path.join(raw_dir, f"build-receipt-root-{i}.json")
		transcript = os.path.join(raw_dir, f"environment-transcript-root-{i}.log")
		rec = run_install_and_build(tree, base=None, receipt_path=receipt, env_transcript_path=transcript)
		metrics = collect_dist_metrics(tree)
		metrics["build_exit_code"] = rec["build_exit_code"]
		metrics["sample_index"] = i
		all_samples.append(metrics)
	# medians of numeric fields
	def med(key: str) -> int:
		vals = sorted(s[key] for s in all_samples)
		return vals[len(vals) // 2]

	agg = {
		"samples": all_samples,
		"median": {
			"pagefind_total_bytes": med("pagefind_total_bytes"),
			"post_html_max_bytes": med("post_html_max_bytes"),
			"post_html_median_bytes": med("post_html_median_bytes"),
			"dist_file_count": med("dist_file_count"),
		},
		"spread": {
			"pagefind_total_bytes": [
				all_samples[0]["pagefind_total_bytes"],
				all_samples[-1]["pagefind_total_bytes"],
			],
		},
		"determinism": {
			"dist_manifest_identical_across_samples": len(
				{s["dist_manifest_sha256"] for s in all_samples}
			)
			== 1,
			"distinct_manifests": list({s["dist_manifest_sha256"] for s in all_samples}),
		},
	}
	json.dump(agg, open(os.path.join(raw_dir, "build-metrics-root.json"), "w"), indent=2)
	# subpath once
	sub_receipt = os.path.join(raw_dir, "build-receipt-subpath.json")
	sub_transcript = os.path.join(raw_dir, "environment-transcript-subpath.log")
	sub_rec = run_install_and_build(
		tree, base="/blog/", receipt_path=sub_receipt, env_transcript_path=sub_transcript
	)
	agg["subpath_build_exit_code"] = sub_rec["build_exit_code"]
	dist = Path(tree) / "dist"
	agg["dist_probes"] = {
		"robots_txt": (dist / "robots.txt").is_file(),
		"sitemap": any(dist.rglob("sitemap*.xml")) if dist.is_dir() else False,
		"feeds": (
			any(dist.rglob("*rss*")) or any(dist.rglob("atom*.xml"))
			if dist.is_dir()
			else False
		),
	}
	metrics_path = os.path.join(raw_dir, "build-metrics-root.json")
	digest = lf_sha256_path(metrics_path) if os.path.isfile(metrics_path) else ""
	agg["raw_observation"] = {
		"reproducible": False,
		"process": "pnpm build x3 + subpath build",
		"sample_count": samples,
		"spread_manifest_sha256": agg["determinism"]["distinct_manifests"],
		"committed_digest": digest or lf_sha256_path(metrics_path),
	}
	json.dump(agg, open(metrics_path, "w"), indent=2)
	agg["raw_observation"]["committed_digest"] = lf_sha256_path(metrics_path)
	return agg


def load_committed_build_metrics(raw_dir: str) -> dict:
	"""Load frozen build observations; does not re-run builds."""
	path = os.path.join(raw_dir, "build-metrics-root.json")
	if not os.path.isfile(path):
		raise FileNotFoundError(path)
	agg = json.load(open(path, encoding="utf-8"))
	med = agg.get("median")
	if not med:
		raise ValueError(f"missing median in {path}")
	meta = agg.setdefault(
		"raw_observation",
		{
			"reproducible": False,
			"sample_count": len(agg.get("samples", [])),
			"spread_manifest_sha256": agg.get("determinism", {}).get("distinct_manifests", []),
		},
	)
	meta["committed_digest"] = lf_sha256_path(path)
	meta.setdefault("reproducible", False)
	return agg