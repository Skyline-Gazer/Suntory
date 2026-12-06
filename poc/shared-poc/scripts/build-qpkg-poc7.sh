#!/usr/bin/env bash
# Build the W2 integrated candidate (0.0.0-poc.7) from committed theme source.
# Enforces G-P11-40 (files whitelist + README.md + zero lifecycle scripts) and
# SEC-R11-12 (no publishConfig, private: true). Never touches poc.1..6 tarballs.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/../.." && pwd)"
ART="$ROOT/artifacts"
mkdir -p "$ART"

cd "$ROOT/theme"
if [ "${ALLOW_DIRTY:-0}" != "1" ] && [ -n "$(git -C "$REPO" status --porcelain -- poc/shared-poc/theme)" ]; then
  echo "ERROR: theme source is dirty; commit before packing poc.7" >&2
  git -C "$REPO" status --porcelain -- poc/shared-poc/theme >&2
  exit 2
fi

# G-P11-40 & SEC-R11-12 pre-pack contract checks
node - "$ROOT/theme/package.json" "$ROOT/theme/README.md" <<'NODE'
const fs = require("node:fs");
const [pkgPath, readmePath] = process.argv.slice(2);
const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
if (pkg.version !== "0.0.0-poc.7") {
  console.error(`ERROR: expected version 0.0.0-poc.7, got ${pkg.version}`);
  process.exit(2);
}
if (pkg.private !== true) {
  console.error("ERROR: SEC-R11-12 requires private: true");
  process.exit(2);
}
if ("publishConfig" in pkg) {
  console.error("ERROR: SEC-R11-12 forbids publishConfig in disposable candidate");
  process.exit(2);
}
const forbidden = ["preinstall", "install", "postinstall", "prepare", "prepack", "postpack"];
const foundLifecycle = Object.keys(pkg.scripts ?? {}).filter((k) => forbidden.includes(k));
if (foundLifecycle.length > 0) {
  console.error(`ERROR: G-P11-40 forbids lifecycle scripts: ${foundLifecycle.join(", ")}`);
  process.exit(2);
}
if (!Array.isArray(pkg.files) || !pkg.files.includes("README.md")) {
  console.error("ERROR: G-P11-40 requires README.md in package.json files whitelist");
  process.exit(2);
}
if (!fs.existsSync(readmePath) || fs.statSync(readmePath).size === 0) {
  console.error("ERROR: G-P11-40 requires non-empty theme/README.md");
  process.exit(2);
}
NODE

SOURCE_SHA="$(git -C "$REPO" rev-parse HEAD)"
TREE_SHA="$(git -C "$REPO" rev-parse "HEAD:poc/shared-poc/theme" 2>/dev/null || echo "UNCOMMITTED")"
VERSION="$(node -p "require('./package.json').version")"
TGZ_NAME="suntory-theme-${VERSION}.tgz"
rm -f "$ART/$TGZ_NAME" "$ART/pack-poc7.json"
npm pack --json --pack-destination "$ART" > "$ART/pack-poc7.json"
TGZ="$ART/$TGZ_NAME"
[ -f "$TGZ" ] || { echo "ERROR: npm pack did not produce $TGZ" >&2; exit 1; }

# G-P11-40 post-pack whitelist verification
node - "$ROOT/theme/package.json" "$ART/pack-poc7.json" <<'NODE'
const fs = require("node:fs");
const [pkgPath, packJsonPath] = process.argv.slice(2);
const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf8"));
const pack = JSON.parse(fs.readFileSync(packJsonPath, "utf8"))[0];
const packed = pack.files.map((f) => f.path).sort();
if (!packed.includes("README.md")) {
  console.error("ERROR: README.md missing from packed tarball");
  process.exit(2);
}
const allowedTop = new Set(["package.json", ...pkg.files]);
for (const rel of packed) {
  const top = rel.split("/")[0];
  if (!allowedTop.has(top)) {
    console.error(`ERROR: G-P11-40 packed file outside files whitelist: ${rel}`);
    process.exit(2);
  }
}
NODE

TGZ_SHA="$(sha256sum "$TGZ" | cut -d' ' -f1)"
TGZ_BYTES="$(stat -c '%s' "$TGZ")"
MANIFEST_SHA="$(sha256sum package.json | cut -d' ' -f1)"

node - "$ART/provenance-poc7.json" "$SOURCE_SHA" "$TREE_SHA" "$TGZ_NAME" "$TGZ_SHA" "$TGZ_BYTES" "$MANIFEST_SHA" "$VERSION" "$ART/pack-poc7.json" <<'NODE'
const fs = require("node:fs");
const { execSync } = require("node:child_process");
const [out, sourceSha, treeSha, tgzName, tgzSha, tgzBytes, manifestSha, version, packJson] = process.argv.slice(2);
const pack = JSON.parse(fs.readFileSync(packJson, "utf8"))[0];
const provenance = {
  candidate: "W2 integrated candidate poc.7",
  package: { name: pack.name, version },
  source_sha: sourceSha,
  source_tree_sha: treeSha,
  built_at_utc: new Date().toISOString(),
  toolchain: {
    node: process.version,
    npm: execSync("npm --version").toString().trim(),
    astro_peer: "^7.4.13",
  },
  tarball: { file: tgzName, sha256: tgzSha, bytes: Number(tgzBytes) },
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

echo "W2 candidate poc.7 tarball: $TGZ"
echo "sha256: $TGZ_SHA"
echo "bytes: $TGZ_BYTES"
echo "source_sha: $SOURCE_SHA"
echo "source_tree_sha: $TREE_SHA"
