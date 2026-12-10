#!/usr/bin/env python3
"""Apply implementation dispositions to manifest.json entries."""

from __future__ import annotations

import json
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
MANIFEST = REPO / "docs" / "_meta" / "manifest.json"

sys.path.insert(0, str(Path(__file__).resolve().parent))
from implementation_refs import implementation_for_entry  # noqa: E402
from manifest_io import write_manifest  # noqa: E402


def main() -> None:
    data = json.loads(MANIFEST.read_text(encoding="utf-8"))
    counts = {"REAL": 0, "NOT_APPLICABLE": 0, "EVIDENCE_MISSING": 0}
    for row in data.get("entries", []):
        impl = implementation_for_entry(
            row["id"],
            row.get("native_id"),
            row.get("phase", ""),
        )
        row.setdefault("refs", {})["implementation"] = impl
        counts[impl["disposition"]] = counts.get(impl["disposition"], 0) + 1
    write_manifest(data)
    print("implementation dispositions:", counts)


if __name__ == "__main__":
    main()