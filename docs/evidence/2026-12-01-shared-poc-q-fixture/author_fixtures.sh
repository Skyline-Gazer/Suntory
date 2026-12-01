#!/usr/bin/env bash
# Explicit authoring/update operation. Only this script may rewrite the frozen
# fixture tree and checksum baseline. Reproduction must never call it.
set -euo pipefail
cd "$(dirname "$0")"
echo "== authoring update =="
python3 generate_fixtures.py --out .
echo "== negative self-tests =="
python3 self_test_negative.py --report negative-self-tests.tsv
echo "== re-freeze checksums including self-test report =="
python3 generate_fixtures.py --out .
echo "== validate authored tree (dirty worktree allowed) =="
python3 validate_fixtures.py --allow-dirty
