#!/usr/bin/env bash
# SP-11 performance / accessibility Shared PoC gate harness (task THEB-18).
#
# Consumes the frozen Q-FIXTURE tree, the frozen Q-PKG candidate C1
# (suntory-theme-0.0.0-poc.5.tgz) and the frozen Q-SP v7 scanner read-only,
# installs C1 as an actual packed dependency, executes the SP-11 binding
# outcomes and the performance/accessibility probes, and records assertions,
# raw logs, inventories, controls and measurements.
#
# Required environment:
#   FIXTURE_DIR  extracted docs/evidence/2026-12-01-shared-poc-q-fixture directory
#   QPKG_DIR     extracted docs/evidence/2026-12-01-shared-poc-candidates directory
#   QSP_DIR      extracted docs/evidence/2026-12-01-shared-poc-q-sp directory
#   PROBE_DIR    dir with node_modules/{playwright,axe-core}
# Optional:
#   WORK         scratch dir (default: mktemp -d)
#   OUT          evidence dir (default: <repo>/evidence/sp-11)
#
# Subcommands: frozen | sites | outcomes | perf | a11y | controls | aggregate | all
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/../../.." && pwd)"
OUT="${OUT:-$REPO/evidence/sp-11}"
WORK="${WORK:-$(mktemp -d "${TMPDIR:-/tmp}/sp11.XXXXXX")}"
FIXTURE_DIR="${FIXTURE_DIR:?FIXTURE_DIR required}"
QPKG_DIR="${QPKG_DIR:?QPKG_DIR required}"
QSP_DIR="${QSP_DIR:?QSP_DIR required}"
PROBE_DIR="${PROBE_DIR:?PROBE_DIR required}"
C1_TGZ="$QPKG_DIR/artifacts/suntory-theme-0.0.0-poc.5.tgz"
C1_SHA="6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2"
C1_BYTES="17827"
SITE_URL="https://poc.example.com"
PW="$PROBE_DIR/node_modules/playwright"
AXE="$PROBE_DIR/node_modules/axe-core/axe.min.js"
TIMINGS="$OUT/timings.tsv"
. "$HERE/lib.sh"

mkdir -p "$OUT"/{logs,inventories,mapping,outcomes,probes,perf,a11y,controls}

sha256() { sha256sum "$1" | cut -d' ' -f1; }
now_ms() { date +%s%3N; }
record_time() { printf '%s\t%s\n' "$1" "$2" >> "$TIMINGS"; }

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
    && ok frozen-fixture-tree-digest "tree digest 3caa8c1e... files=642 symlinks=5" "logs/02-fixture-tree-digest.log" \
    || bad frozen-fixture-tree-digest "tree digest mismatch" "logs/02-fixture-tree-digest.log"

  local c1sha c1bytes
  c1sha=$(sha256 "$C1_TGZ"); c1bytes=$(stat -c %s "$C1_TGZ")
  [ "$c1sha" = "$C1_SHA" ] && [ "$c1bytes" = "$C1_BYTES" ] \
    && ok frozen-c1-digest "sha256=$c1sha bytes=$c1bytes" "logs/03-c1-sha256.log" \
    || bad frozen-c1-digest "sha256=$c1sha bytes=$c1bytes expected $C1_SHA / $C1_BYTES" "logs/03-c1-sha256.log"
  { sha256sum "$C1_TGZ"; echo "expected $C1_SHA bytes $C1_BYTES"; } > "$OUT/logs/03-c1-sha256.log"

  # Q-SP v7: recorded, not consumed (register: SP-11 has no separate security subgate).
  local sc; sc=$(sha256 "$QSP_DIR/scanner/scan-leaks-qsp.mjs")
  { sha256sum "$QSP_DIR/scanner/scan-leaks-qsp.mjs"; sha256sum "$QSP_DIR/fixtures/fixture-spec.json"; } > "$OUT/logs/05-qsp-digests.log"
  [ "$sc" = "8a0c9a07062c36a1b74b1a2a394f3bd64f109a8dcede39de113b58d880592984" ] \
    && ok frozen-qsp-scanner-digest "scanner sha256=$sc (recorded, not consumed)" "logs/05-qsp-digests.log" \
    || bad frozen-qsp-scanner-digest "scanner sha256=$sc" "logs/05-qsp-digests.log"
}

# ---------------------------------------------------------------------------
make_consumer() { # DIR SITE MANAGER
  local dir="$1" site="$2" manager="$3"
  rm -rf "$dir"; mkdir -p "$dir/src"
  cp "$C1_TGZ" "$dir/suntory-theme-0.0.0-poc.5.tgz"
  cat > "$dir/package.json" <<JSON
{
  "name": "sp11-consumer-$site-$manager",
  "private": true,
  "type": "module",
  "scripts": { "build": "astro build", "check": "astro check", "dev": "astro dev", "preview": "astro preview" },
  "dependencies": { "astro": "7.4.13", "suntory-theme": "file:./suntory-theme-0.0.0-poc.5.tgz" },
  "devDependencies": { "@astrojs/check": "0.9.12", "typescript": "6.0.3" }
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
export const collections = {
  posts: defineCollection(postsCollection({ contentDir: site.content.posts, locales: site.locales.supported, defaultLocale: site.locales.default })),
  pages: defineCollection(pagesCollection({ contentDir: site.content.pages, locales: site.locales.supported, defaultLocale: site.locales.default })),
};
TS
  printf '{\n  "extends": "astro/tsconfigs/strict"\n}\n' > "$dir/tsconfig.json"
}

install_site() { # SITE MANAGER DIR TAG
  local site="$1" manager="$2" dir="$3" tag="$4"
  make_consumer "$dir" "$site" "$manager"
  echo "== install $tag =="
  local t0 t1
  if [ "$manager" = "pnpm" ]; then
    t0=$(now_ms)
    run_cmd install "$OUT/logs/20-install-$tag.log" -- bash -c "set -o pipefail; cd '$dir' && pnpm install --reporter=append-only 2>&1 | tail -n 40"
  else
    t0=$(now_ms)
    run_cmd install "$OUT/logs/20-install-$tag.log" -- bash -c "set -o pipefail; cd '$dir' && npm install --no-audit --no-fund 2>&1 | tail -n 40"
  fi
  t1=$(now_ms); record_time "install-$tag-ms" "$((t1 - t0))"
  local rc; rc=$(last_exit "$OUT/logs/20-install-$tag.log")
  [ "$rc" = "0" ] && ok "install-$tag" "packed C1 install exit=0" "logs/20-install-$tag.log" \
                   || { bad "install-$tag" "packed install exit=$rc" "logs/20-install-$tag.log"; return 1; }

  local inst="$dir/node_modules/suntory-theme"
  if [ ! -e "$inst" ]; then bad "installed-version-$tag" "node_modules/suntory-theme absent" "logs/20-install-$tag.log"; return 0; fi
  local ver; ver=$(node -p "require('$inst/package.json').version" 2>/dev/null)
  [ "$ver" = "0.0.0-poc.5" ] && ok "installed-version-$tag" "0.0.0-poc.5" "logs/20-install-$tag.log" \
                             || bad "installed-version-$tag" "version=$ver" "logs/20-install-$tag.log"
  local real; real=$(realpath "$inst")
  case "$real" in
    "$dir"/node_modules/*) ok "installed-not-source-$tag" "resolves inside consumer node_modules: ${real#"$dir"/}" "logs/20-install-$tag.log" ;;
    *) bad "installed-not-source-$tag" "resolves outside consumer node_modules: $real" "logs/20-install-$tag.log" ;;
  esac
  local ext="$WORK/extract-c1"
  if [ ! -d "$ext/package" ]; then mkdir -p "$ext"; tar -xzf "$C1_TGZ" -C "$ext"; fi
  dir_parity "installed-parity-$tag" "$ext/package" "$real"
  return 0
}

map_site() { # SITE DIR TAG [extra args...]
  local site="$1" dir="$2" tag="$3"; shift 3
  run_cmd map "$OUT/logs/21-map-$tag.log" -- node "$HERE/map-fixture.mjs" \
    --fixture "$FIXTURE_DIR/fixtures/sites/$site" --consumer "$dir" --report "$OUT/mapping/$tag.tsv" "$@"
  local rc; rc=$(last_exit "$OUT/logs/21-map-$tag.log")
  [ "$rc" = "0" ] && ok "map-$tag" "fixture dialect mapped to C1 SPEC" "mapping/$tag.tsv" \
                   || bad "map-$tag" "adapter exit=$rc" "logs/21-map-$tag.log"
}

build_site() { # SITE DIR TAG EXPECT(ok|error) [check]
  local site="$1" dir="$2" tag="$3" expect="$4" do_check="${5:-no}"
  local t0 t1
  t0=$(now_ms)
  run_cmd build "$OUT/logs/30-build-$tag.log" -- bash -c "set -o pipefail; cd '$dir' && npx astro build 2>&1 | tail -n 80"
  t1=$(now_ms)
  local rc; rc=$(last_exit "$OUT/logs/30-build-$tag.log")
  record_time "build-$tag-ms" "$((t1 - t0))"
  if [ "$expect" = "error" ]; then
    [ "$rc" != "0" ] && ok "build-$tag" "astro build failed closed exit=$rc (expected)" "logs/30-build-$tag.log" \
                     || bad "build-$tag" "expected fail-closed build, got exit=0" "logs/30-build-$tag.log"
  else
    [ "$rc" = "0" ] && ok "build-$tag" "astro build exit=0" "logs/30-build-$tag.log" \
                    || bad "build-$tag" "astro build exit=$rc" "logs/30-build-$tag.log"
  fi

  if [ "$rc" = "0" ]; then
    run_cmd cli-version "$OUT/logs/31-cli-version-$tag.log" -- bash -c "cd '$dir' && ./node_modules/.bin/suntory-theme --version"
    if [ "$(last_exit "$OUT/logs/31-cli-version-$tag.log")" = "0" ] && grep -q '0.0.0-poc.5' "$OUT/logs/31-cli-version-$tag.log"; then
      ok "cli-version-$tag" "--version printed 0.0.0-poc.5" "logs/31-cli-version-$tag.log"
    else bad "cli-version-$tag" "cli --version failed" "logs/31-cli-version-$tag.log"; fi
    run_cmd cli-validate "$OUT/logs/32-cli-validate-$tag.log" -- bash -c "cd '$dir' && ./node_modules/.bin/suntory-theme validate --root . --json"
    if [ "$(last_exit "$OUT/logs/32-cli-validate-$tag.log")" = "0" ] && grep -q '"ok":true' "$OUT/logs/32-cli-validate-$tag.log"; then
      ok "cli-validate-$tag" "validate exit=0 ok:true" "logs/32-cli-validate-$tag.log"
    else bad "cli-validate-$tag" "validate failed" "logs/32-cli-validate-$tag.log"; fi
    if [ "$do_check" = "check" ]; then
      run_cmd check "$OUT/logs/33-check-$tag.log" -- bash -c "set -o pipefail; cd '$dir' && npx astro check 2>&1 | tail -n 40"
      [ "$(last_exit "$OUT/logs/33-check-$tag.log")" = "0" ] && ok "check-$tag" "astro check exit=0" "logs/33-check-$tag.log" \
                                                          || bad "check-$tag" "astro check failed" "logs/33-check-$tag.log"
    fi
    find "$dir/dist" -type f 2>/dev/null | sed "s|$dir/dist/||" | sort > "$OUT/inventories/$tag-dist-files.txt"
  fi
}

phase_sites() {
  echo "== binding sites (fixture mapped as-is; free tags left to the candidate) =="
  for m in npm pnpm; do
    install_site optional-off "$m" "$WORK/sites/optional-off/$m" "optional-off-$m" \
      && { map_site optional-off "$WORK/sites/optional-off/$m" "optional-off-$m"; build_site optional-off "$WORK/sites/optional-off/$m" "optional-off-$m" ok check; }
  done
  install_site multi-en-ja npm "$WORK/sites/multi-en-ja/npm" "multi-en-ja-npm" \
    && { map_site multi-en-ja "$WORK/sites/multi-en-ja/npm" "multi-en-ja-npm"; build_site multi-en-ja "$WORK/sites/multi-en-ja/npm" "multi-en-ja-npm" error; }
  install_site scale-300 npm "$WORK/sites/scale-300/npm" "scale-300-npm" \
    && { map_site scale-300 "$WORK/sites/scale-300/npm" "scale-300-npm"; build_site scale-300 "$WORK/sites/scale-300/npm" "scale-300-npm" error; }

  echo "== derived probes (free-tag blocking variable removed on a disposable copy) =="
  for site in multi-en-ja scale-300; do
    local dir="$WORK/sites/$site/derived" tag="$site-derived"
    install_site "$site" npm "$dir" "$tag" || continue
    map_site "$site" "$dir" "$tag"
    run_cmd strip-tags "$OUT/logs/23-strip-tags-$tag.log" -- node "$HERE/strip-tags.mjs" \
      --content "$dir/content" --report "$OUT/probes/derived-$tag-tags-removed.tsv"
    if [ "$(last_exit "$OUT/logs/23-strip-tags-$tag.log")" = "0" ]; then
      ok "strip-tags-$tag" "free tags removed on disposable copy (derived probe, non-binding)" "probes/derived-$tag-tags-removed.tsv"
    else bad "strip-tags-$tag" "strip-tags failed" "logs/23-strip-tags-$tag.log"; fi
    build_site "$site" "$dir" "$tag" ok
  done
}

# ---------------------------------------------------------------------------
phase_outcomes() {
  echo "== binding outcomes =="
  local manager tag dir rc
  for manager in npm pnpm; do
    tag="optional-off-$manager"; dir="$WORK/sites/optional-off/$manager"
    rc=$(last_exit "$OUT/logs/30-build-$tag.log" 2>/dev/null || echo 1)
    run_cmd outcomes "$OUT/logs/40-outcomes-$tag.log" -- node "$HERE/check-outcomes.mjs" \
      --outcome-set optional-off --dist "$dir/dist" --build-exit "$rc" \
      --log "$OUT/logs/30-build-$tag.log" --cache "$dir/node_modules/.astro" \
      --expect-html "Public With Optional Off" --out "$OUT/outcomes/optional-off-$manager.tsv"
  done
  tag="scale-300-npm"; dir="$WORK/sites/scale-300/npm"
  rc=$(last_exit "$OUT/logs/30-build-$tag.log" 2>/dev/null || echo 1)
  run_cmd outcomes "$OUT/logs/40-outcomes-$tag.log" -- node "$HERE/check-outcomes.mjs" \
    --outcome-set scale-300 --dist "$dir/dist" --build-exit "$rc" \
    --log "$OUT/logs/30-build-$tag.log" --out "$OUT/outcomes/scale-300-npm.tsv"

  cat "$OUT/outcomes/optional-off-npm.tsv" > "$OUT/outcome-coverage.tsv"
  tail -n +2 "$OUT/outcomes/scale-300-npm.tsv" >> "$OUT/outcome-coverage.tsv"

  for f in optional-off-npm optional-off-pnpm scale-300-npm; do
    tail -n +2 "$OUT/outcomes/$f.tsv" | while IFS=$'\t' read -r id fx sf exp obs verdict detail ev; do
      case "$verdict" in PASS) ok "$id" "$exp on $sf observed $obs ($detail)" "$ev";;
        FAIL) bad "$id" "$exp on $sf observed $obs ($detail)" "$ev";;
        *) nv "$id" "$detail" "$ev";; esac
    done
  done

  if diff -q <(cut -f1,6 "$OUT/outcomes/optional-off-npm.tsv") <(cut -f1,6 "$OUT/outcomes/optional-off-pnpm.tsv") >/dev/null; then
    ok "outcome-manager-parity-optional-off" "npm and pnpm observations agree" "outcomes/optional-off-npm.tsv,outcomes/optional-off-pnpm.tsv"
  else
    bad "outcome-manager-parity-optional-off" "npm and pnpm observations differ" "outcomes/optional-off-npm.tsv,outcomes/optional-off-pnpm.tsv"
  fi
}

# ---------------------------------------------------------------------------
phase_perf() {
  echo "== performance / RH-01 output-shape measurements =="
  : > "$OUT/perf/budgets.tsv"
  printf 'metric\tvalue\tunit\tsurface\tverdict\tdetail\n' >> "$OUT/perf/budgets.tsv"
  local decl
  for decl in "optional-off:npm:binding" "multi-en-ja:derived:derived" "scale-300:derived:derived"; do
    local site rest mgr kind
    site="${decl%%:*}"; rest="${decl#*:}"; mgr="${rest%%:*}"; kind="${rest#*:}"
    local dir="$WORK/sites/$site/$mgr" tag="$site-$mgr"
    [ -d "$dir/dist" ] || { nv "perf-$tag" "no dist (build did not produce output)"; continue; }
    run_cmd perf "$OUT/logs/60-perf-$tag.log" -- node "$HERE/dist-stats.mjs" --dist "$dir/dist" \
      --out "$OUT/perf/$tag-stats.json" --label "$tag"
    local f="$OUT/perf/$tag-stats.json"
    local files total html js css stubs dupes pf
    files=$(node -p "require('$f').files"); total=$(node -p "require('$f').total_bytes")
    html=$(node -p "require('$f').html_pages"); js=$(node -p "require('$f').js_bytes"); css=$(node -p "require('$f').css_bytes")
    stubs=$(node -p "require('$f').fallback_stubs.length"); dupes=$(node -p "require('$f').duplicate_bodies.length")
    pf=$(node -p "require('$f').pagefind_present")
    local bt; bt=$(awk -F'\t' -v k="build-$tag-ms" '$1==k{print $2}' "$TIMINGS" | tail -1)
    {
      printf 'files\t%s\tcount\t%s\tMEASURED\t\n' "$files" "$tag"
      printf 'total_bytes\t%s\tbytes\t%s\tMEASURED\t\n' "$total" "$tag"
      printf 'html_pages\t%s\tcount\t%s\tMEASURED\t\n' "$html" "$tag"
      printf 'js_bytes\t%s\tbytes\t%s\tMEASURED\t\n' "$js" "$tag"
      printf 'css_bytes\t%s\tbytes\t%s\tMEASURED\t\n' "$css" "$tag"
      printf 'fallback_stubs\t%s\tcount\t%s\tMEASURED\t\n' "$stubs" "$tag"
      printf 'duplicate_bodies\t%s\tcount\t%s\tMEASURED\t\n' "$dupes" "$tag"
      printf 'pagefind_present\t%s\tbool\t%s\tMEASURED\t\n' "$pf" "$tag"
      printf 'build_wall_ms\t%s\tms\t%s\tMEASURED\t%s\n' "${bt:-NA}" "$tag" "$kind"
    } >> "$OUT/perf/budgets.tsv"
    ok "perf-$tag" "$files files / $total bytes / js=$js css=$css / stubs=$stubs dupes=$dupes / build=${bt:-NA}ms" "perf/$tag-stats.json"
  done

  # RH-01: no redundant locale routes / fallback stubs / runtime JS on the agreed page set.
  local js_all=0 stubs_all=0 dupes_all=0
  for tag in optional-off-npm multi-en-ja-derived scale-300-derived; do
    [ -f "$OUT/perf/$tag-stats.json" ] || continue
    js_all=$((js_all + $(node -p "require('$OUT/perf/$tag-stats.json').js_bytes")))
    stubs_all=$((stubs_all + $(node -p "require('$OUT/perf/$tag-stats.json').fallback_stubs.length")))
    dupes_all=$((dupes_all + $(node -p "require('$OUT/perf/$tag-stats.json').duplicate_bodies.length")))
  done
  [ "$js_all" = "0" ] && ok rh-01-no-runtime-js "0 JS bytes emitted across optional-off, multi-en-ja and scale-300 outputs" "perf/budgets.tsv" \
                       || bad rh-01-no-runtime-js "candidate emits $js_all JS bytes" "perf/budgets.tsv"
  [ "$stubs_all" = "0" ] && ok rh-01-no-fallback-stubs "0 fallback stubs (meta-refresh) across the agreed page set" "perf/budgets.tsv" \
                         || bad rh-01-no-fallback-stubs "$stubs_all fallback stubs found" "perf/budgets.tsv"
  [ "$dupes_all" = "0" ] && ok rh-01-no-duplicate-bodies "0 duplicate rendered bodies across locales" "perf/budgets.tsv" \
                         || bad rh-01-no-duplicate-bodies "$dupes_all duplicate body groups" "perf/budgets.tsv"
  # single-locale optional-off must emit no locale-prefixed routes at all
  local off_prefixes
  off_prefixes=$(node -p "JSON.stringify(require('$OUT/perf/optional-off-npm-stats.json').locale_prefixes)")
  [ "$off_prefixes" = "[]" ] && ok rh-01-single-locale-no-locale-routes "optional-off (single locale en) emits no locale-prefixed routes" "perf/optional-off-npm-stats.json" \
                             || bad rh-01-single-locale-no-locale-routes "locale prefixes=$off_prefixes" "perf/optional-off-npm-stats.json"
  # budget conformance: no frozen numeric threshold exists in the register/frozen contracts
  printf 'budget_conformance\tNOT_VERIFIED\t-\tagreed-page-set\tNOT_VERIFIED\tno frozen numeric budget exists (register condition "Budgets on retained UI"; P2-NEW-OD-04 records retained shared cost as NOT_MEASURED until measured). Measurements are recorded above; threshold comparison is not defined.\n' >> "$OUT/perf/budgets.tsv"
  nv budget-conformance "no frozen numeric budget/threshold in register or frozen contracts; measurements recorded, threshold comparison NOT_VERIFIED" "perf/budgets.tsv"

  # The binding agreed page set does not build (free tag), so its measurements are derived-only.
  nv perf-binding-agreed-page-set "binding SITE-MULTI-EN-JA and SITE-SCALE-300 builds fail ([TAXONOMY_UNKNOWN_TERM]); performance/accessibility measurements use disposable derived builds with free tags removed, so binding-surface measurement is NOT_VERIFIED" "logs/30-build-multi-en-ja-npm.log,logs/30-build-scale-300-npm.log"
  # P2-NEW-OD-04 "optional measured only when enabled": C1 models no optional feature surface.
  nv optional-cost-measurement "candidate C1 models no optional feature surface (features/comments/analytics/vndb are UNMAPPED in mapping/optional-off-npm.tsv), so there is no optional-on variant to compare; the enabled-state cost cannot be measured" "mapping/optional-off-npm.tsv"
}

# ---------------------------------------------------------------------------
a11y_run() { # TAG DIST PAGES
  local tag="$1" dist="$2" pages="$3"
  [ -d "$dist" ] || { nv "a11y-$tag" "no dist; probe cannot run" "-"; return; }
  run_cmd a11y "$OUT/logs/70-a11y-$tag.log" -- env NODE_PATH="$PROBE_DIR/node_modules" node "$HERE/a11y-probe.mjs" \
    --dist "$dist" --pages "$pages" --engines chromium,firefox,webkit \
    --axe "$AXE" --playwright "$PW" --out "$OUT/a11y/$tag.json"
  local rc; rc=$(last_exit "$OUT/logs/70-a11y-$tag.log")
  [ "$rc" = "0" ] && ok "a11y-axe-executed-$tag" "axe-core ran in chromium, firefox and webkit" "a11y/$tag.json" \
                  || { bad "a11y-axe-executed-$tag" "probe exit=$rc" "logs/70-a11y-$tag.log"; return; }
  # summarize: total violations, max impact
  local summary
  summary=$(node -e '
    const d=require(process.argv[1]);
    let n=0, crit=0, ser=0, mod=0, pages=0, errors=0;
    const rules={};
    for(const r of d.results){
      if(r.error){errors++;continue}
      pages++;
      for(const v of r.axe.violations){n++; rules[v.id]=(rules[v.id]||0)+v.nodes;
        if(v.impact==="critical")crit++; else if(v.impact==="serious")ser++; else if(v.impact==="moderate")mod++;}
    }
    console.log(JSON.stringify({pages,errors,violations:n,critical:crit,serious:ser,moderate:mod,rules}));
  ' "$OUT/a11y/$tag.json")
  printf '%s\t%s\n' "$tag" "$summary" >> "$OUT/a11y/summary.tsv"
  local crit ser mod
  crit=$(node -p "JSON.parse(process.argv[1]).critical" "$summary")
  ser=$(node -p "JSON.parse(process.argv[1]).serious" "$summary")
  mod=$(node -p "JSON.parse(process.argv[1]).moderate" "$summary")
  if [ "$crit" != "0" ] || [ "$ser" != "0" ]; then
    bad "a11y-axe-findings-$tag" "axe found critical=$crit serious=$ser moderate=$mod violations (axe != WCAG; manual/AT NOT_VERIFIED)" "a11y/$tag.json"
  else
    nv "a11y-axe-findings-$tag" "axe found critical=0 serious=0 moderate=$mod; axe is not WCAG conformance and no manual/AT pass was performed" "a11y/$tag.json"
  fi
}

phase_a11y() {
  echo "== accessibility probes (axe-core; axe != WCAG) =="
  : > "$OUT/a11y/summary.tsv"
  a11y_run "optional-off" "$WORK/sites/optional-off/npm/dist" "index.html,posts/public/index.html,archive/index.html"
  a11y_run "multi-en-ja-derived" "$WORK/sites/multi-en-ja/derived/dist" "index.html,posts/hello-world/index.html,ja/posts/hello-world/index.html,archive/index.html"
  a11y_run "scale-300-derived" "$WORK/sites/scale-300/derived/dist" "index.html,posts/p001/index.html,ja/posts/p001/index.html,archive/index.html"

  # RH-28 residual: what automated engines cannot prove.
  nv rh-28-real-device-screen-reader "no physical device or screen-reader (AT) run was performed" "-"
  nv rh-28-manual-keyboard "no manual keyboard traversal/focus-order test was performed; only focusable-element counts were recorded" "a11y/*.json"
  nv rh-28-long-run-memory "no long-run memory measurement was performed" "-"
  nv rh-28-field-cwv "only loopback lab LCP/CLS in Chromium was recorded; field CWV (real network/device) not measured" "a11y/*.json"
  nv rh-28-immutable-cache "static probe server sets no cache headers; deployment immutable-cache behavior not exercised" "-"
  nv a11y-wcag-conformance "axe-core is not WCAG conformance; no manual WCAG 2.2 AA audit or AT testing was performed" "a11y/summary.tsv"

  # reduced motion: candidate emits no CSS/JS at all, so no animation surface exists.
  local js css
  js=$(node -p "require('$OUT/perf/optional-off-npm-stats.json').js_bytes" 2>/dev/null || echo NA)
  css=$(node -p "require('$OUT/perf/optional-off-npm-stats.json').css_bytes" 2>/dev/null || echo NA)
  [ "$js" = "0" ] && [ "$css" = "0" ] \
    && ok rh-28-no-motion-surface "candidate emits no JS/CSS, so the static output contains no animation to gate on reduced motion" "perf/budgets.tsv" \
    || nv rh-28-no-motion-surface "candidate emits js=$js css=$css bytes; reduced-motion behavior of interactive surfaces not exercised" "perf/budgets.tsv"

  # engine coverage: axe actually executed in all three engines
  local engines_ok
  engines_ok=$(node -e '
    const d=require(process.argv[1]);
    const seen=new Set(d.results.filter(r=>!r.error).map(r=>r.engine));
    console.log(["chromium","firefox","webkit"].every(e=>seen.has(e))?"yes":"no");
  ' "$OUT/a11y/multi-en-ja-derived.json" 2>/dev/null || echo no)
  [ "$engines_ok" = "yes" ] && ok rh-28-engine-coverage "axe executed in chromium, firefox and webkit on the multi-en-ja derived build" "a11y/multi-en-ja-derived.json" \
                            || nv rh-28-engine-coverage "not all three engines produced results" "a11y/summary.tsv"
}

# ---------------------------------------------------------------------------
phase_controls() {
  echo "== negative controls =="
  local ctl="$WORK/controls"; rm -rf "$ctl"; mkdir -p "$ctl"
  : > "$OUT/controls.tsv"; printf 'control\tverdict\tdetail\n' >> "$OUT/controls.tsv"

  # NC1 tampered C1 byte must fail the frozen digest
  cp "$C1_TGZ" "$ctl/tampered.tgz"
  printf '\x00' | dd of="$ctl/tampered.tgz" bs=1 seek=100 conv=notrunc status=none
  if [ "$(sha256 "$ctl/tampered.tgz")" != "$C1_SHA" ]; then
    printf 'NC1-tampered-c1\tDETECTED\ttampered copy digest differs from frozen C1\n' >> "$OUT/controls.tsv"; ok nc1-tampered-c1-detected "digest check rejects a changed byte" "controls.tsv"
  else printf 'NC1-tampered-c1\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc1-tampered-c1-detected "tamper not detected" "controls.tsv"; fi

  # NC2 pagefind sensitivity: OUT-0398 must flip with/without an index
  mkdir -p "$ctl/dist-pos/posts/public" "$ctl/dist-pos/_pagefind" "$ctl/dist-neg/posts/public"
  echo '<h1>Public With Optional Off</h1>' > "$ctl/dist-pos/posts/public/index.html"
  echo 'window.pf=1' > "$ctl/dist-pos/_pagefind/pagefind.js"
  cp "$ctl/dist-pos/posts/public/index.html" "$ctl/dist-neg/posts/public/index.html"
  node "$HERE/check-outcomes.mjs" --outcome-set optional-off --dist "$ctl/dist-pos" --build-exit 0 --log /dev/null --expect-html "Public With Optional Off" --out "$ctl/out-pos/optional-off.tsv" >/dev/null 2>&1
  node "$HERE/check-outcomes.mjs" --outcome-set optional-off --dist "$ctl/dist-neg" --build-exit 0 --log /dev/null --expect-html "Public With Optional Off" --out "$ctl/out-neg/optional-off.tsv" >/dev/null 2>&1
  if awk -F'\t' '$1=="OUT-0398" && $6=="PASS"' "$ctl/out-pos/optional-off.tsv" | grep -q . && awk -F'\t' '$1=="OUT-0398" && $6=="FAIL"' "$ctl/out-neg/optional-off.tsv" | grep -q .; then
    printf 'NC2-pagefind-sensitivity\tDETECTED\tindex presence flips OUT-0398\n' >> "$OUT/controls.tsv"; ok nc2-pagefind-sensitivity "OUT-0398 passes with an index and fails without one" "controls.tsv"
  else printf 'NC2-pagefind-sensitivity\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc2-pagefind-sensitivity "OUT-0398 insensitive" "controls.tsv"; fi

  # NC3 asset-scan sensitivity: an injected disabled-feature asset must flip OUT-0396
  rm -rf "$ctl/dist-asset"; cp -r "$ctl/dist-pos" "$ctl/dist-asset"; echo 'x' > "$ctl/dist-asset/gallery-widget.js"
  node "$HERE/check-outcomes.mjs" --outcome-set optional-off --dist "$ctl/dist-asset" --build-exit 0 --log /dev/null --expect-html "Public With Optional Off" --out "$ctl/out-asset/optional-off.tsv" >/dev/null 2>&1
  if awk -F'\t' '$1=="OUT-0396" && $6=="FAIL"' "$ctl/out-asset/optional-off.tsv" | grep -q .; then
    printf 'NC3-asset-sensitivity\tDETECTED\tinjected gallery asset flips OUT-0396\n' >> "$OUT/controls.tsv"; ok nc3-asset-sensitivity "OUT-0396 detects a disabled-feature asset" "controls.tsv"
  else printf 'NC3-asset-sensitivity\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc3-asset-sensitivity "OUT-0396 insensitive" "controls.tsv"; fi

  # NC4 log/cache sensitivity: an injected disabled-feature log token must flip OUT-0397
  printf 'initialised gallery module\n' > "$ctl/poison.log"
  node "$HERE/check-outcomes.mjs" --outcome-set optional-off --dist "$ctl/dist-pos" --build-exit 0 --log "$ctl/poison.log" --expect-html "Public With Optional Off" --out "$ctl/out-log/optional-off.tsv" >/dev/null 2>&1
  if awk -F'\t' '$1=="OUT-0397" && $6=="FAIL"' "$ctl/out-log/optional-off.tsv" | grep -q .; then
    printf 'NC4-log-sensitivity\tDETECTED\tinjected gallery log token flips OUT-0397\n' >> "$OUT/controls.tsv"; ok nc4-log-sensitivity "OUT-0397 detects a disabled-feature log artifact" "controls.tsv"
  else printf 'NC4-log-sensitivity\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc4-log-sensitivity "OUT-0397 insensitive" "controls.tsv"; fi

  # NC5 axe sensitivity: a page with an image missing alt must be flagged
  rm -rf "$ctl/dist-a11y"; mkdir -p "$ctl/dist-a11y"
  printf '<!doctype html><html lang="en"><head><title>nc</title></head><body><img src="/x.png"></body></html>\n' > "$ctl/dist-a11y/index.html"
  env NODE_PATH="$PROBE_DIR/node_modules" node "$HERE/a11y-probe.mjs" --dist "$ctl/dist-a11y" --pages "index.html" --engines chromium \
    --axe "$AXE" --playwright "$PW" --out "$ctl/a11y-nc.json" >/dev/null 2>&1
  if node -e 'const d=require(process.argv[1]);process.exit(d.results.some(r=>r.axe&&r.axe.violations.some(v=>v.id==="image-alt"))?0:1)' "$ctl/a11y-nc.json" 2>/dev/null; then
    printf 'NC5-axe-sensitivity\tDETECTED\tmissing-alt image flagged as image-alt\n' >> "$OUT/controls.tsv"; ok nc5-axe-sensitivity "axe flags a deliberately inaccessible page" "controls.tsv"
  else printf 'NC5-axe-sensitivity\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc5-axe-sensitivity "axe detector insensitive" "controls.tsv"; fi

  # NC6 route-shape sensitivity: an injected meta-refresh stub must be detected
  rm -rf "$ctl/dist-stub"; cp -r "$ctl/dist-pos" "$ctl/dist-stub"
  printf '<!doctype html><html lang="ja"><head><meta http-equiv="refresh" content="0;url=/posts/public/"></head><body></body></html>\n' > "$ctl/dist-stub/ja-fallback.html"
  node "$HERE/dist-stats.mjs" --dist "$ctl/dist-stub" --out "$ctl/stub-stats.json" --label nc6 >/dev/null 2>&1
  if node -e 'const d=require(process.argv[1]);process.exit(d.fallback_stubs.length>=1?0:1)' "$ctl/stub-stats.json" 2>/dev/null; then
    printf 'NC6-stub-sensitivity\tDETECTED\tinjected meta-refresh stub flagged\n' >> "$OUT/controls.tsv"; ok nc6-stub-sensitivity "dist-stats detects a fallback stub" "controls.tsv"
  else printf 'NC6-stub-sensitivity\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc6-stub-sensitivity "stub detector insensitive" "controls.tsv"; fi

  # NC7 build-outcome sensitivity: a non-zero build exit must fail OUT-0498
  node "$HERE/check-outcomes.mjs" --outcome-set scale-300 --dist "$ctl/dist-pos" --build-exit 1 --log /dev/null --out "$ctl/out-build/scale-300.tsv" >/dev/null 2>&1
  if awk -F'\t' '$1=="OUT-0498" && $6=="FAIL"' "$ctl/out-build/scale-300.tsv" | grep -q .; then
    printf 'NC7-build-sensitivity\tDETECTED\tnon-zero build exit flips OUT-0498\n' >> "$OUT/controls.tsv"; ok nc7-build-sensitivity "OUT-0498 follows the build exit" "controls.tsv"
  else printf 'NC7-build-sensitivity\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc7-build-sensitivity "OUT-0498 insensitive" "controls.tsv"; fi
}

# ---------------------------------------------------------------------------
phase_aggregate() {
  echo "== aggregate =="
  local f d token
  for pair in "$WORK:<WORK>" "$REPO:<REPO>" "$FIXTURE_DIR:<Q-FIXTURE>" "$QPKG_DIR:<Q-PKG>" "$QSP_DIR:<Q-SP>" "$PROBE_DIR:<PROBE>"; do
    d="${pair%:*}"; token="${pair##*:}"
    grep -rlF "$d" "$OUT" --include='*.log' --include='*.txt' --include='*.tsv' --include='*.json' --include='*.md' 2>/dev/null | while read -r f; do
      sed -i "s|${d//./\\.}|$token|g" "$f"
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
  [ "$cmd" = "all" ] && { init_records; printf 'metric\tvalue\n' > "$TIMINGS"; }
  case "$cmd" in
    frozen) phase_frozen;;
    sites) phase_sites;;
    outcomes) phase_outcomes;;
    perf) phase_perf;;
    a11y) phase_a11y;;
    controls) phase_controls;;
    aggregate) phase_aggregate;;
    all)
      phase_frozen
      phase_sites
      phase_outcomes
      phase_perf
      phase_a11y
      phase_controls
      phase_aggregate
      ;;
    *) echo "unknown: $cmd"; exit 2;;
  esac
}
main "$@"
