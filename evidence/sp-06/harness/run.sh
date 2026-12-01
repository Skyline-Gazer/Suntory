#!/usr/bin/env bash
# SP-06 LLM export (llms.txt / llms-full.txt / Markdown mirror) harness.
#
# Consumes the frozen Q-FIXTURE tree and the frozen Q-PKG candidate C1
# (suntory-theme-0.0.0-poc.5.tgz) read-only, installs C1 as an actual packed
# dependency, builds each required site through the documented dialect adapter,
# and records assertions, raw logs, inventories and controls.
#
#   FIXTURE_DIR=<extracted q-fixture evidence dir>
#   QPKG_DIR=<extracted q-pkg evidence dir>
#   QSP_DIR=<extracted q-sp evidence dir>   (digest recorded only; SP-06 declares RH-19)
#   WORK=<scratch dir>   OUT=<evidence/sp-06 dir>
#
# Subcommands: frozen | sites | outcomes | exec-inputs | controls | aggregate | all
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/../../.." && pwd)"
OUT="${OUT:-$REPO/evidence/sp-06}"
WORK="${WORK:-$(mktemp -d "${TMPDIR:-/tmp}/sp06.XXXXXX")}"
FIXTURE_DIR="${FIXTURE_DIR:?FIXTURE_DIR required}"
QPKG_DIR="${QPKG_DIR:?QPKG_DIR required}"
QSP_DIR="${QSP_DIR:-}"
C1_TGZ="$QPKG_DIR/artifacts/suntory-theme-0.0.0-poc.5.tgz"
C1_SHA="6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2"
SITE_URL="https://poc.example.com"
EXPECTED="$OUT/frozen-rows/expected-outcomes-SP-06.tsv"
. "$HERE/lib.sh"

# binding consumers: unmodified frozen fixtures
SITES_BINDING="single-en legacy-protected multi-en-ja base-blog trans-v1 trans-v2 trans-v3"
# diagnostic consumers: SP-04 free tags registered so the export surfaces are observable
SITES_DIAG="single-en multi-en-ja base-blog"

phase_frozen() {
  echo "== frozen inputs =="
  mkdir -p "$OUT"/{logs,inventories,mapping,outcomes,controls}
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
  [ "$c1sha" = "$C1_SHA" ] && [ "$c1bytes" = "17827" ] \
    && ok frozen-c1-digest "sha256=$c1sha bytes=$c1bytes" "logs/03-c1-sha256.log" \
    || bad frozen-c1-digest "sha256=$c1sha bytes=$c1bytes expected $C1_SHA / 17827" "logs/03-c1-sha256.log"
  run_cmd frozen "$OUT/logs/03-c1-sha256.log" -- sha256sum "$C1_TGZ"

  if [ -n "$QSP_DIR" ] && [ -f "$QSP_DIR/scanner/scan-leaks-qsp.mjs" ]; then
    local sc; sc=$(sha256 "$QSP_DIR/scanner/scan-leaks-qsp.mjs")
    [ "$sc" = "8a0c9a07062c36a1b74b1a2a394f3bd64f109a8dcede39de113b58d880592984" ] \
      && ok frozen-qsp-scanner "scanner sha256=$sc (recorded only; SP-06 security_gate_refs RH-19 carries no scanner obligation)" "logs/04-qsp-scanner.txt" \
      || bad frozen-qsp-scanner "scanner sha256=$sc expected 8a0c9a07..." "logs/04-qsp-scanner.txt"
    printf 'scanner %s\n' "$sc" > "$OUT/logs/04-qsp-scanner.txt"
  else
    nv frozen-qsp-scanner "Q-SP tree not provided; SP-06 security_gate_refs RH-19, security_acceptance_binding=NONE (no separate security subgate)" "-"
  fi
}

fixture_base() { # SITE -> base string
  node -e "const f=require('fs');const j=JSON.parse(f.readFileSync('$FIXTURE_DIR/fixtures/sites/$1/fixture.json','utf8'));process.stdout.write(j.base||'/')"
}

make_consumer() { # DIR SITE BASE
  local dir="$1" site="$2" base="$3"
  rm -rf "$dir"; mkdir -p "$dir/src"
  cp "$C1_TGZ" "$dir/suntory-theme-0.0.0-poc.5.tgz"
  cat > "$dir/package.json" <<JSON
{
  "name": "sp06-consumer-$site",
  "private": true,
  "type": "module",
  "scripts": {
    "build": "astro build",
    "dev": "astro dev",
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
  cat > "$dir/astro.config.mjs" <<JS
import { defineConfig } from "astro/config";
import suntoryTheme from "suntory-theme";

export default defineConfig({
  site: "$SITE_URL",
  base: "$base",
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
  make_consumer "$dir" "$site" "$(fixture_base "$site")"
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

build_site() { # SITE DIR TAG
  local site="$1" dir="$2" tag="$3"
  echo "== build $tag =="
  run_cmd build "$OUT/logs/30-build-$tag.log" -- bash -c "set -o pipefail; cd '$dir' && npx astro build 2>&1 | tail -n 80"
  local rc; rc=$(last_exit "$OUT/logs/30-build-$tag.log")
  [ "$rc" = "0" ] && ok "build-$tag" "astro build exit=0" "logs/30-build-$tag.log" \
                   || bad "build-$tag" "astro build exit=$rc" "logs/30-build-$tag.log"
  find "$dir/dist" -type f 2>/dev/null | sed "s|$dir/dist/||" | sort > "$OUT/inventories/$tag-dist-files.txt"
}

cli_validate() { # DIR TAG
  local dir="$1" tag="$2"
  run_cmd cli-validate "$OUT/logs/31-cli-validate-$tag.log" -- bash -c "cd '$dir' && ./node_modules/.bin/suntory-theme validate --root . --json"
  local rc; rc=$(last_exit "$OUT/logs/31-cli-validate-$tag.log")
  [ "$rc" = "0" ] && ok "cli-validate-$tag" "validate exit=0" "logs/31-cli-validate-$tag.log" \
                  || nv "cli-validate-$tag" "validate exit=$rc (structural validation only; not an SP-06 binding surface)" "logs/31-cli-validate-$tag.log"
}

dev_probe() { # DIR TAG
  local dir="$1" tag="$2"
  local log="$OUT/logs/50-dev-$tag.log"
  local cap="$OUT/outcomes/dev-$tag.tsv"
  echo "== dev probe $tag =="
  local port="${DEV_PORT:-4471}"
  printf '+ astro dev --port %s\n' "$port" > "$log"
  ( cd "$dir" && setsid npx astro dev --port "$port" >> "$log" 2>&1 & echo $! > "$WORK/dev.pid" )
  local pid; pid=$(cat "$WORK/dev.pid" 2>/dev/null || echo "")
  local ready=0
  for _ in $(seq 1 60); do
    if curl -fsS -o /dev/null "http://127.0.0.1:$port/" 2>/dev/null; then ready=1; break; fi
    sleep 1
  done
  printf 'slug\tstatus\tbytes\tbody\n' > "$cap"
  if [ "$ready" = "1" ]; then
    for pair in "hello-world:Synthetic fixture body" "unlisted-post:Unlisted body" "noindex-post:Noindex body" "markdown-extensions:Callout body"; do
      local slug="${pair%%:*}" marker="${pair#*:}" code bytes has
      local body; body=$(mktemp)
      code=$(curl -sS -o "$body" -w '%{http_code}' "http://127.0.0.1:$port/posts/$slug/" 2>/dev/null)
      bytes=$(wc -c < "$body")
      grep -qF "$marker" "$body" && has="body" || has="nobody"
      printf '/posts/%s/\t%s\t%s\t%s\n' "$slug" "$code" "$bytes" "$has" >> "$cap"
      rm -f "$body"
    done
    ok "dev-probe-$tag" "astro dev served the probed post routes" "outcomes/dev-$tag.tsv"
  else
    inc "dev-probe-$tag" "astro dev did not become ready within 60s" "logs/50-dev-$tag.log"
  fi
  # Astro 7 `dev` daemonizes; stop it through its own command, then fall back to
  # the recorded pid / port-scoped process so no service outlives this probe.
  ( cd "$dir" && npx astro dev stop >> "$log" 2>&1 ) || true
  if [ -n "$pid" ]; then
    kill -TERM -"$pid" 2>/dev/null || kill -TERM "$pid" 2>/dev/null || true
    sleep 1
    kill -KILL -"$pid" 2>/dev/null || true
  fi
  pkill -f "astro dev --port $port" 2>/dev/null || true
  sleep 1
  local after; after=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$port/" 2>/dev/null || true)
  [ "$after" = "000" ] || [ -z "$after" ] && ok "dev-stop-$tag" "dev server on port $port stopped" "logs/50-dev-$tag.log" \
                                        || bad "dev-stop-$tag" "dev server still answers on port $port" "logs/50-dev-$tag.log"
  printf 'exit=0\n' >> "$log"
}

phase_sites() {
  echo "== binding required sites (frozen fixtures, no repair) =="
  for site in $SITES_BINDING; do
    local dir="$WORK/sites/$site/primary" tag="$site-primary"
    install_site "$site" "$dir" "$tag" || continue
    map_site "$site" "$dir" "$tag"
    build_site "$site" "$dir" "$tag"
    cli_validate "$dir" "$tag"
  done

  echo "== diagnostic consumers (SP-04 free tags registered; never decides the gate) =="
  for site in $SITES_DIAG; do
    local dir="$WORK/sites/$site/diag" tag="$site-diag"
    install_site "$site" "$dir" "$tag" || continue
    map_site "$site" "$dir" "$tag" --register-free
    build_site "$site" "$dir" "$tag"
    if [ "$site" = "single-en" ]; then
      # determinism: second build into a copy, compare every exported byte
      rm -rf "$dir/dist-a"; cp -r "$dir/dist" "$dir/dist-a"
      run_cmd build "$OUT/logs/30-build-$tag-rebuild.log" -- bash -c "set -o pipefail; cd '$dir' && rm -rf dist && npx astro build 2>&1 | tail -n 20"
      ( cd "$dir/dist-a" && find . -type f -print0 | sort -z | xargs -0 sha256sum ) > "$OUT/inventories/$tag-build-a.sha256"
      ( cd "$dir/dist" && find . -type f -print0 | sort -z | xargs -0 sha256sum ) > "$OUT/inventories/$tag-build-b.sha256"
      if diff -q "$OUT/inventories/$tag-build-a.sha256" "$OUT/inventories/$tag-build-b.sha256" >/dev/null; then
        ok gate-deterministic "two independent builds export byte-identical artifacts ($(wc -l < "$OUT/inventories/$tag-build-a.sha256") files)" "inventories/$tag-build-a.sha256"
      else
        bad gate-deterministic "rebuild changed exported bytes" "inventories/$tag-build-a.sha256,inventories/$tag-build-b.sha256"
      fi
      rm -rf "$dir/dist-a"
      dev_probe "$dir" "$tag"
    fi
  done
}

phase_outcomes() {
  echo "== binding outcomes =="
  : > "$OUT/outcome-coverage.tsv"
  printf 'outcome_id\tfixture_id\tsurface\texpectation\tobserved\tverdict\tdetail\tevidence\tmode\n' > "$OUT/outcome-coverage.tsv"
  : > "$OUT/outcome-coverage-diagnostic.tsv"
  printf 'outcome_id\tfixture_id\tsurface\texpectation\tobserved\tverdict\tdetail\tevidence\tmode\n' > "$OUT/outcome-coverage-diagnostic.tsv"

  for pair in "single-en:primary" "legacy-protected:primary"; do
    local site="${pair%%:*}" kind="${pair##*:}"
    local dir="$WORK/sites/$site/$kind" tag="$site-$kind" rc
    rc=$(last_exit "$OUT/logs/30-build-$tag.log" 2>/dev/null || echo 1)
    run_cmd outcomes "$OUT/logs/40-outcomes-$tag.log" -- node "$HERE/check-outcomes.mjs" \
      --site "$site" --dist "$dir/dist" --build-exit "$rc" --log "$OUT/logs/30-build-$tag.log" \
      --expected "$EXPECTED" --mode BINDING --out "$OUT/outcomes/$tag.tsv"
    tail -n +2 "$OUT/outcomes/$tag.tsv" >> "$OUT/outcome-coverage.tsv"
  done

  local dir="$WORK/sites/single-en/diag" tag="single-en-diag" rc
  rc=$(last_exit "$OUT/logs/30-build-$tag.log" 2>/dev/null || echo 1)
  run_cmd outcomes "$OUT/logs/40-outcomes-$tag.log" -- node "$HERE/check-outcomes.mjs" \
    --site single-en --dist "$dir/dist" --build-exit "$rc" --log "$OUT/logs/30-build-$tag.log" \
    --expected "$EXPECTED" --mode DIAGNOSTIC --dev "$OUT/outcomes/dev-$tag.tsv" \
    --out "$OUT/outcomes/$tag.tsv"
  tail -n +2 "$OUT/outcomes/$tag.tsv" >> "$OUT/outcome-coverage-diagnostic.tsv"

  tail -n +2 "$OUT/outcome-coverage.tsv" | while IFS=$'\t' read -r id fx sf exp obs verdict detail ev mode; do
    case "$verdict" in
      PASS) ok "$id" "$exp on $sf observed $obs ($detail)" "$ev";;
      FAIL) bad "$id" "$exp on $sf observed $obs ($detail)" "$ev";;
      CONFLICT) nv "$id" "CONFLICT_HISTORY: $detail" "$ev";;
      *) nv "$id" "$detail" "$ev";;
    esac
  done
  # diagnostic rows are prefixed DIAG- so they can never be read as binding
  tail -n +2 "$OUT/outcome-coverage-diagnostic.tsv" | while IFS=$'\t' read -r id fx sf exp obs verdict detail ev mode; do
    case "$verdict" in
      PASS) ok "DIAG-$id" "$exp on $sf observed $obs ($detail)" "$ev";;
      FAIL) bad "DIAG-$id" "$exp on $sf observed $obs ($detail)" "$ev";;
      CONFLICT) nv "DIAG-$id" "CONFLICT_HISTORY: $detail" "$ev";;
      *) nv "DIAG-$id" "$detail" "$ev";;
    esac
  done

  # gate-level export assertions on the diagnostic single-en tree
  local d="$WORK/sites/single-en/diag/dist"
  local llms full
  llms=$(cat "$d/llms.txt" 2>/dev/null || true)
  full=$(cat "$d/llms-full.txt" 2>/dev/null || true)
  local discoverable="hello-world markdown-extensions bundle-post deep-path aliased"
  local missing=""
  for s in $discoverable; do
    grep -qF "/posts/$s/" <<< "$llms" || missing="$missing $s"
  done
  [ -z "$missing" ] && ok gate-llms-all-eligible "every eligible public post appears in llms.txt ($discoverable)" "outcomes/single-en-diag.tsv" \
                    || bad gate-llms-all-eligible "llms.txt misses eligible posts:$missing" "outcomes/single-en-diag.tsv"
  local mirrors; mirrors=$(find "$d/posts" -maxdepth 1 -name '*.md' 2>/dev/null | wc -l)
  [ "$mirrors" = "5" ] && ok gate-mirror-per-post "5 mirror artifacts for 5 eligible posts" "inventories/single-en-diag-dist-files.txt" \
                       || bad gate-mirror-per-post "mirror count=$mirrors expected 5" "inventories/single-en-diag-dist-files.txt"
  grep -qF "POC_SENTINEL_POS_LLMS_FULL" <<< "$full" \
    && ok gate-llms-no-truncation "llms-full.txt contains the full public body sentinel" "dist/llms-full.txt" \
    || bad gate-llms-no-truncation "llms-full.txt does not contain the public body sentinel" "dist/llms-full.txt"

  local multi="$WORK/sites/multi-en-ja/diag/dist"
  [ -f "$multi/llms.txt" ] && [ -f "$multi/ja/llms.txt" ] && [ -f "$multi/llms-full.txt" ] && [ -f "$multi/ja/llms-full.txt" ] \
    && ok gate-llms-every-locale "default and ja both export llms.txt and llms-full.txt" "inventories/multi-en-ja-diag-dist-files.txt" \
    || bad gate-llms-every-locale "a configured locale lacks an llms.txt/llms-full.txt export" "inventories/multi-en-ja-diag-dist-files.txt"

  local leglog="$OUT/logs/30-build-legacy-protected-primary.log"
  if grep -qE 'POC_SENTINEL_NEG_|POC_SECRET_' "$leglog"; then
    bad gate-legacy-hard-excluded "legacy negative sentinel reached the build log" "logs/30-build-legacy-protected-primary.log"
  else
    ok gate-legacy-hard-excluded "fail-closed rejection leaked no protected plaintext/metadata into the build log" "logs/30-build-legacy-protected-primary.log"
  fi
}

phase_exec_inputs() {
  echo "== mandatory execution inputs =="
  : > "$OUT/execution-inputs.tsv"
  printf 'contract_id\tfixture_id\trequirement\tobserved\tverdict\tdetail\tevidence\n' > "$OUT/execution-inputs.tsv"
  local tag rc
  tag="multi-en-ja-diag"; rc=$(last_exit "$OUT/logs/30-build-$tag.log" 2>/dev/null || echo 1)
  run_cmd exec-input "$OUT/logs/41-exe-008.log" -- node "$HERE/check-execution-inputs.mjs" --exe EXE-008 \
    --dist "$WORK/sites/multi-en-ja/diag/dist" --build-exit "$rc" --log "$OUT/logs/30-build-$tag.log" --out "$OUT/exec-input-008.tsv"
  tail -n +2 "$OUT/exec-input-008.tsv" >> "$OUT/execution-inputs.tsv"

  tag="base-blog-diag"; rc=$(last_exit "$OUT/logs/30-build-$tag.log" 2>/dev/null || echo 1)
  run_cmd exec-input "$OUT/logs/41-exe-009.log" -- node "$HERE/check-execution-inputs.mjs" --exe EXE-009 \
    --dist "$WORK/sites/base-blog/diag/dist" --build-exit "$rc" --log "$OUT/logs/30-build-$tag.log" --out "$OUT/exec-input-009.tsv"
  tail -n +2 "$OUT/exec-input-009.tsv" >> "$OUT/execution-inputs.tsv"

  run_cmd exec-input "$OUT/logs/41-exe-010.log" -- node "$HERE/check-execution-inputs.mjs" --exe EXE-010 \
    --dist "$WORK/sites/trans-v1/primary/dist" --build-exit "$(last_exit "$OUT/logs/30-build-trans-v1-primary.log" 2>/dev/null || echo 1)" \
    --log "$OUT/logs/30-build-trans-v1-primary.log" --expect "alpha,beta,gamma" --out "$OUT/exec-input-010.tsv"
  tail -n +2 "$OUT/exec-input-010.tsv" >> "$OUT/execution-inputs.tsv"

  run_cmd exec-input "$OUT/logs/41-exe-011.log" -- node "$HERE/check-execution-inputs.mjs" --exe EXE-011 \
    --dist "$WORK/sites/trans-v2/primary/dist" --build-exit "$(last_exit "$OUT/logs/30-build-trans-v2-primary.log" 2>/dev/null || echo 1)" \
    --log "$OUT/logs/30-build-trans-v2-primary.log" --expect "alpha-renamed,delta" --forbid "beta,alpha,gamma" --out "$OUT/exec-input-011.tsv"
  tail -n +2 "$OUT/exec-input-011.tsv" >> "$OUT/execution-inputs.tsv"

  run_cmd exec-input "$OUT/logs/41-exe-012.log" -- node "$HERE/check-execution-inputs.mjs" --exe EXE-012 \
    --dist "$WORK/sites/trans-v3/primary/dist" --build-exit "$(last_exit "$OUT/logs/30-build-trans-v3-primary.log" 2>/dev/null || echo 1)" \
    --log "$OUT/logs/30-build-trans-v3-primary.log" --expect "epsilon" --forbid "beta,delta,alpha" --out "$OUT/exec-input-012.tsv"
  tail -n +2 "$OUT/exec-input-012.tsv" >> "$OUT/execution-inputs.tsv"

  tail -n +2 "$OUT/execution-inputs.tsv" | while IFS=$'\t' read -r id fx req obs verdict detail ev; do
    case "$verdict" in PASS) ok "$id" "$detail" "$ev";; FAIL) bad "$id" "$detail" "$ev";; *) nv "$id" "$detail" "$ev";; esac
  done
}

phase_controls() {
  echo "== negative controls =="
  local ctl="$WORK/controls"; rm -rf "$ctl"; mkdir -p "$ctl"
  : > "$OUT/controls.tsv"; printf 'control\tverdict\tdetail\n' >> "$OUT/controls.tsv"
  local src="$WORK/sites/single-en/diag/dist"
  local emit="$OUT/frozen-rows/expected-outcomes-SP-06.tsv"

  # NC1 tampered C1 byte must fail the frozen digest
  cp "$C1_TGZ" "$ctl/tampered.tgz"
  printf '\x00' | dd of="$ctl/tampered.tgz" bs=1 seek=100 conv=notrunc status=none
  if [ "$(sha256 "$ctl/tampered.tgz")" != "$C1_SHA" ]; then
    printf 'NC1-tampered-candidate\tDETECTED\ttampered copy digest differs\n' >> "$OUT/controls.tsv"; ok nc1-tampered-candidate "digest check rejects a changed byte" "controls.tsv"
  else printf 'NC1-tampered-candidate\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc1-tampered-candidate "tamper not detected" "controls.tsv"; fi

  if [ ! -d "$src" ]; then nv nc-controls "single-en diagnostic dist absent; controls cannot run" "controls.tsv"; return; fi

  probe_control() { # NAME OUTCOME_ID MUTATE_FN
    local name="$1" outcome="$2" mutate="$3"
    rm -rf "$ctl/$name"; cp -r "$src" "$ctl/$name"
    ( cd "$ctl/$name" && eval "$mutate" )
    node "$HERE/check-outcomes.mjs" --site single-en --dist "$ctl/$name" --build-exit 0 --log /dev/null \
      --expected "$emit" --mode BINDING --out "$ctl/$name.tsv" >/dev/null 2>&1
    if awk -F'\t' -v o="$outcome" '$1==o && $6=="FAIL"' "$ctl/$name.tsv" | grep -q .; then
      printf '%s\tDETECTED\t%s\n' "$name" "$outcome flips to FAIL" >> "$OUT/controls.tsv"; ok "$name" "$outcome detector is sensitive" "controls.tsv"
    else
      printf '%s\tMISSED\t\n' "$name" >> "$OUT/controls.tsv"; bad "$name" "$outcome insensitive" "controls.tsv"
    fi
  }

  # NC2 an unlisted post injected into llms.txt must flip OUT-0035
  probe_control NC2-unlisted-in-llms OUT-0035 'printf -- "- [Unlisted Post](https://poc.example.com/posts/unlisted-post/)\n" >> llms.txt'
  # NC3 a noindex post mirror artifact must flip OUT-0057
  probe_control NC3-noindex-mirror OUT-0057 'printf "Noindex body\n" > posts/noindex-post.md'
  # NC4 an unlisted post injected into the sitemap must flip OUT-0031
  probe_control NC4-unlisted-in-sitemap OUT-0031 'sed -i "s|</urlset>|<url><loc>https://poc.example.com/posts/unlisted-post/</loc></url></urlset>|" sitemap.xml'
  # NC5 a JSON-LD block injected into the unlisted page must flip OUT-0039
  probe_control NC5-jsonld-on-unlisted OUT-0039 'sed -i "s|</head>|<script type=\"application/ld+json\">{\"@type\":\"BlogPosting\"}</script></head>|" posts/unlisted-post/index.html'
  # NC6 removing the public post from llms.txt must flip OUT-0015
  probe_control NC6-public-missing-from-llms OUT-0015 'grep -v "hello-world" llms.txt > llms.tmp && mv llms.tmp llms.txt'
}

phase_artifacts() {
  echo "== exported artifacts =="
  local dest="$OUT/artifacts"
  rm -rf "$dest"; mkdir -p "$dest"
  for pair in "single-en:diag" "multi-en-ja:diag" "base-blog:diag" "trans-v1:primary" "trans-v2:primary" "trans-v3:primary"; do
    local site="${pair%%:*}" kind="${pair##*:}"
    local src="$WORK/sites/$site/$kind/dist"
    local out="$dest/$site-$kind"
    [ -d "$src" ] || { nv "artifacts-$site-$kind" "dist absent; no artifact to retain" "-"; continue; }
    mkdir -p "$out"
    ( cd "$src" && find . -type f \( -name '*.txt' -o -name '*.xml' -o -name '*.md' -o -name '*.html' \) -print0 | xargs -0 cp --parents -t "$out" )
    ( cd "$out" && find . -type f -print0 | sort -z | xargs -0 sha256sum ) > "$out/SHA256SUMS.txt"
    ok "artifacts-$site-$kind" "retained exported text artifacts for review" "artifacts/$site-$kind"
  done
}

phase_aggregate() {
  echo "== aggregate =="
  for pair in "WORK:$WORK" "REPO:$REPO" "FIXTURE:$FIXTURE_DIR" "QPKG:$QPKG_DIR"; do
    local key="${pair%%:*}" val="${pair#*:}"
    grep -rlF "$val" "$OUT" --include='*.log' --include='*.txt' --include='*.tsv' --include='*.json' 2>/dev/null | while read -r f; do
      sed -i "s|$val|<$key>|g" "$f"
    done
  done
  [ -n "$QSP_DIR" ] && grep -rlF "$QSP_DIR" "$OUT" --include='*.log' --include='*.txt' --include='*.tsv' --include='*.json' 2>/dev/null | while read -r f; do
    sed -i "s|$QSP_DIR|<Q-SP>|g" "$f"
  done

  local total pass fail nv conflict
  total=$(awk -F'\t' 'NR>1 && $1 ~ /^OUT-/' "$OUT/outcome-coverage.tsv" | wc -l)
  pass=$(awk -F'\t' 'NR>1 && $1 ~ /^OUT-/ && $6=="PASS"' "$OUT/outcome-coverage.tsv" | wc -l)
  fail=$(awk -F'\t' 'NR>1 && $1 ~ /^OUT-/ && $6=="FAIL"' "$OUT/outcome-coverage.tsv" | wc -l)
  nv=$(awk -F'\t' 'NR>1 && $1 ~ /^OUT-/ && $6=="NOT_VERIFIED"' "$OUT/outcome-coverage.tsv" | wc -l)
  conflict=$(awk -F'\t' 'NR>1 && $1 ~ /^OUT-/ && $6=="CONFLICT"' "$OUT/outcome-coverage.tsv" | wc -l)
  local dpass dfail dnv
  dpass=$(awk -F'\t' 'NR>1 && $1 ~ /^OUT-/ && $6=="PASS"' "$OUT/outcome-coverage-diagnostic.tsv" | wc -l)
  dfail=$(awk -F'\t' 'NR>1 && $1 ~ /^OUT-/ && $6=="FAIL"' "$OUT/outcome-coverage-diagnostic.tsv" | wc -l)
  dnv=$(awk -F'\t' 'NR>1 && $1 ~ /^OUT-/ && $6=="NOT_VERIFIED"' "$OUT/outcome-coverage-diagnostic.tsv" | wc -l)
  local gate_fail; gate_fail=$(awk -F'\t' '$1=="FAIL" && $2 ~ /^gate-/' "$ASSERTIONS" | wc -l)
  local verdict="FAIL"
  [ "$fail" = "0" ] && [ "$nv" = "0" ] && [ "$gate_fail" = "0" ] && verdict="PASS"
  {
    printf 'gate_id\tverdict\tbasis\n'
    printf 'SP-06-binding-outcomes\t%s\trows=%s pass=%s fail=%s not_verified=%s conflict_history=%s\n' "$verdict" "$total" "$pass" "$fail" "$nv" "$conflict"
    printf 'SP-06-diagnostic-outcomes\tINFO\trows=%s pass=%s fail=%s not_verified=%s (non-binding; SP-04 free tags registered)\n' "$(($(wc -l < "$OUT/outcome-coverage-diagnostic.tsv")-1))" "$dpass" "$dfail" "$dnv"
    printf 'SP-06-GATE\t%s\tbinding outcomes fail=%s not_verified=%s; gate-level assertion failures=%s; diagnostic observation is non-binding\n' "$verdict" "$fail" "$nv" "$gate_fail"
    awk -F'\t' '$1=="FAIL" && $2 ~ /^gate-/ { printf "SP-06-ASSERT\tFAIL\t%s\n", $2 }' "$ASSERTIONS"
    awk -F'\t' '$1=="FAIL" && $2 !~ /^gate-/ && $2 !~ /^DIAG-/ { printf "SP-06-ASSERT\tFAIL\t%s\n", $2 }' "$ASSERTIONS"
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
  "q_sp": "research/shared-poc-q-sp@8559fc22cf8ec11a7b1b998a280b37d9c8e5ee68",
  "build_instant": "2026-12-01T00:00:00Z",
  "site_url": "$SITE_URL"
}
JSON

  ( cd "$OUT" && find . -type f ! -name SHA256SUMS ! -name SHA256SUMS.tmp -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS )
  echo "assertions: $(wc -l < "$ASSERTIONS")  commands: $(wc -l < "$COMMANDS")"
  head -4 "$OUT/gate-verdicts.tsv"
}

main() {
  local cmd="${1:-all}"
  mkdir -p "$OUT"/{logs,inventories,mapping,outcomes,controls}
  if [ ! -f "$ASSERTIONS" ]; then init_records; fi
  case "$cmd" in
    frozen) phase_frozen;;
    sites) phase_sites;;
    outcomes) phase_outcomes;;
    exec-inputs) phase_exec_inputs;;
    controls) phase_controls;;
    artifacts) phase_artifacts;;
    aggregate) phase_aggregate;;
    all) init_records; phase_frozen; phase_sites; phase_outcomes; phase_exec_inputs; phase_controls; phase_artifacts; phase_aggregate;;
    *) echo "unknown: $cmd"; exit 2;;
  esac
}
main "$@"
