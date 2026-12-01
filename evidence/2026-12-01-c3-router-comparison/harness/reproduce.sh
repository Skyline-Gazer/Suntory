#!/usr/bin/env bash
# C3 Router Comparison — reproduction harness.
#
# Inputs (all read-only frozen):
#   FIXTURES : extracted docs/evidence/2026-12-01-shared-poc-q-fixture/fixtures/sites
#              from research/shared-poc-q-fixture @ 0e108359
#   C1_TGZ   : artifacts/suntory-theme-0.0.0-poc.5.tgz from research/shared-poc-candidates @ 921d3ec
#              (SHA256 6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2)
#
# Usage: FIXTURES=/path/to/fixtures/sites C1_TGZ=/path/to/poc.5.tgz ./reproduce.sh
set -euo pipefail
: "${FIXTURES:?set FIXTURES to the extracted frozen fixtures/sites dir}"
: "${C1_TGZ:?set C1_TGZ to the frozen C1 tarball}"

WORK="$(mktemp -d)"
echo "harness workdir: $WORK"
mkdir -p "$WORK/harness/sites" "$WORK/out"
cp "$C1_TGZ" "$WORK/c1.tgz"
cat > "$WORK/harness/package.json" <<'JSON'
{ "name": "c3-router-harness", "private": true, "type": "module",
  "dependencies": { "astro": "7.4.13", "suntory-theme": "file:../c1.tgz", "yaml": "2.9.1" } }
JSON
cp "$(dirname "$0")/map_fixture_config.mjs" "$(dirname "$0")/normalize_frontmatter.mjs" "$WORK/harness/"
( cd "$WORK/harness" && npm install --no-audit --no-fund >/dev/null )
ASTRO="$WORK/harness/node_modules/.bin/astro"
CLI="$WORK/harness/node_modules/suntory-theme/bin/cli.mjs"

for v in a b c d; do
  D="$WORK/harness/sites/router-$v"; mkdir -p "$D/src"
  cp -a "$FIXTURES/router-$v/content" "$D/content"
  cp "$FIXTURES/router-$v/suntory.yaml" "$D/suntory.yaml"
  node "$WORK/harness/map_fixture_config.mjs" "$FIXTURES/router-$v" "$D/suntory.config.yaml"
  cat > "$D/astro.config.mjs" <<'JS'
import { defineConfig } from "astro/config";
import suntoryTheme from "suntory-theme";
export default defineConfig({ site: "https://c3.example.com",
  integrations: [suntoryTheme({ configFile: "suntory.config.yaml" })] });
JS
  cat > "$D/src/content.config.ts" <<'JS'
import { defineCollection } from "astro:content";
import { postsCollection } from "suntory-theme/collections";
import { loadSiteConfig } from "suntory-theme/config";
const site = loadSiteConfig({ configFile: "suntory.config.yaml" });
export const collections = { posts: defineCollection(postsCollection({
  contentDir: site.content.posts, locales: site.locales.supported, defaultLocale: site.locales.default })) };
JS
  echo '{ "name": "c3-router-fixture", "private": true, "type": "module" }' > "$D/package.json"

  # P1: as-is C1 validate (expected exit 2 CONFIG_UNKNOWN_KEY)
  node "$CLI" validate --root "$FIXTURES/router-$v" --config suntory.yaml --json > "$WORK/out/P1-$v.json" 2>&1 || true
  # P2: frozen content build (expected exit 1 LEGACY_ENCRYPTED_FAIL_CLOSED)
  ( cd "$D" && "$ASTRO" build ) > "$WORK/out/P2-$v.log" 2>&1 || true
done
echo "P1 (expect CONFIG_UNKNOWN_KEY):"; cat "$WORK"/out/P1-*.json
echo "P2 (expect LEGACY_ENCRYPTED_FAIL_CLOSED):"; grep -h -m1 LEGACY_ENCRYPTED "$WORK"/out/P2-*.log || true

# P4: neutral control (legacy quarantined, frontmatter normalized, constant title, pinned instant)
for v in a b c d; do
  C="$WORK/harness/controls/router-$v-consttitle"; mkdir -p "$(dirname "$C")"
  cp -a "$WORK/harness/sites/router-$v" "$C"
  rm -f "$C/content/en/posts/legacy-encrypted.md"
  node "$WORK/harness/normalize_frontmatter.mjs" "$C" >/dev/null
  sed -i 's/^  title: .*/  title: "C3 Router Fixture"/' "$C/suntory.config.yaml"
  ( cd "$C" && SUNTORY_BUILD_INSTANT=2026-12-01T00:00:00Z "$ASTRO" build ) > "$WORK/out/P4-$v.log" 2>&1 || true
done
python3 -I - "$WORK/harness/controls" <<'PY'
import hashlib,sys
from pathlib import Path
base=Path(sys.argv[1])
def td(d):
    m={p.relative_to(d).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(Path(d).rglob('*')) if p.is_file()}
    h=hashlib.sha256()
    for k in sorted(m): h.update(f"{k}\t{m[k]}\n".encode())
    return h.hexdigest(), len(m)
for v in "abcd":
    print(f"P4 router-{v}: tree={td(base/f'router-{v}-consttitle/dist')}")
print("expected: all four tree=516008c8ae89f51e90b0e655a68cd10d17cd55fade05277c4a37cbd0abc53e1c files=18")
PY
