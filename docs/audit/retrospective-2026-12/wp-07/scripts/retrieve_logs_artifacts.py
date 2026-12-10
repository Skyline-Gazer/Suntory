#!/usr/bin/env python3
"""Retrieve workflow run logs (zip) and artifacts for every frozen run (F1)."""
from __future__ import annotations

import hashlib
import io
import json
import os
import subprocess
import tempfile
import time
import zipfile
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from wp07_config import RAW_JOBS_DIR, WP07_ROOT  # RAW_JOBS_DIR is str

REPO = "Skyline-Gazer/Suntory"
RAW = Path(WP07_ROOT) / "registers" / "raw"
LOGS = RAW / "logs"
ARTIFACTS = RAW / "artifacts"
RUNS = RAW / "runs-cutoff.json"
INDEX = RAW / "logs-artifacts-index.jsonl"
WORKERS = 8


def sha256_bytes(b: bytes) -> str:
	return hashlib.sha256(b).hexdigest()


def gh_to_file(ep: str, dest: Path) -> int:
	dest.parent.mkdir(parents=True, exist_ok=True)
	with open(dest, "wb") as out:
		proc = subprocess.run(["gh", "api", ep], stdout=out, stderr=subprocess.PIPE)
	if proc.returncode != 0:
		err = proc.stderr.decode("utf-8", errors="replace")
		dest.unlink(missing_ok=True)
		if "404" in err:
			return 404
		return proc.returncode
	return 200


def gh_json(ep: str) -> tuple[int, dict]:
	proc = subprocess.run(["gh", "api", ep], capture_output=True, text=True)
	if proc.returncode != 0:
		return 404, {}
	return 200, json.loads(proc.stdout or "{}")


def normalize_name(name: str) -> str:
	return "".join(c.lower() if c.isalnum() else "-" for c in name).strip("-")


def extract_job_logs(zip_bytes: bytes, jobs: list[dict]) -> dict[str, str]:
	out: dict[str, str] = {}
	if not zip_bytes:
		return out
	name_to_id = {normalize_name(j.get("name", "")): str(j["id"]) for j in jobs}
	with zipfile.ZipFile(io.BytesIO(zip_bytes)) as zf:
		for info in zf.infolist():
			if info.is_dir():
				continue
			parts = Path(info.filename).parts
			if not parts:
				continue
			folder = normalize_name(parts[0])
			jid = name_to_id.get(folder)
			if not jid:
				continue
			data = zf.read(info)
			text = data.decode("utf-8", errors="replace")
			out[jid] = sha256_bytes(text.encode("utf-8"))
	return out


def process_run(run: dict) -> dict:
	rid = str(run["id"])
	lep = f"repos/{REPO}/actions/runs/{rid}/logs"
	zip_path = LOGS / f"{rid}.zip"
	status = gh_to_file(lep, zip_path)
	body = b""
	zip_sha = ""
	if status == 200 and zip_path.is_file():
		body = zip_path.read_bytes()
		zip_sha = sha256_bytes(body)
	jobs = json.load(open(os.path.join(RAW_JOBS_DIR, f"{rid}.json"), encoding="utf-8")).get("jobs", [])
	job_digests = extract_job_logs(body, jobs) if body else {}
	for j in jobs:
		jid = str(j["id"])
		if jid in job_digests or status != 200:
			continue
		jep = f"repos/{REPO}/actions/jobs/{jid}/logs"
		with tempfile.NamedTemporaryFile(delete=True) as tmp:
			jst = gh_to_file(jep, Path(tmp.name))
			if jst == 200:
				jbody = Path(tmp.name).read_bytes()
				if jbody:
					job_digests[jid] = sha256_bytes(jbody)
	aep = f"repos/{REPO}/actions/runs/{rid}/artifacts"
	ast, art = gh_json(aep)
	art_path = ARTIFACTS / f"{rid}.json"
	art_path.write_text(json.dumps(art, indent=2), encoding="utf-8")
	art_sha = sha256_bytes(art_path.read_bytes())
	total_count = art.get("total_count", 0) if isinstance(art, dict) else 0
	if status == 200 and body:
		log_available: bool | str = True
	elif status == 404:
		log_available = "VERIFIED_UNAVAILABLE(404)"
	else:
		log_available = f"VERIFIED_UNAVAILABLE({status})"
	return {
		"run_id": rid,
		"log_endpoint": lep,
		"log_http_status": status,
		"log_zip_sha256": zip_sha or None,
		"log_available": log_available,
		"job_log_sha256": job_digests,
		"artifacts_endpoint": aep,
		"artifacts_http_status": ast,
		"artifacts_total_count": total_count,
		"artifacts_json_sha256": art_sha,
	}


def main() -> int:
	LOGS.mkdir(parents=True, exist_ok=True)
	ARTIFACTS.mkdir(parents=True, exist_ok=True)
	runs = json.load(open(RUNS, encoding="utf-8"))
	if len(runs) != 326:
		raise SystemExit(f"expected 326 runs, got {len(runs)}")
	sorted_runs = sorted(runs, key=lambda r: r["id"])
	results: dict[str, dict] = {}
	done = 0
	with ThreadPoolExecutor(max_workers=WORKERS) as ex:
		futs = {ex.submit(process_run, r): r for r in sorted_runs}
		for fut in as_completed(futs):
			entry = fut.result()
			results[entry["run_id"]] = entry
			done += 1
			if done % 25 == 0:
				print(f"runs {done}/326", flush=True)
	with open(INDEX, "w", encoding="utf-8") as index_path:
		for run in sorted_runs:
			index_path.write(json.dumps(results[str(run["id"])]) + "\n")
	print("done logs+artifacts index", flush=True)
	return 0


if __name__ == "__main__":
	raise SystemExit(main())