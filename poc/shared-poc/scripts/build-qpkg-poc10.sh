#!/usr/bin/env bash
# Build the W6B upgrade-test candidate (0.0.0-poc.10) from poc.9 plus the declared
# 4-file C2 upgrade overlay only. Preserves poc.1..8 byte-identically and updates SHA256SUMS.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/../.." && pwd)"
ART="$ROOT/artifacts"
OVR9="$ROOT/router-integration-poc9/overrides"
OVR10_PKG="$ROOT/router-integration-poc9/overrides-poc10/package.json"
mkdir -p "$ART"
DECLARED_C2_OVERLAY="package.json src/config.d.ts src/config.js src/respond.js"

if [ "${ALLOW_DIRTY:-0}" != "1" ] && [ -n "$(git -C "$REPO" status --porcelain -- poc/shared-poc/c2 poc/shared-poc/theme poc/shared-poc/router-integration-poc9)" ]; then
  echo "ERROR: theme, c2, or router-integration-poc9 source is dirty; commit before packing poc.10" >&2
  exit 2
fi

ACTUAL_C2="$(cd "$ROOT/c2/overrides" && find . -type f | sed 's|^\./||' | sort | tr '\n' ' ' | sed 's/ $//')"
if [ "$ACTUAL_C2" != "$DECLARED_C2_OVERLAY" ]; then
  echo "ERROR: C2 overlay inventory mismatch" >&2
  echo "declared: $DECLARED_C2_OVERLAY" >&2
  echo "actual:   $ACTUAL_C2" >&2
  exit 2
fi

WORK="$(mktemp -d "${TMPDIR:-/tmp}/spoc-qpkg-poc10-build.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT
cp -R "$ROOT/theme" "$WORK/theme"
cp -R "$OVR9/." "$WORK/theme/"
cp -R "$ROOT/c2/overrides/." "$WORK/theme/"
cp "$OVR10_PKG" "$WORK/theme/package.json"

cd "$WORK/theme"
node - "$WORK/theme/package.json" <<'NODE'
const fs = require("node:fs");
const pkg = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
if (pkg.version !== "0.0.0-poc.10") {
  console.error(`ERROR: expected version 0.0.0-poc.10, got ${pkg.version}`);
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
NODE

TGZ_NAME="suntory-theme-0.0.0-poc.10.tgz"
rm -f "$ART/$TGZ_NAME"
PACK_JSON="$WORK/pack-poc10.json"
npm pack --json --pack-destination "$ART" > "$PACK_JSON"
TGZ="$ART/$TGZ_NAME"
[ -f "$TGZ" ] || { echo "ERROR: npm pack did not produce $TGZ" >&2; exit 1; }

TGZ_SHA="$(sha256sum "$TGZ" | cut -d' ' -f1)"
TGZ_BYTES="$(stat -c '%s' "$TGZ")"
SOURCE_SHA="$(git -C "$REPO" rev-parse HEAD)"
TREE_SHA="$(git -C "$REPO" rev-parse "HEAD:poc/shared-poc/c2" 2>/dev/null || echo "UNCOMMITTED")"
OVERLAY_TREE="$(git -C "$REPO" rev-parse "HEAD:poc/shared-poc/c2/overrides" 2>/dev/null || echo "UNCOMMITTED")"
MANIFEST_SHA="$(sha256sum package.json | cut -d' ' -f1)"

# --- exact packed derivation against poc.9 -----------------------------------
POC9_TGZ="$ART/suntory-theme-0.0.0-poc.9.tgz"
[ -f "$POC9_TGZ" ] || { echo "ERROR: missing poc.9 tarball $POC9_TGZ" >&2; exit 1; }
mkdir -p "$WORK/poc9" "$WORK/poc10"
tar -xzf "$POC9_TGZ" -C "$WORK/poc9"
tar -xzf "$TGZ" -C "$WORK/poc10"
( cd "$WORK/poc9/package" && find . -type f | sort ) > "$WORK/poc9.list"
( cd "$WORK/poc10/package" && find . -type f | sort ) > "$WORK/poc10.list"
if ! diff -q "$WORK/poc9.list" "$WORK/poc10.list" >/dev/null; then
  echo "ERROR: packed file inventory differs between poc.9 and poc.10" >&2
  diff -u "$WORK/poc9.list" "$WORK/poc10.list" >&2
  exit 1
fi

: > "$ART/overlay-diff-poc10.tsv"
printf 'path\tpoc9_sha256\tpoc10_sha256\tstatus\n' >> "$ART/overlay-diff-poc10.tsv"
CHANGED=""
while IFS= read -r rel; do
  rel="${rel#./}"
  h1="$(sha256sum "$WORK/poc9/package/$rel" | cut -d' ' -f1)"
  h2="$(sha256sum "$WORK/poc10/package/$rel" | cut -d' ' -f1)"
  if [ "$h1" = "$h2" ]; then
    printf '%s\t%s\t%s\tUNCHANGED\n' "$rel" "$h1" "$h2" >> "$ART/overlay-diff-poc10.tsv"
  else
    printf '%s\t%s\t%s\tCHANGED\n' "$rel" "$h1" "$h2" >> "$ART/overlay-diff-poc10.tsv"
    CHANGED="$CHANGED $rel"
  fi
done < "$WORK/poc10.list"
CHANGED="$(printf '%s\n' $CHANGED | sort | tr '\n' ' ' | sed 's/ $//')"
if [ "$CHANGED" != "$DECLARED_C2_OVERLAY" ]; then
  echo "ERROR: packed changes do not match the declared C2 overlay" >&2
  echo "declared: $DECLARED_C2_OVERLAY" >&2
  echo "changed:  $CHANGED" >&2
  exit 1
fi

node - "$ART/provenance-poc10.json" "$SOURCE_SHA" "$TREE_SHA" "$OVERLAY_TREE" "$TGZ_NAME" "$TGZ_SHA" "$TGZ_BYTES" "$MANIFEST_SHA" "$PACK_JSON" "$DECLARED_C2_OVERLAY" <<'NODE'
const fs = require("node:fs");
const { execSync } = require("node:child_process");
const [out, sourceSha, treeSha, overlayTree, tgzName, tgzSha, tgzBytes, manifestSha, packJson, declared] = process.argv.slice(2);
const pack = JSON.parse(fs.readFileSync(packJson, "utf8"))[0];
const provenance = {
  candidate: "W6B upgrade-test candidate poc.10",
  package: { name: pack.name, version: "0.0.0-poc.10" },
  derived_from: "W6B candidate 0.0.0-poc.9 + c2/overrides overlay",
  source_sha: sourceSha,
  source_tree_sha: treeSha,
  overlay_tree_sha: overlayTree,
  built_at_utc: new Date().toISOString(),
  toolchain: {
    node: process.version,
    npm: execSync("npm --version").toString().trim(),
    astro_peer: "^7.4.13",
  },
  tarball: { file: tgzName, sha256: tgzSha, bytes: Number(tgzBytes), integrity: pack.integrity },
  package_manifest_sha256: manifestSha,
  deliberate_differences: [
    "feeds.maxItems added; feeds.limit remains a deprecated alias with a warning",
    "public projection exposes feeds.maxItems",
    "version 0.0.0-poc.10",
  ],
  overlay_files: declared.split(" "),
  packed_files: pack.files.map((file) => file.path).sort(),
  packed_entry_count: pack.entryCount,
  provenance_class: "DISPOSABLE_SHARED_POC_CANDIDATE_NOT_A_PRODUCT_RELEASE",
};
fs.writeFileSync(out, `${JSON.stringify(provenance, null, 2)}\n`);
NODE

(
  cd "$ART"
  sha256sum \
    suntory-theme-0.0.0-poc.7.tgz \
    suntory-theme-0.0.0-poc.8.tgz \
    provenance-poc7.json \
    provenance-poc8.json \
    pack-poc7.json \
    pack-poc8.json \
    overlay-diff-poc8.tsv \
    suntory-theme-0.0.0-poc.9.tgz \
    suntory-theme-0.0.0-poc.10.tgz \
    provenance-poc9.json \
    provenance-poc10.json \
    overlay-diff-poc10.tsv > SHA256SUMS
  sha256sum -c SHA256SUMS >/dev/null
)

echo "W6B upgrade-test poc.10 tarball: $TGZ"
echo "sha256: $TGZ_SHA"
echo "bytes: $TGZ_BYTES"
echo "source_sha: $SOURCE_SHA"
