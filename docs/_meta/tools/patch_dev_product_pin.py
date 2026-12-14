#!/usr/bin/env python3
"""Surgical update of product dev pin fields in docs/_meta/manifest.json.

Replaces pinned_commits.dev_product, product_dev_index_sha, and any
refs.implementation.sha that still points at the prior dev tip. Does not run
a full manifest regeneration.
"""

from __future__ import annotations

import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_manifest import DEV_SHA  # noqa: E402
from manifest_io import load_manifest, write_manifest  # noqa: E402

OLD_DEV_SHA = "c8b3c13495d969da621df49d4135c0ec080cb7b3"


def main() -> int:
    data = load_manifest()
    changes: list[str] = []

    pinned = data.setdefault("pinned_commits", {})
    if pinned.get("dev_product") != DEV_SHA:
        changes.append(f"pinned_commits.dev_product: {pinned.get('dev_product')} -> {DEV_SHA}")
        pinned["dev_product"] = DEV_SHA

    if data.get("product_dev_index_sha") != DEV_SHA:
        changes.append(
            f"product_dev_index_sha: {data.get('product_dev_index_sha')} -> {DEV_SHA}"
        )
        data["product_dev_index_sha"] = DEV_SHA

    for row in data.get("entries") or []:
        rid = row.get("id", "<unknown>")
        refs = row.get("refs") or {}
        impl = refs.get("implementation")
        if not isinstance(impl, dict):
            continue
        if impl.get("sha") != OLD_DEV_SHA:
            continue
        if impl.get("pr"):
            continue
        changes.append(f"entries[{rid}].refs.implementation.sha: {OLD_DEV_SHA} -> {DEV_SHA}")
        impl["sha"] = DEV_SHA

    if write_manifest(data):
        print(f"patch_dev_product_pin: updated {len(changes)} field(s)")
    else:
        print("patch_dev_product_pin: no file change (already applied)")
    for line in changes:
        print(f"  - {line}")
    return 0


if __name__ == "__main__":
    sys.exit(main())