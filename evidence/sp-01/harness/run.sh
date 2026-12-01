#!/usr/bin/env bash
# SP-01 install / packaging / distribution-boundary harness.
#
# Consumes the frozen Q-FIXTURE tree and the frozen Q-PKG candidate C1
# (suntory-theme-0.0.0-poc.5.tgz) read-only, installs C1 as an actual packed
# dependency, and records assertions, raw logs, inventories and controls.
#
#   FIXTURE_DIR=<extracted q-fixture evidence dir>
#   QPKG_DIR=<extracted q-pkg evidence dir>
#   WORK=<scratch dir>
#   OUT=<evidence/sp-01 dir>
#
# Subcommands: frozen | tarball | sites | outcomes | controls | aggregate | all
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/../../.." && pwd)"
OUT="${OUT:-$REPO/evidence/sp-01}"
WORK="${WORK:-$(mktemp -d "${TMPDIR:-/tmp}/sp01.XXXXXX")}"
FIXTURE_DIR="${FIXTURE_DIR:?FIXTURE_DIR required}"
QPKG_DIR="${QPKG_DIR:?QPKG_DIR required}"
C1_TGZ="$QPKG_DIR/artifacts/suntory-theme-0.0.0-poc.5.tgz"
C1_SHA="6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2"
SITE_URL="https://poc.example.com"
MODEL_ENV="${MODEL_ENV:-${ANTHROPIC_DEFAULT_SONNET_MODEL:-unknown}}"
. "$HERE/lib.sh"

mkdir -p "$OUT"/{logs,inventories,tarball,mapping,outcomes}
gpkg_available() { command -v "$1" >/dev/null 2>&1; }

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
    && ok frozen-c1-digest "sha256=$c1sha bytes=$c1bytes" "tarball/facts.json" \
    || bad frozen-c1-digest "sha256=$c1sha bytes=$c1bytes expected $C1_SHA / 17827" "tarball/facts.json"

  run_cmd frozen "$OUT/logs/03-c1-sha256.log" -- sha256sum "$C1_TGZ"
  { sha256sum "$C1_TGZ"; echo "expected $C1_SHA bytes 17827"; } > "$OUT/logs/04-c1-digest-readback.txt"
}

phase_tarball() {
  echo "== tarball boundary =="
  run_cmd tarball "$OUT/logs/10-tarball-listing.log" -- bash -c "tar -tzf '$C1_TGZ' | sort > '$OUT/tarball/listing.txt' && wc -l < '$OUT/tarball/listing.txt'"
  run_cmd tarball "$OUT/logs/11-tarball-check.log" -- node "$HERE/check-tarball.mjs" \
    --tgz "$C1_TGZ" --listing "$OUT/tarball/listing.txt" --product-package "$REPO/package.json" --out "$OUT/tarball"
  tail -n +2 "$OUT/tarball/tarball-assertions.tsv" | while IFS=$'\t' read -r st id detail ev; do
    case "$st" in PASS) ok "$id" "$detail" "$ev";; FAIL) bad "$id" "$detail" "$ev";; *) nv "$id" "$detail" "$ev";; esac
  done
}

make_consumer() { # DIR SITE MANAGER
  local dir="$1" site="$2" manager="$3"
  rm -rf "$dir"; mkdir -p "$dir/src"
  cp "$C1_TGZ" "$dir/suntory-theme-0.0.0-poc.5.tgz"
  cat > "$dir/package.json" <<JSON
{
  "name": "sp01-consumer-$site-$manager",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "astro build",
    "check": "astro check",
    "dev": "astro dev",
    "preview": "astro preview"
  },
  "dependencies": {
    "astro": "7.4.13",
    "suntory-theme": "file:./suntory-theme-0.0.0-poc.5.tgz"
  },
  "devDependencies": {
    "@astrojs/check": "0.9.12",
    "typescript": "6.0.3"
  }
}
JSON
  cat > "$dir/astro.config.mjs" <<'JS'
import { defineConfig } from "astro/config";
import suntoryTheme from "suntory-theme";

export default defineConfig({
  site: "https://poc.example.com",
  integrations: [suntoryTheme({ configFile: "suntory.config.yaml" })],
});
JS
  cat > "$dir/src/content.config.ts" <<'TS'
// Consumer-owned content collections; the theme supplies the factories.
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

install_site() { # SITE MANAGER
  local site="$1" manager="$2" dir="$WORK/sites/$1/$2" tag="$1-$2"
  make_consumer "$dir" "$site" "$manager"
  echo "== install $tag =="
  if [ "$manager" = "npm" ]; then
    run_cmd install "$OUT/logs/20-install-$tag.log" -- bash -c "set -o pipefail; cd '$dir' && npm install --no-audit --no-fund 2>&1 | tail -n 60"
  else
    run_cmd install "$OUT/logs/20-install-$tag.log" -- bash -c "set -o pipefail; cd '$dir' && pnpm install --reporter=append-only 2>&1 | tail -n 60"
  fi
  local rc; rc=$(last_exit "$OUT/logs/20-install-$tag.log")
  [ "$rc" = "0" ] && ok "install-$tag" "packed install exit=0" "logs/20-install-$tag.log" \
                   || { bad "install-$tag" "packed install exit=$rc" "logs/20-install-$tag.log"; return 1; }

  local inst="$dir/node_modules/suntory-theme"
  if [ -e "$inst" ]; then
    local ver; ver=$(node -p "require('$inst/package.json').version" 2>/dev/null)
    [ "$ver" = "0.0.0-poc.5" ] && ok "installed-version-$tag" "0.0.0-poc.5" "logs/20-install-$tag.log" \
                               || bad "installed-version-$tag" "version=$ver" "logs/20-install-$tag.log"
    local real; real=$(realpath "$inst")
    case "$real" in
      "$dir"/node_modules/*) ok "installed-not-source-$tag" "resolves inside consumer node_modules: ${real#"$dir"/}" "logs/20-install-$tag.log" ;;
      *) bad "installed-not-source-$tag" "installed package resolves outside consumer node_modules: $real" "logs/20-install-$tag.log" ;;
    esac
    # byte parity: extracted frozen tarball vs installed package
    local ext="$WORK/extract-c1"
    if [ ! -d "$ext/package" ]; then mkdir -p "$ext"; tar -xzf "$C1_TGZ" -C "$ext"; fi
    dir_parity "installed-parity-$tag" "$ext/package" "$real"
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

build_site() { # SITE MANAGER [check] [preview]
  local site="$1" manager="$2" do_check="${3:-check}" do_preview="${4:-no}" dir="$WORK/sites/$1/$2" tag="$1-$2"
  local slug="public"
  echo "== build $tag =="
  run_cmd build "$OUT/logs/30-build-$tag.log" -- bash -c "set -o pipefail; cd '$dir' && npx astro build 2>&1 | tail -n 60"
  local rc; rc=$(last_exit "$OUT/logs/30-build-$tag.log")
  if [ "$rc" = "0" ]; then ok "build-$tag" "astro build exit=0" "logs/30-build-$tag.log"
  else bad "build-$tag" "astro build exit=$rc" "logs/30-build-$tag.log"; fi

  run_cmd cli-version "$OUT/logs/31-cli-version-$tag.log" -- bash -c "cd '$dir' && ./node_modules/.bin/suntory-theme --version"
  if [ "$(last_exit "$OUT/logs/31-cli-version-$tag.log")" = "0" ] && grep -q '0.0.0-poc.5' "$OUT/logs/31-cli-version-$tag.log"; then
    ok "cli-version-$tag" "--version printed 0.0.0-poc.5" "logs/31-cli-version-$tag.log"
  else bad "cli-version-$tag" "cli --version failed" "logs/31-cli-version-$tag.log"; fi

  if [ "$rc" = "0" ]; then
    run_cmd cli-validate "$OUT/logs/32-cli-validate-$tag.log" -- bash -c "cd '$dir' && ./node_modules/.bin/suntory-theme validate --root . --json"
    if [ "$(last_exit "$OUT/logs/32-cli-validate-$tag.log")" = "0" ] && grep -q '"ok":true' "$OUT/logs/32-cli-validate-$tag.log"; then
      ok "cli-validate-$tag" "validate exit=0 ok:true" "logs/32-cli-validate-$tag.log"
    else bad "cli-validate-$tag" "validate failed" "logs/32-cli-validate-$tag.log"; fi
  else
    nv "cli-validate-$tag" "build failed; validate not exercised" "logs/30-build-$tag.log"
  fi

  if [ "$do_check" = "check" ]; then
    run_cmd check "$OUT/logs/33-check-$tag.log" -- bash -c "set -o pipefail; cd '$dir' && npx astro check 2>&1 | tail -n 40"
    local crc; crc=$(last_exit "$OUT/logs/33-check-$tag.log")
    [ "$crc" = "0" ] && ok "check-$tag" "astro check exit=0" "logs/33-check-$tag.log" \
                     || bad "check-$tag" "astro check exit=$crc" "logs/33-check-$tag.log"
  fi

  find "$dir/dist" -type f 2>/dev/null | sed "s|$dir/dist/||" | sort > "$OUT/inventories/$tag-dist-files.txt"
  if [ "$do_preview" = "preview" ] && [ "$rc" = "0" ]; then
    preview_site "$site" "$manager" "$slug"
  fi
}

preview_site() { # SITE MANAGER SLUG
  local site="$1" manager="$2" slug="$3" dir="$WORK/sites/$1/$2" tag="$1-$2"
  local port=$(( 4500 + (RANDOM % 400) ))
  echo "== preview $tag (port $port) =="
  local log="$OUT/logs/34-preview-$tag.log"
  : > "$log"
  ( cd "$dir" && npx astro preview --host 127.0.0.1 --port "$port" --background >> "$log" 2>&1 )
  local url="" i
  for i in $(seq 1 40); do
    url=$(grep -o 'http://127\.0\.0\.1:[0-9]\+' "$log" | head -n1)
    [ -n "$url" ] && break
    sleep 0.5
  done
  local code="000" rootcode="000"
  if [ -n "$url" ]; then
    for i in $(seq 1 20); do
      code=$(curl -s -o "$WORK/preview-$tag.html" -w '%{http_code}' "$url/posts/$slug/" 2>/dev/null)
      [ "$code" = "200" ] && break
      sleep 0.5
    done
    rootcode=$(curl -s -o /dev/null -w '%{http_code}' "$url/" 2>/dev/null)
  fi
  local spid; spid=$(grep -o 'pid [0-9]\+' "$log" | awk '{print $2}' | head -n1)
  ( cd "$dir" && npx astro preview stop >> "$log" 2>&1 ) || true
  [ -n "$spid" ] && kill "$spid" 2>/dev/null || true
  printf 'GET %s/posts/%s/ -> %s\nGET %s/ -> %s\n' "$url" "$slug" "$code" "$url" "$rootcode" >> "$log"
  [ "$code" = "200" ] && [ "$rootcode" = "200" ] \
    && ok "preview-$tag" "preview $url served /posts/$slug/ and / with 200" "logs/34-preview-$tag.log" \
    || bad "preview-$tag" "preview $url codes post=$code root=$rootcode" "logs/34-preview-$tag.log"
}

phase_sites() {
  echo "== site matrix =="
  # full matrix with npm
  for site in optional-off removed-features single-en multi-en-ja upgrade; do
    install_site "$site" npm || continue
    map_site "$site" npm
    if [ "$site" = "optional-off" ]; then build_site "$site" npm check preview
    else build_site "$site" npm check no; fi
  done
  # both managers on the binding-outcome fixtures
  for site in optional-off removed-features; do
    install_site "$site" pnpm || continue
    map_site "$site" pnpm
    if [ "$site" = "optional-off" ]; then build_site "$site" pnpm check preview
    else build_site "$site" pnpm check no; fi
  done
}

phase_outcomes() {
  echo "== binding outcomes =="
  local tag dir rc
  for manager in npm pnpm; do
    tag="optional-off-$manager"; dir="$WORK/sites/optional-off/$manager"
    rc=$(last_exit "$OUT/logs/30-build-$tag.log" 2>/dev/null || echo 1)
    run_cmd outcomes "$OUT/logs/40-outcomes-$tag.log" -- node "$HERE/check-outcomes.mjs" \
      --outcome-set optional-off --dist "$dir/dist" --build-exit "$rc" \
      --log "$OUT/logs/30-build-$tag.log" --cache "$dir/node_modules/.astro" \
      --expect-html "Public With Optional Off" --out "$OUT/outcomes/optional-off-$manager.tsv"
    tag="removed-features-$manager"; dir="$WORK/sites/removed-features/$manager"
    rc=$(last_exit "$OUT/logs/30-build-$tag.log" 2>/dev/null || echo 1)
    run_cmd outcomes "$OUT/logs/40-outcomes-$tag.log" -- node "$HERE/check-outcomes.mjs" \
      --outcome-set removed-features --dist "$dir/dist" --build-exit "$rc" \
      --log "$OUT/logs/30-build-$tag.log" --cache "$dir/node_modules/.astro" \
      --expect-html "Public After Removals" --out "$OUT/outcomes/removed-features-$manager.tsv"
  done
  # primary (npm) results become the recorded outcome coverage
  cat "$OUT/outcomes/optional-off-npm.tsv" > "$OUT/outcome-coverage.tsv"
  tail -n +2 "$OUT/outcomes/removed-features-npm.tsv" >> "$OUT/outcome-coverage.tsv"
  tail -n +2 "$OUT/outcomes/optional-off-npm.tsv" | while IFS=$'\t' read -r id fx sf exp obs verdict detail ev; do
    case "$verdict" in PASS) ok "$id" "$exp on $sf observed $obs ($detail)" "$ev";;
      FAIL) bad "$id" "$exp on $sf observed $obs ($detail)" "$ev";;
      *) nv "$id" "$detail" "$ev";; esac
  done
  tail -n +2 "$OUT/outcomes/removed-features-npm.tsv" | while IFS=$'\t' read -r id fx sf exp obs verdict detail ev; do
    case "$verdict" in PASS) ok "$id" "$exp on $sf observed $obs ($detail)" "$ev";;
      FAIL) bad "$id" "$exp on $sf observed $obs ($detail)" "$ev";;
      *) nv "$id" "$detail" "$ev";; esac
  done
  # both-manager agreement
  for set in optional-off removed-features; do
    if diff -q <(cut -f1,6 "$OUT/outcomes/$set-npm.tsv") <(cut -f1,6 "$OUT/outcomes/$set-pnpm.tsv") >/dev/null; then
      ok "outcome-manager-parity-$set" "npm and pnpm observations agree" "outcomes/$set-npm.tsv,outcomes/$set-pnpm.tsv"
    else
      bad "outcome-manager-parity-$set" "npm and pnpm observations differ" "outcomes/$set-npm.tsv,outcomes/$set-pnpm.tsv"
    fi
  done
}

phase_controls() {
  echo "== negative controls =="
  local ctl="$WORK/controls"; rm -rf "$ctl"; mkdir -p "$ctl"
  : > "$OUT/controls.tsv"; printf 'control\tverdict\tdetail\n' >> "$OUT/controls.tsv"

  # NC1 tampered tarball byte must fail the frozen digest
  cp "$C1_TGZ" "$ctl/tampered.tgz"
  printf '\x00' | dd of="$ctl/tampered.tgz" bs=1 seek=100 conv=notrunc status=none
  if [ "$(sha256 "$ctl/tampered.tgz")" != "$C1_SHA" ]; then
    printf 'NC1-tampered-tarball\tDETECTED\ttampered copy digest differs\n' >> "$OUT/controls.tsv"; ok nc1-tampered-tarball-detected "digest check rejects a changed byte" "controls.tsv"
  else printf 'NC1-tampered-tarball\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc1-tampered-tarball-detected "tamper not detected" "controls.tsv"; fi

  # NC2 unexpected tarball entry must fail the whitelist check
  { cat "$OUT/tarball/listing.txt"; echo "package/content/posts/leak.md"; } > "$ctl/listing-unexpected.txt"
  node "$HERE/check-tarball.mjs" --tgz "$C1_TGZ" --listing "$ctl/listing-unexpected.txt" \
    --product-package "$REPO/package.json" --out "$ctl/out-nc2" > /dev/null 2>&1
  if grep -q $'^FAIL\ttarball-no-unexpected-entries' "$ctl/out-nc2/tarball-assertions.tsv"; then
    printf 'NC2-unexpected-entry\tDETECTED\tinjected content/ entry rejected\n' >> "$OUT/controls.tsv"; ok nc2-unexpected-entry-detected "whitelist check rejects an extra entry" "controls.tsv"
  else printf 'NC2-unexpected-entry\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc2-unexpected-entry-detected "unexpected entry not detected" "controls.tsv"; fi

  # NC3 a missing export target must fail exports resolution
  grep -v '^package/src/dates.js$' "$OUT/tarball/listing.txt" > "$ctl/listing-missing.txt"
  node "$HERE/check-tarball.mjs" --tgz "$C1_TGZ" --listing "$ctl/listing-missing.txt" \
    --product-package "$REPO/package.json" --out "$ctl/out-nc3" > /dev/null 2>&1
  if grep -q $'^FAIL\ttarball-exports-resolve' "$ctl/out-nc3/tarball-assertions.tsv"; then
    printf 'NC3-missing-export-target\tDETECTED\tremoved ./dates target rejected\n' >> "$OUT/controls.tsv"; ok nc3-missing-export-target-detected "exports resolution rejects a missing target" "controls.tsv"
  else printf 'NC3-missing-export-target\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc3-missing-export-target-detected "missing export target not detected" "controls.tsv"; fi

  # NC4 an injected removed-feature asset must fail the removed-feature scan
  { cat "$OUT/tarball/listing.txt"; echo "package/src/gallery-widget.js"; } > "$ctl/listing-removed.txt"
  node "$HERE/check-tarball.mjs" --tgz "$C1_TGZ" --listing "$ctl/listing-removed.txt" \
    --product-package "$REPO/package.json" --out "$ctl/out-nc4" > /dev/null 2>&1
  if grep -q $'^FAIL\ttarball-no-removed-feature-assets' "$ctl/out-nc4/tarball-assertions.tsv"; then
    printf 'NC4-removed-feature-asset\tDETECTED\tinjected gallery asset rejected\n' >> "$OUT/controls.tsv"; ok nc4-removed-feature-detected "removed-feature scan rejects an injected asset" "controls.tsv"
  else printf 'NC4-removed-feature-asset\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc4-removed-feature-detected "removed-feature asset not detected" "controls.tsv"; fi

  # NC5 pagefind check must notice a search index when one exists and its absence otherwise
  mkdir -p "$ctl/dist-pos/posts/public" "$ctl/dist-pos/_pagefind"
  cp "$WORK/sites/optional-off/npm/dist/posts/public/index.html" "$ctl/dist-pos/posts/public/" 2>/dev/null || echo "<h1>Public With Optional Off</h1>" > "$ctl/dist-pos/posts/public/index.html"
  echo 'window.pf=1' > "$ctl/dist-pos/_pagefind/pagefind.js"
  mkdir -p "$ctl/dist-neg/posts/public"; cp "$ctl/dist-pos/posts/public/index.html" "$ctl/dist-neg/posts/public/"
  node "$HERE/check-outcomes.mjs" --outcome-set optional-off --dist "$ctl/dist-pos" --build-exit 0 \
    --log /dev/null --out "$ctl/out-pos/optional-off.tsv" > /dev/null 2>&1
  node "$HERE/check-outcomes.mjs" --outcome-set optional-off --dist "$ctl/dist-neg" --build-exit 0 \
    --log /dev/null --out "$ctl/out-neg/optional-off.tsv" > /dev/null 2>&1
  if awk -F'\t' '$1=="OUT-0398" && $6=="PASS"' "$ctl/out-pos/optional-off.tsv" | grep -q . && awk -F'\t' '$1=="OUT-0398" && $6=="FAIL"' "$ctl/out-neg/optional-off.tsv" | grep -q .; then
    printf 'NC5-pagefind-sensitivity\tDETECTED\tindex presence flips OUT-0398\n' >> "$OUT/controls.tsv"; ok nc5-pagefind-sensitivity "OUT-0398 passes with an index and fails without one" "controls.tsv"
  else printf 'NC5-pagefind-sensitivity\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc5-pagefind-sensitivity "OUT-0398 insensitive" "controls.tsv"; fi
}

phase_aggregate() {
  echo "== aggregate =="
  # sanitize absolute runtime paths out of committed logs
  grep -rlF "$WORK" "$OUT" --include='*.log' --include='*.txt' --include='*.tsv' --include='*.json' 2>/dev/null | while read -r f; do
    sed -i "s|$WORK|<WORK>|g" "$f"
  done
  grep -rlF "$REPO" "$OUT" --include='*.log' --include='*.txt' --include='*.tsv' --include='*.json' 2>/dev/null | while read -r f; do
    sed -i "s|$REPO|<REPO>|g" "$f"
  done
  grep -rlF "$FIXTURE_DIR" "$OUT" --include='*.log' --include='*.txt' --include='*.tsv' --include='*.json' 2>/dev/null | while read -r f; do
    sed -i "s|$FIXTURE_DIR|<Q-FIXTURE>|g" "$f"
  done
  grep -rlF "$QPKG_DIR" "$OUT" --include='*.log' --include='*.txt' --include='*.tsv' --include='*.json' 2>/dev/null | while read -r f; do
    sed -i "s|$QPKG_DIR|<Q-PKG>|g" "$f"
  done

  node "$HERE/report.mjs" --evidence "$OUT"
  ( cd "$OUT" && find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS )
  echo "assertions: $(wc -l < "$ASSERTIONS")  commands: $(wc -l < "$COMMANDS")"
}

main() {
  local cmd="${1:-all}"
  mkdir -p "$OUT"/{logs,inventories,tarball,mapping,outcomes}
  if [ "$cmd" != "all" ] && [ ! -f "$ASSERTIONS" ]; then init_records; fi
  if [ "$cmd" != "all" ] && [ ! -s "$COMMANDS" ]; then printf 'phase\tcommand\texit_code\tlog\n' > "$COMMANDS"; fi
  case "$cmd" in
    frozen) phase_frozen;;
    tarball) phase_tarball;;
    sites) phase_sites;;
    outcomes) phase_outcomes;;
    controls) phase_controls;;
    aggregate) phase_aggregate;;
    all)
      init_records
      phase_frozen
      phase_tarball
      phase_sites
      phase_outcomes
      phase_controls
      phase_aggregate
      ;;
    *) echo "unknown: $cmd"; exit 2;;
  esac
}
main "$@"
