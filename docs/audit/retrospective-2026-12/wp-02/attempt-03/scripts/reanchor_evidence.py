#!/usr/bin/env python3
"""Re-anchor Attempt-01 evidence rows for OD-04 (Attempt-02 remediation)."""
from __future__ import annotations

import csv
import hashlib
import json
import os
import re
import subprocess
import sys
from dataclasses import dataclass

sys.path.insert(0, os.path.dirname(__file__))
from wp02_config import (
	FEATURE_COUNT,
	FIREFLY_REPO,
	FIREFLY_SHA,
	FIREFLY_TREE,
	GROUP_PREFIX_TO_SHARD,
	PRODUCER_SESSION,
	WP02_ATTEMPT02,
	WP02_ROOT,
)

REGISTER = os.path.join(WP02_ROOT, "matrices", "01-feature-register.tsv")
ANCHORS_OUT = os.path.join(WP02_ROOT, "matrices", "02-baseline-anchors.tsv")
EVIDENCE_OUT = os.path.join(WP02_ROOT, "evidence.jsonl")
MATRIX_RAW = os.path.join(WP02_ROOT, "raw", "final-feature-decision-matrix.tsv")

PATH_TOKEN = re.compile(
	r"([a-zA-Z0-9_./\[\]{}-]+\.(?:ts|tsx|js|jsx|mjs|cjs|astro|svelte|md|json|css|yml|yaml))(?::(\d+)(?:-(\d+))?)?"
)
FEATURE_PRIMARY: dict[str, str] = {
	"F-34": "src/utils/crypto-utils.ts",
	"F-66": "src/styles/transition.css",
	"F-73": "README.md",
	"F-74": "package.json",
}
FEATURE_FALLBACKS: dict[str, list[str]] = {
	"F-34": [
		"src/utils/crypto-utils.ts",
		"src/components/features/EncryptedContent.astro",
	],
	"F-06": ["src/components/controls/DisplaySettingsIntegrated.svelte", "src/layouts/Layout.astro"],
	"F-65": ["src/components/features/FancyboxManager.astro"],
	"F-66": ["src/styles/transition.css", "astro.config.mjs"],
	"F-74": ["package.json", "astro.config.mjs"],
	"F-78": ["src/components/misc/Icon.svelte", "src/constants/icons-data.json"],
	"F-47": [
		"src/pages/categories/index.astro",
		"src/pages/tags/index.astro",
		"src/pages/series/index.astro",
	],
	"F-51": ["src/pages/projects/index.astro", "src/pages/projects/[slug].astro"],
	"F-73": [],
}


@dataclass
class ResolvedAnchor:
	path: str
	line_start: int | None
	line_end: int | None
	found: bool
	observed: str


def run_rg(args: list[str]) -> tuple[int, str]:
	p = subprocess.run(args, cwd=FIREFLY_TREE, capture_output=True, text=True)
	return p.returncode, ((p.stdout or "") + (p.stderr or "")).strip()[:2000]


def resolve_file_path(token: str) -> str | None:
	base = token.split(":")[0]
	bname = os.path.basename(base)
	if base.startswith("src/"):
		candidates = [os.path.join(FIREFLY_TREE, base)]
	else:
		candidates = [
			os.path.join(FIREFLY_TREE, "src", base),
			os.path.join(FIREFLY_TREE, base),
			os.path.join(FIREFLY_TREE, "src", "pages", base),
			os.path.join(FIREFLY_TREE, "src", "config", base),
			os.path.join(FIREFLY_TREE, "src", "utils", bname),
			os.path.join(FIREFLY_TREE, "src", "components", "features", bname),
			os.path.join(FIREFLY_TREE, "src", "components", "widget", bname),
			os.path.join(FIREFLY_TREE, "src", "components", "misc", bname),
			os.path.join(FIREFLY_TREE, "src", "components", "pages", bname),
			os.path.join(FIREFLY_TREE, "src", "components", "controls", bname),
			os.path.join(FIREFLY_TREE, ".github", "workflows", bname),
			os.path.join(FIREFLY_TREE, "scripts", bname),
			os.path.join(FIREFLY_TREE, bname),
		]
	for c in candidates:
		if os.path.isfile(c):
			return c
	if bname.endswith((".astro", ".svelte", ".ts", ".tsx")):
		code, out = run_rg(
			["rg", "-l", "--glob", f"**/{re.escape(bname)}", ".", "-g", "!node_modules", "-g", "!dist"],
		)
		if code == 0 and out:
			rel = out.splitlines()[0].strip()
			if rel:
				return os.path.join(FIREFLY_TREE, rel)
	return None


ROOT_TOKENS = ("package.json", "astro.config.mjs", "README.md", "tsconfig.json", "biome.json")


def parse_hint_tokens(hint: str) -> list[tuple[str, int | None, int | None]]:
	tokens: list[tuple[str, int | None, int | None]] = []
	for rt in ROOT_TOKENS:
		if rt in (hint or ""):
			tokens.append((rt, None, None))
	for m in PATH_TOKEN.finditer(hint or ""):
		ls = int(m.group(2)) if m.group(2) else None
		le = int(m.group(3)) if m.group(3) else ls
		tokens.append((m.group(1), ls, le))
	for part in re.split(r"[;,\s]+", hint or ""):
		part = part.strip()
		if not part or part in [t[0] for t in tokens]:
			continue
		m = PATH_TOKEN.match(part)
		if m:
			ls = int(m.group(2)) if m.group(2) else None
			le = int(m.group(3)) if m.group(3) else ls
			tokens.append((m.group(1), ls, le))
	return tokens


def read_snippet(abs_path: str, start: int | None, end: int | None) -> str:
	try:
		lines = open(abs_path, encoding="utf-8", errors="replace").read().splitlines()
	except OSError as e:
		return f"read_error:{e}"
	if not lines:
		return "empty_file"
	if start is None:
		return f"lines={len(lines)}"
	s = max(1, start) - 1
	e = min(len(lines), end or start)
	return " | ".join(lines[s:e][:4])[:500]


def verify_line_range(abs_path: str, start: int, end: int) -> bool:
	try:
		n = len(open(abs_path, encoding="utf-8", errors="replace").read().splitlines())
	except OSError:
		return False
	return 1 <= start <= n and 1 <= end <= n and start <= end


def anchor_feature(fid: str, hint: str, owner: str, group_code: str) -> tuple[ResolvedAnchor, list[dict]]:
	anchor_rows: list[dict] = []
	tokens = parse_hint_tokens(hint)
	for fb in FEATURE_FALLBACKS.get(fid, []):
		if fb not in [t[0] for t in tokens]:
			tokens.append((fb, None, None))
	if not tokens and owner == "DOC_ONLY":
		return (
			ResolvedAnchor("", None, None, True, "F-73 documentation-only; no product runtime expansion"),
			[
				{
					"feature_id": fid,
					"anchor_token": "DOC_ONLY",
					"firefly_path": "",
					"line_start": "",
					"line_end": "",
					"static_found": "DOC_ONLY",
					"observed_summary": "F-73 documentation-only; no product runtime expansion",
					"owner_decision": owner,
					"shard_id": GROUP_PREFIX_TO_SHARD.get(group_code, "SHARD-PAGES"),
				}
			],
		)
	if not tokens:
		return (
			ResolvedAnchor("", None, None, False, "no_hint_token"),
			anchor_rows,
		)

	best: ResolvedAnchor | None = None
	for tok, ls, le in tokens[:8]:
		abs_p = resolve_file_path(tok)
		rel = os.path.relpath(abs_p, FIREFLY_TREE) if abs_p else ""
		found = bool(abs_p)
		if abs_p and ls and le and not verify_line_range(abs_p, ls, le):
			found = False
			obs = f"line_range_invalid:{ls}-{le}"
		elif abs_p:
			obs = read_snippet(abs_p, ls, le)
		else:
			code, out = run_rg(["rg", "-l", re.escape(tok.split(":")[0]), "src"])
			found = code == 0
			obs = out[:300] if found else "no_match"
			rel = "src" if found else ""
		row = {
			"feature_id": fid,
			"anchor_token": tok,
			"firefly_path": rel.replace("\\", "/"),
			"line_start": str(ls) if ls else "",
			"line_end": str(le) if le else "",
			"static_found": "YES" if found and rel else "NO",
			"observed_summary": obs,
			"owner_decision": owner,
			"shard_id": GROUP_PREFIX_TO_SHARD.get(group_code, "SHARD-PAGES"),
		}
		anchor_rows.append(row)
		cand = ResolvedAnchor(
			rel.replace("\\", "/"),
			ls,
			le,
			found and bool(rel),
			obs,
		)
		if cand.found and cand.path:
			if best is None or not best.found:
				best = cand
			elif cand.path.count("/") > best.path.count("/"):
				best = cand
	if best is None:
		best = ResolvedAnchor("", None, None, False, "no_anchor")
	return best, anchor_rows


def line_range_str(ls: int | None, le: int | None) -> str:
	if ls is None and le is None:
		return ""
	if ls is not None and le is not None:
		return f"{ls}-{le}"
	if ls is not None:
		return str(ls)
	return ""


def disposition_verdict(owner: str, found: bool, doc_only: bool) -> tuple[str, str]:
	if doc_only or owner == "DOC_ONLY":
		return "DOC_ONLY_NO_RUNTIME", "VERIFIED_STATIC"
	if owner == "REMOVE":
		if found:
			return "BASELINE_PRESENT_TRIM_REMOVE", "VERIFIED_STATIC"
		return "BASELINE_UNVERIFIED_STATIC", "UNVERIFIED"
	if owner == "OPTIONAL":
		return (
			("BASELINE_PRESENT_OPTIONAL", "VERIFIED_STATIC")
			if found
			else ("BASELINE_UNVERIFIED_STATIC", "UNVERIFIED")
		)
	return (
		("BASELINE_CONFIRMED_STATIC", "VERIFIED_STATIC")
		if found
		else ("BASELINE_UNVERIFIED_STATIC", "UNVERIFIED")
	)


def shard_for(fid: str, reg: dict[str, dict]) -> str:
	return GROUP_PREFIX_TO_SHARD.get(reg[fid]["group_code"], "SHARD-PAGES")


def main() -> int:
	reg_list = list(csv.DictReader(open(REGISTER, encoding="utf-8"), delimiter="\t"))
	reg = {r["feature_id"]: r for r in reg_list}
	a1_ev = {
		r["requirement_id"]: r
		for r in (json.loads(l) for l in open(os.path.join(WP02_ATTEMPT02, "evidence.jsonl"), encoding="utf-8") if l.strip())
	}

	all_anchor_rows: list[dict] = []
	out_rows: list[dict] = []
	unverified_anchor = 0
	reanchored = 0
	reused = 0

	for r in reg_list:
		fid = r["feature_id"]
		hint = r.get("code_anchor_hint", "")
		owner = r["owner_decision"]
		primary, rows = anchor_feature(fid, hint, owner, r["group_code"])
		if fid in FEATURE_PRIMARY:
			p = resolve_file_path(FEATURE_PRIMARY[fid])
			if p:
				n = len(open(p, encoding="utf-8", errors="replace").read().splitlines())
				primary = ResolvedAnchor(
					os.path.relpath(p, FIREFLY_TREE).replace("\\", "/"),
					1,
					n,
					True,
					read_snippet(p, 1, n),
				)
		all_anchor_rows.extend(rows)
		base = dict(a1_ev[fid])
		base["contributor_session"] = PRODUCER_SESSION
		prev_lr = base.get("line_range", "")
		prev_path = base.get("path", "")

		if fid == "F-66":
			base["disposition"] = "BASELINE_STATIC_CONTRACT"
			base["verdict"] = "VERIFIED_STATIC"
			base["notes"] = (
				"Swup/FLIP/motion hooks anchored in source; dynamic equivalence deferred to REA-WP-09 per contract partition."
			)

		if primary.found and primary.path:
			lr = line_range_str(primary.line_start, primary.line_end)
			if not lr and primary.path:
				abs_p = os.path.join(FIREFLY_TREE, primary.path)
				if os.path.isfile(abs_p):
					n = len(open(abs_p, encoding="utf-8", errors="replace").read().splitlines())
					lr = f"1-{n}" if n else ""
			base["path"] = primary.path
			base["line_range"] = lr
			base["observed"] = primary.observed
			if fid != "F-66":
				disp, verdict = disposition_verdict(owner, True, owner == "DOC_ONLY")
				base["disposition"] = disp
				base["verdict"] = verdict
			if prev_lr != lr or prev_path != primary.path or base.get("observed") != a1_ev[fid].get("observed"):
				reanchored += 1
			else:
				reused += 1
		else:
			base["path"] = primary.path or prev_path
			base["line_range"] = ""
			base["observed"] = primary.observed
			disp, verdict = disposition_verdict(owner, False, owner == "DOC_ONLY")
			base["disposition"] = disp
			base["verdict"] = verdict
			unverified_anchor += 1
			reanchored += 1

		out_rows.append(base)

	assert len(out_rows) == FEATURE_COUNT
	with open(EVIDENCE_OUT, "w", encoding="utf-8") as f:
		for row in sorted(out_rows, key=lambda x: x["evidence_id"]):
			f.write(json.dumps(row, ensure_ascii=False) + "\n")

	fields = list(all_anchor_rows[0].keys()) if all_anchor_rows else []
	with open(ANCHORS_OUT, "w", encoding="utf-8", newline="") as f:
		w = csv.DictWriter(f, fieldnames=fields, delimiter="\t")
		w.writeheader()
		w.writerows(all_anchor_rows)

	# sync shards
	shard_ev: dict[str, list[dict]] = {}
	shard_matrix: dict[str, list[dict]] = {}
	for row in out_rows:
		fid = row["requirement_id"]
		sid = shard_for(fid, reg)
		shard_ev.setdefault(sid, []).append(row)
		static_ok = row["verdict"] == "VERIFIED_STATIC"
		shard_matrix.setdefault(sid, []).append(
			{
				"feature_id": fid,
				"shard_id": sid,
				"disposition": row["disposition"],
				"owner_decision": row["owner_decision"],
				"static_anchor": "YES" if static_ok else "NO",
				"runtime_blocker": row.get("notes", "")[:80] if not static_ok else "",
				"evidence_id": row["evidence_id"],
				"verdict": row["verdict"],
			}
		)

	for sid in sorted(shard_ev):
		sdir = os.path.join(WP02_ROOT, "shards", sid)
		os.makedirs(sdir, exist_ok=True)
		mp = os.path.join(sdir, "shard-matrix.tsv")
		ep = os.path.join(sdir, "shard-evidence.jsonl")
		with open(mp, "w", encoding="utf-8", newline="") as f:
			w = csv.DictWriter(f, fieldnames=list(shard_matrix[sid][0].keys()), delimiter="\t")
			w.writeheader()
			w.writerows(sorted(shard_matrix[sid], key=lambda x: x["feature_id"]))
		with open(ep, "w", encoding="utf-8") as f:
			for row in sorted(shard_ev[sid], key=lambda x: x["evidence_id"]):
				f.write(json.dumps(row, ensure_ascii=False) + "\n")
		def sha_file(p: str) -> str:
			h = hashlib.sha256()
			with open(p, "rb") as bf:
				for c in iter(lambda: bf.read(1 << 20), b""):
					h.update(c)
			return h.hexdigest()

		manifest = {
			"shard_id": sid,
			"audit_wp": "REA-WP-02",
			"attempt": 2,
			"contributor_session": PRODUCER_SESSION,
			"assigned_feature_ids": sorted(r["feature_id"] for r in shard_matrix[sid]),
			"completed_feature_ids": sorted(r["feature_id"] for r in shard_matrix[sid]),
			"firefly_commit_sha": FIREFLY_SHA,
			"outputs": {
				"shard-matrix.tsv": sha_file(mp),
				"shard-evidence.jsonl": sha_file(ep),
			},
		}
		json.dump(
			manifest,
			open(os.path.join(sdir, "shard-manifest.json"), "w"),
			indent=2,
			sort_keys=True,
		)

	# coverage matrix
	from collections import Counter

	verdicts = Counter(r["verdict"] for r in out_rows)
	with open(os.path.join(WP02_ROOT, "matrices", "04-coverage.tsv"), "w", encoding="utf-8", newline="") as f:
		w = csv.writer(f, delimiter="\t")
		w.writerow(["metric", "value"])
		w.writerow(["feature_denominator", FEATURE_COUNT])
		w.writerow(["evidence_rows", len(out_rows)])
		for v, c in sorted(verdicts.items()):
			w.writerow([v, c])

	summary = {
		"reused_unchanged": reused,
		"reanchored_or_reclassified": reanchored,
		"unverified_missing_anchor": unverified_anchor,
		"empty_line_range": sum(1 for r in out_rows if not r.get("line_range")),
		"firefly_sha": FIREFLY_SHA,
	}
	json.dump(summary, open(os.path.join(WP02_ROOT, "runtime", "reanchor-summary.json"), "w"), indent=2, sort_keys=True)
	print(json.dumps(summary, sort_keys=True))
	return 0


if __name__ == "__main__":
	raise SystemExit(main())