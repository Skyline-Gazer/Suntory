#!/usr/bin/env bash
# Build the C2 successor (0.0.0-poc.4) from the C1 successor plus the declared overlay only.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/../.." && pwd)"
ART="$ROOT/artifacts"
mkdir -p "$ART"

if [ "${ALLOW_DIRTY:-0}" != "1" ] && [ -n "$(git -C "$REPO" status --porcelain -- poc/shared-poc/c2 poc/shared-poc/theme)" ]; then
  echo "ERROR: C2 overlay or C1 successor source is dirty; commit before packing" >&2
  exit 2
fi

WORK="$(mktemp -d "${TMPDIR:-/tmp}/spoc-c4-build.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT
cp -R "$ROOT/theme" "$WORK/theme"
cp -R "$ROOT/c2/overrides/." "$WORK/theme/"

cd "$WORK/theme"
VERSION="$(node -p "require('./package.json').version")"
TGZ_NAME="suntory-theme-${VERSION}.tgz"
rm -f "$ART/$TGZ_NAME" "$ART/pack-c4.json"
npm pack --json --pack-destination "$ART" > "$ART/pack-c4.json"
TGZ="$ART/$TGZ_NAME"
[ -f "$TGZ" ] || { echo "ERROR: npm pack did not produce $TGZ" >&2; exit 1; }

TGZ_SHA="$(sha256sum "$TGZ" | cut -d' ' -f1)"
TGZ_BYTES="$(stat -c '%s' "$TGZ")"
SOURCE_SHA="$(git -C "$REPO" rev-parse HEAD)"
TREE_SHA="$(git -C "$REPO" rev-parse "HEAD:poc/shared-poc/c2" 2>/dev/null || echo "UNCOMMITTED")"
OVERLAY_TREE="$(git -C "$REPO" rev-parse "HEAD:poc/shared-poc/c2/overrides" 2>/dev/null || echo "UNCOMMITTED")"
MANIFEST_SHA="$(sha256sum package.json | cut -d' ' -f1)"

node - "$ART/provenance-c4.json" "$SOURCE_SHA" "$TREE_SHA" "$TGZ" "$TGZ_SHA" "$TGZ_BYTES" "$MANIFEST_SHA" "$VERSION" "$ART/pack-c4.json" "$OVERLAY_TREE" <<'NODE'
const fs = require("node:fs");
const { execSync } = require("node:child_process");
const [out, sourceSha, treeSha, tgz, tgzSha, tgzBytes, manifestSha, version, packJson, overlayTree] = process.argv.slice(2);
const pack = JSON.parse(fs.readFileSync(packJson, "utf8"))[0];
const provenance = {
  candidate: "C2 successor",
  package: { name: pack.name, version },
  derived_from: "C1 successor 0.0.0-poc.3 + c2/overrides overlay",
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
    "version 0.0.0-poc.4",
  ],
  overlay_files: ["package.json", "index.d.ts", "src/config.js", "src/config.d.ts", "src/respond.js"],
  packed_files: pack.files.map((file) => file.path).sort(),
  packed_entry_count: pack.entryCount,
  provenance_class: "DISPOSABLE_SHARED_POC_CANDIDATE_NOT_A_PRODUCT_RELEASE",
};
fs.writeFileSync(out, `${JSON.stringify(provenance, null, 2)}\n`);
NODE

echo "C2 successor tarball: $TGZ"
echo "sha256: $TGZ_SHA"
echo "source_sha: $SOURCE_SHA"
