#!/usr/bin/env bash
# Gate A verification: all six frozen SHAs exist on origin and match the manifest.
# No inference, no writes. Exit non-zero on any mismatch.
set -euo pipefail
cd "$(dirname "$0")/.."
declare -A REFS=(
  [product_dev]=f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2
  [product_main]=9df2a1a2ebe895c277ea267434476acff7758fd6
  [frozen_research]=2d3be761df75c10dbc72c2dbb0c8573941d47c70
  [candidate_source]=921d3ec18709e9ecc53c74bd5ee7469ee08a3baa
  [glm_integrator_baseline]=9897f5a4645d01e748044de08f8b19358e5582c7
  [neon_planner_baseline]=57ad83fd5d9d7cdc4b2f121983d218d436c1dab0
)

git fetch origin --quiet
fail=0
for role in "${!REFS[@]}"; do
  sha="${REFS[$role]}"
  if git cat-file -e "$sha^{commit}" 2>/dev/null; then
    echo "PASS $role $sha $(git log -1 --format=%s "$sha")"
  else
    echo "FAIL $role $sha missing"
    fail=1
  fi
done
# manifest cross-check
for role in "${!REFS[@]}"; do
  grep -q "\"$role\": { \"const\": \"${REFS[$role]}\"" frozen-input-manifest.json \
    || { echo "FAIL manifest mismatch: $role"; fail=1; }
done
exit $fail
