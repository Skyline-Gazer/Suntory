#!/usr/bin/env bash
# Reproduce and validate the Q-FIXTURE tree. Requires Python 3 and the git
# object store containing the frozen authority commits.
set -euo pipefail
cd "$(dirname "$0")"
{
  echo "== generate =="
  python3 generate_fixtures.py
  echo "== validate =="
  python3 validate_fixtures.py
  echo "== checksums =="
  sha256sum -c SHA256SUMS
} 2>&1 | tee reproducibility.log
