#!/usr/bin/env bash
# Build the W2 upgrade-test candidate (0.0.0-poc.8) from poc.7 plus the declared
# 4-file C2 overlay only. Fails exit 2 on dirty tree or undeclared overlay files.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
REPO="$(cd "$ROOT/../.." && pwd)"
ART="$ROOT/artifacts"
mkdir -p "$ART"
DECLARED_OVERLAY="package.json src/config.d.ts src/config.js src/respond.js"

if [ "${ALLOW_DIRTY:-0}" != "1" ] && [ -n "$(git -C "$REPO" status --porcelain -- poc/shared-poc/c2 poc/shared-poc/theme)" ]; then
  echo "ERROR: C2 overlay or theme source is dirty; commit before packing poc.8" >&2
  exit 2
fi

ACTUAL_OVERLAY="$(cd "$ROOT/c2/overrides" && find . -type f | sed 's|^\./||' | sort | tr '\n' ' ' | sed 's/ $//')"
if [ "$ACTUAL_OVERLAY" != "$DECLARED_OVERLAY" ]; then
  echo "ERROR: overlay inventory mismatch" >&2
  echo "declared: $DECLARED_OVERLAY" >&2
  echo "actual:   $ACTUAL_OVERLAY" >&2
  exit 2
fi

WORK="$(mktemp -d "${TMPDIR:-/tmp}/spoc-qpkg-poc8-build.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT
cp -R "$ROOT/theme" "$WORK/theme"
cp -R "$ROOT/c2/overrides/." "$WORK/theme/"

cd "$WORK/theme"
node - "$WORK/theme/package.json" <<'NODE'
const fs = require("node:fs");
const pkg = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
if (pkg.version !== "0.0.0-poc.8") {
  console.error(`ERROR: expected version 0.0.0-poc.8, got ${pkg.version}`);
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
NODE

VERSION="$(node -p "require('./package.json').version")"
TGZ_NAME="suntory-theme-${VERSION}.tgz"
rm -f "$ART/$TGZ_NAME" "$ART/pack-poc8.json"
npm pack --json --pack-destination "$ART" > "$ART/pack-poc8.json"
TGZ="$ART/$TGZ_NAME"
[ -f "$TGZ" ] || { echo "ERROR: npm pack did not produce $TGZ" >&2; exit 1; }

TGZ_SHA="$(sha256sum "$TGZ" | cut -d' ' -f1)"
TGZ_BYTES="$(stat -c '%s' "$TGZ")"
SOURCE_SHA="$(git -C "$REPO" rev-parse HEAD)"
TREE_SHA="$(git -C "$REPO" rev-parse "HEAD:poc/shared-poc/c2" 2>/dev/null || echo "UNCOMMITTED")"
OVERLAY_TREE="$(git -C "$REPO" rev-parse "HEAD:poc/shared-poc/c2/overrides" 2>/dev/null || echo "UNCOMMITTED")"
MANIFEST_SHA="$(sha256sum package.json | cut -d' ' -f1)"

# --- exact packed derivation against poc.7 -----------------------------------
POC7_TGZ="$ART/suntory-theme-0.0.0-poc.7.tgz"
[ -f "$POC7_TGZ" ] || { echo "ERROR: missing poc.7 tarball $POC7_TGZ" >&2; exit 1; }
mkdir -p "$WORK/poc7" "$WORK/poc8"
tar -xzf "$POC7_TGZ" -C "$WORK/poc7"
tar -xzf "$TGZ" -C "$WORK/poc8"
( cd "$WORK/poc7/package" && find . -type f | sort ) > "$WORK/poc7.list"
( cd "$WORK/poc8/package" && find . -type f | sort ) > "$WORK/poc8.list"
if ! diff -q "$WORK/poc7.list" "$WORK/poc8.list" >/dev/null; then
  echo "ERROR: packed file inventory differs between poc.7 and poc.8" >&2
  diff -u "$WORK/poc7.list" "$WORK/poc8.list" >&2
  exit 1
fi

: > "$ART/overlay-diff-poc8.tsv"
printf 'path\tpoc7_sha256\tpoc8_sha256\tstatus\n' >> "$ART/overlay-diff-poc8.tsv"
CHANGED=""
while IFS= read -r rel; do
  rel="${rel#./}"
  h1="$(sha256sum "$WORK/poc7/package/$rel" | cut -d' ' -f1)"
  h2="$(sha256sum "$WORK/poc8/package/$rel" | cut -d' ' -f1)"
  if [ "$h1" = "$h2" ]; then
    printf '%s\t%s\t%s\tUNCHANGED\n' "$rel" "$h1" "$h2" >> "$ART/overlay-diff-poc8.tsv"
  else
    printf '%s\t%s\t%s\tCHANGED\n' "$rel" "$h1" "$h2" >> "$ART/overlay-diff-poc8.tsv"
    CHANGED="$CHANGED $rel"
  fi
done < "$WORK/poc8.list"
CHANGED="$(printf '%s\n' $CHANGED | sort | tr '\n' ' ' | sed 's/ $//')"
if [ "$CHANGED" != "$DECLARED_OVERLAY" ]; then
  echo "ERROR: packed changes do not match the declared overlay" >&2
  echo "declared: $DECLARED_OVERLAY" >&2
  echo "changed:  $CHANGED" >&2
  exit 1
fi

node - "$ART/provenance-poc8.json" "$SOURCE_SHA" "$TREE_SHA" "$TGZ_NAME" "$TGZ_SHA" "$TGZ_BYTES" "$MANIFEST_SHA" "$VERSION" "$ART/pack-poc8.json" "$OVERLAY_TREE" "$DECLARED_OVERLAY" <<'NODE'
const fs = require("node:fs");
const { execSync } = require("node:child_process");
const [out, sourceSha, treeSha, tgzName, tgzSha, tgzBytes, manifestSha, version, packJson, overlayTree, declared] = process.argv.slice(2);
const pack = JSON.parse(fs.readFileSync(packJson, "utf8"))[0];
const provenance = {
  candidate: "W2 upgrade-test candidate poc.8",
  package: { name: pack.name, version },
  derived_from: "W2 candidate 0.0.0-poc.7 + c2/overrides overlay",
  source_sha: sourceSha,
  source_tree_sha: treeSha,
  overlay_tree_sha: overlayTree,
  built_at_utc: new Date().toISOString(),
  toolchain: {
    node: process.version,
    npm: execSync("npm --version").toString().trim(),
    astro_peer: "^7.4.13",
  },
  tarball: { file: tgzName, sha256: tgzSha, bytes: Number(tgzBytes) },
  package_manifest_sha256: manifestSha,
  deliberate_differences: [
    "feeds.maxItems added; feeds.limit remains a deprecated alias with a warning",
    "public projection exposes feeds.maxItems",
    "version 0.0.0-poc.8",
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
    overlay-diff-poc8.tsv > SHA256SUMS
  sha256sum -c SHA256SUMS >/dev/null
)

echo "W2 upgrade-test poc.8 tarball: $TGZ"
echo "sha256: $TGZ_SHA"
echo "bytes: $TGZ_BYTES"
echo "source_sha: $SOURCE_SHA"
