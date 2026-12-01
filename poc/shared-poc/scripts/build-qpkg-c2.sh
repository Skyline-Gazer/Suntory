#!/usr/bin/env bash
# Build the Q-PKG C2 successor (0.0.0-poc.6) from Q-PKG C1 plus the declared overlay only.
# Proves the packed file inventory is identical and only declared files differ.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/../.." && pwd)"
ART="$ROOT/artifacts"
mkdir -p "$ART"
DECLARED_OVERLAY="package.json src/config.d.ts src/config.js src/respond.js"

if [ "${ALLOW_DIRTY:-0}" != "1" ] && [ -n "$(git -C "$REPO" status --porcelain -- poc/shared-poc/c2 poc/shared-poc/theme)" ]; then
  echo "ERROR: C2 overlay or Q-PKG C1 source is dirty; commit before packing" >&2
  exit 2
fi

ACTUAL_OVERLAY="$(cd "$ROOT/c2/overrides" && find . -type f | sed 's|^\./||' | sort | tr '\n' ' ' | sed 's/ $//')"
if [ "$ACTUAL_OVERLAY" != "$DECLARED_OVERLAY" ]; then
  echo "ERROR: overlay inventory mismatch" >&2
  echo "declared: $DECLARED_OVERLAY" >&2
  echo "actual:   $ACTUAL_OVERLAY" >&2
  exit 2
fi

WORK="$(mktemp -d "${TMPDIR:-/tmp}/spoc-qpkg-c2-build.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT
cp -R "$ROOT/theme" "$WORK/theme"
cp -R "$ROOT/c2/overrides/." "$WORK/theme/"

cd "$WORK/theme"
VERSION="$(node -p "require('./package.json').version")"
TGZ_NAME="suntory-theme-${VERSION}.tgz"
rm -f "$ART/$TGZ_NAME" "$ART/pack-qpkg-c2.json"
npm pack --json --pack-destination "$ART" > "$ART/pack-qpkg-c2.json"
TGZ="$ART/$TGZ_NAME"
[ -f "$TGZ" ] || { echo "ERROR: npm pack did not produce $TGZ" >&2; exit 1; }

TGZ_SHA="$(sha256sum "$TGZ" | cut -d' ' -f1)"
TGZ_BYTES="$(stat -c '%s' "$TGZ")"
SOURCE_SHA="$(git -C "$REPO" rev-parse HEAD)"
TREE_SHA="$(git -C "$REPO" rev-parse "HEAD:poc/shared-poc/c2" 2>/dev/null || echo "UNCOMMITTED")"
OVERLAY_TREE="$(git -C "$REPO" rev-parse "HEAD:poc/shared-poc/c2/overrides" 2>/dev/null || echo "UNCOMMITTED")"
MANIFEST_SHA="$(sha256sum package.json | cut -d' ' -f1)"

# --- exact packed derivation -------------------------------------------------
C1_TGZ="$ART/suntory-theme-0.0.0-poc.5.tgz"
[ -f "$C1_TGZ" ] || { echo "ERROR: missing Q-PKG C1 tarball $C1_TGZ" >&2; exit 1; }
mkdir -p "$WORK/c1" "$WORK/c2"
tar -xzf "$C1_TGZ" -C "$WORK/c1"
tar -xzf "$TGZ" -C "$WORK/c2"
( cd "$WORK/c1/package" && find . -type f | sort ) > "$WORK/c1.list"
( cd "$WORK/c2/package" && find . -type f | sort ) > "$WORK/c2.list"
if ! diff -q "$WORK/c1.list" "$WORK/c2.list" >/dev/null; then
  echo "ERROR: packed file inventory differs between Q-PKG C1 and C2" >&2
  diff -u "$WORK/c1.list" "$WORK/c2.list" >&2
  exit 1
fi
: > "$ART/overlay-diff-qpkg-c2.tsv"
printf 'path\tc1_sha256\tc2_sha256\tstatus\n' >> "$ART/overlay-diff-qpkg-c2.tsv"
CHANGED=""
while IFS= read -r rel; do
  rel="${rel#./}"
  h1="$(sha256sum "$WORK/c1/package/$rel" | cut -d' ' -f1)"
  h2="$(sha256sum "$WORK/c2/package/$rel" | cut -d' ' -f1)"
  if [ "$h1" = "$h2" ]; then
    printf '%s\t%s\t%s\tUNCHANGED\n' "$rel" "$h1" "$h2" >> "$ART/overlay-diff-qpkg-c2.tsv"
  else
    printf '%s\t%s\t%s\tCHANGED\n' "$rel" "$h1" "$h2" >> "$ART/overlay-diff-qpkg-c2.tsv"
    CHANGED="$CHANGED $rel"
  fi
done < "$WORK/c2.list"
CHANGED="$(printf '%s\n' $CHANGED | sort | tr '\n' ' ' | sed 's/ $//')"
if [ "$CHANGED" != "$DECLARED_OVERLAY" ]; then
  echo "ERROR: packed changes do not match the declared overlay" >&2
  echo "declared: $DECLARED_OVERLAY" >&2
  echo "changed:  $CHANGED" >&2
  exit 1
fi

node - "$ART/provenance-qpkg-c2.json" "$SOURCE_SHA" "$TREE_SHA" "$TGZ" "$TGZ_SHA" "$TGZ_BYTES" "$MANIFEST_SHA" "$VERSION" "$ART/pack-qpkg-c2.json" "$OVERLAY_TREE" "$DECLARED_OVERLAY" <<'NODE'
const fs = require("node:fs");
const { execSync } = require("node:child_process");
const [out, sourceSha, treeSha, tgz, tgzSha, tgzBytes, manifestSha, version, packJson, overlayTree, declared] = process.argv.slice(2);
const pack = JSON.parse(fs.readFileSync(packJson, "utf8"))[0];
const provenance = {
  candidate: "Q-PKG C2 successor",
  package: { name: pack.name, version },
  derived_from: "Q-PKG C1 successor 0.0.0-poc.5 + c2/overrides overlay",
  source_sha: sourceSha,
  source_tree_sha: treeSha,
  overlay_tree_sha: overlayTree,
  built_at_utc: new Date().toISOString(),
  toolchain: {
    node: process.version,
    npm: execSync("npm --version").toString().trim(),
    astro_peer: "^7.4.13",
  },
  tarball: { file: tgz, sha256: tgzSha, bytes: Number(tgzBytes) },
  package_manifest_sha256: manifestSha,
  deliberate_differences: [
    "feeds.maxItems added; feeds.limit remains a deprecated alias with a warning",
    "public projection exposes feeds.maxItems",
    "version 0.0.0-poc.6",
  ],
  overlay_files: declared.split(" "),
  packed_files: pack.files.map((file) => file.path).sort(),
  packed_entry_count: pack.entryCount,
  provenance_class: "DISPOSABLE_SHARED_POC_CANDIDATE_NOT_A_PRODUCT_RELEASE",
};
fs.writeFileSync(out, `${JSON.stringify(provenance, null, 2)}\n`);
NODE

echo "Q-PKG C2 successor tarball: $TGZ"
echo "sha256: $TGZ_SHA"
echo "source_sha: $SOURCE_SHA"
