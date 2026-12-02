#!/usr/bin/env bash
# P1B handoff sandbox: run visible tests deterministically (stdlib only).
set -euo pipefail
cd "$(dirname "$0")"
python3 -m unittest discover -s tests -v 2>&1
