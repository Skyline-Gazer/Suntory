#!/usr/bin/env bash
# Read-only reproduction. Never writes fixtures, manifests or checksum baselines.
set -euo pipefail
cd "$(dirname "$0")"
{
  echo "== preflight + verify committed tree (read-only) =="
  python3 validate_fixtures.py --mode verify
  echo "== negative self-tests (disposable copies) =="
  python3 self_test_negative.py --report "${TMPDIR:-/tmp}/qfix-negative-self-tests.tsv"
  echo "== checksums =="
  sha256sum -c SHA256SUMS
} 2>&1 | tee reproducibility.log
