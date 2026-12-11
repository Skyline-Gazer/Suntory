"""Shared I/O helpers for WP-10 scripts."""
from __future__ import annotations

import hashlib
import json
import os
from typing import Any, Iterable


def sha256_file(path: str) -> str:
	h = hashlib.sha256()
	with open(path, "rb") as f:
		for chunk in iter(lambda: f.read(1024 * 1024), b""):
			h.update(chunk)
	return h.hexdigest()


def sha256_bytes(data: bytes) -> str:
	return hashlib.sha256(data).hexdigest()


def read_jsonl(path: str) -> list[dict[str, Any]]:
	rows: list[dict[str, Any]] = []
	with open(path, encoding="utf-8") as f:
		for i, ln in enumerate(f, 1):
			ln = ln.strip()
			if not ln:
				continue
			try:
				rows.append(json.loads(ln))
			except json.JSONDecodeError as e:
				raise SystemExit(f"{path}:{i}: invalid JSON: {e}") from e
	return rows


def write_jsonl(path: str, rows: Iterable[dict[str, Any]]) -> None:
	os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
	with open(path, "w", encoding="utf-8", newline="\n") as f:
		for row in rows:
			f.write(json.dumps(row, sort_keys=True, ensure_ascii=False))
			f.write("\n")


def write_text(path: str, text: str) -> None:
	os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
	with open(path, "w", encoding="utf-8", newline="\n") as f:
		f.write(text)


def stable_id_from_row(row: dict[str, Any]) -> str:
	for key in (
		"criterion_id",
		"scenario_id",
		"stable_id",
		"requirement_id",
		"evidence_id",
	):
		val = row.get(key)
		if val:
			return str(val)
	return ""