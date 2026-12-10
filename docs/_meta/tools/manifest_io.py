"""Canonical JSON serialization for docs/_meta/manifest.json and snapshot ledgers."""

from __future__ import annotations

import json
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]
MANIFEST = REPO_ROOT / "docs" / "_meta" / "manifest.json"


def dumps_json(data: object) -> str:
    return json.dumps(data, indent=2, sort_keys=True) + "\n"


def load_manifest() -> dict:
    return json.loads(MANIFEST.read_text(encoding="utf-8"))


def write_manifest(data: dict) -> bool:
    """Write manifest if body changed; return True when file was updated."""
    new_body = dumps_json(data)
    old_body = MANIFEST.read_text(encoding="utf-8") if MANIFEST.is_file() else ""
    if new_body == old_body:
        return False
    MANIFEST.write_text(new_body, encoding="utf-8")
    return True


def write_json_file(path: Path, data: object) -> bool:
    new_body = dumps_json(data)
    old_body = path.read_text(encoding="utf-8") if path.is_file() else ""
    if new_body == old_body:
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(new_body, encoding="utf-8")
    return True