#!/usr/bin/env bash
# SP-03 i18n / translation identity / CJK search harness.
#
# Consumes the frozen Q-FIXTURE tree and the frozen Q-PKG candidate C1
# (suntory-theme-0.0.0-poc.5.tgz) read-only, installs C1 as an actual packed
# dependency, builds each required site through the documented dialect adapter,
# and records assertions, raw logs, inventories and controls.
#
#   FIXTURE_DIR=<extracted q-fixture evidence dir>
#   QPKG_DIR=<extracted q-pkg evidence dir>
#   QSP_DIR=<extracted q-sp evidence dir>   (digest recorded only; no SP-03 obligation)
#   WORK=<scratch dir>   OUT=<evidence/sp-03 dir>
#
# Subcommands: frozen | sites | outcomes | controls | aggregate | all
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/../../.." && pwd)"
OUT="${OUT:-$REPO/evidence/sp-03}"
WORK="${WORK:-$(mktemp -d "${TMPDIR:-/tmp}/sp03.XXXXXX")}"
FIXTURE_DIR="${FIXTURE_DIR:?FIXTURE_DIR required}"
QPKG_DIR="${QPKG_DIR:?QPKG_DIR required}"
QSP_DIR="${QSP_DIR:-}"
C1_TGZ="$QPKG_DIR/artifacts/suntory-theme-0.0.0-poc.5.tgz"
C1_SHA="6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2"
SITE_URL="https://poc.example.com"
MATRIX="$OUT/frozen-rows/search-queries.tsv"
. "$HERE/lib.sh"

mkdir -p "$OUT"/{logs,inventories,mapping,outcomes,controls}
SITES_PRIMARY="single-en multi-en-ja multi-default-ja cjk-zh-ja neg-cross-locale-slug diag-duplicate-locale diag-uppercase-locale"
SITES_DIAG="single-en multi-en-ja multi-default-ja cjk-zh-ja"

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

  if [ -n "$QSP_DIR" ] && [ -f "$QSP_DIR/scanner/scan-leaks-qsp.mjs" ]; then
    local sc; sc=$(sha256 "$QSP_DIR/scanner/scan-leaks-qsp.mjs")
    [ "$sc" = "8a0c9a07062c36a1b74b1a2a394f3bd64f109a8dcede39de113b58d880592984" ] \
      && ok frozen-qsp-scanner "scanner sha256=$sc (recorded only; SP-03 declares no Q-SP obligation)" "logs/04-qsp-scanner.txt" \
      || bad frozen-qsp-scanner "scanner sha256=$sc expected 8a0c9a07..." "logs/04-qsp-scanner.txt"
    printf 'scanner %s\n' "$sc" > "$OUT/logs/04-qsp-scanner.txt"
  else
    nv frozen-qsp-scanner "Q-SP tree not provided; SP-03 register row declares security_acceptance_binding=NONE" "-"
  fi
}

make_consumer() { # DIR SITE
  local dir="$1" site="$2"
  rm -rf "$dir"; mkdir -p "$dir/src"
  cp "$C1_TGZ" "$dir/suntory-theme-0.0.0-poc.5.tgz"
  cat > "$dir/package.json" <<JSON
{
  "name": "sp03-consumer-$site",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "astro build",
    "check": "astro check"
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

install_site() { # SITE DIR TAG
  local site="$1" dir="$2" tag="$3"
  make_consumer "$dir" "$site"
  echo "== install $tag =="
  run_cmd install "$OUT/logs/20-install-$tag.log" -- bash -c "set -o pipefail; cd '$dir' && npm install --no-audit --no-fund 2>&1 | tail -n 40"
  local rc; rc=$(last_exit "$OUT/logs/20-install-$tag.log")
  [ "$rc" = "0" ] && ok "install-$tag" "packed install exit=0" "logs/20-install-$tag.log" \
                   || { bad "install-$tag" "packed install exit=$rc" "logs/20-install-$tag.log"; return 1; }
  local ver; ver=$(node -p "require('$dir/node_modules/suntory-theme/package.json').version" 2>/dev/null)
  [ "$ver" = "0.0.0-poc.5" ] && ok "installed-version-$tag" "0.0.0-poc.5" "logs/20-install-$tag.log" \
                             || bad "installed-version-$tag" "version=$ver" "logs/20-install-$tag.log"
  return 0
}

map_site() { # SITE DIR TAG [--register-free]
  local site="$1" dir="$2" tag="$3"; shift 3
  echo "== map fixture $site ($tag) =="
  run_cmd map "$OUT/logs/21-map-$tag.log" -- node "$HERE/map-fixture.mjs" \
    --fixture "$FIXTURE_DIR/fixtures/sites/$site" --consumer "$dir" --report "$OUT/mapping/$tag.tsv" "$@"
  local rc; rc=$(last_exit "$OUT/logs/21-map-$tag.log")
  [ "$rc" = "0" ] && ok "map-$tag" "fixture dialect mapped to C1 SPEC" "mapping/$tag.tsv" \
                   || bad "map-$tag" "adapter exit=$rc" "logs/21-map-$tag.log"
}

build_site() { # SITE DIR TAG [ok|error]
  local site="$1" dir="$2" tag="$3" expect="${4:-ok}"
  echo "== build $tag (expect $expect) =="
  run_cmd build "$OUT/logs/30-build-$tag.log" -- bash -c "set -o pipefail; cd '$dir' && npx astro build 2>&1 | tail -n 80"
  local rc; rc=$(last_exit "$OUT/logs/30-build-$tag.log")
  if [ "$expect" = "error" ]; then
    [ "$rc" != "0" ] && ok "build-$tag" "astro build rejected the input with exit=$rc (expected fail-closed)" "logs/30-build-$tag.log" \
                     || bad "build-$tag" "astro build exit=0 but the input must fail closed" "logs/30-build-$tag.log"
  else
    [ "$rc" = "0" ] && ok "build-$tag" "astro build exit=0" "logs/30-build-$tag.log" \
                   || bad "build-$tag" "astro build exit=$rc" "logs/30-build-$tag.log"
  fi
  find "$dir/dist" -type f 2>/dev/null | sed "s|$dir/dist/||" | sort > "$OUT/inventories/$tag-dist-files.txt"
}

cli_validate() { # DIR TAG
  local dir="$1" tag="$2"
  run_cmd cli-validate "$OUT/logs/31-cli-validate-$tag.log" -- bash -c "cd '$dir' && ./node_modules/.bin/suntory-theme validate --root . --json"
  local rc; rc=$(last_exit "$OUT/logs/31-cli-validate-$tag.log")
  local expect="$3"
  if [ "$expect" = "error" ]; then
    [ "$rc" = "2" ] && ok "cli-validate-$tag" "validate exit=2 with actionable diagnostic" "logs/31-cli-validate-$tag.log" \
                    || bad "cli-validate-$tag" "validate exit=$rc expected 2" "logs/31-cli-validate-$tag.log"
  else
    [ "$rc" = "0" ] && ok "cli-validate-$tag" "validate exit=0" "logs/31-cli-validate-$tag.log" \
                    || bad "cli-validate-$tag" "validate exit=$rc" "logs/31-cli-validate-$tag.log"
  fi
}

phase_sites() {
  echo "== required sites (binding) =="
  for site in $SITES_PRIMARY; do
    local dir="$WORK/sites/$site/primary" tag="$site-primary"
    install_site "$site" "$dir" "$tag" || continue
    map_site "$site" "$dir" "$tag"
    if [ "$site" = "diag-duplicate-locale" ] || [ "$site" = "diag-uppercase-locale" ]; then
      build_site "$site" "$dir" "$tag" error
      cli_validate "$dir" "$tag" error
    else
      build_site "$site" "$dir" "$tag" ok
      cli_validate "$dir" "$tag" ok
    fi
  done

  echo "== required sites (diagnostic: free tags registered) =="
  for site in $SITES_DIAG; do
    local dir="$WORK/sites/$site/diag" tag="$site-diag"
    install_site "$site" "$dir" "$tag" || continue
    map_site "$site" "$dir" "$tag" --register-free
    build_site "$site" "$dir" "$tag"
  done
}

phase_outcomes() {
  echo "== binding outcomes =="
  : > "$OUT/outcome-coverage.tsv"
  printf 'outcome_id\tfixture_id\tsurface\texpectation\tobserved\tverdict\tdetail\tevidence\tmode\n' > "$OUT/outcome-coverage.tsv"
  : > "$OUT/outcome-coverage-diagnostic.tsv"
  printf 'outcome_id\tfixture_id\tsurface\texpectation\tobserved\tverdict\tdetail\tevidence\tmode\n' > "$OUT/outcome-coverage-diagnostic.tsv"

  for site in $SITES_PRIMARY; do
    local dir="$WORK/sites/$site/primary" tag="$site-primary" rc
    rc=$(last_exit "$OUT/logs/30-build-$tag.log" 2>/dev/null || echo 1)
    run_cmd outcomes "$OUT/logs/40-outcomes-$tag.log" -- node "$HERE/check-outcomes.mjs" \
      --site "$site" --dist "$dir/dist" --build-exit "$rc" --log "$OUT/logs/30-build-$tag.log" \
      --mode BINDING --peer-dist "$WORK/sites/multi-en-ja/primary/dist" --matrix "$MATRIX" \
      --out "$OUT/outcomes/$tag.tsv"
    tail -n +2 "$OUT/outcomes/$tag.tsv" >> "$OUT/outcome-coverage.tsv"
  done

  for site in $SITES_DIAG; do
    local dir="$WORK/sites/$site/diag" tag="$site-diag" rc
    rc=$(last_exit "$OUT/logs/30-build-$tag.log" 2>/dev/null || echo 1)
    run_cmd outcomes "$OUT/logs/40-outcomes-$tag.log" -- node "$HERE/check-outcomes.mjs" \
      --site "$site" --dist "$dir/dist" --build-exit "$rc" --log "$OUT/logs/30-build-$tag.log" \
      --mode DIAGNOSTIC --peer-dist "$WORK/sites/multi-en-ja/diag/dist" --matrix "$MATRIX" \
      --out "$OUT/outcomes/$tag.tsv"
    tail -n +2 "$OUT/outcomes/$tag.tsv" >> "$OUT/outcome-coverage-diagnostic.tsv"
  done

  tail -n +2 "$OUT/outcome-coverage.tsv" | while IFS=$'\t' read -r id fx sf exp obs verdict detail ev mode; do
    case "$verdict" in PASS) ok "$id" "$exp on $sf observed $obs ($detail)" "$ev";;
      FAIL) bad "$id" "$exp on $sf observed $obs ($detail)" "$ev";;
      *) nv "$id" "$detail" "$ev";; esac
  done

  # gate-level assertions (minimum_sufficient_scope and search surface)
  local c1="$WORK/extract-c1/package"
  if [ ! -d "$c1" ]; then mkdir -p "$WORK/extract-c1"; tar -xzf "$C1_TGZ" -C "$WORK/extract-c1"; fi
  if grep -Rqi "pagefind" "$c1/index.js" "$c1/src" "$c1/bin" 2>/dev/null; then
    ok gate-pagefind-integration "candidate source references pagefind" "logs/41-gate-surface.txt"
  else
    bad gate-pagefind-integration "candidate source contains no pagefind/search integration; the required search surface cannot exist" "logs/41-gate-surface.txt"
  fi
  { echo "pagefind refs:"; grep -Rni "pagefind" "$c1/index.js" "$c1/src" "$c1/bin" 2>/dev/null || echo "  (none)"; echo "ui dictionary refs:"; grep -Rni "dictionary\|i18n\|messages" "$c1/index.js" "$c1/src" "$c1/bin" 2>/dev/null || echo "  (none)"; } > "$OUT/logs/41-gate-surface.txt"
  if grep -Rqi "dictionary\|i18n" "$c1/index.js" "$c1/src" "$c1/bin" 2>/dev/null; then
    ok gate-ui-dictionary "candidate source references a UI dictionary" "logs/41-gate-surface.txt"
  else
    bad gate-ui-dictionary "candidate source has no UI dictionary/i18n layer; minimum_sufficient_scope requires a UI dictionary across all configured locales" "logs/41-gate-surface.txt"
  fi
  # hard-coded English UI strings in the candidate views
  if grep -Rq ">Archive<\|>llms.txt<\|Tag:" "$c1/src/views" 2>/dev/null; then
    bad gate-ui-hardcoded-english "candidate views contain hard-coded English UI copy (Archive / llms.txt / Tag:)" "logs/41-gate-surface.txt"
  else
    ok gate-ui-hardcoded-english "no hard-coded English UI copy found in candidate views" "logs/41-gate-surface.txt"
  fi
}

phase_controls() {
  echo "== negative controls =="
  local ctl="$WORK/controls"; rm -rf "$ctl"; mkdir -p "$ctl"
  : > "$OUT/controls.tsv"; printf 'control\tverdict\tdetail\n' >> "$OUT/controls.tsv"

  # NC1 tampered C1 byte must fail the frozen digest
  cp "$C1_TGZ" "$ctl/tampered.tgz"
  printf '\x00' | dd of="$ctl/tampered.tgz" bs=1 seek=100 conv=notrunc status=none
  if [ "$(sha256 "$ctl/tampered.tgz")" != "$C1_SHA" ]; then
    printf 'NC1-tampered-candidate\tDETECTED\ttampered copy digest differs\n' >> "$OUT/controls.tsv"; ok nc1-tampered-candidate "digest check rejects a changed byte" "controls.tsv"
  else printf 'NC1-tampered-candidate\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc1-tampered-candidate "tamper not detected" "controls.tsv"; fi

  local base="$WORK/sites/multi-en-ja/diag/dist"
  if [ ! -d "$base" ]; then nv nc-controls "multi-en-ja diagnostic dist absent; controls cannot run" "controls.tsv"; return; fi

  # NC2 fake missing-translation URL must flip OUT-0332
  rm -rf "$ctl/nc2"; cp -r "$base" "$ctl/nc2"
  sed -i 's|</urlset>|<url><loc>https://poc.example.com/ja/posts/en-only/</loc></url></urlset>|' "$ctl/nc2/sitemap.xml"
  node "$HERE/check-outcomes.mjs" --site multi-en-ja --dist "$ctl/nc2" --build-exit 0 --log /dev/null --mode BINDING --out "$ctl/nc2.tsv" >/dev/null 2>&1
  if awk -F'\t' '$1=="OUT-0332" && $6=="FAIL"' "$ctl/nc2.tsv" | grep -q .; then
    printf 'NC2-fake-missing-translation-url\tDETECTED\tinjected /ja/posts/en-only/ sitemap url flips OUT-0332\n' >> "$OUT/controls.tsv"; ok nc2-fake-url-detected "OUT-0332 detector notices a fake missing-translation URL" "controls.tsv"
  else printf 'NC2-fake-missing-translation-url\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc2-fake-url-detected "OUT-0332 insensitive" "controls.tsv"; fi

  # NC3 synthetic alternate page must flip OUT-0331
  rm -rf "$ctl/nc3"; cp -r "$base" "$ctl/nc3"; mkdir -p "$ctl/nc3/ja/posts/en-only"
  cp "$ctl/nc3/posts/en-only/index.html" "$ctl/nc3/ja/posts/en-only/index.html"
  node "$HERE/check-outcomes.mjs" --site multi-en-ja --dist "$ctl/nc3" --build-exit 0 --log /dev/null --mode BINDING --out "$ctl/nc3.tsv" >/dev/null 2>&1
  if awk -F'\t' '$1=="OUT-0331" && $6=="FAIL"' "$ctl/nc3.tsv" | grep -q .; then
    printf 'NC3-synthetic-alternate-page\tDETECTED\tinjected /ja/posts/en-only/ page flips OUT-0331\n' >> "$OUT/controls.tsv"; ok nc3-synthetic-page-detected "OUT-0331 detector notices a synthetic counterpart" "controls.tsv"
  else printf 'NC3-synthetic-alternate-page\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc3-synthetic-page-detected "OUT-0331 insensitive" "controls.tsv"; fi

  # NC4 wrong default prefix must flip OUT-0328
  rm -rf "$ctl/nc4"; cp -r "$base" "$ctl/nc4"; mkdir -p "$ctl/nc4/en/posts/hello-world"
  cp "$ctl/nc4/posts/hello-world/index.html" "$ctl/nc4/en/posts/hello-world/index.html"
  node "$HERE/check-outcomes.mjs" --site multi-en-ja --dist "$ctl/nc4" --build-exit 0 --log /dev/null --mode BINDING --out "$ctl/nc4.tsv" >/dev/null 2>&1
  if awk -F'\t' '$1=="OUT-0328" && $6=="FAIL"' "$ctl/nc4.tsv" | grep -q .; then
    printf 'NC4-default-locale-prefixed\tDETECTED\tinjected /en/ prefix flips OUT-0328\n' >> "$OUT/controls.tsv"; ok nc4-default-prefix-detected "OUT-0328 detector notices a prefixed default locale" "controls.tsv"
  else printf 'NC4-default-locale-prefixed\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc4-default-prefix-detected "OUT-0328 insensitive" "controls.tsv"; fi

  # NC5 accepted duplicate locale must flip OUT-0337
  printf '+ fake build\n[CONFIG_SCHEMA] something else\nexit=0\n' > "$ctl/dup-ok.log"
  node "$HERE/check-outcomes.mjs" --site diag-duplicate-locale --dist "$ctl/none" --build-exit 0 --log "$ctl/dup-ok.log" --mode BINDING --out "$ctl/nc5.tsv" >/dev/null 2>&1
  if awk -F'\t' '$1=="OUT-0337" && $6=="FAIL"' "$ctl/nc5.tsv" | grep -q .; then
    printf 'NC5-duplicate-locale-accepted\tDETECTED\texit 0 flips OUT-0337\n' >> "$OUT/controls.tsv"; ok nc5-duplicate-locale-detected "OUT-0337 detector notices an accepted duplicate locale" "controls.tsv"
  else printf 'NC5-duplicate-locale-accepted\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc5-duplicate-locale-detected "OUT-0337 insensitive" "controls.tsv"; fi

  # NC6 an actual pagefind index must change OUT-0354 away from FAIL
  rm -rf "$ctl/nc6"; cp -r "$WORK/sites/cjk-zh-ja/diag/dist" "$ctl/nc6" 2>/dev/null || mkdir -p "$ctl/nc6"
  mkdir -p "$ctl/nc6/_pagefind"; echo 'window.pf=1' > "$ctl/nc6/_pagefind/pagefind.js"
  node "$HERE/check-outcomes.mjs" --site cjk-zh-ja --dist "$ctl/nc6" --build-exit 0 --log /dev/null --mode BINDING --matrix "$MATRIX" --out "$ctl/nc6.tsv" >/dev/null 2>&1
  if awk -F'\t' '$1=="OUT-0354" && $6!="FAIL"' "$ctl/nc6.tsv" | grep -q .; then
    printf 'NC6-pagefind-presence-sensitivity\tDETECTED\tindex presence flips OUT-0354 away from FAIL\n' >> "$OUT/controls.tsv"; ok nc6-pagefind-sensitivity "OUT-0354 detector is sensitive to index presence" "controls.tsv"
  else printf 'NC6-pagefind-presence-sensitivity\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc6-pagefind-sensitivity "OUT-0354 insensitive" "controls.tsv"; fi
}

phase_aggregate() {
  echo "== aggregate =="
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
  [ -n "$QSP_DIR" ] && grep -rlF "$QSP_DIR" "$OUT" --include='*.log' --include='*.txt' --include='*.tsv' --include='*.json' 2>/dev/null | while read -r f; do
    sed -i "s|$QSP_DIR|<Q-SP>|g" "$f"
  done

  # gate verdict from binding outcomes + gate-level assertions
  local total pass fail nv
  total=$(tail -n +2 "$OUT/outcome-coverage.tsv" | wc -l)
  pass=$(awk -F'\t' 'NR>1 && $6=="PASS"' "$OUT/outcome-coverage.tsv" | wc -l)
  fail=$(awk -F'\t' 'NR>1 && $6=="FAIL"' "$OUT/outcome-coverage.tsv" | wc -l)
  nv=$(awk -F'\t' 'NR>1 && $6=="NOT_VERIFIED"' "$OUT/outcome-coverage.tsv" | wc -l)
  local gate_fail; gate_fail=$(awk -F'\t' '$1=="FAIL" && $2 ~ /^gate-/' "$ASSERTIONS" | wc -l)
  local verdict="FAIL"
  [ "$fail" = "0" ] && [ "$nv" = "0" ] && [ "$gate_fail" = "0" ] && verdict="PASS"
  {
    printf 'gate_id\tverdict\tbasis\n'
    local pos_build_ok pos_build_total
    pos_build_ok=$(awk -F'\t' '$1=="PASS" && $2 ~ /^build-(single-en|multi-en-ja|multi-default-ja|cjk-zh-ja|neg-cross-locale-slug)-primary$/' "$ASSERTIONS" | wc -l)
    pos_build_total=$(awk -F'\t' '$2 ~ /^build-(single-en|multi-en-ja|multi-default-ja|cjk-zh-ja|neg-cross-locale-slug)-primary$/' "$ASSERTIONS" | wc -l)
    printf 'SP-03-GATE\t%s\tbinding outcomes total=%s pass=%s fail=%s not_verified=%s; gate-level assertion failures=%s; positive required inputs build=%s/%s\n' "$verdict" "$total" "$pass" "$fail" "$nv" "$gate_fail" "$pos_build_ok" "$pos_build_total"
    awk -F'\t' '$1=="FAIL" { printf "SP-03-ASSERT\tFAIL\t%s\n", $2 }' "$ASSERTIONS"
    awk -F'\t' '$1=="NOT_VERIFIED" { printf "SP-03-ASSERT\tNOT_VERIFIED\t%s\n", $2 }' "$ASSERTIONS"
  } > "$OUT/gate-verdicts.tsv"

  cat > "$OUT/environment.json" <<JSON
{
  "host": "$(uname -n)",
  "kernel": "$(uname -sr)",
  "node": "$(node -v)",
  "npm": "$(npm -v)",
  "candidate": "suntory-theme-0.0.0-poc.5.tgz",
  "candidate_sha256": "$C1_SHA",
  "candidate_bytes": 17827,
  "product_baseline": "f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2",
  "fixture": "research/shared-poc-q-fixture@0e108359228e834b7d15c85ad58161da1c86f6dd",
  "q_pkg": "research/shared-poc-candidates@921d3ec18709e9ecc53c74bd5ee7469ee08a3baa",
  "build_instant": "2026-12-01T00:00:00Z",
  "site_url": "$SITE_URL"
}
JSON

  ( cd "$OUT" && find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS )
  echo "assertions: $(wc -l < "$ASSERTIONS")  commands: $(wc -l < "$COMMANDS")"
  cat "$OUT/gate-verdicts.tsv" | head -3
}

main() {
  local cmd="${1:-all}"
  mkdir -p "$OUT"/{logs,inventories,mapping,outcomes,controls}
  if [ "$cmd" != "all" ] && [ ! -f "$ASSERTIONS" ]; then init_records; fi
  if [ "$cmd" != "all" ] && [ ! -s "$COMMANDS" ]; then printf 'phase\tcommand\texit_code\tlog\n' > "$COMMANDS"; fi
  case "$cmd" in
    frozen) phase_frozen;;
    sites) phase_sites;;
    outcomes) phase_outcomes;;
    controls) phase_controls;;
    aggregate) phase_aggregate;;
    all) init_records; phase_frozen; phase_sites; phase_outcomes; phase_controls; phase_aggregate;;
    *) echo "unknown: $cmd"; exit 2;;
  esac
}
main "$@"
