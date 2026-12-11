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


def tsv_escape(field: str) -> str:
	"""Escape a TSV field (tabs, newlines, backslash, control chars)."""
	out: list[str] = []
	for ch in field:
		if ch == "\\":
			out.append("\\\\")
		elif ch == "\t":
			out.append("\\t")
		elif ch == "\n":
			out.append("\\n")
		elif ch == "\r":
			out.append("\\r")
		elif ord(ch) < 32:
			out.append(f"\\x{ord(ch):02x}")
		else:
			out.append(ch)
	return "".join(out)


def tsv_row(fields: list[str]) -> str:
	return "\t".join(tsv_escape(f) for f in fields)


def tsv_split_line(line: str) -> list[str]:
	"""Split one TSV line into fields (handles tsv_escape escapes)."""
	fields: list[str] = []
	cur: list[str] = []
	i = 0
	ln = line.rstrip("\n\r")
	while i < len(ln):
		ch = ln[i]
		if ch == "\t":
			fields.append("".join(cur))
			cur = []
			i += 1
			continue
		if ch == "\\" and i + 1 < len(ln):
			nxt = ln[i + 1]
			if nxt == "\\":
				cur.append("\\")
				i += 2
				continue
			if nxt == "t":
				cur.append("\t")
				i += 2
				continue
			if nxt == "n":
				cur.append("\n")
				i += 2
				continue
			if nxt == "r":
				cur.append("\r")
				i += 2
				continue
			if nxt == "x" and i + 3 < len(ln):
				cur.append(chr(int(ln[i + 2 : i + 4], 16)))
				i += 4
				continue
		cur.append(ch)
		i += 1
	fields.append("".join(cur))
	return fields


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