#!/usr/bin/env bash
# Build the C1 immutable tarball from the committed C0 theme source.
# Fails if the theme source is dirty, so the recorded source SHA is the packed bytes.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/../.." && pwd)"
ART="$ROOT/artifacts"
mkdir -p "$ART"

cd "$ROOT/theme"
if [ -n "$(git -C "$REPO" status --porcelain -- poc/shared-poc/theme)" ]; then
  echo "ERROR: theme source is dirty; commit C0 before packing C1" >&2
  git -C "$REPO" status --porcelain -- poc/shared-poc/theme >&2
  exit 2
fi

SOURCE_SHA="$(git -C "$REPO" rev-parse HEAD)"
TREE_SHA="$(git -C "$REPO" rev-parse "HEAD:poc/shared-poc/theme")"
VERSION="$(node -p "require('./package.json').version")"
TGZ_NAME="suntory-theme-${VERSION}.tgz"
rm -f "$ART/$TGZ_NAME" "$ART/pack-c1.json"

npm pack --json --pack-destination "$ART" > "$ART/pack-c1.json"
TGZ="$ART/$TGZ_NAME"
[ -f "$TGZ" ] || { echo "ERROR: npm pack did not produce $TGZ" >&2; exit 1; }

TGZ_SHA="$(sha256sum "$TGZ" | cut -d' ' -f1)"
TGZ_BYTES="$(stat -c '%s' "$TGZ")"
MANIFEST_SHA="$(sha256sum package.json | cut -d' ' -f1)"

node - "$ART/provenance-c1.json" "$SOURCE_SHA" "$TREE_SHA" "$TGZ" "$TGZ_SHA" "$TGZ_BYTES" "$MANIFEST_SHA" "$VERSION" "$ART/pack-c1.json" <<'NODE'
const fs = require("node:fs");
const { execSync } = require("node:child_process");
const [out, sourceSha, treeSha, tgz, tgzSha, tgzBytes, manifestSha, version, packJson] = process.argv.slice(2);
const pack = JSON.parse(fs.readFileSync(packJson, "utf8"))[0];
const provenance = {
  candidate: "C1",
  package: { name: pack.name, version },
  source_sha: sourceSha,
  source_tree_sha: treeSha,
  built_at_utc: new Date().toISOString(),
  toolchain: {
    node: process.version,
    npm: execSync("npm --version").toString().trim(),
    pnpm: (() => {
      try {
        return execSync("pnpm --version").toString().trim();
      } catch {
        return null;
      }
    })(),
    astro_peer: "^7.4.13",
  },
  tarball: { file: tgz, sha256: tgzSha, bytes: Number(tgzBytes) },
  package_manifest_sha256: manifestSha,
  runtime_dependencies: {},
  lockfile: "none in the theme package (zero runtime dependencies); consumer lockfile is captured per verification run",
  build_commands: ["npm pack --json --pack-destination artifacts"],
  packed_files: pack.files.map((file) => file.path).sort(),
  packed_entry_count: pack.entryCount,
  provenance_class: "DISPOSABLE_SHARED_POC_CANDIDATE_NOT_A_PRODUCT_RELEASE",
};
fs.writeFileSync(out, `${JSON.stringify(provenance, null, 2)}\n`);
NODE

echo "C1 tarball: $TGZ"
echo "sha256: $TGZ_SHA"
echo "source_sha: $SOURCE_SHA"
echo "source_tree_sha: $TREE_SHA"
