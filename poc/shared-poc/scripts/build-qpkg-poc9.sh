#!/usr/bin/env bash
# Build the W6B CSS-only @view-transition candidate (0.0.0-poc.9, ICR-OD-10=D)
# from committed theme source + declared poc/shared-poc/router-integration-poc9/overrides.
# Never modifies frozen poc/shared-poc/theme/** or poc.1..8 tarballs.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/../.." && pwd)"
ART="$ROOT/artifacts"
OVR="$ROOT/router-integration-poc9/overrides"
mkdir -p "$ART"
DECLARED_POC9_OVERLAY="package.json src/views/Base.astro"

if [ "${ALLOW_DIRTY:-0}" != "1" ] && [ -n "$(git -C "$REPO" status --porcelain -- poc/shared-poc/theme poc/shared-poc/router-integration-poc9)" ]; then
  echo "ERROR: theme or router-integration-poc9 source is dirty; commit before packing poc.9" >&2
  git -C "$REPO" status --porcelain -- poc/shared-poc/theme poc/shared-poc/router-integration-poc9 >&2
  exit 2
fi

ACTUAL_OVERLAY="$(cd "$OVR" && find . -type f | sed 's|^\./||' | sort | tr '\n' ' ' | sed 's/ $//')"
if [ "$ACTUAL_OVERLAY" != "$DECLARED_POC9_OVERLAY" ]; then
  echo "ERROR: poc.9 overlay inventory mismatch" >&2
  echo "declared: $DECLARED_POC9_OVERLAY" >&2
  echo "actual:   $ACTUAL_OVERLAY" >&2
  exit 2
fi

WORK="$(mktemp -d "${TMPDIR:-/tmp}/spoc-qpkg-poc9-build.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT
cp -R "$ROOT/theme" "$WORK/theme"
cp -R "$OVR/." "$WORK/theme/"

cd "$WORK/theme"
node - "$WORK/theme/package.json" "$WORK/theme/README.md" <<'NODE'
const fs = require("node:fs");
const [pkgPath, readmePath] = process.argv.slice(2);
const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
if (pkg.version !== "0.0.0-poc.9") {
  console.error(`ERROR: expected version 0.0.0-poc.9, got ${pkg.version}`);
  process.exit(2);
}
if (pkg.private !== true) {
  console.error("ERROR: SEC-R11-12 requires private: true");
  process.exit(2);
}
if ("publishConfig" in pkg) {
  console.error("ERROR: SEC-R11-12 forbids publishConfig");
  process.exit(2);
}
const forbidden = ["preinstall", "install", "postinstall", "prepare", "prepack", "postpack"];
const found = Object.keys(pkg.scripts ?? {}).filter((k) => forbidden.includes(k));
if (found.length > 0) {
  console.error(`ERROR: G-P11-40 forbids lifecycle scripts: ${found.join(", ")}`);
  process.exit(2);
}
if (JSON.stringify(Object.keys(pkg.dependencies ?? {})) !== JSON.stringify(["yaml"])) {
  console.error("ERROR: ICR-OD-10=D forbids adding router runtime dependencies");
  process.exit(2);
}
if (!fs.existsSync(readmePath) || fs.statSync(readmePath).size === 0) {
  console.error("ERROR: G-P11-40 requires non-empty README.md");
  process.exit(2);
}
NODE

TGZ_NAME="suntory-theme-0.0.0-poc.9.tgz"
rm -f "$ART/$TGZ_NAME"
PACK_JSON="$WORK/pack-poc9.json"
npm pack --json --pack-destination "$ART" > "$PACK_JSON"
TGZ="$ART/$TGZ_NAME"
[ -f "$TGZ" ] || { echo "ERROR: npm pack did not produce $TGZ" >&2; exit 1; }

TGZ_SHA="$(sha256sum "$TGZ" | cut -d' ' -f1)"
TGZ_BYTES="$(stat -c '%s' "$TGZ")"
SOURCE_SHA="$(git -C "$REPO" rev-parse HEAD)"
TREE_SHA="$(git -C "$REPO" rev-parse "HEAD:poc/shared-poc/theme" 2>/dev/null || echo "UNCOMMITTED")"
OVERLAY_TREE="$(git -C "$REPO" rev-parse "HEAD:poc/shared-poc/router-integration-poc9" 2>/dev/null || echo "UNCOMMITTED")"
MANIFEST_SHA="$(sha256sum package.json | cut -d' ' -f1)"

node - "$ART/provenance-poc9.json" "$SOURCE_SHA" "$TREE_SHA" "$OVERLAY_TREE" "$TGZ_NAME" "$TGZ_SHA" "$TGZ_BYTES" "$MANIFEST_SHA" "$PACK_JSON" "$DECLARED_POC9_OVERLAY" <<'NODE'
const fs = require("node:fs");
const { execSync } = require("node:child_process");
const [out, sourceSha, treeSha, overlayTree, tgzName, tgzSha, tgzBytes, manifestSha, packJson, declared] = process.argv.slice(2);
const pack = JSON.parse(fs.readFileSync(packJson, "utf8"))[0];
const provenance = {
  candidate: "W6B CSS-only @view-transition candidate poc.9 (ICR-OD-10=D)",
  package: { name: pack.name, version: "0.0.0-poc.9" },
  derived_from: "poc.7 theme + router-integration-poc9/overrides (CSS-only Base.astro)",
  source_sha: sourceSha,
  source_tree_sha: treeSha,
  router_overlay_tree_sha: overlayTree,
  built_at_utc: new Date().toISOString(),
  toolchain: {
    node: process.version,
    npm: execSync("npm --version").toString().trim(),
    astro_peer: "^7.4.13",
  },
  tarball: { file: tgzName, sha256: tgzSha, bytes: Number(tgzBytes), integrity: pack.integrity },
  package_manifest_sha256: manifestSha,
  runtime_dependencies: { yaml: "2.9.1" },
  overlay_files: declared.split(" "),
  packed_files: pack.files.map((file) => file.path).sort(),
  packed_entry_count: pack.entryCount,
  provenance_class: "DISPOSABLE_SHARED_POC_CANDIDATE_NOT_A_PRODUCT_RELEASE",
};
fs.writeFileSync(out, `${JSON.stringify(provenance, null, 2)}\n`);
NODE

echo "W6B candidate poc.9 tarball: $TGZ"
echo "sha256: $TGZ_SHA"
echo "bytes: $TGZ_BYTES"
echo "source_sha: $SOURCE_SHA"
