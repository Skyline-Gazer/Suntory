#!/usr/bin/env bash
# P4-D verification entry point (read-only; no GitHub write).
set -euo pipefail
cd "$(dirname "$0")"
REPO="${P4D_REPO:-$(git rev-parse --show-toplevel)}"
{
  echo "P4-D verification $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo "\$ python3 build_deliverables.py"
  python3 build_deliverables.py
  echo "\$ python3 verify.py"
  python3 verify.py
  echo "\$ sha256sum -c SHA256SUMS"
  sha256sum -c SHA256SUMS
  echo "\$ git -C $REPO diff --name-only 422cf31e..HEAD"
  git -C "$REPO" diff --name-only 422cf31e..HEAD
} 2>&1 | tee verification/commands.log
