"""OD-04 anchor validation for WP-08 evidence rows."""
from __future__ import annotations

import json
import os

from git_evidence import lf_sha256_path
from wp08_anchors import (
	line_range_valid,
	product_path_exists,
	wp08_blob_exists,
	wp08_blob_sha256,
)
from wp08_config import BASELINE_B, WP08_ROOT


def is_executed_row(row: dict) -> bool:
	return bool(row.get("command"))


def validate_od04(root: str, git_commit: str, res: dict, *, fail, ok) -> None:
	ev_path = os.path.join(root, "evidence.jsonl")
	rows = [json.loads(ln) for ln in open(ev_path, encoding="utf-8") if ln.strip()]
	product_path_checked = 0
	line_range_checked = 0
	executed_checked = 0
	raw_log_checked = 0
	keep_anchor_checked = 0
	for row in rows:
		cid = row["criterion_id"]
		ep = row.get("evidence_path") or ""
		lr = row.get("line_range") or ""
		if lr and not ep:
			fail(res, "product_line_range_valid", f"{cid} line_range without evidence_path")
		if ep.startswith(("src/", "scripts/", "package.json", ".github/")) or ep in ("LICENSE",):
			exists = product_path_exists(ep)
			absence_claim = (
				"absent" in row.get("observed", "").lower()
				or "missing" in row.get("observed", "").lower()
				or "remove" in row.get("expected", "").lower()
			)
			if exists:
				product_path_checked += 1
				if lr:
					if not line_range_valid(ep, lr):
						fail(res, "product_line_range_valid", f"{cid} {ep} {lr}")
					else:
						line_range_checked += 1
			elif absence_claim:
				product_path_checked += 1
			else:
				fail(res, "product_evidence_path_resolves", f"{cid} missing {ep} @ {BASELINE_B}")
		if "retained at B" in row.get("expected", ""):
			if row.get("verdict") == "AUDIT_OMISSION":
				fail(
					res,
					"keep_anchor_resolves",
					f"{cid} KEEP AUDIT_OMISSION undispositioned anchor",
				)
				continue
			if not ep:
				fail(res, "keep_anchor_resolves", f"{cid} KEEP without evidence_path")
			elif not product_path_exists(ep):
				fail(res, "keep_anchor_resolves", f"{cid} KEEP path missing {ep}")
			else:
				keep_anchor_checked += 1
		if is_executed_row(row):
			for key in ("command", "raw_log_path", "output_sha256"):
				if not row.get(key):
					fail(res, "executed_row_anchors", f"{cid} missing {key}")
			raw_rel = row.get("raw_log_path", "")
			if raw_rel and not wp08_blob_exists(git_commit, raw_rel):
				fail(res, "raw_log_path_resolves", f"{cid} -> {raw_rel}")
			elif raw_rel:
				got = wp08_blob_sha256(git_commit, raw_rel)
				want = row.get("output_sha256", "")
				if want and got != want:
					fail(res, "output_sha256_matches_log", f"{cid}")
				else:
					executed_checked += 1
					raw_log_checked += 1
		obs = row.get("observed", "")
		if not str(obs).strip():
			fail(res, "observed_nonempty", cid)
	if product_path_checked == 0:
		fail(res, "product_evidence_path_resolves", "zero product paths examined")
	else:
		ok(res, "product_evidence_path_resolves", str(product_path_checked))
	if line_range_checked == 0:
		fail(res, "product_line_range_valid", "zero line ranges examined")
	else:
		ok(res, "product_line_range_valid", str(line_range_checked))
	if executed_checked == 0:
		fail(res, "executed_row_anchors", "zero executed rows examined")
	else:
		ok(res, "executed_row_anchors", str(executed_checked))
	if raw_log_checked == 0:
		fail(res, "raw_log_path_resolves", "zero raw logs examined at commit")
	else:
		ok(res, "raw_log_path_resolves", str(raw_log_checked))
	if keep_anchor_checked == 0:
		fail(res, "keep_anchor_resolves", "zero KEEP anchors examined")
	else:
		ok(res, "keep_anchor_resolves", str(keep_anchor_checked))
	res["od04_counts"] = {
		"product_path_checked": product_path_checked,
		"line_range_checked": line_range_checked,
		"executed_checked": executed_checked,
		"raw_log_checked": raw_log_checked,
		"keep_anchor_checked": keep_anchor_checked,
	}