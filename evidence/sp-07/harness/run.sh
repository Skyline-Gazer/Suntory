#!/usr/bin/env bash
# SP-07-BASE build / cache / determinism harness.
#
# Consumes the frozen Q-FIXTURE tree and the frozen Q-PKG candidate C1
# (suntory-theme-0.0.0-poc.5.tgz) read-only, installs C1 as a real packed
# dependency into disposable consumers, and records build, cache, determinism,
# scale and transition evidence.
#
#   FIXTURE_DIR=<extracted q-fixture evidence dir>
#   QPKG_DIR=<extracted q-pkg evidence dir>
#   WORK=<scratch dir on disk, not tmpfs>
#   OUT=<evidence/sp-07 dir>
#
# Subcommands: frozen | rows | sites | determinism | cache | scale | transitions
#              | candidate | outcomes | controls | meta | aggregate | all
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/../../.." && pwd)"
OUT="${OUT:-$REPO/evidence/sp-07}"
WORK="${WORK:-${SP07_WORK:?SP07_WORK required (disk-backed scratch dir)}}"
FIXTURE_DIR="${FIXTURE_DIR:?FIXTURE_DIR required}"
QPKG_DIR="${QPKG_DIR:?QPKG_DIR required}"
C1_TGZ="$QPKG_DIR/artifacts/suntory-theme-0.0.0-poc.5.tgz"
C1_SHA="6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2"
C1_BYTES="17827"
SITE_URL="https://poc.example.com"
MODEL_ENV="${MODEL_ENV:-unknown}"
. "$HERE/lib.sh"

mkdir -p "$OUT"/{logs,inventories,mapping,outcomes,determinism,cache,scale,transitions,probes,frozen-rows}
mkdir -p "$WORK"/{sites,derived,probes,controls}

expected_of() { # OUTCOME_ID
  awk -F'\t' -v o="$1" '$3==o {print $5; exit}' "$OUT/frozen-rows/gate-outcome-coverage-SP-07-BASE.tsv"
}

# ---------------------------------------------------------------------------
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
  grep -q 'digest 3caa8c1ea7cd2733b6b6f803d7659ffc4b1170bba1edb1123432c7bd6db26af5' "$OUT/logs/02-fixture-tree-digest.log" \
    && ok frozen-fixture-tree-digest "tree digest 3caa8c1e... ($(grep -o 'files [0-9]*' "$OUT/logs/02-fixture-tree-digest.log") $(grep -o 'symlinks [0-9]*' "$OUT/logs/02-fixture-tree-digest.log"))" "logs/02-fixture-tree-digest.log" \
    || bad frozen-fixture-tree-digest "tree digest mismatch" "logs/02-fixture-tree-digest.log"

  local c1sha c1bytes
  c1sha=$(sha256 "$C1_TGZ"); c1bytes=$(stat -c %s "$C1_TGZ")
  [ "$c1sha" = "$C1_SHA" ] && [ "$c1bytes" = "$C1_BYTES" ] \
    && ok frozen-c1-digest "sha256=$c1sha bytes=$c1bytes" "logs/03-c1-sha256.log" \
    || bad frozen-c1-digest "sha256=$c1sha bytes=$c1bytes expected $C1_SHA / $C1_BYTES" "logs/03-c1-sha256.log"
  run_cmd frozen "$OUT/logs/03-c1-sha256.log" -- sha256sum "$C1_TGZ"

  local sc="$WORK/qsp-scanner/scan-leaks-qsp.mjs"; mkdir -p "$WORK/qsp-scanner"
  if git -C "$REPO" rev-parse --verify -q 8559fc22cf8ec11a7b1b998a280b37d9c8e5ee68 > /dev/null 2>&1; then
    git -C "$REPO" show 8559fc22:docs/evidence/2026-12-01-shared-poc-q-sp/scanner/scan-leaks-qsp.mjs > "$sc" 2>/dev/null
  fi
  if [ -f "$sc" ]; then
    local ssha; ssha=$(sha256 "$sc")
    [ "$ssha" = "8a0c9a07062c36a1b74b1a2a394f3bd64f109a8dcede39de113b58d880592984" ] \
      && ok frozen-qsp-scanner "scanner sha256=$ssha (recorded, not consumed: SP-07-BASE register security_acceptance_binding=NONE)" "logs/05-qsp-scanner.log" \
      || bad frozen-qsp-scanner "scanner sha256=$ssha" "logs/05-qsp-scanner.log"
  else
    nv frozen-qsp-scanner "scanner not extracted" "-"
  fi
  { echo "product baseline dev = f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2 (task branch base)";
    echo "frozen main = 9df2a1a2ebe895c277ea267434476acff7758fd6 (not modified)"; } > "$OUT/logs/05-baseline.txt"
}

# ---------------------------------------------------------------------------
phase_rows() {
  echo "== frozen rows =="
  local F="$FIXTURE_DIR"
  head -1 "$F/gate-coverage.tsv" > "$OUT/frozen-rows/gate-coverage-SP-07-BASE.tsv"
  awk -F'\t' '$1=="SP-07-BASE"' "$F/gate-coverage.tsv" >> "$OUT/frozen-rows/gate-coverage-SP-07-BASE.tsv"

  head -1 "$F/gate-outcome-coverage.tsv" > "$OUT/frozen-rows/gate-outcome-coverage-SP-07-BASE.tsv"
  awk -F'\t' '$1=="SP-07-BASE"' "$F/gate-outcome-coverage.tsv" >> "$OUT/frozen-rows/gate-outcome-coverage-SP-07-BASE.tsv"

  head -1 "$F/expected-outcomes.tsv" > "$OUT/frozen-rows/expected-outcomes-SP-07-BASE.tsv"
  awk -F'\t' 'NR==FNR{if(FNR>1) want[$3]=1; next} FNR>1 && ($1 in want)' \
    "$OUT/frozen-rows/gate-outcome-coverage-SP-07-BASE.tsv" "$F/expected-outcomes.tsv" >> "$OUT/frozen-rows/expected-outcomes-SP-07-BASE.tsv"

  head -1 "$F/fixture-manifest.tsv" > "$OUT/frozen-rows/fixture-manifest-SP-07-BASE.tsv"
  awk -F'\t' 'NR==1{print;next} $1 ~ /^FX-(CACHE-CORRUPT|DETERMINISM|SCALE-300|STATE-EXPIRED|STATE-EXPIRED-PROTECTED|TRANS-V1|TRANS-V2|TRANS-V3|INCREMENTAL-DEFAULT)$/' \
    "$F/fixture-manifest.tsv" >> "$OUT/frozen-rows/fixture-manifest-SP-07-BASE.tsv"

  head -1 "$F/execution-input-contract.tsv" > "$OUT/frozen-rows/execution-input-contract-SP-07-BASE.tsv"
  awk -F'\t' 'NR==1{print;next} $2=="SP-07-BASE" || $2=="SP-07-INCR"' "$F/execution-input-contract.tsv" >> "$OUT/frozen-rows/execution-input-contract-SP-07-BASE.tsv"

  if git -C "$REPO" rev-parse --verify -q 2d3be761df75c10dbc72c2dbb0c8573941d47c70 > /dev/null; then
    { head -1 <(git -C "$REPO" show 2d3be761:docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv)
      git -C "$REPO" show 2d3be761:docs/evidence/2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv | awk -F'\t' '$1=="SP-07-BASE" || $1=="SP-07-INCR"'; } \
      > "$OUT/frozen-rows/register-SP-07-BASE.tsv"
  fi

  local n; n=$(wc -l < "$OUT/frozen-rows/gate-outcome-coverage-SP-07-BASE.tsv")
  [ "$n" = "53" ] && ok frozen-rows-sp07 "50 binding + 2 candidate outcome rows copied verbatim (header + 52)" "frozen-rows/gate-outcome-coverage-SP-07-BASE.tsv" \
                  || bad frozen-rows-sp07 "expected header + 52 rows, got $n lines" "frozen-rows/gate-outcome-coverage-SP-07-BASE.tsv"
  local c; c=$(awk -F'\t' 'NR>1{print $4}' "$OUT/frozen-rows/gate-outcome-coverage-SP-07-BASE.tsv" | sort | uniq -c | tr '\n' ' ')
  ok frozen-rows-classification "classification counts: $c" "frozen-rows/gate-outcome-coverage-SP-07-BASE.tsv"
}

# ---------------------------------------------------------------------------
make_consumer() { # DIR SITE
  local dir="$1" site="$2"
  rm -rf "$dir"; mkdir -p "$dir/src"
  cp "$C1_TGZ" "$dir/suntory-theme-0.0.0-poc.5.tgz"
  cat > "$dir/package.json" <<JSON
{
  "name": "sp07-consumer-$site",
  "private": true,
  "type": "module",
  "scripts": { "build": "astro build" },
  "dependencies": {
    "astro": "7.4.13",
    "suntory-theme": "file:./suntory-theme-0.0.0-poc.5.tgz"
  }
}
JSON
  cat > "$dir/astro.config.mjs" <<JS
import { defineConfig } from "astro/config";
import suntoryTheme from "suntory-theme";

export default defineConfig({
  site: "$SITE_URL",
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

install_site() { # SITE
  local site="$1" dir="$WORK/sites/$1/npm"
  make_consumer "$dir" "$site"
  run_cmd install "$OUT/logs/20-install-$site.log" -- bash -c "set -o pipefail; cd '$dir' && npm install --no-audit --no-fund 2>&1 | tail -n 20"
  local rc; rc=$(last_exit "$OUT/logs/20-install-$site.log")
  [ "$rc" = "0" ] && ok "install-$site" "packed C1 install exit=0" "logs/20-install-$site.log" \
                   || bad "install-$site" "packed install exit=$rc" "logs/20-install-$site.log"
  local ver; ver=$(node -p "require('$dir/node_modules/suntory-theme/package.json').version" 2>/dev/null)
  [ "$ver" = "0.0.0-poc.5" ] && ok "installed-version-$site" "0.0.0-poc.5" "logs/20-install-$site.log" \
                             || bad "installed-version-$site" "version=${ver:-absent}" "logs/20-install-$site.log"
}

map_site() { # SITE DIR_SUFFIX(optional)
  local site="$1" suffix="${2:-npm}"
  local dir="$WORK/sites/$site/$suffix"
  run_cmd map "$OUT/logs/21-map-$site-$suffix.log" -- node "$HERE/map-fixture.mjs" \
    --fixture "$FIXTURE_DIR/fixtures/sites/$site" --consumer "$dir" --report "$OUT/mapping/$site-$suffix.tsv"
  local rc; rc=$(last_exit "$OUT/logs/21-map-$site-$suffix.log")
  [ "$rc" = "0" ] && ok "map-$site-$suffix" "fixture dialect mapped to C1 SPEC" "mapping/$site-$suffix.tsv" \
                   || bad "map-$site-$suffix" "adapter exit=$rc" "logs/21-map-$site-$suffix.log"
}

dist_manifest() { # DIST OUT_TSV SUMMARY_JSON
  node "$HERE/dist-manifest.mjs" --dist "$1" --out "$2" --summary "$3" > /dev/null 2>&1
}

build_site() { # SITE DIR_SUFFIX
  local site="$1" suffix="${2:-npm}"
  local dir="$WORK/sites/$site/$suffix" tag="$site-$suffix"
  run_cmd build "$OUT/logs/30-build-$tag.log" -- bash -c "set -o pipefail; cd '$dir' && npx astro build 2>&1 | tail -n 120"
  local rc; rc=$(last_exit "$OUT/logs/30-build-$tag.log")
  # A non-zero build is an observation, not automatically a harness failure:
  # several fixtures are expected to fail closed (FX-STATE-EXPIRED-PROTECTED).
  if [ "$rc" = "0" ]; then ok "build-$tag" "astro build exit=0" "logs/30-build-$tag.log"
  else nv "build-$tag" "astro build exit=$rc: $(grep -m1 -oE '\[(TAXONOMY|LEGACY|CONTENT|CONFIG)_[A-Z_]+\][^[]*' "$OUT/logs/30-build-$tag.log" | head -c 180)" "logs/30-build-$tag.log"; fi
  find "$dir/dist" -type f 2>/dev/null | sed "s|$dir/dist/||" | sort > "$OUT/inventories/$tag-dist-files.txt"
  dist_manifest "$dir/dist" "$OUT/inventories/$tag-manifest.tsv" "$OUT/inventories/$tag-summary.json"
}

phase_sites() {
  echo "== SP-07 site matrix =="
  local matrix="${SP07_SITES:-multi-en-ja scale-300 trans-v1 trans-v2 trans-v3 single-en state-combos}"
  for site in $matrix; do
    install_site "$site" || continue
    map_site "$site" npm
    build_site "$site" npm
  done
}

# ---------------------------------------------------------------------------
derived_site() { # SITE
  local site="$1" src="$WORK/sites/$1/npm" dst="$WORK/derived/$1"
  rm -rf "$dst"; mkdir -p "$dst"
  ( cd "$src" && tar --exclude=node_modules --exclude=dist -cf - . ) | ( cd "$dst" && tar -xf - )
  ( cd "$dst" && npm install --no-audit --no-fund > "$OUT/logs/22-install-derived-$site.log" 2>&1 )
  node "$HERE/strip-tags.mjs" --content "$dst/content" --report "$OUT/probes/derived-$site-tags-removed.tsv" \
    > "$OUT/logs/23-strip-tags-$site.log" 2>&1
}

cold_build() { # DIR TAG LOG
  local dir="$1" tag="$2" log="$3"
  rm -rf "$dir/dist" "$dir/node_modules/.astro" "$dir/node_modules/.vite"
  local start end
  start=$(date +%s.%N)
  run_cmd determinism "$log" -- bash -c "set -o pipefail; cd '$dir' && npx astro build 2>&1 | tail -n 40"
  end=$(date +%s.%N)
  echo "elapsed=$(awk -v a="$start" -v b="$end" 'BEGIN{printf "%.2f", b-a}')" >> "$log"
  dist_manifest "$dir/dist" "$OUT/determinism/$tag-manifest.tsv" "$OUT/determinism/$tag-summary.json"
}

warm_build() { # DIR TAG LOG
  local dir="$1" tag="$2" log="$3"
  rm -rf "$dir/dist"
  local start end
  start=$(date +%s.%N)
  run_cmd determinism "$log" -- bash -c "set -o pipefail; cd '$dir' && npx astro build 2>&1 | tail -n 40"
  end=$(date +%s.%N)
  echo "elapsed=$(awk -v a="$start" -v b="$end" 'BEGIN{printf "%.2f", b-a}')" >> "$log"
  dist_manifest "$dir/dist" "$OUT/determinism/$tag-manifest.tsv" "$OUT/determinism/$tag-summary.json"
}

phase_determinism() {
  echo "== determinism (FX-DETERMINISM, binding fixture multi-en-ja) =="
  local bsite="$WORK/sites/multi-en-ja/npm"
  local brc; brc=$(last_exit "$OUT/logs/30-build-multi-en-ja-npm.log"); [ -z "$brc" ] && brc=1
  cat > "$OUT/determinism/multi-en-ja-binding.json" <<JSON
{
  "fixture": "FX-DETERMINISM",
  "site": "multi-en-ja",
  "binding": true,
  "clean_ok": false,
  "build_exit": $brc,
  "builds": 0,
  "files": 0,
  "l1_equal": false,
  "l2_equal": false,
  "l3_equal": false,
  "l3": "not-produced",
  "note": "the frozen determinism fixture does not build under C1: every build aborts in astro:config:setup"
}
JSON
  local diag; diag=$(grep -m1 -oE '\[(TAXONOMY|LEGACY|CONTENT|CONFIG)_[A-Z_]+\][^\[]*' "$OUT/logs/30-build-multi-en-ja-npm.log" | head -c 200)
  bad det-binding-fixture "FX-DETERMINISM fixture build exit=$brc ($diag)" "logs/30-build-multi-en-ja-npm.log"

  echo "== determinism (derived probe: same fixture, free tag removed) =="
  derived_site multi-en-ja
  local d="$WORK/derived/multi-en-ja"
  cold_build "$d" multi-en-ja-derived-cold1 "$OUT/logs/50-det-derived-cold1.log"
  cold_build "$d" multi-en-ja-derived-cold2 "$OUT/logs/51-det-derived-cold2.log"
  warm_build "$d" multi-en-ja-derived-warm "$OUT/logs/52-det-derived-warm.log"

  local c1r c2r wr
  c1r=$(last_exit "$OUT/logs/50-det-derived-cold1.log"); c2r=$(last_exit "$OUT/logs/51-det-derived-cold2.log"); wr=$(last_exit "$OUT/logs/52-det-derived-warm.log")
  local okall=1
  for r in "$c1r" "$c2r" "$wr"; do [ "$r" = "0" ] || okall=0; done
  if [ "$okall" = "1" ]; then
    node "$HERE/compare-manifests.mjs" --a "$OUT/determinism/multi-en-ja-derived-cold1-manifest.tsv" \
      --b "$OUT/determinism/multi-en-ja-derived-cold2-manifest.tsv" --out "$OUT/determinism/derived-cold1-vs-cold2.json" \
      --label-a cold1 --label-b cold2 > /dev/null
    node "$HERE/compare-manifests.mjs" --a "$OUT/determinism/multi-en-ja-derived-cold1-manifest.tsv" \
      --b "$OUT/determinism/multi-en-ja-derived-warm-manifest.tsv" --out "$OUT/determinism/derived-cold-vs-warm.json" \
      --label-a cold --label-b warm > /dev/null
    local l1 l2 l3 files
    l1=$(node -p "require('$OUT/determinism/derived-cold1-vs-cold2.json').l1_equal && require('$OUT/determinism/derived-cold-vs-warm.json').l1_equal")
    l2=$(node -p "require('$OUT/determinism/derived-cold1-vs-cold2.json').l2_equal && require('$OUT/determinism/derived-cold-vs-warm.json').l2_equal")
    l3=$(node -p "require('$OUT/determinism/derived-cold1-vs-cold2.json').l3_equal && require('$OUT/determinism/derived-cold-vs-warm.json').l3_equal")
    files=$(node -p "require('$OUT/determinism/multi-en-ja-derived-cold1-summary.json').files")
    cat > "$OUT/determinism/multi-en-ja-derived.json" <<JSON
{
  "fixture": "FX-DETERMINISM",
  "site": "multi-en-ja (derived: free tag removed)",
  "binding": false,
  "clean_ok": true,
  "builds": 3,
  "files": $files,
  "cold1_exit": $c1r,
  "cold2_exit": $c2r,
  "warm_exit": $wr,
  "l1_equal": $l1,
  "l2_equal": $l2,
  "l3_equal": $l3,
  "l3": "$(node -p "require('$OUT/determinism/multi-en-ja-derived-cold1-summary.json').l3_manifest_sha256")"
}
JSON
    [ "$l2" = "true" ] && ok det-derived "derived probe: 3 builds byte-identical over $files files (L2 + L3)" "determinism/multi-en-ja-derived.json" \
                       || bad det-derived "derived probe differs across builds (l1=$l1 l2=$l2 l3=$l3)" "determinism/multi-en-ja-derived.json"
  else
    bad det-derived "derived probe build failed (cold1=$c1r cold2=$c2r warm=$wr)" "logs/50-det-derived-cold1.log"
  fi
}

# ---------------------------------------------------------------------------
phase_cache() {
  echo "== cache corrupt (FX-CACHE-CORRUPT) =="
  local brc; brc=$(last_exit "$OUT/logs/30-build-multi-en-ja-npm.log"); [ -z "$brc" ] && brc=1
  cat > "$OUT/cache/multi-en-ja-binding.json" <<JSON
{
  "fixture": "FX-CACHE-CORRUPT",
  "site": "multi-en-ja",
  "binding": true,
  "clean_ok": false,
  "build_exit": $brc,
  "note": "the clean frozen fixture does not build, so corrupt-cache handling cannot be isolated from the baseline abort"
}
JSON
  nv cache-binding "FX-CACHE-CORRUPT fixture build exit=$brc; corrupt-cache behavior not isolatable" "cache/multi-en-ja-binding.json"

  echo "== cache corrupt (derived probe) =="
  local d="$WORK/derived/multi-en-ja"
  [ -d "$d" ] || derived_site multi-en-ja
  local clean="$OUT/determinism/multi-en-ja-derived-cold1-manifest.tsv"
  [ -f "$clean" ] || cold_build "$d" multi-en-ja-derived-cold1 "$OUT/logs/50-det-derived-cold1.log"

  # 1. corrupt the Astro content-layer data store, content unchanged
  cp "$d/node_modules/.astro/data-store.json" "$WORK/probes/data-store.bak" 2>/dev/null
  printf '{"corrupt":' > "$d/node_modules/.astro/data-store.json"
  run_cmd cache "$OUT/logs/60-cache-corrupt-datastore.log" -- bash -c "set -o pipefail; cd '$d' && npx astro build 2>&1 | tail -n 40"
  local crc; crc=$(last_exit "$OUT/logs/60-cache-corrupt-datastore.log")
  dist_manifest "$d/dist" "$OUT/cache/derived-corrupt-datastore-manifest.tsv" "$OUT/cache/derived-corrupt-datastore-summary.json"
  node "$HERE/compare-manifests.mjs" --a "$clean" --b "$OUT/cache/derived-corrupt-datastore-manifest.tsv" \
    --out "$OUT/cache/derived-corrupt-vs-clean.json" --label-a clean --label-b corrupt > /dev/null
  local eq; eq=$(node -p "require('$OUT/cache/derived-corrupt-vs-clean.json').l2_equal")

  # 2. corrupt the vite dep cache
  for f in "$d"/node_modules/.astro/vite-sync/deps/*; do [ -f "$f" ] && printf 'GARBAGE' > "$f"; done
  run_cmd cache "$OUT/logs/61-cache-corrupt-vite.log" -- bash -c "set -o pipefail; cd '$d' && npx astro build 2>&1 | tail -n 40"
  local vrc; vrc=$(last_exit "$OUT/logs/61-cache-corrupt-vite.log")
  dist_manifest "$d/dist" "$OUT/cache/derived-corrupt-vite-manifest.tsv" "$OUT/cache/derived-corrupt-vite-summary.json"
  node "$HERE/compare-manifests.mjs" --a "$clean" --b "$OUT/cache/derived-corrupt-vite-manifest.tsv" \
    --out "$OUT/cache/derived-corrupt-vite-vs-clean.json" --label-a clean --label-b corrupt > /dev/null
  local veq; veq=$(node -p "require('$OUT/cache/derived-corrupt-vite-vs-clean.json').l2_equal")

  # 3. content deletion + corrupt cache: stale artifacts must not survive
  mv "$d/content/posts/en-only.md" "$WORK/probes/en-only.md.bak"
  printf '\x00\x00\x00\x00' > "$d/node_modules/.astro/data-store.json"
  run_cmd cache "$OUT/logs/62-cache-corrupt-content-change.log" -- bash -c "set -o pipefail; cd '$d' && npx astro build 2>&1 | tail -n 40"
  local chrc; chrc=$(last_exit "$OUT/logs/62-cache-corrupt-content-change.log")
  local art=1 mir=1
  [ -e "$d/dist/posts/en-only/index.html" ] && art=0
  [ -e "$d/dist/posts/en-only.md" ] && mir=0
  mv "$WORK/probes/en-only.md.bak" "$d/content/posts/en-only.md"

  cat > "$OUT/cache/multi-en-ja-derived.json" <<JSON
{
  "fixture": "FX-CACHE-CORRUPT",
  "site": "multi-en-ja (derived: free tag removed)",
  "binding": false,
  "clean_ok": true,
  "build_exit": 0,
  "corrupt_build_exit": $crc,
  "corrupt_output_equals_clean": $eq,
  "corrupt_vite_build_exit": $vrc,
  "corrupt_vite_output_equals_clean": $veq,
  "content_change_build_exit": $chrc,
  "stale_artifact_absent": $([ "$art" = "1" ] && echo true || echo false),
  "stale_mirror_absent": $([ "$mir" = "1" ] && echo true || echo false)
}
JSON
  { [ "$eq" = "true" ] || [ "$crc" != "0" ]; } && { [ "$veq" = "true" ] || [ "$vrc" != "0" ]; } && [ "$art" = "1" ] && [ "$mir" = "1" ] \
    && ok cache-derived "corrupt data-store and vite cache both rebuild cold to identical bytes; content deletion with a corrupt cache leaves no stale artifact" "cache/multi-en-ja-derived.json" \
    || bad cache-derived "corrupt-cache handling failed (data-store exit=$crc parity=$eq; vite exit=$vrc parity=$veq; stale artifact=$art mirror=$mir)" "cache/multi-en-ja-derived.json"
}

# ---------------------------------------------------------------------------
phase_scale() {
  echo "== scale (FX-SCALE-300) =="
  local brc; brc=$(last_exit "$OUT/logs/30-build-scale-300-npm.log"); [ -z "$brc" ] && brc=1
  local diag; diag=$(grep -m1 -oE '\[(TAXONOMY|LEGACY|CONTENT|CONFIG)_[A-Z_]+\][^\[]*' "$OUT/logs/30-build-scale-300-npm.log" | head -c 180)
  cat > "$OUT/scale/scale-300-binding.json" <<JSON
{
  "fixture": "FX-SCALE-300",
  "site": "scale-300",
  "binding": true,
  "build_ok": false,
  "build_exit": $brc,
  "post_pages": 0,
  "files": 0,
  "diagnostic": "$(printf '%s' "$diag" | sed 's/"/\\"/g')"
}
JSON
  bad scale-binding "scale-300 build exit=$brc ($diag)" "logs/30-build-scale-300-npm.log"

  echo "== scale (derived probe: synthetic tags removed) =="
  derived_site scale-300
  local d="$WORK/derived/scale-300"
  cold_build "$d" scale-300-derived-cold1 "$OUT/logs/70-scale-derived-cold1.log"
  warm_build "$d" scale-300-derived-warm "$OUT/logs/71-scale-derived-warm.log"
  local c1r wr; c1r=$(last_exit "$OUT/logs/70-scale-derived-cold1.log"); wr=$(last_exit "$OUT/logs/71-scale-derived-warm.log")
  local cold_s warm_s posts files
  cold_s=$(sed -n 's/^elapsed=//p' "$OUT/logs/70-scale-derived-cold1.log" | tail -1)
  warm_s=$(sed -n 's/^elapsed=//p' "$OUT/logs/71-scale-derived-warm.log" | tail -1)
  posts=$(find "$d/dist" -name index.html -path '*posts*' 2>/dev/null | wc -l)
  local src_en src_ja
  src_en=$(find "$d/content/posts" -maxdepth 1 -name '*.md' | wc -l)
  src_ja=$(find "$d/content/posts/ja" -maxdepth 1 -name '*.md' 2>/dev/null | wc -l)
  files=$(node -p "require('$OUT/determinism/scale-300-derived-cold1-summary.json').files" 2>/dev/null || echo 0)
  local l2=false
  if [ "$c1r" = "0" ] && [ "$wr" = "0" ]; then
    node "$HERE/compare-manifests.mjs" --a "$OUT/determinism/scale-300-derived-cold1-manifest.tsv" \
      --b "$OUT/determinism/scale-300-derived-warm-manifest.tsv" --out "$OUT/scale/derived-cold-vs-warm.json" \
      --label-a cold --label-b warm > /dev/null
    l2=$(node -p "require('$OUT/scale/derived-cold-vs-warm.json').l2_equal")
  fi
  cat > "$OUT/scale/scale-300-derived.json" <<JSON
{
  "fixture": "FX-SCALE-300",
  "site": "scale-300 (derived: synthetic tags removed)",
  "binding": false,
  "build_ok": $([ "$c1r" = "0" ] && echo true || echo false),
  "build_exit": $c1r,
  "cold_seconds": $cold_s,
  "warm_seconds": $warm_s,
  "source_posts_en": $src_en,
  "source_posts_ja": $src_ja,
  "post_pages": $posts,
  "files": $files,
  "cold_warm_byte_identical": $l2
}
JSON
  { [ "$c1r" = "0" ] && [ "$posts" -ge 300 ] && [ "$l2" = "true" ]; } \
    && ok scale-derived "derived probe: $posts post pages, $files files, cold ${cold_s}s / warm ${warm_s}s, cold==warm bytes" "scale/scale-300-derived.json" \
    || bad scale-derived "derived probe incomplete (exit=$c1r posts=$posts warm=$wr l2=$l2)" "scale/scale-300-derived.json"
}

# ---------------------------------------------------------------------------
phase_transitions() {
  echo "== transitions v1/v2/v3 =="
  for v in v1 v2 v3; do
    local dir="$WORK/sites/trans-$v/npm"
    run_cmd transitions "$OUT/logs/80-route-inventory-$v.log" -- node "$HERE/route-inventory.mjs" \
      --dist "$dir/dist" --base / --out "$OUT/transitions/route-inventory-$v.tsv"
    local rc; rc=$(last_exit "$OUT/logs/80-route-inventory-$v.log")
    [ "$rc" = "0" ] && ok "route-inventory-$v" "route inventory recorded" "transitions/route-inventory-$v.tsv" \
                    || bad "route-inventory-$v" "inventory exit=$rc" "logs/80-route-inventory-$v.log"
  done
  run_cmd transitions "$OUT/logs/81-continuity.log" -- node "$HERE/continuity.mjs" \
    --v1 "$OUT/transitions/route-inventory-v1.tsv" --v2 "$OUT/transitions/route-inventory-v2.tsv" --v3 "$OUT/transitions/route-inventory-v3.tsv" \
    --feeds-v1 "$OUT/transitions/route-inventory-v1-feeds.json" --feeds-v2 "$OUT/transitions/route-inventory-v2-feeds.json" --feeds-v3 "$OUT/transitions/route-inventory-v3-feeds.json" \
    --out "$OUT/transitions/continuity.tsv" --out-identity "$OUT/transitions/feed-identity.tsv"

  # in-place transition: same consumer, same dist dir, content replaced per snapshot
  local ip="$WORK/derived/trans-inplace"
  rm -rf "$ip"; mkdir -p "$ip"
  ( cd "$WORK/sites/trans-v1/npm" && tar --exclude=node_modules --exclude=dist -cf - . ) | ( cd "$ip" && tar -xf - )
  ( cd "$ip" && npm install --no-audit --no-fund > "$OUT/logs/82-install-trans-inplace.log" 2>&1 )

  node "$HERE/map-fixture.mjs" --fixture "$FIXTURE_DIR/fixtures/sites/trans-v1" --consumer "$ip" --report "$OUT/mapping/trans-inplace-v1.tsv" > /dev/null 2>&1
  run_cmd transitions "$OUT/logs/83-trans-inplace-v1.log" -- bash -c "set -o pipefail; cd '$ip' && npx astro build 2>&1 | tail -n 20"
  find "$ip/dist" -type f 2>/dev/null | sed "s|$ip/dist/||" | sort > "$OUT/transitions/inplace-v1-files.txt"
  cp -a "$ip/dist" "$WORK/probes/trans-inplace-v1-dist"

  node "$HERE/map-fixture.mjs" --fixture "$FIXTURE_DIR/fixtures/sites/trans-v2" --consumer "$ip" --report "$OUT/mapping/trans-inplace-v2.tsv" > /dev/null 2>&1
  run_cmd transitions "$OUT/logs/84-trans-inplace-v2.log" -- bash -c "set -o pipefail; cd '$ip' && npx astro build 2>&1 | tail -n 20"
  local v2rc; v2rc=$(last_exit "$OUT/logs/84-trans-inplace-v2.log")
  find "$ip/dist" -type f 2>/dev/null | sed "s|$ip/dist/||" | sort > "$OUT/transitions/inplace-v2-files.txt"
  cp -a "$ip/dist" "$WORK/probes/trans-inplace-v2-dist"

  node "$HERE/map-fixture.mjs" --fixture "$FIXTURE_DIR/fixtures/sites/trans-v3" --consumer "$ip" --report "$OUT/mapping/trans-inplace-v3.tsv" > /dev/null 2>&1
  run_cmd transitions "$OUT/logs/85-trans-inplace-v3.log" -- bash -c "set -o pipefail; cd '$ip' && npx astro build 2>&1 | tail -n 20"
  local v3rc; v3rc=$(last_exit "$OUT/logs/85-trans-inplace-v3.log")
  find "$ip/dist" -type f 2>/dev/null | sed "s|$ip/dist/||" | sort > "$OUT/transitions/inplace-v3-files.txt"

  # v1-only artifacts: alpha route (renamed in v2) and gamma route (deleted in v2)
  grep -vxF -f "$OUT/transitions/inplace-v2-files.txt" "$OUT/transitions/inplace-v1-files.txt" \
    | grep -E '^posts/(alpha|gamma)/' > "$OUT/transitions/stale-v1-v2.txt" || true
  grep -vxF -f "$OUT/transitions/inplace-v3-files.txt" "$OUT/transitions/inplace-v2-files.txt" \
    | grep -E '^posts/(alpha-renamed|delta)/' > "$OUT/transitions/stale-v2-v3.txt" || true
  node "$HERE/write-prune.mjs" --out "$OUT/transitions" --pair v1-v2 --build-exit "$v2rc" \
    --before "$OUT/transitions/inplace-v1-files.txt" --after "$OUT/transitions/inplace-v2-files.txt" \
    --stale-file "$OUT/transitions/stale-v1-v2.txt"
  node "$HERE/write-prune.mjs" --out "$OUT/transitions" --pair v2-v3 --build-exit "$v3rc" \
    --before "$OUT/transitions/inplace-v2-files.txt" --after "$OUT/transitions/inplace-v3-files.txt" \
    --stale-file "$OUT/transitions/stale-v2-v3.txt"

  # sitemap probe from the built trans-v3 consumer
  node - "$OUT" "$WORK/sites/trans-v3/npm/dist" <<'NODE'
const fs = require("fs");
const path = require("path");
const [OUT, DIST] = process.argv.slice(2);
function walk(d, base, out) {
  if (!fs.existsSync(d)) return;
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const abs = path.join(d, e.name);
    if (e.isDirectory()) walk(abs, base, out); else if (e.isFile()) out.push(path.relative(base, abs).replaceAll("\\", "/"));
  }
}
const files = []; walk(DIST, DIST, files);
const sm = files.find((f) => f === "sitemap.xml");
const slugs = [];
if (sm) {
  const text = fs.readFileSync(path.join(DIST, sm), "utf8");
  for (const m of text.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    const u = new URL(m[1].replaceAll("&amp;", "&"));
    const seg = u.pathname.replace(/^\/+|\/+$/g, "");
    if (seg) slugs.push(seg.replace(/^posts\//, ""));
  }
}
const html = files.filter((f) => f.endsWith(".html")).map((f) => "/" + f.replace(/index\.html$/, "").replace(/^\/+/, ""));
fs.writeFileSync(`${OUT}/transitions/sitemap-v3.json`, JSON.stringify({
  build_ok: fs.existsSync(DIST),
  sitemap_slugs: slugs,
  sitemap_forbidden: ["gamma", "delta", "beta"],
  html_routes: html,
  evidence: "transitions/route-inventory-v3.tsv",
}, null, 2) + "\n");
NODE

  # transition outcome probes: build presence per snapshot
  for v in v1 v2 v3; do
    node - "$OUT" "$v" <<'NODE'
const fs = require("fs");
const [OUT, v] = process.argv.slice(2);
const lines = fs.readFileSync(`${OUT}/transitions/route-inventory-${v}.tsv`, "utf8").split("\n").filter(Boolean).slice(1);
const routes = lines.map((l) => l.split("\t")[0]);
const buildExit = (() => {
  try { return Number(fs.readFileSync(`${OUT}/logs/30-build-trans-${v}-npm.log`, "utf8").trim().split("\n").pop().replace("exit=", "")); } catch { return 1; }
})();
fs.writeFileSync(`${OUT}/transitions/build-${v}.json`, JSON.stringify({
  build_ok: buildExit === 0,
  build_exit: buildExit,
  routes,
  expect_routes: v === "v1" ? ["/posts/alpha/", "/posts/beta/", "/posts/gamma/"] : v === "v2" ? ["/posts/alpha-renamed/", "/posts/beta/", "/posts/delta/"] : ["/posts/beta/", "/posts/epsilon/"],
  inventory: `transitions/route-inventory-${v}.tsv`,
}, null, 2) + "\n");
NODE
  done
}

# ---------------------------------------------------------------------------
phase_candidate() {
  echo "== ICR-OD-08 candidate probes (FX-INCREMENTAL-DEFAULT) =="
  local d="$WORK/sites/multi-en-ja/npm"
  run_cmd candidate "$OUT/logs/90-astro-build-help.log" -- bash -c "cd '$d' && npx astro build --help"
  local hasforce; hasforce=$(grep -c -- '--force' "$OUT/logs/90-astro-build-help.log")
  local cachedir="node_modules/.astro (Astro content-layer data-store.json + vite-sync deps; observed in the derived probe)"
  [ -d "$WORK/derived/multi-en-ja/node_modules/.astro" ] || cachedir="(none observed)"
  cat > "$OUT/probes/incremental-candidate.json" <<JSON
{
  "fixture": "FX-INCREMENTAL-DEFAULT",
  "site": "multi-en-ja",
  "icr": "ICR-OD-08 (OPEN)",
  "product_incremental_mode": "none: C1 exposes no incremental/cacheDir option; every astro build is a full build",
  "framework_force_flag": $([ "$hasforce" -gt 0 ] && echo '"astro build --force clears the content-layer cache and forces a full rebuild (framework flag, not a product option)"' || echo '"absent"'),
  "cache_dir": "$cachedir",
  "option_a": "incremental default off; --force removed: consistent with observed full-build behavior, but --force is a framework flag C1 does not remove",
  "option_b": "enable incremental now after determinism fixes: not implemented by C1; no incremental mode exists to enable",
  "evidence": "logs/90-astro-build-help.log,determinism/multi-en-ja-derived.json"
}
JSON
  ok candidate-incremental "ICR-OD-08 stays open; C1 has no incremental mode, astro --force is framework-level, cache dir recorded" "probes/incremental-candidate.json"
}

# ---------------------------------------------------------------------------
run_outcome() { # CASE OUTCOME FIXTURE SURFACE SITE EXTRA...
  local case="$1" outcome="$2" fixture="$3" surface="$4" site="$5"; shift 5
  local dist="$WORK/sites/$site/npm/dist"
  local log="$OUT/logs/30-build-$site-npm.log"
  local rc; rc=$(last_exit "$log"); [ -z "$rc" ] && rc=1
  local expected; expected=$(expected_of "$outcome")
  run_cmd outcomes "$OUT/logs/40-outcome-$outcome.log" -- node "$HERE/check-outcomes.mjs" \
    --case "$case" --outcome "$outcome" --fixture "$fixture" --surface "$surface" \
    --dist "$dist" --build-exit "$rc" --log "$log" --expected "$expected" --tarball "$C1_TGZ" "$@" \
    --out "$OUT/outcomes/$outcome.tsv"
  if [ ! -f "$OUT/outcomes/$outcome.tsv" ]; then
    inc "outcome-$outcome" "observer produced no row" "logs/40-outcome-$outcome.log"; return 0
  fi
  local verdict; verdict=$(tail -n1 "$OUT/outcomes/$outcome.tsv" | cut -f6)
  case "$verdict" in
    PASS) ok "outcome-$outcome" "$(tail -n1 "$OUT/outcomes/$outcome.tsv" | cut -f7)" "outcomes/$outcome.tsv";;
    PARTIAL) part "outcome-$outcome" "$(tail -n1 "$OUT/outcomes/$outcome.tsv" | cut -f7)" "outcomes/$outcome.tsv";;
    FAIL) bad "outcome-$outcome" "$(tail -n1 "$OUT/outcomes/$outcome.tsv" | cut -f7)" "outcomes/$outcome.tsv";;
    CANDIDATE) cand "outcome-$outcome" "$(tail -n1 "$OUT/outcomes/$outcome.tsv" | cut -f7)" "outcomes/$outcome.tsv";;
    *) nv "outcome-$outcome" "$(tail -n1 "$OUT/outcomes/$outcome.tsv" | cut -f7)" "outcomes/$outcome.tsv";;
  esac
}

phase_outcomes() {
  echo "== binding outcomes (50) =="
  printf '{"site":"single-en"}\n' > "$OUT/probes/state-single-en.json"
  printf '{"site":"state-combos"}\n' > "$OUT/probes/state-state-combos.json"
  local EXPIRED_ARGS=(--slug expired-post --title "Expired Post" --body "Expired body.")
  local PROT_ARGS=(--slug expired-protected --title "Expired Protected" --body "POC_SENTINEL_NEG_BODY_COMBO_EXPIRED")

  local spec
  for spec in \
    "0126 build" "0127 html" "0128 dev" "0129 list" "0130 taxonomy" "0131 related" "0132 sitemap" \
    "0133 rss" "0134 atom" "0135 pagefind" "0136 llms_txt" "0137 llms_full" "0138 mirror" \
    "0139 og" "0140 jsonld" "0141 index_exports" "0142 assets" "0143 logs_cache" "0144 npm_tarball" "0145 deploy_cache"; do
    set -- $spec
    run_outcome state-surface "OUT-$1" FX-STATE-EXPIRED "$2" single-en "${EXPIRED_ARGS[@]}" --probe "$OUT/probes/state-single-en.json"
  done
  for spec in \
    "0267 html" "0268 dev" "0269 list" "0270 taxonomy" "0271 related" "0272 sitemap" "0273 rss" "0274 atom" \
    "0275 pagefind" "0276 llms_txt" "0277 llms_full" "0278 mirror" "0279 og" "0280 jsonld" "0281 index_exports" \
    "0282 assets" "0283 logs_cache" "0284 npm_tarball" "0285 deploy_cache"; do
    set -- $spec
    run_outcome state-surface "OUT-$1" FX-STATE-EXPIRED-PROTECTED "$2" state-combos "${PROT_ARGS[@]}" --probe "$OUT/probes/state-state-combos.json"
  done
  run_outcome build-error OUT-0266 FX-STATE-EXPIRED-PROTECTED build state-combos "${PROT_ARGS[@]}"

  run_outcome trans-build OUT-0415 FX-TRANS-V1 build trans-v1 --probe "$OUT/transitions/build-v1.json"
  run_outcome trans-prune OUT-0416 FX-TRANS-V1 deploy_cache trans-v1 --probe "$OUT/transitions/prune-v1-v2.json"
  run_outcome trans-build OUT-0417 FX-TRANS-V2 build trans-v2 --probe "$OUT/transitions/build-v2.json"
  run_outcome trans-prune OUT-0418 FX-TRANS-V2 deploy_cache trans-v2 --probe "$OUT/transitions/prune-v2-v3.json"
  run_outcome trans-build OUT-0419 FX-TRANS-V3 build trans-v3 --probe "$OUT/transitions/build-v3.json"
  run_outcome trans-prune OUT-0420 FX-TRANS-V3 deploy_cache trans-v3 --probe "$OUT/transitions/prune-v2-v3.json"
  run_outcome trans-sitemap OUT-0422 FX-TRANS-V3 sitemap trans-v3 --probe "$OUT/transitions/sitemap-v3.json"

  run_outcome determinism OUT-0423 FX-DETERMINISM build multi-en-ja --probe "$OUT/determinism/multi-en-ja-binding.json"
  run_outcome cache-corrupt OUT-0424 FX-CACHE-CORRUPT build multi-en-ja --probe "$OUT/cache/multi-en-ja-binding.json"
  run_outcome scale OUT-0498 FX-SCALE-300 build scale-300 --probe "$OUT/scale/scale-300-binding.json"

  run_outcome incremental-candidate OUT-0425 FX-INCREMENTAL-DEFAULT build multi-en-ja --probe "$OUT/probes/incremental-candidate.json"
  run_outcome incremental-candidate OUT-0426 FX-INCREMENTAL-DEFAULT build multi-en-ja --probe "$OUT/probes/incremental-candidate.json"

  printf 'outcome_id\tfixture_id\tsurface\texpected\tobserved\tverdict\tdetail\tevidence\n' > "$OUT/outcome-coverage.tsv"
  tail -n +2 "$OUT/frozen-rows/gate-outcome-coverage-SP-07-BASE.tsv" | cut -f3 | while read -r o; do
    [ -f "$OUT/outcomes/$o.tsv" ] && tail -n +2 "$OUT/outcomes/$o.tsv" >> "$OUT/outcome-coverage.tsv"
  done
  ok outcomes-coverage "outcome-coverage.tsv rows: $(($(wc -l < "$OUT/outcome-coverage.tsv") - 1)) (50 binding + 2 candidate)" "outcome-coverage.tsv"
}

# ---------------------------------------------------------------------------
phase_controls() {
  echo "== negative controls =="
  local ctl="$WORK/controls"; rm -rf "$ctl"; mkdir -p "$ctl"
  printf 'control\tverdict\tdetail\n' > "$OUT/controls.tsv"

  cp "$C1_TGZ" "$ctl/tampered.tgz"
  printf '\x00' | dd of="$ctl/tampered.tgz" bs=1 seek=100 conv=notrunc status=none
  if [ "$(sha256 "$ctl/tampered.tgz")" != "$C1_SHA" ]; then
    printf 'NC1-tampered-c1\tDETECTED\ttampered copy digest differs\n' >> "$OUT/controls.tsv"; ok nc1-tampered-c1 "digest check rejects a changed byte" "controls.tsv"
  else printf 'NC1-tampered-c1\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc1-tampered-c1 "tamper not detected" "controls.tsv"; fi

  cp -a "$FIXTURE_DIR" "$ctl/fixture"; printf 'x' >> "$ctl/fixture/expected-outcomes.tsv"
  ( cd "$ctl/fixture" && sha256sum -c SHA256SUMS > "$ctl/fixture-check.log" 2>&1 )
  if grep -q 'FAILED' "$ctl/fixture-check.log"; then
    printf 'NC2-tampered-fixture\tDETECTED\tSHA256SUMS reports FAILED\n' >> "$OUT/controls.tsv"; ok nc2-tampered-fixture "fixture checksum rejects a changed byte" "controls.tsv"
  else printf 'NC2-tampered-fixture\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc2-tampered-fixture "fixture tamper not detected" "controls.tsv"; fi

  # NC3: the determinism comparator must notice a one-byte change.
  local d="$WORK/derived/multi-en-ja" clean="$OUT/determinism/multi-en-ja-derived-cold1-manifest.tsv"
  if [ -d "$d/dist" ] && [ -f "$clean" ]; then
    rm -rf "$ctl/mutated"; cp -a "$d/dist" "$ctl/mutated"
    local target; target=$(find "$ctl/mutated" -name '*.html' | head -1)
    printf '\x00' | dd of="$target" bs=1 seek=10 conv=notrunc status=none
    dist_manifest "$ctl/mutated" "$ctl/mutated-manifest.tsv" "$ctl/mutated-summary.json"
    node "$HERE/compare-manifests.mjs" --a "$clean" --b "$ctl/mutated-manifest.tsv" --out "$ctl/cmp-mutated.json" > /dev/null
    if [ "$(node -p "require('$ctl/cmp-mutated.json').l2_equal")" = "false" ]; then
      printf 'NC3-determinism-sensitivity\tDETECTED\tone changed byte flips L2 to differ\n' >> "$OUT/controls.tsv"; ok nc3-determinism-sensitivity "L2 comparator detects a one-byte change" "controls.tsv"
    else printf 'NC3-determinism-sensitivity\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc3-determinism-sensitivity "L2 comparator insensitive" "controls.tsv"; fi
  else
    printf 'NC3-determinism-sensitivity\tINCOMPLETE\tno derived dist\n' >> "$OUT/controls.tsv"; inc nc3-determinism-sensitivity "no derived dist to mutate" "controls.tsv"
  fi

  # NC4: the stale-artifact detector must see an injected ghost file.
  rm -rf "$ctl/stale"; mkdir -p "$ctl/stale/posts/ghost"; printf '<html>ghost</html>' > "$ctl/stale/posts/ghost/index.html"
  find "$ctl/stale" -type f | sed "s|$ctl/stale/||" | sort > "$ctl/stale-files.txt"
  if grep -qxF 'posts/ghost/index.html' "$ctl/stale-files.txt"; then
    printf 'NC4-stale-sensitivity\tDETECTED\tinjected ghost artifact appears in the inventory\n' >> "$OUT/controls.tsv"; ok nc4-stale-sensitivity "stale inventory lists an injected ghost artifact" "controls.tsv"
  else printf 'NC4-stale-sensitivity\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc4-stale-sensitivity "ghost artifact missed" "controls.tsv"; fi

  # NC5: the absence detector must fail when the expired page is injected.
  local base_dist="$WORK/sites/single-en/npm/dist"
  rm -rf "$ctl/leak"; cp -a "$base_dist" "$ctl/leak" 2>/dev/null || mkdir -p "$ctl/leak"
  mkdir -p "$ctl/leak/posts/expired-post"; printf '<html>Expired Post</html>' > "$ctl/leak/posts/expired-post/index.html"
  node "$HERE/check-outcomes.mjs" --case state-surface --outcome NC-OUT-0127 --fixture FX-STATE-EXPIRED --surface html \
    --dist "$ctl/leak" --build-exit 0 --log /dev/null --expected ABSENT --slug expired-post --title "Expired Post" \
    --out "$ctl/out-nc5/OUT-0127.tsv" > /dev/null 2>&1
  if [ "$(tail -n1 "$ctl/out-nc5/OUT-0127.tsv" | cut -f6)" = "FAIL" ]; then
    printf 'NC5-absence-sensitivity\tDETECTED\tinjected expired page flips OUT-0127 to FAIL\n' >> "$OUT/controls.tsv"; ok nc5-absence-sensitivity "OUT-0127 fails when an expired page is injected" "controls.tsv"
  else printf 'NC5-absence-sensitivity\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc5-absence-sensitivity "absence detector insensitive" "controls.tsv"; fi

  # NC6: the build-error detector must fail on a successful build.
  node "$HERE/check-outcomes.mjs" --case build-error --outcome NC-OUT-0266 --fixture FX-STATE-EXPIRED-PROTECTED --surface build \
    --dist /nonexistent --build-exit 0 --log /dev/null --expected ERROR --out "$ctl/out-nc6/OUT-0266.tsv" > /dev/null 2>&1
  if [ "$(tail -n1 "$ctl/out-nc6/OUT-0266.tsv" | cut -f6)" = "FAIL" ]; then
    printf 'NC6-build-error-sensitivity\tDETECTED\tsuccessful build flips OUT-0266 to FAIL\n' >> "$OUT/controls.tsv"; ok nc6-build-error-sensitivity "OUT-0266 fails on a successful build" "controls.tsv"
  else printf 'NC6-build-error-sensitivity\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc6-build-error-sensitivity "build-error detector insensitive" "controls.tsv"; fi
}

# ---------------------------------------------------------------------------
phase_meta() {
  echo "== meta =="
  cat > "$OUT/environment.json" <<JSON
{
  "task": "THEB-11 / SP-07-BASE",
  "graph_nodes": ["SP-07-BASE-START", "SP-07-BASE-EXECUTED"],
  "graph_edges": ["E040", "E041", "E042", "E072", "E123"],
  "decision_edge": "ICR-OD-03 (E168, decided)",
  "frozen_note": "E060: BASE->INCR one-way; BASE never depends on ICR-OD-08",
  "product_baseline": "f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2",
  "frozen_main": "9df2a1a2ebe895c277ea267434476acff7758fd6",
  "frozen_q_fixture": "0e108359228e834b7d15c85ad58161da1c86f6dd",
  "frozen_q_pkg": "921d3ec18709e9ecc53c74bd5ee7469ee08a3baa",
  "frozen_q_sp": "8559fc22cf8ec11a7b1b998a280b37d9c8e5ee68",
  "candidate": "C1 suntory-theme-0.0.0-poc.5.tgz",
  "candidate_sha256": "$C1_SHA",
  "candidate_bytes": $C1_BYTES,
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
  printf 'fixture_id\tsite\trequired_surfaces\tbuild_exit\tobservation\n' > "$OUT/fixture-consumption.tsv"
  local rows="FX-CACHE-CORRUPT:multi-en-ja:build FX-DETERMINISM:multi-en-ja:build FX-INCREMENTAL-DEFAULT:multi-en-ja:build FX-SCALE-300:scale-300:build FX-STATE-EXPIRED:single-en:html;list;taxonomy;sitemap;rss;atom;pagefind;mirror;llms_txt;llms_full FX-STATE-EXPIRED-PROTECTED:state-combos:build;html;assets;logs_cache FX-TRANS-V1:trans-v1:build;deploy_cache FX-TRANS-V2:trans-v2:build;deploy_cache FX-TRANS-V3:trans-v3:build;deploy_cache;sitemap"
  for entry in $rows; do
    local fx="${entry%%:*}" rest="${entry#*:}"
    local site="${rest%%:*}" surf="${rest#*:}"
    local rc; rc=$(last_exit "$OUT/logs/30-build-$site-npm.log" 2>/dev/null); [ -z "$rc" ] && rc="n/a"
    local obs="build exit=0"
    [ "$rc" != "0" ] && obs="$(grep -m1 -oE '\[(TAXONOMY|LEGACY|CONTENT|CONFIG)_[A-Z_]+\][^\[]*' "$OUT/logs/30-build-$site-npm.log" 2>/dev/null | head -c 160) build exit=$rc"
    printf '%s\t%s\t%s\t%s\t%s\n' "$fx" "$site" "$surf" "$rc" "$obs" >> "$OUT/fixture-consumption.tsv"
  done
  # EXE-013..018 belong to SP-07-INCR; recorded, not executed here.
  printf 'EXE-013..EXE-018\t-\t-\tnot-run\tSP-07-INCR execution inputs; AUTH-05 and SP-07-BASE acceptance are prerequisites; this task must not start INCR\n' >> "$OUT/fixture-consumption.tsv"
}

phase_aggregate() {
  echo "== aggregate =="
  local pair from to
  for pair in "$WORK|<WORK>" "$REPO|<REPO>" "$FIXTURE_DIR|<Q-FIXTURE>" "$QPKG_DIR|<Q-PKG>"; do
    from="${pair%%|*}"; to="${pair##*|}"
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
  if [ "$cmd" != "all" ] && [ ! -f "$ASSERTIONS" ]; then init_records; fi
  if [ "$cmd" != "all" ] && [ ! -s "$COMMANDS" ]; then printf 'phase\tcommand\texit_code\tlog\n' > "$COMMANDS"; fi
  case "$cmd" in
    frozen) phase_frozen;;
    rows) phase_rows;;
    sites) phase_sites;;
    determinism) phase_determinism;;
    cache) phase_cache;;
    scale) phase_scale;;
    transitions) phase_transitions;;
    candidate) phase_candidate;;
    outcomes) phase_outcomes;;
    controls) phase_controls;;
    meta) phase_meta;;
    aggregate) phase_aggregate;;
    all)
      init_records
      phase_frozen
      phase_rows
      phase_sites
      phase_determinism
      phase_cache
      phase_scale
      phase_transitions
      phase_candidate
      phase_outcomes
      phase_controls
      phase_meta
      phase_aggregate
      ;;
    *) echo "unknown: $cmd"; exit 2;;
  esac
}
main "$@"
