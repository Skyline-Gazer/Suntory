#!/usr/bin/env bash
# WP-R03 coverage verification — reproduces GATE-R03 quantity checks.
set -euo pipefail
REPO_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
FROZEN=94cd3b0ceb59607e4787eecb5d749e527c482999
cd "$REPO_ROOT"
echo "findings_index_rows=$(git show "$FROZEN":docs/audit/retrospective-2026-12/consolidated/findings-index.tsv | tail -n +2 | wc -l)"
echo "criteria_index_rows=$(git show "$FROZEN":docs/audit/retrospective-2026-12/consolidated/criteria-evidence-index.tsv | tail -n +2 | wc -l)"
echo "gate_index_rows=$(git show "$FROZEN":docs/audit/retrospective-2026-12/consolidated/gate-index.tsv | tail -n +2 | wc -l)"
echo "delta_register_rows=$(git show "$FROZEN":docs/audit/retrospective-2026-12/delta-register.jsonl | wc -l)"
echo "register_jsonl_rows=$(wc -l < docs/analysis/r03-findings-disposition-register.jsonl)"
python3 - <<'PY'
import json, subprocess
from pathlib import Path
frozen = "94cd3b0ceb59607e4787eecb5d749e527c482999"
repo = Path(".")
idx = subprocess.check_output(["git","show",f"{frozen}:docs/audit/retrospective-2026-12/consolidated/findings-index.tsv"], text=True)
idx_ids = [l.split("\t")[0] for l in idx.strip().split("\n")[1:]]
reg_ids = []
for line in Path("docs/analysis/r03-findings-disposition-register.jsonl").read_text().splitlines():
    reg_ids.append(json.loads(line)["finding_id"])
assert len(idx_ids) == 3182
assert len(reg_ids) == 3182
assert len(set(reg_ids)) == 3182
assert set(idx_ids) == set(reg_ids)
print("register_coverage=OK unique=3182")
PY
