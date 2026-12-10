#!/usr/bin/env bash
# Create archive/attempt/<slug>/tip-2026-12-10 annotated tags; idempotent if tag exists at same SHA.
set -euo pipefail
REPO_ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$REPO_ROOT"
REMOTE="${ARCHIVE_REMOTE:-canonical}"
MSG="Round-2 attempt branch tip pinned for branch-cleanup reachability (2026-12-10)"

EXCLUDE_REFS=(
  "canonical/attempt/stage2-ci/"
  "canonical/attempt/b2-w7-final-accept/e2-poc10-closure"
  "canonical/attempt/b2-w6b-qpkg-qual/"
  "canonical/attempt/b2-w6b-router-integrate/"
  "canonical/attempt/b2-w6b-regression/"
)

should_skip() {
  local ref="$1"
  for ex in "${EXCLUDE_REFS[@]}"; do
    [[ "$ref" == *"$ex"* ]] && return 0
  done
  return 1
}

created=0
while read -r ref sha; do
  should_skip "$ref" && continue
  slug="${ref#canonical/attempt/}"
  slug="${slug%%/*}"
  tag="archive/attempt/${slug}/tip-2026-12-10"
  if git rev-parse -q "$tag^{commit}" >/dev/null 2>&1; then
  existing=$(git rev-parse "$tag^{commit}")
    if [[ "$existing" == "$sha" ]]; then
      echo "skip $tag (unchanged)"
      continue
    fi
    echo "ERROR: $tag exists at $existing, want $sha" >&2
    exit 1
  fi
  git tag -a "$tag" "$sha" -m "$MSG ($ref)"
  echo "tagged $tag -> $sha"
  created=$((created + 1))
done < <(git for-each-ref --format='%(refname:short) %(objectname)' "refs/remotes/${REMOTE}/attempt/")

# W0 slugs without canonical/attempt/* branch refs (archive tag peels)
declare -A W0_EXTRA=(
  [b2-w0-errata]=cf174c97ae0db7abcedd78614b83e21db93fe8da
  [b2-w0-perf-base]=bf08b2857821c90364317fb94ba9b63f758c45ee
  [b2-w0-gm-poc]=e6188087af5bf95f294a6ccd221dc3773e4d024a
)
for slug in "${!W0_EXTRA[@]}"; do
  sha="${W0_EXTRA[$slug]}"
  tag="archive/attempt/${slug}/tip-2026-12-10"
  if git rev-parse -q "$tag^{commit}" >/dev/null 2>&1; then
    existing=$(git rev-parse "$tag^{commit}")
    [[ "$existing" == "$sha" ]] && { echo "skip $tag (unchanged)"; continue; }
    echo "ERROR: $tag exists at $existing, want $sha" >&2
    exit 1
  fi
  git tag -a "$tag" "$sha" -m "$MSG (archive peel $slug)"
  echo "tagged $tag -> $sha"
  created=$((created + 1))
done

echo "created_or_verified_new=$created"
git push "$REMOTE" $(git for-each-ref --format='%(refname)' "refs/tags/archive/attempt/" | grep 'tip-2026-12-10$' || true)