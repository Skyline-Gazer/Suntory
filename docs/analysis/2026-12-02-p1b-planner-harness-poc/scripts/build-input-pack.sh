#!/usr/bin/env bash
# Build the sealed read-only input workspace for one benchmark arm.
# Materializes the input pack defined by frozen-input-manifest.json into <target>.
# Isolation by construction: dev-tree/ and candidate-tree/ are exported as PLAIN
# DIRECTORIES via `git archive` — no .git, no history, no other refs can leak.
# Usage: scripts/build-input-pack.sh <target-dir>
set -euo pipefail
cd "$(dirname "$0")/.."

TARGET="${1:?usage: build-input-pack.sh <target-dir>}"
DEV=f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2
CAND=921d3ec18709e9ecc53c74bd5ee7469ee08a3baa
PACK_DIR=""
GLM=9897f5a4645d01e748044de08f8b19358e5582c7

test ! -e "$TARGET" || { echo "target exists: $TARGET" >&2; exit 1; }
mkdir -p "$TARGET"

# 1. Dev tree (plain export of the pinned commit; no VCS metadata)
mkdir -p "$TARGET/dev-tree"
git archive "$DEV" | tar -x -C "$TARGET/dev-tree"

# 2. Candidate tree
mkdir -p "$TARGET/candidate-tree"
git archive "$CAND" | tar -x -C "$TARGET/candidate-tree"

# 3. Round-1 closeout docs (GLM Integrator baseline inputs)
mkdir -p "$TARGET/inputs/round1"
(cd "$(git rev-parse --show-toplevel)" && git archive "$GLM" -- docs/analysis/2026-12-01-round1-closeout) | tar -x -C "$TARGET/inputs/round1" --strip-components=3

# 4. Pre-cutoff observation snapshots (verbatim comment bodies listed in the manifest)
mkdir -p "$TARGET/inputs/observations"
cp "$PACK_DIR"input-pack/observations/* "$TARGET/inputs/observations/"

# 5. Prompt + output schema
cp "$PACK_DIR"planner-benchmark-prompt.md "$TARGET/"
cp "$PACK_DIR"planner-output.schema.json "$TARGET/"

# 6. Make everything read-only for the participant
find "$TARGET" -type f -exec chmod a-w {} +
echo "input pack ready: $TARGET"
