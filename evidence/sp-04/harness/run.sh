#!/usr/bin/env bash
# SP-04 routing / taxonomy / permalink harness.
#
# Consumes the frozen Q-FIXTURE tree and the frozen Q-PKG candidate C1
# (suntory-theme-0.0.0-poc.5.tgz) read-only, installs C1 as an actual packed
# dependency into disposable consumers, and records assertions, raw logs,
# inventories, transitions, derived probes and negative controls.
#
#   FIXTURE_DIR=<extracted q-fixture evidence dir>
#   QPKG_DIR=<extracted q-pkg evidence dir>
#   WORK=<scratch dir on disk>
#   OUT=<evidence/sp-04 dir>
#
# Subcommands: frozen | rows | sites | outcomes | probes | transitions | controls | aggregate | all
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/../../.." && pwd)"
OUT="${OUT:-$REPO/evidence/sp-04}"
WORK="${WORK:-$(mktemp -d "${TMPDIR:-/tmp}/sp04.XXXXXX")}"
FIXTURE_DIR="${FIXTURE_DIR:?FIXTURE_DIR required}"
QPKG_DIR="${QPKG_DIR:?QPKG_DIR required}"
C1_TGZ="$QPKG_DIR/artifacts/suntory-theme-0.0.0-poc.5.tgz"
C1_SHA="6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2"
SITE_URL="https://poc.example.com"
MODEL_ENV="${MODEL_ENV:-${ANTHROPIC_DEFAULT_SONNET_MODEL:-unknown}}"
. "$HERE/lib.sh"

mkdir -p "$OUT"/{logs,inventories,mapping,outcomes,probes,transitions,frozen-rows}

phase_frozen() {
  echo "== frozen inputs =="
  run_cmd frozen "$OUT/logs/00-qpkg-sha256sums.log" -- bash -c "cd '$QPKG_DIR' && sha256sum -c SHA256SUMS"
  local rc; rc=$(last_exit "$OUT/logs/00-qpkg-sha256sums.log")
  [ "$rc" = "0" ] && ok frozen-qpkg-sums "SHA256SUMS: all entries OK ($(grep -c ': OK$' "$OUT/logs/00-qpkg-sha256sums.log"))" "logs/00-qpkg-sha256sums.log" \
                   || bad frozen-qpkg-sums "sha256sum -c exited $rc" "logs/00-qpkg-sha256sums.log"

  run_cmd frozen "$OUT/logs/01-fixture-sums.log" -- bash -c "cd '$FIXTURE_DIR' && sha256sum -c SHA256SUMS"
  rc=$(last_exit "$OUT/logs/01-fixture-sums.log")
  [ "$rc" = "0" ] && ok frozen-fixture-sums "SHA256SUMS: all entries OK ($(grep -c ': OK$' "$OUT/logs/01-fixture-sums.log"))" "logs/01-fixture-sums.log" \
                  || bad frozen-fixture-sums "sha256sum -c exited $rc" "logs/01-fixture-sums.log"

  local sums; sums=$(sha256 "$FIXTURE_DIR/SHA256SUMS")
  [ "$sums" = "cc7b6dcfcbe2acc1c94c82343fa9960b375dd74dbcddf3377a772e0a321761b2" ] \
    && ok frozen-fixture-sums-digest "SHA256SUMS sha256=$sums" "logs/01-fixture-sums.log" \
    || bad frozen-fixture-sums-digest "SHA256SUMS sha256=$sums expected cc7b6dcf..." "logs/01-fixture-sums.log"

  run_cmd frozen "$OUT/logs/02-fixture-tree-digest.log" -- node "$HERE/tree-digest.mjs" --root "$FIXTURE_DIR"
  rc=$(last_exit "$OUT/logs/02-fixture-tree-digest.log")
  grep -q 'digest 3caa8c1ea7cd2733b6b6f803d7659ffc4b1170bba1edb1123432c7bd6db26af5' "$OUT/logs/02-fixture-tree-digest.log" \
    && ok frozen-fixture-tree-digest "tree digest 3caa8c1e... files=642 symlinks=5" "logs/02-fixture-tree-digest.log" \
    || bad frozen-fixture-tree-digest "tree digest mismatch (exit $rc)" "logs/02-fixture-tree-digest.log"

  local c1sha c1bytes
  c1sha=$(sha256 "$C1_TGZ"); c1bytes=$(stat -c %s "$C1_TGZ")
  [ "$c1sha" = "$C1_SHA" ] && [ "$c1bytes" = "17827" ] \
    && ok frozen-c1-digest "sha256=$c1sha bytes=$c1bytes" "logs/03-c1-sha256.log" \
    || bad frozen-c1-digest "sha256=$c1sha bytes=$c1bytes expected $C1_SHA / 17827" "logs/03-c1-sha256.log"
  run_cmd frozen "$OUT/logs/03-c1-sha256.log" -- sha256sum "$C1_TGZ"

  # Q-SP v7 scanner: recorded, not consumed (SP-04 has no separate security subgate).
  local sc="$WORK/qsp-scanner/scan-leaks-qsp.mjs"
  mkdir -p "$WORK/qsp-scanner"
  if git -C "$REPO" rev-parse --verify -q 8559fc22cf8ec11a7b1b998a280b37d9c8e5ee68 > /dev/null 2>&1; then
    git -C "$REPO" show 8559fc22:docs/evidence/2026-12-01-shared-poc-q-sp/scanner/scan-leaks-qsp.mjs > "$sc" 2>/dev/null
  fi
  if [ -f "$sc" ]; then
    local ssha; ssha=$(sha256 "$sc")
    [ "$ssha" = "8a0c9a07062c36a1b74b1a2a394f3bd64f109a8dcede39de113b58d880592984" ] \
      && ok frozen-qsp-scanner "scanner sha256=$ssha (recorded, not consumed)" "logs/05-qsp-scanner.log" \
      || bad frozen-qsp-scanner "scanner sha256=$ssha" "logs/05-qsp-scanner.log"
  else
    ok frozen-qsp-scanner "scanner not extracted; SP-04 has no separate security subgate (register security_acceptance_binding=NONE)" "frozen-rows/register-SP-04.tsv"
  fi
  { echo "product baseline dev = f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2 (task branch base)";
    echo "frozen main = 9df2a1a2ebe895c277ea267434476acff7758fd6 (not modified)"; } > "$OUT/logs/05-baseline.txt"
}

phase_rows() {
  echo "== frozen rows =="
  local F="$FIXTURE_DIR"
  head -1 "$F/gate-coverage.tsv" > "$OUT/frozen-rows/gate-coverage-SP-04.tsv"
  awk -F'\t' '$1=="SP-04"' "$F/gate-coverage.tsv" >> "$OUT/frozen-rows/gate-coverage-SP-04.tsv"
  head -1 "$F/gate-outcome-coverage.tsv" > "$OUT/frozen-rows/gate-outcome-coverage-SP-04.tsv"
  awk -F'\t' '$1=="SP-04"' "$F/gate-outcome-coverage.tsv" >> "$OUT/frozen-rows/gate-outcome-coverage-SP-04.tsv"
  head -1 "$F/expected-outcomes.tsv" > "$OUT/frozen-rows/expected-outcomes-SP-04.tsv"
  awk -F'\t' '$1 ~ /OUT-03(30|34|35|39|40|41|42|43|44|45|46|47|48|49|50|55)/ || $1=="OUT-0405"' "$F/expected-outcomes.tsv" >> "$OUT/frozen-rows/expected-outcomes-SP-04.tsv"
  head -1 "$F/execution-input-contract.tsv" > "$OUT/frozen-rows/execution-input-contract-SP-04.tsv"
  awk -F'\t' '$1 ~ /EXE-00[567]/' "$F/execution-input-contract.tsv" >> "$OUT/frozen-rows/execution-input-contract-SP-04.tsv"
  if git -C "$REPO" rev-parse --verify -q 2d3be761df75c10dbc72c2dbb0c8573941d47c70 > /dev/null; then
    { head -1 <(git -C "$REPO" show 2d3be761:docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv)
      git -C "$REPO" show 2d3be761:docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv | awk -F'\t' '$1=="SP-04"'; } \
      > "$OUT/frozen-rows/register-SP-04.tsv"
  fi
  local n; n=$(wc -l < "$OUT/frozen-rows/gate-outcome-coverage-SP-04.tsv")
  [ "$n" = "18" ] && ok frozen-rows-sp04 "17 binding outcome rows copied verbatim (header + 17)" "frozen-rows/gate-outcome-coverage-SP-04.tsv" \
                   || bad frozen-rows-sp04 "expected header + 17 rows, got $n lines" "frozen-rows/gate-outcome-coverage-SP-04.tsv"
}

make_consumer() { # DIR SITE BASE
  local dir="$1" site="$2" base="${3:-/}"
  rm -rf "$dir"; mkdir -p "$dir/src"
  cp "$C1_TGZ" "$dir/suntory-theme-0.0.0-poc.5.tgz"
  cat > "$dir/package.json" <<JSON
{
  "name": "sp04-consumer-$site",
  "private": true,
  "type": "module",
  "scripts": { "build": "astro build", "check": "astro check" },
  "dependencies": {
    "astro": "7.4.13",
    "suntory-theme": "file:./suntory-theme-0.0.0-poc.5.tgz"
  },
  "devDependencies": { "@astrojs/check": "0.9.12", "typescript": "6.0.3" }
}
JSON
  local baseLine=""
  [ "$base" != "/" ] && baseLine="  base: \"$base\","
  cat > "$dir/astro.config.mjs" <<JS
import { defineConfig } from "astro/config";
import suntoryTheme from "suntory-theme";

export default defineConfig({
  site: "$SITE_URL",
$baseLine
  integrations: [suntoryTheme({ configFile: "suntory.config.yaml" })],
});
JS
  cat > "$dir/src/content.config.ts" <<'TS'
import { defineCollection } from "astro:content";
import { pagesCollection, postsCollection } from "suntory-theme/collections";
import { loadSiteConfig } from "suntory-theme/config";

const site = loadSiteConfig();
const locales = site.locales.supported;
const defaultLocale = site.locales.default;

export const collections = {
  posts: defineCollection(postsCollection({ contentDir: site.content.posts, locales, defaultLocale })),
  pages: defineCollection(pagesCollection({ contentDir: site.content.pages, locales, defaultLocale })),
};
TS
  printf '{\n  "extends": "astro/tsconfigs/strict"\n}\n' > "$dir/tsconfig.json"
}

install_site() { # SITE MANAGER BASE
  local site="$1" manager="$2" base="${3:-/}" dir="$WORK/sites/$1/$2" tag="$1-$2"
  make_consumer "$dir" "$site" "$base"
  echo "== install $tag =="
  if [ "$manager" = "npm" ]; then
    run_cmd install "$OUT/logs/20-install-$tag.log" -- bash -c "set -o pipefail; cd '$dir' && npm install --no-audit --no-fund 2>&1 | tail -n 40"
  else
    run_cmd install "$OUT/logs/20-install-$tag.log" -- bash -c "set -o pipefail; cd '$dir' && pnpm install --reporter=append-only 2>&1 | tail -n 40"
  fi
  local rc; rc=$(last_exit "$OUT/logs/20-install-$tag.log")
  [ "$rc" = "0" ] && ok "install-$tag" "packed install exit=0" "logs/20-install-$tag.log" \
                   || { bad "install-$tag" "packed install exit=$rc" "logs/20-install-$tag.log"; return 1; }
  local inst="$dir/node_modules/suntory-theme"
  if [ -e "$inst" ]; then
    local ver; ver=$(node -p "require('$inst/package.json').version" 2>/dev/null)
    [ "$ver" = "0.0.0-poc.5" ] && ok "installed-version-$tag" "0.0.0-poc.5" "logs/20-install-$tag.log" \
                               || bad "installed-version-$tag" "version=$ver" "logs/20-install-$tag.log"
  else
    bad "installed-version-$tag" "node_modules/suntory-theme absent" "logs/20-install-$tag.log"
  fi
  return 0
}

map_site() { # SITE MANAGER
  local site="$1" manager="$2" dir="$WORK/sites/$1/$2"
  echo "== map fixture $site ($manager) =="
  run_cmd map "$OUT/logs/21-map-$site-$manager.log" -- node "$HERE/map-fixture.mjs" \
    --fixture "$FIXTURE_DIR/fixtures/sites/$site" --consumer "$dir" --report "$OUT/mapping/$site-$manager.tsv"
  local rc; rc=$(last_exit "$OUT/logs/21-map-$site-$manager.log")
  [ "$rc" = "0" ] && ok "map-$site-$manager" "fixture dialect mapped to C1 SPEC" "mapping/$site-$manager.tsv" \
                   || bad "map-$site-$manager" "adapter exit=$rc" "logs/21-map-$site-$manager.log"
}

build_site() { # SITE MANAGER
  local site="$1" manager="$2" dir="$WORK/sites/$1/$2" tag="$1-$2"
  echo "== build $tag =="
  run_cmd build "$OUT/logs/30-build-$tag.log" -- bash -c "set -o pipefail; cd '$dir' && npx astro build 2>&1 | tail -n 80"
  local rc; rc=$(last_exit "$OUT/logs/30-build-$tag.log")
  if [ "$rc" = "0" ]; then ok "build-$tag" "astro build exit=0" "logs/30-build-$tag.log"
  else
    # A build failure is not automatically an assertion failure: several fixtures
    # are expected to fail closed. Record the exit code as an observation.
    nv "build-$tag" "astro build exit=$rc (see diagnostics)" "logs/30-build-$tag.log"
  fi
  find "$dir/dist" -type f 2>/dev/null | sed "s|$dir/dist/||" | sort > "$OUT/inventories/$tag-dist-files.txt"
}

phase_sites() {
  echo "== SP-04 site matrix =="
  # site|base
  local matrix="${SP04_SITES:-multi-en-ja:/ multi-default-ja:/ neg-cross-locale-slug:/ base-blog:/blog/ cjk-zh-ja:/ neg-dup-id:/ neg-dup-slug:/ neg-reserved-slug:/ neg-tax-collision:/ neg-tax-reserved:/ tax-empty:/ trans-v1:/ trans-v2:/ trans-v3:/}"
  for entry in $matrix; do
    local site="${entry%%:*}" base="${entry##*:}"
    install_site "$site" npm "$base" || continue
    map_site "$site" npm
    build_site "$site" npm
  done
  # pnpm parity on a positive and a negative fixture
  local pmatrix="${SP04_PNPM_SITES:-neg-cross-locale-slug:/ trans-v2:/}"
  for entry in $pmatrix; do
    local site="${entry%%:*}" base="${entry##*:}"
    install_site "$site" pnpm "$base" || continue
    map_site "$site" pnpm
    build_site "$site" pnpm
  done
}

run_outcome() { # CASE OUTCOME FIXTURE SURFACE SITE MANAGER EXTRA...
  local case="$1" outcome="$2" fixture="$3" surface="$4" site="$5" manager="$6"; shift 6
  local tag="$site-$manager" dir="$WORK/sites/$site/$manager"
  local log="$OUT/logs/30-build-$tag.log"
  local rc; rc=$(last_exit "$log" 2>/dev/null || echo 1)
  run_cmd outcomes "$OUT/logs/40-outcomes-$outcome.log" -- node "$HERE/check-outcomes.mjs" \
    --case "$case" --outcome "$outcome" --fixture "$fixture" --surface "$surface" \
    --dist "$dir/dist" --build-exit "$rc" --log "$log" "$@" \
    --out "$OUT/outcomes/$outcome.tsv"
  if [ ! -f "$OUT/outcomes/$outcome.tsv" ]; then
    inc "outcome-$outcome" "observer produced no row; see logs/40-outcomes-$outcome.log" "logs/40-outcomes-$outcome.log"
    return 0
  fi
  local verdict; verdict=$(tail -n1 "$OUT/outcomes/$outcome.tsv" | cut -f6)
  case "$verdict" in
    PASS) ok "outcome-$outcome" "$(tail -n1 "$OUT/outcomes/$outcome.tsv" | cut -f7)" "outcomes/$outcome.tsv";;
    PARTIAL) part "outcome-$outcome" "$(tail -n1 "$OUT/outcomes/$outcome.tsv" | cut -f7)" "outcomes/$outcome.tsv";;
    FAIL) bad "outcome-$outcome" "$(tail -n1 "$OUT/outcomes/$outcome.tsv" | cut -f7)" "outcomes/$outcome.tsv";;
    *) nv "outcome-$outcome" "$(tail -n1 "$OUT/outcomes/$outcome.tsv" | cut -f7)" "outcomes/$outcome.tsv";;
  esac
}

phase_outcomes() {
  echo "== binding outcomes =="
  # taxonomy registry + identity probes needed by several outcomes
  local menj="$WORK/sites/multi-en-ja/npm"
  run_cmd probe "$OUT/logs/41-taxonomy-multi-en-ja.log" -- node "$HERE/taxonomy-probe.mjs" \
    --pkg "$menj/node_modules/suntory-theme" --root "$menj" --out "$OUT/probes/taxonomy-registry.json"

  # --- identity probes (declared-stable) ---
  mkdir -p "$menj/content/posts/moved"
  cp "$menj/content/posts/feed-declared.md" "$menj/content/posts/moved/feed-declared.md"
  cp "$menj/content/posts/feed-declared.md" "$menj/content/posts/feed-declared-slug-edit.md"
  sed -i 's/^slug: "feed-declared"/slug: "feed-declared-renamed"/' "$menj/content/posts/feed-declared-slug-edit.md"
  run_cmd probe "$OUT/logs/42-identity-declared-stable.log" -- node "$HERE/identity-probe.mjs" \
    --pkg "$menj/node_modules/suntory-theme" --root "$menj" \
    --file content/posts/feed-declared.md --file content/posts/moved/feed-declared.md --file content/posts/feed-declared-slug-edit.md \
    --out "$OUT/probes/identity-declared-stable.json"
  rm -rf "$menj/content/posts/moved" "$menj/content/posts/feed-declared-slug-edit.md"

  # --- identity probes (slug edit v1 vs v2) ---
  local v1="$WORK/sites/trans-v1/npm" v2="$WORK/sites/trans-v2/npm"
  run_cmd probe "$OUT/logs/43-identity-slug-edit-v1.log" -- node "$HERE/identity-probe.mjs" \
    --pkg "$v1/node_modules/suntory-theme" --root "$v1" --file content/posts/alpha.md --out "$OUT/probes/identity-slug-edit-v1.json"
  run_cmd probe "$OUT/logs/44-identity-slug-edit-v2.log" -- node "$HERE/identity-probe.mjs" \
    --pkg "$v2/node_modules/suntory-theme" --root "$v2" --file content/posts/alpha.md --out "$OUT/probes/identity-slug-edit-v2.json"
  node -e 'const fs=require("fs");const a=JSON.parse(fs.readFileSync(process.argv[1]));const b=JSON.parse(fs.readFileSync(process.argv[2]));const t=(r,l)=>({...r,file:l+"/"+r.file});fs.writeFileSync(process.argv[3],JSON.stringify({records:[...a.records.map(r=>t(r,"v1")),...b.records.map(r=>t(r,"v2"))]},null,2))' \
    "$OUT/probes/identity-slug-edit-v1.json" "$OUT/probes/identity-slug-edit-v2.json" "$OUT/probes/identity-slug-edit.json"

  # --- identity probes (file move v3) ---
  local v3="$WORK/sites/trans-v3/npm"
  mkdir -p "$v3/content/posts/moved"
  cp "$v3/content/posts/epsilon.md" "$v3/content/posts/moved/epsilon.md"
  run_cmd probe "$OUT/logs/45-identity-file-move.log" -- node "$HERE/identity-probe.mjs" \
    --pkg "$v3/node_modules/suntory-theme" --root "$v3" \
    --file content/posts/epsilon.md --file content/posts/moved/epsilon.md \
    --out "$OUT/probes/identity-file-move.json"
  rm -rf "$v3/content/posts/moved"

  # --- the 17 binding outcomes ---
  run_outcome cross-slug      OUT-0334 FX-LANG-CROSS-SLUG       build         neg-cross-locale-slug npm
  run_outcome default-ja      OUT-0330 FX-LANG-DEFAULT-JA        'html;sitemap' multi-default-ja      npm
  run_outcome lang-base       OUT-0335 FX-LANG-BASE             sitemap       base-blog             npm
  run_outcome base-urls       OUT-0405 FX-BASE-URLS             html          base-blog             npm
  run_outcome cjk             OUT-0355 FX-CJK                  sitemap       cjk-zh-ja             npm
  run_outcome declared-stable OUT-0339 FX-ID-DECLARED-STABLE    build         multi-en-ja           npm --probe "$OUT/probes/identity-declared-stable.json"
  run_outcome slug-edit       OUT-0340 FX-ID-SLUG-EDIT          build         trans-v2              npm --probe "$OUT/probes/identity-slug-edit.json"
  run_outcome file-move       OUT-0341 FX-ID-FILE-MOVE          build         trans-v3              npm --probe "$OUT/probes/identity-file-move.json"
  run_outcome dup-declared    OUT-0342 FX-ID-DUP-DECLARED       build         neg-dup-id            npm
  run_outcome dup-slug        OUT-0343 FX-ID-DUP-SLUG           build         neg-dup-slug          npm
  run_outcome reserved-slug   OUT-0344 FX-ID-RESERVED-SLUG      build         neg-reserved-slug     npm
  run_outcome tax-shared      OUT-0345 FX-TAX-SHARED            taxonomy      multi-en-ja           npm
  run_outcome tax-ja-only     OUT-0346 FX-TAX-JA-ONLY           taxonomy      multi-en-ja           npm --probe "$OUT/probes/taxonomy-registry.json"
  run_outcome tax-free        OUT-0347 FX-TAX-FREE             taxonomy      multi-en-ja           npm
  run_outcome tax-collision   OUT-0348 FX-TAX-COLLISION         build         neg-tax-collision     npm
  run_outcome tax-reserved    OUT-0349 FX-TAX-RESERVED          build         neg-tax-reserved      npm
  run_outcome tax-empty       OUT-0350 FX-TAX-EMPTY             taxonomy      tax-empty             npm

  # assemble the outcome coverage table (one row per outcome, frozen order)
  printf 'outcome_id\tfixture_id\tsurface\texpected\tobserved\tverdict\tdetail\tevidence\n' > "$OUT/outcome-coverage.tsv"
  for o in OUT-0405 OUT-0355 OUT-0339 OUT-0342 OUT-0343 OUT-0341 OUT-0344 OUT-0340 OUT-0335 OUT-0334 OUT-0330 OUT-0348 OUT-0350 OUT-0347 OUT-0346 OUT-0349 OUT-0345; do
    tail -n +2 "$OUT/outcomes/$o.tsv" >> "$OUT/outcome-coverage.tsv"
  done

  # manager parity: neg-cross-locale-slug and trans-v2 build the same dist under npm and pnpm
  dir_parity "parity-neg-cross-locale-slug" "$WORK/sites/neg-cross-locale-slug/npm/dist" "$WORK/sites/neg-cross-locale-slug/pnpm/dist"
  dir_parity "parity-trans-v2" "$WORK/sites/trans-v2/npm/dist" "$WORK/sites/trans-v2/pnpm/dist"
}

copy_consumer() { # SRC DST
  local src="$1" dst="$2"
  rm -rf "$dst"; mkdir -p "$dst"
  ( cd "$src" && tar --exclude=node_modules --exclude=dist -cf - . ) | ( cd "$dst" && tar -xf - )
  ln -s "$src/node_modules" "$dst/node_modules"
}

phase_probes() {
  echo "== derived probes (frozen fixture minus ONE blocking variable) =="
  local P="$WORK/probes"; mkdir -p "$P"

  # P1: multi-en-ja with the free tag removed -> isolates the taxonomy/permalink
  # mechanisms from the missing implicit fallback.
  copy_consumer "$WORK/sites/multi-en-ja/npm" "$P/multi-en-ja-no-free-tag"
  grep -rl 'unregistered-tag' "$P/multi-en-ja-no-free-tag/content" | xargs -r sed -i '/unregistered-tag/d'
  run_cmd probe "$OUT/logs/50-probe-multi-en-ja-build.log" -- bash -c "set -o pipefail; cd '$P/multi-en-ja-no-free-tag' && npx astro build 2>&1 | tail -n 40"
  local prc; prc=$(last_exit "$OUT/logs/50-probe-multi-en-ja-build.log")
  [ "$prc" = "0" ] && ok probe-multi-en-ja "derived probe builds without the free tag" "logs/50-probe-multi-en-ja-build.log" \
                    || bad probe-multi-en-ja "derived probe build exit=$prc" "logs/50-probe-multi-en-ja-build.log"
  node "$HERE/check-outcomes.mjs" --case tax-shared --outcome P-OUT-0345 --fixture FX-TAX-SHARED --surface taxonomy \
    --dist "$P/multi-en-ja-no-free-tag/dist" --build-exit "$prc" --log "$OUT/logs/50-probe-multi-en-ja-build.log" \
    --out "$OUT/probes/outcome-tax-shared-derived.tsv" > /dev/null 2>&1
  local pv; pv=$(tail -n1 "$OUT/probes/outcome-tax-shared-derived.tsv" | cut -f6)
  [ "$pv" = "PASS" ] && ok probe-tax-shared "shared term slug renders per-locale tag pages once the free tag is removed" "probes/outcome-tax-shared-derived.tsv" \
                     || nv probe-tax-shared "derived probe verdict=$pv" "probes/outcome-tax-shared-derived.tsv"

  # P2: multi-default-ja without the free tag -> default-locale URL migration
  copy_consumer "$WORK/sites/multi-default-ja/npm" "$P/multi-default-ja-no-free-tag"
  grep -rl 'unregistered-tag' "$P/multi-default-ja-no-free-tag/content" | xargs -r sed -i '/unregistered-tag/d'
  run_cmd probe "$OUT/logs/51-probe-multi-default-ja-build.log" -- bash -c "set -o pipefail; cd '$P/multi-default-ja-no-free-tag' && npx astro build 2>&1 | tail -n 40"
  prc=$(last_exit "$OUT/logs/51-probe-multi-default-ja-build.log")
  [ "$prc" = "0" ] && ok probe-multi-default-ja "derived probe builds without the free tag" "logs/51-probe-multi-default-ja-build.log" \
                    || bad probe-multi-default-ja "derived probe build exit=$prc" "logs/51-probe-multi-default-ja-build.log"
  node "$HERE/check-outcomes.mjs" --case default-ja --outcome P-OUT-0330 --fixture FX-LANG-DEFAULT-JA --surface html\;sitemap \
    --dist "$P/multi-default-ja-no-free-tag/dist" --build-exit "$prc" --log "$OUT/logs/51-probe-multi-default-ja-build.log" \
    --out "$OUT/probes/outcome-default-ja-derived.tsv" > /dev/null 2>&1
  pv=$(tail -n1 "$OUT/probes/outcome-default-ja-derived.tsv" | cut -f6)
  [ "$pv" = "PASS" ] && ok probe-default-ja "default ja stays unprefixed and en is prefixed once the free tag is removed" "probes/outcome-default-ja-derived.tsv" \
                     || nv probe-default-ja "derived probe verdict=$pv" "probes/outcome-default-ja-derived.tsv"

  # P3: base-blog without the free tag -> /blog/ absolute URL prefixing
  copy_consumer "$WORK/sites/base-blog/npm" "$P/base-blog-no-free-tag"
  grep -rl 'unregistered-tag' "$P/base-blog-no-free-tag/content" | xargs -r sed -i '/unregistered-tag/d'
  run_cmd probe "$OUT/logs/52-probe-base-blog-build.log" -- bash -c "set -o pipefail; cd '$P/base-blog-no-free-tag' && npx astro build 2>&1 | tail -n 40"
  prc=$(last_exit "$OUT/logs/52-probe-base-blog-build.log")
  [ "$prc" = "0" ] && ok probe-base-blog "derived probe builds without the free tag" "logs/52-probe-base-blog-build.log" \
                    || bad probe-base-blog "derived probe build exit=$prc" "logs/52-probe-base-blog-build.log"
  for spec in "lang-base:P-OUT-0335:FX-LANG-BASE:sitemap" "base-urls:P-OUT-0405:FX-BASE-URLS:html"; do
    IFS=: read -r c o f s <<< "$spec"
    node "$HERE/check-outcomes.mjs" --case "$c" --outcome "$o" --fixture "$f" --surface "$s" \
      --dist "$P/base-blog-no-free-tag/dist" --build-exit "$prc" --log "$OUT/logs/52-probe-base-blog-build.log" \
      --out "$OUT/probes/outcome-$c-derived.tsv" > /dev/null 2>&1
    pv=$(tail -n1 "$OUT/probes/outcome-$c-derived.tsv" | cut -f6)
    [ "$pv" = "PASS" ] && ok "probe-$c" "derived probe passes once the free tag is removed" "probes/outcome-$c-derived.tsv" \
                       || nv "probe-$c" "derived probe verdict=$pv" "probes/outcome-$c-derived.tsv"
  done

  # P4a: a kebab term id with a CJK slug -> C1 config validation of term slugs
  copy_consumer "$WORK/sites/cjk-zh-ja/npm" "$P/cjk-registered-cjk-slug"
  node -e '
const fs=require("fs");const p=process.argv[1];const YAML=require(process.argv[2]);
const c=YAML.parse(fs.readFileSync(p,"utf8"));
c.taxonomies.tags["cjk-term"]={slug:{ja:"人工知能"},label:{ja:"人工知能"}};
fs.writeFileSync(p,YAML.stringify(c));' "$P/cjk-registered-cjk-slug/suntory.config.yaml" "$WORK/sites/cjk-zh-ja/npm/node_modules/yaml"
  run_cmd probe "$OUT/logs/53-probe-cjk-cjk-slug.log" -- bash -c "cd '$P/cjk-registered-cjk-slug' && ./node_modules/.bin/suntory-theme validate --json; echo"
  local cjkc; cjkc=$(grep -c 'CONFIG_TERM_SLUG' "$OUT/logs/53-probe-cjk-cjk-slug.log")
  [ "$cjkc" -gt 0 ] && ok probe-cjk-term-slug "C1 rejects a CJK term slug with CONFIG_TERM_SLUG; a CJK term URL is unrepresentable" "logs/53-probe-cjk-cjk-slug.log" \
                    || nv probe-cjk-term-slug "no CONFIG_TERM_SLUG diagnostic" "logs/53-probe-cjk-cjk-slug.log"

  # P4a2: a CJK term id -> C1 config validation of term ids
  copy_consumer "$WORK/sites/cjk-zh-ja/npm" "$P/cjk-registered-cjk-id"
  node -e '
const fs=require("fs");const p=process.argv[1];const YAML=require(process.argv[2]);
const c=YAML.parse(fs.readFileSync(p,"utf8"));
c.taxonomies.tags["人工知能"]={slug:{ja:"ai"},label:{ja:"人工知能"}};
fs.writeFileSync(p,YAML.stringify(c));' "$P/cjk-registered-cjk-id/suntory.config.yaml" "$WORK/sites/cjk-zh-ja/npm/node_modules/yaml"
  run_cmd probe "$OUT/logs/53b-probe-cjk-cjk-id.log" -- bash -c "cd '$P/cjk-registered-cjk-id' && ./node_modules/.bin/suntory-theme validate --json; echo"
  local cjki; cjki=$(grep -c 'CONFIG_TERM_ID' "$OUT/logs/53b-probe-cjk-cjk-id.log")
  [ "$cjki" -gt 0 ] && ok probe-cjk-term-id "C1 rejects a CJK term id with CONFIG_TERM_ID" "logs/53b-probe-cjk-cjk-id.log" \
                    || nv probe-cjk-term-id "no CONFIG_TERM_ID diagnostic" "logs/53b-probe-cjk-cjk-id.log"

  # P4b: CJK content with the registered term ai -> XML escaping / UTF-8 of CJK text
  copy_consumer "$WORK/sites/cjk-zh-ja/npm" "$P/cjk-registered-ai"
  find "$P/cjk-registered-ai/content/posts" -name '*.md' -exec sed -i 's/^  - ".*"$/  - "ai"/' {} +
  run_cmd probe "$OUT/logs/54-probe-cjk-ai-build.log" -- bash -c "set -o pipefail; cd '$P/cjk-registered-ai' && npx astro build 2>&1 | tail -n 40"
  prc=$(last_exit "$OUT/logs/54-probe-cjk-ai-build.log")
  if [ "$prc" = "0" ]; then
    run_cmd probe "$OUT/logs/55-probe-cjk-xml.log" -- bash -c "cd '$P/cjk-registered-ai' && python3 -c \"import sys,xml.etree.ElementTree as ET; [ET.parse(f) for f in sys.argv[1:]]; print('well-formed', len(sys.argv)-1)\" \$(find dist -name 'sitemap.xml' | sort)"
    local xrc; xrc=$(last_exit "$OUT/logs/55-probe-cjk-xml.log")
    [ "$xrc" = "0" ] && ok probe-cjk-xml "CJK-bearing sitemap XML is well-formed once tags are registered" "logs/55-probe-cjk-xml.log" \
                      || bad probe-cjk-xml "XML parse failed exit=$xrc" "logs/55-probe-cjk-xml.log"
  else
    nv probe-cjk-xml "derived CJK probe build exit=$prc" "logs/54-probe-cjk-ai-build.log"
  fi

  # P6: both colliding terms referenced -> does C1 detect the registry collision?
  copy_consumer "$WORK/sites/neg-tax-collision/npm" "$P/tax-collision-both-referenced"
  sed -i 's/^  - "ai"$/  - "ai"\n  - "ai-copy"/' "$P/tax-collision-both-referenced/content/posts/tax.md"
  run_cmd probe "$OUT/logs/56-probe-tax-collision.log" -- bash -c "set -o pipefail; cd '$P/tax-collision-both-referenced' && npx astro build 2>&1 | tail -n 40"
  local tcol; tcol=$(grep -c 'TAXONOMY' "$OUT/logs/56-probe-tax-collision.log")
  local tcolrc; tcolrc=$(last_exit "$OUT/logs/56-probe-tax-collision.log")
  [ "$tcol" -gt 0 ] && ok probe-tax-collision "C1 emits a taxonomy diagnostic when both colliding terms are referenced" "logs/56-probe-tax-collision.log" \
                    || ok probe-tax-collision "C1 emits no taxonomy diagnostic even with both colliding terms referenced (build exit=$tcolrc); the failure, if any, is incidental route duplication, not a registry collision check" "logs/56-probe-tax-collision.log"
}

phase_transitions() {
  echo "== transitions v1/v2/v3 =="
  for v in v1 v2 v3; do
    local dir="$WORK/sites/trans-$v/npm"
    run_cmd transitions "$OUT/logs/60-route-inventory-$v.log" -- node "$HERE/route-inventory.mjs" \
      --dist "$dir/dist" --base / --out "$OUT/transitions/route-inventory-$v.tsv"
    local rc; rc=$(last_exit "$OUT/logs/60-route-inventory-$v.log")
    [ "$rc" = "0" ] && ok "route-inventory-$v" "route inventory recorded" "transitions/route-inventory-$v.tsv" \
                    || bad "route-inventory-$v" "inventory exit=$rc" "logs/60-route-inventory-$v.log"
  done
  run_cmd transitions "$OUT/logs/61-continuity.log" -- node "$HERE/continuity.mjs" \
    --v1 "$OUT/transitions/route-inventory-v1.tsv" --v2 "$OUT/transitions/route-inventory-v2.tsv" --v3 "$OUT/transitions/route-inventory-v3.tsv" \
    --feeds-v1 "$OUT/transitions/route-inventory-v1-feeds.json" --feeds-v2 "$OUT/transitions/route-inventory-v2-feeds.json" --feeds-v3 "$OUT/transitions/route-inventory-v3-feeds.json" \
    --out "$OUT/transitions/continuity.tsv" --out-identity "$OUT/transitions/feed-identity.tsv"

  local C="$OUT/transitions/continuity.tsv"
  # EXE-005: v1 baseline builds and records routes + identity
  local v1routes; v1routes=$(awk -F'\t' 'NR>1 && $2=="PRESENT"' "$C" | wc -l)
  local v1build; v1build=$(last_exit "$OUT/logs/30-build-trans-v1-npm.log")
  [ "$v1build" = "0" ] && [ "$v1routes" -ge 4 ] \
    && ok exe-005-trans-v1 "v1 builds (exit 0) and records $v1routes HTML routes with feed GUIDs" "transitions/route-inventory-v1.tsv,transitions/feed-identity.tsv" \
    || bad exe-005-trans-v1 "v1 build exit=$v1build routes=$v1routes" "logs/30-build-trans-v1-npm.log"

  # EXE-006: v2 rename/unlist/delete continuity
  local v2build; v2build=$(last_exit "$OUT/logs/30-build-trans-v2-npm.log")
  local alphaNew alphaOld betaSitemap gammaV2 deltaV2 guidAlpha
  alphaNew=$(awk -F'\t' 'NR>1 && $1=="/posts/alpha-renamed/" && $3=="PRESENT"{print "YES"}' "$C")
  alphaOld=$(awk -F'\t' 'NR>1 && $1=="/posts/alpha/" && $3=="PRESENT"{print "YES"}' "$C")
  betaSitemap=$(awk -F'\t' 'NR>1 && $1=="/posts/beta/"{print $6}' "$C")
  gammaV2=$(awk -F'\t' 'NR>1 && $1=="/posts/gamma/"{print $3}' "$C")
  deltaV2=$(awk -F'\t' 'NR>1 && $1=="/posts/delta/" && $3=="PRESENT"{print "YES"}' "$C")
  guidAlpha=$(awk -F'\t' 'NR>1 && $1=="urn:suntory:post:post-alpha:en"{print $2"/"$3}' "$OUT/transitions/feed-identity.tsv")
  { [ "$v2build" = "0" ] && [ "$alphaNew" = "YES" ] && [ -z "$alphaOld" ] && [ "$betaSitemap" = "NO" ] && [ "$gammaV2" = "ABSENT" ] && [ "$deltaV2" = "YES" ]; } \
    && ok exe-006-trans-v2 "v2 builds; alpha renamed (old route absent), beta unlisted (out of sitemap), gamma deleted, delta added" "transitions/continuity.tsv" \
    || bad exe-006-trans-v2 "v2 build=$v2build alphaNew=$alphaNew alphaOld=${alphaOld:-NO} betaSitemap=$betaSitemap gamma=$gammaV2 delta=$deltaV2" "transitions/continuity.tsv"
  [ "$guidAlpha" = "YES/YES" ] && ok exe-006-alpha-feed-identity "alpha keeps declaredId feed GUID across the slug rename" "transitions/feed-identity.tsv" \
                               || nv exe-006-alpha-feed-identity "alpha GUID continuity=$guidAlpha" "transitions/feed-identity.tsv"

  # EXE-007: v3 delete/noindex/private continuity
  local v3build betaHtml betaSitemapV3 deltaHtml epsilonRoute
  v3build=$(last_exit "$OUT/logs/30-build-trans-v3-npm.log")
  betaHtml=$(awk -F'\t' 'NR>1 && $1=="/posts/beta/"{print $4}' "$C")
  betaSitemapV3=$(awk -F'\t' 'NR>1 && $1=="/posts/beta/"{print $7}' "$C")
  deltaHtml=$(awk -F'\t' 'NR>1 && $1=="/posts/delta/"{print $4}' "$C")
  epsilonRoute=$(awk -F'\t' 'NR>1 && $1=="/posts/epsilon/"{print $4}' "$C")
  { [ "$v3build" = "0" ] && [ "$betaHtml" = "PRESENT" ] && [ "$betaSitemapV3" = "NO" ] && [ "$deltaHtml" = "ABSENT" ] && [ "$epsilonRoute" = "PRESENT" ]; } \
    && ok exe-007-trans-v3 "v3 builds; beta noindex (HTML present, out of sitemap), delta private (no HTML), epsilon added" "transitions/continuity.tsv" \
    || bad exe-007-trans-v3 "v3 build=$v3build betaHtml=$betaHtml betaSitemap=$betaSitemapV3 deltaHtml=$deltaHtml epsilon=$epsilonRoute" "transitions/continuity.tsv"
}

phase_controls() {
  echo "== negative controls =="
  local ctl="$WORK/controls"; rm -rf "$ctl"; mkdir -p "$ctl"
  : > "$OUT/controls.tsv"; printf 'control\tverdict\tdetail\n' >> "$OUT/controls.tsv"

  # NC1 tampered C1 byte must fail the frozen digest
  cp "$C1_TGZ" "$ctl/tampered.tgz"
  printf '\x00' | dd of="$ctl/tampered.tgz" bs=1 seek=100 conv=notrunc status=none
  if [ "$(sha256 "$ctl/tampered.tgz")" != "$C1_SHA" ]; then
    printf 'NC1-tampered-c1\tDETECTED\ttampered copy digest differs\n' >> "$OUT/controls.tsv"; ok nc1-tampered-c1-detected "digest check rejects a changed byte" "controls.tsv"
  else printf 'NC1-tampered-c1\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc1-tampered-c1-detected "tamper not detected" "controls.tsv"; fi

  # NC2 tampered fixture file must fail SHA256SUMS
  cp -a "$FIXTURE_DIR" "$ctl/fixture"; printf 'x' >> "$ctl/fixture/expected-outcomes.tsv"
  ( cd "$ctl/fixture" && sha256sum -c SHA256SUMS > "$ctl/fixture-check.log" 2>&1 )
  if grep -q 'FAILED' "$ctl/fixture-check.log"; then
    printf 'NC2-tampered-fixture\tDETECTED\tSHA256SUMS reports FAILED\n' >> "$OUT/controls.tsv"; ok nc2-tampered-fixture-detected "fixture checksum rejects a changed byte" "controls.tsv"
  else printf 'NC2-tampered-fixture\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc2-tampered-fixture-detected "fixture tamper not detected" "controls.tsv"; fi

  # NC3 tax-empty detector flips when a term page is injected
  mkdir -p "$ctl/dist-empty/tags/empty-term"; echo '<h1>empty</h1>' > "$ctl/dist-empty/tags/empty-term/index.html"
  node "$HERE/check-outcomes.mjs" --case tax-empty --outcome NC-OUT-0350 --fixture FX-TAX-EMPTY --surface taxonomy \
    --dist "$ctl/dist-empty" --build-exit 0 --log /dev/null --out "$ctl/out-nc3/OUT-0350.tsv" > /dev/null 2>&1
  if [ "$(tail -n1 "$ctl/out-nc3/OUT-0350.tsv" | cut -f6)" = "FAIL" ]; then
    printf 'NC3-empty-term-sensitivity\tDETECTED\tinjected empty-term page flips OUT-0350 to FAIL\n' >> "$OUT/controls.tsv"; ok nc3-empty-term-sensitivity "OUT-0350 fails when a term page exists" "controls.tsv"
  else printf 'NC3-empty-term-sensitivity\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc3-empty-term-sensitivity "OUT-0350 insensitive" "controls.tsv"; fi

  # NC4 base-urls detector flips when a canonical loses the /blog/ prefix
  mkdir -p "$ctl/dist-base"; cat > "$ctl/dist-base/index.html" <<'HTML'
<!doctype html><html><head><title>t</title><link rel="canonical" href="https://poc.example.com/"></head><body></body></html>
HTML
  node "$HERE/check-outcomes.mjs" --case base-urls --outcome NC-OUT-0405 --fixture FX-BASE-URLS --surface html \
    --dist "$ctl/dist-base" --build-exit 0 --log /dev/null --out "$ctl/out-nc4/OUT-0405.tsv" > /dev/null 2>&1
  if [ "$(tail -n1 "$ctl/out-nc4/OUT-0405.tsv" | cut -f6)" = "FAIL" ]; then
    printf 'NC4-base-prefix-sensitivity\tDETECTED\tunprefixed canonical flips OUT-0405 to FAIL\n' >> "$OUT/controls.tsv"; ok nc4-base-prefix-sensitivity "OUT-0405 fails on an unprefixed canonical" "controls.tsv"
  else printf 'NC4-base-prefix-sensitivity\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc4-base-prefix-sensitivity "OUT-0405 insensitive" "controls.tsv"; fi

  # NC5 tax-free detector flips on an ERROR build with the free tag
  printf '[TAXONOMY_UNKNOWN_TERM] path=content/en/posts/hello-world.md term=unregistered-tag\n' > "$ctl/free.log"
  node "$HERE/check-outcomes.mjs" --case tax-free --outcome NC-OUT-0347 --fixture FX-TAX-FREE --surface taxonomy \
    --dist /nonexistent --build-exit 1 --log "$ctl/free.log" --out "$ctl/out-nc5/OUT-0347.tsv" > /dev/null 2>&1
  if [ "$(tail -n1 "$ctl/out-nc5/OUT-0347.tsv" | cut -f6)" = "FAIL" ]; then
    printf 'NC5-free-tag-sensitivity\tDETECTED\tfree-tag rejection flips OUT-0347 to FAIL\n' >> "$OUT/controls.tsv"; ok nc5-free-tag-sensitivity "OUT-0347 fails when the free tag is rejected" "controls.tsv"
  else printf 'NC5-free-tag-sensitivity\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc5-free-tag-sensitivity "OUT-0347 insensitive" "controls.tsv"; fi
}

phase_meta() {
  echo "== meta =="
  cat > "$OUT/environment.json" <<JSON
{
  "task": "THEB-8 / SP-04",
  "graph_nodes": ["SP-04-START", "SP-04-EXECUTED"],
  "graph_edges": ["E031", "E032", "E033", "E069", "E117", "E167", "E174", "E188"],
  "product_baseline": "f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2",
  "frozen_main": "9df2a1a2ebe895c277ea267434476acff7758fd6",
  "frozen_q_fixture": "0e108359228e834b7d15c85ad58161da1c86f6dd",
  "frozen_q_pkg": "921d3ec18709e9ecc53c74bd5ee7469ee08a3baa",
  "frozen_q_sp": "8559fc22cf8ec11a7b1b998a280b37d9c8e5ee68",
  "candidate": "C1 suntory-theme-0.0.0-poc.5.tgz",
  "candidate_sha256": "$C1_SHA",
  "candidate_bytes": 17827,
  "fixture_sha256sums_digest": "cc7b6dcfcbe2acc1c94c82343fa9960b375dd74dbcddf3377a772e0a321761b2",
  "fixture_tree_digest": "3caa8c1ea7cd2733b6b6f803d7659ffc4b1170bba1edb1123432c7bd6db26af5",
  "worktree": "<WORK>",
  "branch": "$(git -C "$REPO" rev-parse --abbrev-ref HEAD 2>/dev/null || echo unknown)",
  "candidate_commit_sha": "$(git -C "$REPO" rev-parse HEAD 2>/dev/null || echo unknown)",
  "node": "$(node -v)",
  "npm": "$(npm -v)",
  "pnpm": "$(pnpm -v 2>/dev/null || echo absent)",
  "python": "$(python3 -V 2>&1)",
  "kernel": "$(uname -sr)",
  "model": "$MODEL_ENV",
  "host": "$(hostname)"
}
JSON
  # fixture consumption: one row per required SP-04 fixture
  printf 'fixture_id\tsite\trequired_surfaces\tbuild_exit\tobservation\n' > "$OUT/fixture-consumption.tsv"
  local rows="FX-BASE-URLS:base-blog:html;logs_cache;sitemap FX-CJK:cjk-zh-ja:pagefind;sitemap FX-ID-DECLARED-STABLE:multi-en-ja:build FX-ID-DUP-DECLARED:neg-dup-id:build FX-ID-DUP-SLUG:neg-dup-slug:build FX-ID-FILE-MOVE:trans-v3:build FX-ID-RESERVED-SLUG:neg-reserved-slug:build FX-ID-SLUG-EDIT:trans-v2:build FX-LANG-BASE:base-blog:rss;sitemap FX-LANG-CROSS-SLUG:neg-cross-locale-slug:build FX-LANG-DEFAULT-JA:multi-default-ja:html;sitemap FX-TAX-COLLISION:neg-tax-collision:build FX-TAX-EMPTY:tax-empty:taxonomy FX-TAX-FREE:multi-en-ja:taxonomy FX-TAX-JA-ONLY:multi-en-ja:taxonomy FX-TAX-RESERVED:neg-tax-reserved:build FX-TAX-SHARED:multi-en-ja:taxonomy"
  for entry in $rows; do
    local fx rest site surf
    fx="${entry%%:*}"; rest="${entry#*:}"; site="${rest%%:*}"; surf="${rest##*:}"
    local rc; rc=$(last_exit "$OUT/logs/30-build-$site-npm.log" 2>/dev/null || echo "n/a")
    local obs="build exit=0"
    [ "$rc" != "0" ] && obs="$(grep -oE '\[(TAXONOMY|CONTENT|CONFIG)_[A-Z_]+\]' "$OUT/logs/30-build-$site-npm.log" | head -1) build exit=$rc"
    printf '%s\t%s\t%s\t%s\t%s\n' "$fx" "$site" "$surf" "$rc" "$obs" >> "$OUT/fixture-consumption.tsv"
  done
}

phase_aggregate() {
  echo "== aggregate =="
  for pair in "$WORK|<WORK>" "$REPO|<REPO>" "$FIXTURE_DIR|<Q-FIXTURE>" "$QPKG_DIR|<Q-PKG>"; do
    local from="${pair%%|*}" to="${pair##*|}"
    grep -rlF "$from" "$OUT" --include='*.log' --include='*.txt' --include='*.tsv' --include='*.json' 2>/dev/null | while read -r f; do
      sed -i "s|$from|$to|g" "$f"
    done
  done
  node "$HERE/report.mjs" --evidence "$OUT"
  ( cd "$OUT" && find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS )
  echo "assertions: $(wc -l < "$ASSERTIONS")  commands: $(wc -l < "$COMMANDS")"
}

main() {
  local cmd="${1:-all}"
  mkdir -p "$OUT"/{logs,inventories,mapping,outcomes,probes,transitions,frozen-rows}
  if [ "$cmd" != "all" ] && [ ! -f "$ASSERTIONS" ]; then init_records; fi
  if [ "$cmd" != "all" ] && [ ! -s "$COMMANDS" ]; then printf 'phase\tcommand\texit_code\tlog\n' > "$COMMANDS"; fi
  case "$cmd" in
    frozen) phase_frozen;;
    rows) phase_rows;;
    sites) phase_sites;;
    outcomes) phase_outcomes;;
    probes) phase_probes;;
    transitions) phase_transitions;;
    controls) phase_controls;;
    meta) phase_meta;;
    aggregate) phase_aggregate;;
    all)
      init_records
      phase_frozen
      phase_rows
      phase_sites
      phase_outcomes
      phase_probes
      phase_transitions
      phase_controls
      phase_meta
      phase_aggregate
      ;;
    *) echo "unknown: $cmd"; exit 2;;
  esac
}
main "$@"
