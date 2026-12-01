#!/usr/bin/env bash
# Build the C1 successor (0.0.0-poc.3) from the committed theme source.
# Never touches the historical 0.0.0-poc.1/0.0.0-poc.2 tarballs.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/../.." && pwd)"
ART="$ROOT/artifacts"
mkdir -p "$ART"

cd "$ROOT/theme"
if [ "${ALLOW_DIRTY:-0}" != "1" ] && [ -n "$(git -C "$REPO" status --porcelain -- poc/shared-poc/theme)" ]; then
  echo "ERROR: theme source is dirty; commit before packing the C1 successor" >&2
  git -C "$REPO" status --porcelain -- poc/shared-poc/theme >&2
  exit 2
fi

SOURCE_SHA="$(git -C "$REPO" rev-parse HEAD)"
TREE_SHA="$(git -C "$REPO" rev-parse "HEAD:poc/shared-poc/theme" 2>/dev/null || echo "UNCOMMITTED")"
VERSION="$(node -p "require('./package.json').version")"
TGZ_NAME="suntory-theme-${VERSION}.tgz"
rm -f "$ART/$TGZ_NAME" "$ART/pack-c3.json"
npm pack --json --pack-destination "$ART" > "$ART/pack-c3.json"
TGZ="$ART/$TGZ_NAME"
[ -f "$TGZ" ] || { echo "ERROR: npm pack did not produce $TGZ" >&2; exit 1; }

TGZ_SHA="$(sha256sum "$TGZ" | cut -d' ' -f1)"
TGZ_BYTES="$(stat -c '%s' "$TGZ")"
MANIFEST_SHA="$(sha256sum package.json | cut -d' ' -f1)"

node - "$ART/provenance-c3.json" "$SOURCE_SHA" "$TREE_SHA" "$TGZ" "$TGZ_SHA" "$TGZ_BYTES" "$MANIFEST_SHA" "$VERSION" "$ART/pack-c3.json" <<'NODE'
const fs = require("node:fs");
const { execSync } = require("node:child_process");
const [out, sourceSha, treeSha, tgz, tgzSha, tgzBytes, manifestSha, version, packJson] = process.argv.slice(2);
const pack = JSON.parse(fs.readFileSync(packJson, "utf8"))[0];
const provenance = {
  candidate: "C1 successor",
  package: { name: pack.name, version },
  source_sha: sourceSha,
  source_tree_sha: treeSha,
  built_at_utc: new Date().toISOString(),
  toolchain: {
    node: process.version,
    npm: execSync("npm --version").toString().trim(),
    astro_peer: "^7.4.13",
  },
  tarball: { file: tgz, sha256: tgzSha, bytes: Number(tgzBytes) },
  package_manifest_sha256: manifestSha,
  runtime_dependencies: { yaml: "2.9.1" },
  lockfile: "theme package has no lockfile; the consumer lockfile is captured per verification run",
  build_commands: ["npm pack --json --pack-destination artifacts"],
  packed_files: pack.files.map((file) => file.path).sort(),
  packed_entry_count: pack.entryCount,
  provenance_class: "DISPOSABLE_SHARED_POC_CANDIDATE_NOT_A_PRODUCT_RELEASE",
};
fs.writeFileSync(out, `${JSON.stringify(provenance, null, 2)}\n`);
NODE

echo "C1 successor tarball: $TGZ"
echo "sha256: $TGZ_SHA"
echo "source_sha: $SOURCE_SHA"
echo "source_tree_sha: $TREE_SHA"
