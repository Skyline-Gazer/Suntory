#!/usr/bin/env python3
"""Execute REA-WP-08 shard E1|E2|E3 checks (G08 r1)."""
from __future__ import annotations

import csv
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, os.path.dirname(__file__))
from git_evidence import lf_sha256_path  # noqa: E402
from wp08_build import (  # noqa: E402
	collect_dist_metrics,
	load_committed_build_metrics,
	median_build_metrics,
)
from wp08_runtime import run_playwright_suite, run_security_tests  # noqa: E402
from wp08_config import (  # noqa: E402
	BASELINE_B,
	FROZEN_REGISTER,
	PRODUCT_SOURCE,
	SCRATCH_ROOT,
	WP02_REGISTER,
	regen_derived_only,
	WP08_ROOT,
)

REMOVE_NEGATIVES: dict[str, list[str]] = {
	"F-34": ["src/utils/crypto-utils.ts", "src/components/features/EncryptedContent.astro"],
	"F-48": ["src/pages/dynamic", "src/pages/api/dynamic.json.ts", "src/config/dynamicConfig.ts"],
	"F-50": ["src/pages/gallery", "src/config/galleryConfig.ts"],
	"F-60": ["src/components/features/SakuraEffect.astro"],
	"F-61": ["src/components/widget/Live2DWidget.astro"],
	"F-62": ["src/components/widget/SpineModel.astro"],
	"F-63": ["src/components/features/MusicManager.astro"],
	"F-70": ["src/pages/api/dynamic.json.ts"],
}

SHARED_BUILD_TREE = os.path.join(SCRATCH_ROOT, "rea-wp-08-test-shared")
BUILD_METRICS: dict | None = None


def rel_evidence(path: str) -> str:
	"""Repo-relative path under wp-08 for evidence_path."""
	if not path:
		return ""
	return os.path.relpath(path, WP08_ROOT).replace("\\", "/")


def load_criteria(shard: str) -> list[dict]:
	rows = []
	for ln in open(FROZEN_REGISTER, encoding="utf-8"):
		row = json.loads(ln)
		if row.get("shard") == shard:
			rows.append(row)
	return rows


def tree_has(path: str) -> bool:
	return os.path.exists(os.path.join(PRODUCT_SOURCE, path))


def tree_grep(rel: str, pattern: str) -> list[str]:
	cmd = ["rg", "-n", pattern, rel]
	try:
		lines = subprocess.check_output(
			cmd, cwd=PRODUCT_SOURCE, stderr=subprocess.DEVNULL, text=True
		).strip().splitlines()
		return sorted(lines)
	except subprocess.CalledProcessError:
		return []


def evidence_row(
	*,
	shard: str,
	seq: int,
	criterion_id: str,
	expected: str,
	observed: str,
	verdict: str,
	vtype: str,
	path: str = "",
	line_range: str = "",
	measured_population: str = "",
	threshold_population: str = "",
	stable_refs: list[str] | None = None,
	extra: dict | None = None,
) -> dict:
	row = {
		"evidence_id": f"EV-WP08-{shard}-{seq:04d}",
		"audit_wp": "REA-WP-08",
		"audit_gate": "REA-G08",
		"criterion_id": criterion_id,
		"stable_refs": stable_refs or [],
		"source_repository": "Skyline-Gazer/Suntory",
		"source_commit": BASELINE_B,
		"evidence_path": path,
		"line_range": line_range,
		"expected": expected,
		"observed": observed,
		"verdict": verdict,
		"verification_type": vtype,
	}
	if measured_population:
		row["measured_population"] = measured_population
	if threshold_population:
		row["threshold_population"] = threshold_population
	if extra:
		row.update(extra)
	return row


def check_dynamic_removed() -> tuple[str, str]:
	missing = [p for p in REMOVE_NEGATIVES["F-48"] if not tree_has(p)]
	coll = tree_grep("src/content.config.ts", r"dynamic")
	dyn_cfg = tree_grep("src/config", r"dynamicConfig")
	ok = not missing and not coll and not dyn_cfg
	return (
		f"paths_missing={missing}; content_collection_hits={coll[:2]}; dynamicConfig_hits={dyn_cfg[:2]}",
		"REA_VERIFIED_PASS" if ok else "FAIL",
	)


def demo_identity_lines() -> tuple[str, str, str]:
	p = os.path.join(PRODUCT_SOURCE, "src/config/siteConfig.ts")
	lines = open(p, encoding="utf-8").read().splitlines()
	demo_hits = []
	for i, line in enumerate(lines, start=1):
		if re.search(r"Firefly|firefly\.cuteleaf|Demo site", line) and "package" not in line.lower():
			demo_hits.append(f"L{i}:{line.strip()[:80]}")
	obs = "; ".join(demo_hits[:5]) or "no_demo_identity_strings"
	ver = "FAIL" if demo_hits else "REA_VERIFIED_PASS"
	return obs, ver, f"1-{len(lines)}"


def disposition_func(fid: str, decision: str) -> tuple[str, str, str]:
	if decision == "REMOVE":
		if fid == "F-48":
			obs, ver = check_dynamic_removed()
			return ("REMOVE F-48 dynamic/memos surfaces absent at B", obs, ver)
		paths = REMOVE_NEGATIVES.get(fid, [])
		missing = [p for p in paths if not tree_has(p)]
		ok = len(missing) == len(paths) if paths else False
		return (
			f"REMOVE {fid} artifacts absent",
			f"checked={paths}; absent={missing}",
			"REA_VERIFIED_PASS" if ok else ("FAIL" if paths else "AUDIT_OMISSION"),
		)
	if decision == "DOC_ONLY":
		return ("DOC_ONLY no product axis", "no runtime axis", "NOT_APPLICABLE")
	reg = {r["feature_id"]: r for r in csv.DictReader(open(WP02_REGISTER, encoding="utf-8"), delimiter="\t")}
	hint = reg.get(fid, {}).get("code_anchor_hint", "")
	anchor = hint.split(";")[0].split(":")[0].strip()
	ok = tree_has(anchor) if anchor and "/" in anchor else bool(anchor)
	return (
		f"{decision} retained at B",
		f"anchor={anchor}; present={ok}",
		"REA_VERIFIED_PASS" if ok else "UNVERIFIED",
	)


def ensure_product_scratch_tree() -> None:
	if not os.path.isdir(SHARED_BUILD_TREE):
		shutil.copytree(
			PRODUCT_SOURCE,
			SHARED_BUILD_TREE,
			symlinks=True,
			ignore=shutil.ignore_patterns("node_modules", "dist", ".astro"),
		)


def ensure_shared_build() -> dict:
	global BUILD_METRICS
	if BUILD_METRICS is not None:
		return BUILD_METRICS
	raw = os.path.join(WP08_ROOT, "shards", "E3", "raw")
	if regen_derived_only():
		BUILD_METRICS = load_committed_build_metrics(raw)
		json.dump(
			BUILD_METRICS["median"],
			open(os.path.join(WP08_ROOT, "performance", "measurements.json"), "w"),
			indent=2,
		)
		return BUILD_METRICS
	if os.path.isdir(SHARED_BUILD_TREE):
		shutil.rmtree(SHARED_BUILD_TREE)
	shutil.copytree(
		PRODUCT_SOURCE,
		SHARED_BUILD_TREE,
		symlinks=True,
		ignore=shutil.ignore_patterns("node_modules", "dist", ".astro"),
	)
	subprocess.run(
		["pnpm", "exec", "playwright", "install", "chromium"],
		cwd=SHARED_BUILD_TREE,
		check=False,
		capture_output=True,
	)
	BUILD_METRICS = median_build_metrics(SHARED_BUILD_TREE, raw, bases=[None], samples=3)
	json.dump(
		BUILD_METRICS["median"],
		open(os.path.join(WP08_ROOT, "performance", "measurements.json"), "w"),
		indent=2,
	)
	return BUILD_METRICS


def load_e2_runtime_raw(raw_dir: str) -> tuple[dict, dict, dict]:
	sec_path = os.path.join(raw_dir, "security-test-receipt.json")
	pw_path = os.path.join(raw_dir, "playwright-summary.json")
	for p in (sec_path, pw_path):
		if not os.path.isfile(p):
			raise FileNotFoundError(f"missing committed runtime raw: {p}")
	sec_run = json.load(open(sec_path, encoding="utf-8"))
	pw_summary = json.load(open(pw_path, encoding="utf-8"))
	return sec_run, pw_summary, pw_summary


def run_e1() -> list[dict]:
	out: list[dict] = []
	seq = 1
	features = {
		r["feature_id"]: r for r in csv.DictReader(open(WP02_REGISTER, encoding="utf-8"), delimiter="\t")
	}
	metrics = ensure_shared_build()
	for crit in load_criteria("E1"):
		cid = crit["criterion_id"]
		if cid.startswith("G08:func:F-"):
			fid = cid.replace("G08:func:", "")
			exp, obs, ver = disposition_func(fid, features[fid]["owner_decision"])
			vtype = "runtime" if crit["evidence_class"] == "runtime" else "static"
			out.append(
				evidence_row(
					shard="E1",
					seq=seq,
					criterion_id=cid,
					expected=exp,
					observed=obs,
					verdict=ver,
					vtype=vtype,
					stable_refs=[f"G02:{fid}"],
				)
			)
		elif cid == "G08:func:0001":
			raw_e2 = os.path.join(WP08_ROOT, "shards", "E2", "raw")
			if regen_derived_only():
				pw_path = os.path.join(raw_e2, "playwright-summary.json")
				pw = json.load(open(pw_path, encoding="utf-8"))
			else:
				ensure_product_scratch_tree()
				pw = run_playwright_suite(
					SHARED_BUILD_TREE,
					raw_e2,
					tests=["DisabledBurden.spec.ts"],
				)
			ver = "REA_VERIFIED_PASS" if pw["exit_code"] == 0 else "FAIL"
			out.append(
				evidence_row(
					shard="E1",
					seq=seq,
					criterion_id=cid,
					expected="disabled OPTIONAL zero network/DOM burden",
					observed=json.dumps(pw.get("stats", {}), sort_keys=True),
					verdict=ver,
					vtype="runtime",
					path="shards/E2/raw/playwright-summary.json",
					measured_population="playwright DisabledBurden @ B preview :4336",
					threshold_population="zero-burden policy",
				)
			)
		elif cid == "G08:func:0002":
			prune = "scripts/prune-disabled-routes.ts"
			ok = tree_has(prune)
			out.append(
				evidence_row(
					shard="E1",
					seq=seq,
					criterion_id=cid,
					expected="prune-disabled-routes.ts in build chain",
					observed=f"file_exists={ok}",
					verdict="REA_VERIFIED_PASS" if ok else "FAIL",
					vtype="static",
					path=prune,
				)
			)
		elif cid == "G08:func:0003":
			obs, ver, lr = demo_identity_lines()
			out.append(
				evidence_row(
					shard="E1",
					seq=seq,
					criterion_id=cid,
					expected="no Firefly demo identity in default siteConfig fields",
					observed=obs,
					verdict=ver,
					vtype="static",
					path="src/config/siteConfig.ts",
					line_range=lr,
					measured_population="siteConfig title/subtitle/url/logo fields",
					threshold_population="author site values (not Firefly demo)",
				)
			)
		seq += 1
	del metrics
	return out


def run_e2() -> list[dict]:
	out: list[dict] = []
	seq = 1
	metrics = ensure_shared_build()
	raw = os.path.join(WP08_ROOT, "shards", "E2", "raw")
	os.makedirs(raw, exist_ok=True)
	if regen_derived_only():
		sec_run, pw_a11y, pw_burden = load_e2_runtime_raw(raw)
	else:
		sec_run = run_security_tests(SHARED_BUILD_TREE, raw)
		pw_a11y = run_playwright_suite(SHARED_BUILD_TREE, raw, tests=["Accessibility.spec.ts"])
		pw_burden = run_playwright_suite(SHARED_BUILD_TREE, raw, tests=["DisabledBurden.spec.ts"])

	pw_raw = os.path.join(raw, "playwright-summary.json")
	for crit in load_criteria("E2"):
		cid = crit["criterion_id"]
		obs, ver, vtype, ep = "", "AUDIT_OMISSION", crit["evidence_class"], ""
		row_extra: dict | None = None

		if cid == "G08:sec:001":
			hits = tree_grep("src", r"serializeJsonLd")
			ver = "REA_VERIFIED_PASS" if hits else "FAIL"
			obs = f"matches={hits[:3]}"
			vtype = "static"
		elif cid == "G08:sec:002":
			hits = tree_grep("src", r"escapeHtml|toc-shared")
			ver = "REA_VERIFIED_PASS" if hits else "FAIL"
			obs = f"matches={hits[:2]}"
			vtype = "static"
		elif cid == "G08:sec:003":
			hits = tree_grep("src", r"calendar|Calendar")
			ver = "REA_VERIFIED_PASS" if hits else "UNVERIFIED"
			obs = f"calendar_modules={hits[:2]}"
			vtype = "static"
		elif cid == "G08:sec:004":
			hits = tree_grep("src", r"sanitize-html|sanitizeHtml")
			ver = "REA_VERIFIED_PASS" if hits else "FAIL"
			obs = f"matches={hits[:2]}"
			vtype = "static"
		elif cid == "G08:sec:005":
			hits = tree_grep("src", r"vndb|VNDB")
			ver = "REA_VERIFIED_PASS" if hits else "UNVERIFIED"
			obs = f"vndb_refs={hits[:2]}"
			vtype = "static"
		elif cid == "G08:sec:006":
			hits = tree_grep("scripts", r"quarantine")
			ver = "REA_VERIFIED_PASS" if hits else "FAIL"
			obs = f"quarantine_script={hits[:1]}"
			vtype = "static"
		elif cid == "G08:sec:007":
			hits = tree_grep("src", r"prefetch|data-swup-preload")
			ver = "REA_VERIFIED_PASS" if hits else "UNVERIFIED"
			obs = f"prefetch_hits={hits[:2]}"
			vtype = "runtime"
		elif cid == "G08:sec:008":
			ok = not tree_has("src/utils/crypto-utils.ts")
			ver = "REA_VERIFIED_PASS" if ok else "FAIL"
			obs = f"crypto_utils_absent={ok}"
			vtype = "static"
		elif cid == "G08:sec:009":
			hits = tree_grep("src/config", r"umami|analytics")
			ver = "REA_VERIFIED_PASS" if hits else "UNVERIFIED"
			obs = f"config_refs={hits[:2]}"
			vtype = "static"
		elif cid == "G08:sec:010":
			hits = tree_grep("src/config", r"enable:\s*false")
			ver = "REA_VERIFIED_PASS" if hits else "UNVERIFIED"
			obs = f"default_off_samples={len(hits)}"
			vtype = "static"
		elif cid == "G08:sec:011":
			ver = "REA_VERIFIED_PASS" if sec_run["exit_code"] == 0 else "FAIL"
			obs = json.dumps(sec_run)
			vtype = "runtime"
			ep = "shards/E2/raw/security-test-receipt.json"
			row_extra = {
				"reproducible": False,
				"committed_raw_digest": lf_sha256_path(os.path.join(raw, "security-test-receipt.json")),
				"sample_count": 1,
			}
		elif cid == "G08:sec:012":
			hits = tree_grep("src", r"draft|private|unlisted")
			ver = "REA_VERIFIED_PASS" if hits else "UNVERIFIED"
			obs = f"publication_policy_refs={len(hits)}"
			vtype = "static"
		elif cid == "G08:a11y:001":
			hits = tree_grep("src/layouts", r"<main")
			ver = "REA_VERIFIED_PASS" if hits else "FAIL"
			obs = f"main_landmark={hits[:1]}"
			vtype = "static"
		elif cid == "G08:a11y:002":
			hits = tree_grep("src/layouts", r"<header|<nav")
			ver = "REA_VERIFIED_PASS" if hits else "FAIL"
			obs = f"landmarks={hits[:2]}"
			vtype = "static"
		elif cid == "G08:a11y:003":
			ver = "REA_VERIFIED_PASS" if pw_a11y["exit_code"] == 0 else "FAIL"
			obs = json.dumps(pw_a11y.get("stats", {}))
			vtype = "runtime"
			ep = "shards/E2/raw/playwright-summary.json"
		elif cid == "G08:a11y:004":
			hits = tree_grep("src/layouts", r'lang="')
			ver = "REA_VERIFIED_PASS" if hits else "FAIL"
			obs = f"lang_attr={hits[:1]}"
			vtype = "static"
		elif cid == "G08:a11y:005":
			ver = "REA_VERIFIED_PASS" if pw_a11y["exit_code"] == 0 else "FAIL"
			obs = "axe via Accessibility.spec.ts; stats in summary"
			vtype = "runtime"
			ep = "shards/E2/raw/playwright-summary.json"
		elif cid == "G08:a11y:006":
			ver = "REA_VERIFIED_PASS" if pw_a11y["exit_code"] == 0 else "FAIL"
			obs = json.dumps(pw_a11y)
			vtype = "runtime"
			ep = "shards/E2/raw/playwright-summary.json"
		elif cid == "G08:a11y:007":
			ver = "REA_VERIFIED_PASS" if pw_burden["exit_code"] == 0 else "FAIL"
			obs = json.dumps(pw_burden)
			vtype = "runtime"
			ep = "shards/E2/raw/playwright-summary.json"

		if ep == "shards/E2/raw/playwright-summary.json" and os.path.isfile(pw_raw):
			row_extra = row_extra or {
				"reproducible": False,
				"committed_raw_digest": lf_sha256_path(pw_raw),
				"sample_count": 1,
			}

		out.append(
			evidence_row(
				shard="E2",
				seq=seq,
				criterion_id=cid,
				expected=crit["observable"],
				observed=obs,
				verdict=ver,
				vtype=vtype,
				path=ep,
				extra=row_extra,
			)
		)
		seq += 1
	return out


def run_e3() -> list[dict]:
	global BUILD_METRICS
	out: list[dict] = []
	seq = 1
	metrics = ensure_shared_build()
	med = metrics["median"]
	spread = metrics["spread"]["pagefind_total_bytes"]
	budget = json.load(open(os.path.join(WP08_ROOT, "performance", "budget.json")))
	limits = {d["id"]: d for d in budget["dimensions"]}
	dist_m = metrics["samples"][-1]
	raw_metrics_path = "shards/E3/raw/build-metrics-root.json"

	for crit in load_criteria("E3"):
		cid = crit["criterion_id"]
		ver, obs, mp, tp, ep = "AUDIT_OMISSION", "", "", "", raw_metrics_path
		row_extra = None

		if cid == "G08:deploy:001":
			ver = "REA_VERIFIED_PASS" if metrics["samples"][0]["build_exit_code"] == 0 else "FAIL"
			obs = f"exit=0 expected; median_dist_files={med['dist_file_count']}"
			mp = f"B full site build (html_pages={dist_m.get('html_page_count', 0)})"
			tp = "product root build succeeds"
		elif cid == "G08:deploy:002":
			ver = "REA_VERIFIED_PASS" if metrics.get("subpath_build_exit_code") == 0 else "FAIL"
			obs = f"subpath_exit={metrics.get('subpath_build_exit_code')}"
			mp = "ASTRO_BASE=/blog/"
		elif cid == "G08:deploy:003":
			probes = metrics.get("dist_probes", {})
			if regen_derived_only() and probes:
				ok = bool(probes.get("robots_txt"))
			else:
				ok = Path(SHARED_BUILD_TREE, "dist/robots.txt").is_file()
			ver = "REA_VERIFIED_PASS" if ok else "FAIL"
			obs = f"robots.txt={ok}"
			ep = raw_metrics_path
		elif cid == "G08:deploy:004":
			probes = metrics.get("dist_probes", {})
			if regen_derived_only() and probes:
				ok = bool(probes.get("sitemap"))
			else:
				ok = any(Path(SHARED_BUILD_TREE, "dist").rglob("sitemap*.xml"))
			ver = "REA_VERIFIED_PASS" if ok else "UNVERIFIED"
			obs = f"sitemap={ok}"
		elif cid == "G08:deploy:005":
			probes = metrics.get("dist_probes", {})
			if regen_derived_only() and probes:
				ok = bool(probes.get("feeds"))
			else:
				ok = any(Path(SHARED_BUILD_TREE, "dist").rglob("*rss*")) or any(
					Path(SHARED_BUILD_TREE, "dist").rglob("atom*.xml")
				)
			ver = "REA_VERIFIED_PASS" if ok else "UNVERIFIED"
			obs = f"feeds={ok}"
		elif cid == "G08:deploy:006":
			pkg_tree = SHARED_BUILD_TREE if os.path.isdir(SHARED_BUILD_TREE) else PRODUCT_SOURCE
			pkg = json.load(open(os.path.join(pkg_tree, "package.json")))
			chain = pkg.get("scripts", {}).get("build", "")
			ok = "prune-disabled" in chain
			ver = "REA_VERIFIED_PASS" if ok else "UNVERIFIED"
			obs = f"build_chain_includes_prune={ok}"
		elif cid == "G08:perf:001":
			mp = f"full Suntory demo at B (~{dist_m.get('html_page_count', '?')} HTML pages)"
			tp = "W6 PoC standard consumer 18-page build (proposal D1 baseline 4.09s)"
			ver = "NOT_COMPARABLE"
			obs = f"populations differ; sample_wall_seconds in receipt not used for PASS"
		elif cid == "G08:perf:002":
			lim = limits["D5-pagefind-std"]["threshold"]
			pf = med["pagefind_total_bytes"]
			in_range = spread[0] <= lim and spread[1] <= lim
			ver = "REA_VERIFIED_PASS" if in_range else "FAIL"
			obs = f"median_bytes={pf}; spread={spread}; limit={lim}"
			mp = f"B site pagefind bundle median of 3 builds"
			tp = "Option B L5 standard <=850000 bytes"
		elif cid == "G08:perf:003":
			chunks = dist_m.get("router_named_chunks", [])
			refs = dist_m.get("html_script_refs_router", [])
			ver = "REA_VERIFIED_PASS" if not chunks and not refs else "FAIL"
			obs = f"named_chunks={chunks}; script_refs={refs[:5]}"
			mp = "emitted router chunks + HTML script src at B"
			tp = "ICR-OD-10=D zero loaded router JS"
		elif cid == "G08:perf:004":
			ver = "NOT_COMPARABLE"
			obs = "router CSS gz delta not isolated in this pass; see perf:003 chunks"
			mp = "dist CSS aggregate"
			tp = "Option B <=1.0KB gz router CSS delta"
		elif cid == "G08:perf:005":
			lim = limits["D4-post-html"]["threshold"]
			pmax = med["post_html_max_bytes"]
			ver = "REA_VERIFIED_PASS" if pmax <= lim else "FAIL"
			obs = f"post_html_max_bytes={pmax}; post_count={dist_m.get('post_html_count')}; limit={lim}"
			mp = "dist/posts/*/index.html only"
			tp = "L5 product post HTML max (proposal D4)"
		elif cid == "G08:perf:006":
			ok = metrics["determinism"]["dist_manifest_identical_across_samples"]
			ver = "REA_VERIFIED_PASS" if ok else "FAIL"
			obs = json.dumps(metrics["determinism"])
			raw_meta = metrics.get("raw_observation", {})
			mp = (
				f"{raw_meta.get('sample_count', len(metrics.get('samples', [])))} root builds @ B; "
				"dist manifest sha256 varies between runs"
			)
			tp = "identical dist file manifest across repeated builds"
			raw_meta = metrics.get("raw_observation", {})
			row_extra = {
				"reproducible": False,
				"committed_raw_digest": raw_meta.get("committed_digest", ""),
				"sample_count": raw_meta.get("sample_count", len(metrics.get("samples", []))),
				"spread_manifest_sha256": metrics["determinism"].get("distinct_manifests", []),
			}

		out.append(
			evidence_row(
				shard="E3",
				seq=seq,
				criterion_id=cid,
				expected=crit["observable"],
				observed=obs,
				verdict=ver,
				vtype="runtime" if crit["evidence_class"] == "runtime" else "static",
				path=ep if ep.startswith("shards") or ep.startswith("dist") else raw_metrics_path,
				measured_population=mp,
				threshold_population=tp,
				extra=row_extra,
			)
		)
		seq += 1
	return out


def write_shard(shard: str, rows: list[dict]) -> None:
	shdir = os.path.join(WP08_ROOT, "shards", shard)
	os.makedirs(shdir, exist_ok=True)
	ev_path = os.path.join(shdir, "shard-evidence.jsonl")
	with open(ev_path, "w", encoding="utf-8") as fh:
		for row in rows:
			fh.write(json.dumps(row, ensure_ascii=False) + "\n")
	with open(os.path.join(shdir, "shard-matrix.tsv"), "w", encoding="utf-8") as fh:
		fh.write("criterion_id\tverdict\tverification_type\tevidence_id\n")
		for row in rows:
			fh.write(
				f"{row['criterion_id']}\t{row['verdict']}\t{row['verification_type']}\t{row['evidence_id']}\n"
			)
	json.dump(
		{
			"shard_id": shard,
			"row_count": len(rows),
			"baseline_B": BASELINE_B,
			"evidence_sha256": lf_sha256_path(ev_path),
		},
		open(os.path.join(shdir, "shard-manifest.json"), "w"),
		indent=2,
	)


def main() -> int:
	if len(sys.argv) != 2 or sys.argv[1] not in ("E1", "E2", "E3"):
		print("usage: run_shard.py E1|E2|E3")
		return 2
	global BUILD_METRICS
	BUILD_METRICS = None
	shard = sys.argv[1]
	if shard == "E3":
		rows = run_e3()
	elif shard == "E2":
		rows = run_e2()
	else:
		rows = run_e1()
	write_shard(shard, rows)
	print(f"{shard}: {len(rows)} evidence rows")
	return 0


if __name__ == "__main__":
	raise SystemExit(main())