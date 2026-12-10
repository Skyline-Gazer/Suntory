#!/usr/bin/env python3
"""Pinned GitHub Actions retrieval for WP-07 (frozen denominator input)."""
from __future__ import annotations

import hashlib
import json
import os
import subprocess
import time
from datetime import datetime, timezone
from pathlib import Path

from wp07_config import CUTOFF_UTC, WP07_ROOT

RAW = Path(WP07_ROOT) / "registers" / "raw"
JOBS = RAW / "jobs"
LOG = Path(WP07_ROOT) / "registers" / "retrieval-log.jsonl"
REPO = "Skyline-Gazer/Suntory"


def sha256_bytes(b: bytes) -> str:
	return hashlib.sha256(b).hexdigest()


def log_entry(endpoint: str, status: int, body_sha: str, note: str = "") -> None:
	LOG.parent.mkdir(parents=True, exist_ok=True)
	with open(LOG, "a", encoding="utf-8") as logf:
		logf.write(
			json.dumps(
				{
					"endpoint": endpoint,
					"http_status": status,
					"body_sha256": body_sha,
					"retrieved_at": datetime.now(timezone.utc)
					.replace(microsecond=0)
					.isoformat()
					.replace("+00:00", "Z"),
					"note": note,
				}
			)
			+ "\n"
		)


def main() -> int:
	RAW.mkdir(parents=True, exist_ok=True)
	JOBS.mkdir(parents=True, exist_ok=True)
	runs: list[dict] = []
	page = 1
	while True:
		ep = f"repos/{REPO}/actions/runs?per_page=100&page={page}"
		raw = subprocess.check_output(["gh", "api", ep])
		body_sha = sha256_bytes(raw)
		(RAW / f"runs-page-{page}.json").write_bytes(raw)
		log_entry(ep, 200, body_sha, f"page={page}")
		obj = json.loads(raw)
		batch = obj.get("workflow_runs") or []
		if not batch:
			break
		for run in batch:
			if run.get("created_at", "") <= CUTOFF_UTC:
				runs.append(run)
		oldest = min(batch, key=lambda r: r.get("created_at", ""))
		if oldest.get("created_at", "") > CUTOFF_UTC:
			page += 1
			time.sleep(0.2)
			continue
		if len(batch) < 100:
			break
		page += 1
		time.sleep(0.2)

	runs_path = RAW / "runs-cutoff.json"
	runs_path.write_text(json.dumps(runs, indent=2), encoding="utf-8")
	log_entry("aggregate/runs-cutoff", 200, sha256_bytes(runs_path.read_bytes()), f"total={len(runs)}")

	ids = sorted({str(r["id"]) for r in runs}, key=int)
	for i, rid in enumerate(ids):
		jp = JOBS / f"{rid}.json"
		if jp.is_file():
			continue
		ep = f"repos/{REPO}/actions/runs/{rid}/jobs"
		raw = subprocess.check_output(["gh", "api", ep])
		jp.write_bytes(raw)
		log_entry(ep, 200, sha256_bytes(raw))
		if (i + 1) % 25 == 0:
			print(f"jobs {i + 1}/{len(ids)}", flush=True)
		time.sleep(0.12)
	print(f"retrieved {len(runs)} runs, {len(ids)} job files")
	return 0 if len(runs) == 326 else 1


if __name__ == "__main__":
	raise SystemExit(main())