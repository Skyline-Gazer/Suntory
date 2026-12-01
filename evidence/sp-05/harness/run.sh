#!/usr/bin/env bash
# SP-05 sitemap / feeds / SEO harness.
#
# Consumes the frozen Q-FIXTURE tree and the frozen Q-PKG candidate C1
# (suntory-theme-0.0.0-poc.5.tgz) read-only, installs C1 as an actual packed
# dependency, builds each required site through the documented dialect adapter,
# and records assertions, raw logs, inventories and controls.
#
#   FIXTURE_DIR=<extracted q-fixture evidence dir>
#   QPKG_DIR=<extracted q-pkg evidence dir>
#   QSP_DIR=<extracted q-sp evidence dir>   (digest recorded only; no SP-05 obligation)
#   WORK=<scratch dir>   OUT=<evidence/sp-05 dir>
#
# Subcommands: frozen | sites | outcomes | controls | aggregate | all
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/../../.." && pwd)"
OUT="${OUT:-$REPO/evidence/sp-05}"
WORK="${WORK:?WORK required (disk-backed scratch)}"
FIXTURE_DIR="${FIXTURE_DIR:?FIXTURE_DIR required}"
QPKG_DIR="${QPKG_DIR:?QPKG_DIR required}"
QSP_DIR="${QSP_DIR:-}"
export TMPDIR="$WORK/tmp"
export SP05_XML_TMP="$WORK/tmp"
mkdir -p "$TMPDIR"
C1_TGZ="$QPKG_DIR/artifacts/suntory-theme-0.0.0-poc.5.tgz"
C1_SHA="6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2"
SITE_URL="https://poc.example.com"
. "$HERE/lib.sh"

mkdir -p "$OUT"/{logs,inventories,mapping,outcomes,controls,frozen-rows}
mkdir -p "$WORK"/{dists,consumers,derived}

SITES="${SITES_OVERRIDE:-single-en multi-en-ja base-blog cjk-zh-ja feed-migration trans-v1 trans-v2 trans-v3 neg-dup-id state-combos timezone-tokyo}"
DEV_SITES="single-en state-combos"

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

  local head base; head=$(git -C "$REPO" rev-parse HEAD); base=$(git -C "$REPO" merge-base HEAD origin/dev)
  [ "$base" = "f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2" ] \
    && ok frozen-product-baseline "baseline(merge-base HEAD origin/dev)=$base; worktree HEAD=$head" "logs/04-baseline.txt" \
    || bad frozen-product-baseline "merge-base HEAD origin/dev=$base expected f3f1c085... (HEAD=$head)" "logs/04-baseline.txt"
  local outside; outside=$(git -C "$REPO" diff --name-only "$base"..HEAD | grep -vc '^evidence/sp-05/')
  [ "$outside" = "0" ] \
    && ok scope-evidence-only "commits on this branch touch only evidence/sp-05/ ($(git -C "$REPO" rev-list --count "$base"..HEAD) commits)" "logs/04-baseline.txt" \
    || bad scope-evidence-only "$outside changed file(s) outside evidence/sp-05/" "logs/04-baseline.txt"
  printf 'HEAD %s\nbaseline %s\nbranch %s\n' "$head" "$base" "$(git -C "$REPO" rev-parse --abbrev-ref HEAD)" > "$OUT/logs/04-baseline.txt"

  # frozen rows, copied verbatim from the frozen fixture dataset
  awk -F'\t' 'NR==1 || $1=="SP-05"' "$FIXTURE_DIR/gate-coverage.tsv" > "$OUT/frozen-rows/gate-coverage-SP-05.tsv"
  awk -F'\t' 'NR==1 || $1=="SP-05"' "$FIXTURE_DIR/gate-outcome-coverage.tsv" > "$OUT/frozen-rows/gate-outcome-coverage-SP-05.tsv"
  awk -F'\t' 'NR==FNR { if (FNR>1) ids[$3]=1; next } FNR==1 || ($1 in ids)' \
    "$OUT/frozen-rows/gate-outcome-coverage-SP-05.tsv" "$FIXTURE_DIR/expected-outcomes.tsv" > "$OUT/frozen-rows/expected-outcomes-SP-05.tsv"
  local fxids='FX-BASE-URLS|FX-CJK|FX-CJK-XML|FX-FEED-COLLISION|FX-FEED-FALLBACK-ID|FX-FEED-LEGACY-GUID|FX-FEED-MOVE|FX-FEED-RENAME|FX-FEED-STABLE-ID|FX-LANG-BASE|FX-MARKDOWN-EXT|FX-ROBOTS-BASE|FX-STATE-DRAFT|FX-STATE-EXPIRED|FX-STATE-FUTURE-UNLISTED|FX-STATE-NOINDEX|FX-STATE-PUBLIC|FX-STATE-SCHEDULED|FX-STATE-UNLISTED|FX-TRANS-V2|FX-TRANS-V3|FX-TZ-BARE-DATE|FX-TZ-EXPIRY-BOUNDARY|FX-TZ-EXPIRY-EXPIRED|FX-TZ-EXPLICIT-INSTANT'
  awk -F'\t' -v re="^($fxids)$" 'NR==1 || $1 ~ re' "$FIXTURE_DIR/surface-contract.tsv" > "$OUT/frozen-rows/surface-contract-SP-05.tsv"
  awk -F'\t' 'NR==1 || $8 ~ /SP-05/' "$FIXTURE_DIR/fixture-manifest.tsv" > "$OUT/frozen-rows/fixture-manifest-SP-05.tsv"
  local nrows; nrows=$(($(wc -l < "$OUT/frozen-rows/gate-outcome-coverage-SP-05.tsv") - 1))
  [ "$nrows" = "169" ] && ok frozen-gate-rows "gate-outcome-coverage SP-05 rows=$nrows" "frozen-rows/gate-outcome-coverage-SP-05.tsv" \
                       || bad frozen-gate-rows "gate-outcome-coverage SP-05 rows=$nrows expected 169" "frozen-rows/gate-outcome-coverage-SP-05.tsv"

  if [ -n "$QSP_DIR" ] && [ -f "$QSP_DIR/scanner/scan-leaks-qsp.mjs" ]; then
    run_cmd frozen "$OUT/logs/05-qsp-scanner.log" -- sha256sum "$QSP_DIR/scanner/scan-leaks-qsp.mjs"
    local sc; sc=$(sha256 "$QSP_DIR/scanner/scan-leaks-qsp.mjs")
    [ "$sc" = "8a0c9a07062c36a1b74b1a2a394f3bd64f109a8dcede39de113b58d880592984" ] \
      && ok frozen-qsp-scanner "scanner sha256=$sc (recorded; SP-05 register declares security_acceptance_binding=NONE)" "logs/05-qsp-scanner.txt" \
      || bad frozen-qsp-scanner "scanner sha256=$sc expected 8a0c9a07..." "logs/05-qsp-scanner.txt"
    printf 'scanner %s\n' "$sc" > "$OUT/logs/05-qsp-scanner.txt"

    # The issue text calls 68eee1ec... the SHA256 of fixtures/fixture-spec.json.
    # The frozen file's own SHA256 is 9d8975bf... (and the tree's SHA256SUMS says so);
    # 68eee1ec... is the source-spec digest embedded inside the JSON. Record both,
    # and do not report the issue-cited value as a matching file digest.
    run_cmd frozen "$OUT/logs/06-qsp-fixture-spec.log" -- sha256sum "$QSP_DIR/fixtures/fixture-spec.json"
    local spec spec_embedded
    spec=$(sha256 "$QSP_DIR/fixtures/fixture-spec.json")
    spec_embedded=$(sed -n 's/.*"digest": "\([0-9a-f]\{64\}\)".*/\1/p' "$QSP_DIR/fixtures/fixture-spec.json" | head -1)
    [ "$spec" = "9d8975bfc47800093de6003bef91f66e60926d728d230b35324c7a270105008f" ] \
      && ok frozen-qsp-fixture-spec "file sha256=$spec matches the frozen SHA256SUMS" "logs/06-qsp-fixture-spec.txt" \
      || bad frozen-qsp-fixture-spec "file sha256=$spec expected 9d8975bf..." "logs/06-qsp-fixture-spec.txt"
    if [ "$spec_embedded" = "68eee1ecb9569a981e1283e19dab4d0f06b330072a25130226de4414b8aeb45a" ]; then
      nv frozen-qsp-fixture-spec-issue-label "issue text labels 68eee1ec... as the file SHA, but it is the embedded source-spec digest; file SHA=9d8975bf...; SP-05 consumes neither value" "logs/06-qsp-fixture-spec.txt"
    else
      bad frozen-qsp-fixture-spec-embedded "embedded digest=$spec_embedded expected 68eee1ec..." "logs/06-qsp-fixture-spec.txt"
    fi
    printf 'file %s\nembedded_digest %s\n' "$spec" "$spec_embedded" > "$OUT/logs/06-qsp-fixture-spec.txt"
  else
    nv frozen-qsp-scanner "Q-SP tree not provided; SP-05 register row declares security_acceptance_binding=NONE" "-"
  fi
}

make_consumer() { # DIR SITE BASE
  local dir="$1" site="$2" base="$3"
  rm -rf "$dir"; mkdir -p "$dir/src"
  cp "$C1_TGZ" "$dir/suntory-theme-0.0.0-poc.5.tgz"
  cat > "$dir/package.json" <<JSON
{
  "name": "sp05-consumer-$site",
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

fixture_base() { # SITE
  node -e "const fs=require('fs');console.log(JSON.parse(fs.readFileSync('$FIXTURE_DIR/fixtures/sites/$1/fixture.json','utf8')).base||'/')"
}

install_site() { # SITE DIR TAG
  local site="$1" dir="$2" tag="$3"
  run_cmd install "$OUT/logs/20-install-$tag.log" -- bash -c "set -o pipefail; cd '$dir' && npm install --no-audit --no-fund 2>&1 | tail -n 30"
  local rc; rc=$(last_exit "$OUT/logs/20-install-$tag.log")
  [ "$rc" = "0" ] && ok "install-$tag" "packed install exit=0" "logs/20-install-$tag.log" \
                   || { bad "install-$tag" "packed install exit=$rc" "logs/20-install-$tag.log"; return 1; }
  local ver; ver=$(node -p "require('$dir/node_modules/suntory-theme/package.json').version" 2>/dev/null)
  [ "$ver" = "0.0.0-poc.5" ] && ok "installed-version-$tag" "0.0.0-poc.5" "logs/20-install-$tag.log" \
                             || bad "installed-version-$tag" "version=$ver" "logs/20-install-$tag.log"
}

map_site() { # SITE DIR TAG FIXTURE_PATH [flags...]
  local site="$1" dir="$2" tag="$3" fx="$4"; shift 4
  run_cmd map "$OUT/logs/21-map-$tag.log" -- node "$HERE/map-fixture.mjs" \
    --fixture "$fx" --consumer "$dir" --report "$OUT/mapping/$tag.tsv" "$@"
  local rc; rc=$(last_exit "$OUT/logs/21-map-$tag.log")
  [ "$rc" = "0" ] && ok "map-$tag" "fixture dialect mapped to C1 SPEC" "mapping/$tag.tsv" \
                   || bad "map-$tag" "adapter exit=$rc" "logs/21-map-$tag.log"
  return "$rc"
}

build_site() { # SITE DIR TAG [ok|error]
  local site="$1" dir="$2" tag="$3" expect="${4:-ok}"
  run_cmd build "$OUT/logs/30-build-$tag.log" -- bash -c "set -o pipefail; cd '$dir' && npx astro build 2>&1 | tail -n 120"
  local rc; rc=$(last_exit "$OUT/logs/30-build-$tag.log")
  if [ "$expect" = "error" ]; then
    [ "$rc" != "0" ] && ok "build-$tag" "astro build rejected the input with exit=$rc (expected fail-closed)" "logs/30-build-$tag.log" \
                     || bad "build-$tag" "astro build exit=0 but the input must fail closed" "logs/30-build-$tag.log"
  else
    [ "$rc" = "0" ] && ok "build-$tag" "astro build exit=0" "logs/30-build-$tag.log" \
                   || bad "build-$tag" "astro build exit=$rc" "logs/30-build-$tag.log"
  fi
  rm -rf "$WORK/dists/$tag"
  if [ -d "$dir/dist" ]; then cp -a "$dir/dist" "$WORK/dists/$tag"; fi
  find "$WORK/dists/$tag" -type f 2>/dev/null | sed "s|$WORK/dists/$tag/||" | sort > "$OUT/inventories/$tag-dist-files.txt"
  printf '%s\n' "$rc" > "$WORK/build-exit-$tag"
  return 0
}

dev_probe() { # TAG DIR routes...
  local tag="$1" dir="$2"; shift 2
  local port=$(( 4500 + (RANDOM % 400) ))
  local tsv="$OUT/logs/50-dev-$tag.tsv"
  printf 'route\tstatus\tlocation\n' > "$tsv"
  ( cd "$dir" && setsid npx astro dev --host 127.0.0.1 --port "$port" > "$OUT/logs/50-dev-$tag.log" 2>&1 & echo $! > "$WORK/dev-$tag.pid" )
  local dpid; dpid=$(cat "$WORK/dev-$tag.pid" 2>/dev/null || true)
  local code="" i
  for i in $(seq 1 60); do
    code=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$port/" 2>/dev/null || true)
    [ "$code" = "200" ] && break
    sleep 0.5
  done
  for route in "$@"; do
    local body; body=$(curl -s -o /dev/null -w '%{http_code}\t%{redirect_url}' "http://127.0.0.1:$port$route" 2>/dev/null || printf '000\t')
    printf '%s\t%s\n' "$route" "$body" >> "$tsv"
  done
  if [ -n "$dpid" ]; then kill -TERM -- -"$dpid" 2>/dev/null || kill -TERM "$dpid" 2>/dev/null || true; fi
  sleep 1
  local leftover; leftover=$(pgrep -f "astro dev --host 127.0.0.1 --port $port" || true)
  [ -n "$leftover" ] && kill -KILL $leftover 2>/dev/null || true
  if [ "$code" = "200" ]; then ok "dev-probe-$tag" "dev server ready on :$port; $# routes probed" "logs/50-dev-$tag.tsv"
  else bad "dev-probe-$tag" "dev server did not become ready (last status '$code')" "logs/50-dev-$tag.log"; fi
}

phase_sites() {
  echo "== sites =="
  local site dir base fx tag
  for site in $SITES; do
    dir="$WORK/consumers/$site"
    base=$(fixture_base "$site")
    fx="$FIXTURE_DIR/fixtures/sites/$site"
    make_consumer "$dir" "$site" "$base"
    install_site "$site" "$dir" "$site" || continue

    # binding: strict fixture dialect, free tags untouched, unknown keys passed through
    if map_site "$site" "$dir" "$site-binding" "$fx"; then
      build_site "$site" "$dir" "$site-binding"
    else
      bad "build-$site-binding" "adapter refused the fixture; no build attempted" "logs/21-map-$site-binding.log"
      printf '1\n' > "$WORK/build-exit-$site-binding"
      rm -rf "$WORK/dists/$site-binding"; mkdir -p "$WORK/dists/$site-binding"
    fi

    # reset the derived tree between binding and diagnostic; keep the consumer
    # scaffolding (src/content.config.ts) and the installed node_modules
    rm -rf "$dir/public"
    find "$dir/src" -mindepth 1 -maxdepth 1 ! -name 'content.config.ts' -exec rm -rf {} + 2>/dev/null || true
    rm -f "$dir/suntory.config.yaml"

    # diagnostic: SP-04 free-tag fallback simulated, SP-02 unknown keys dropped
    if [ "$site" = "state-combos" ]; then
      local derived="$WORK/derived/state-combos-future"
      rm -rf "$derived"; mkdir -p "$derived/content/posts"
      cp "$fx/fixture.json" "$fx/suntory.yaml" "$derived/"
      cp "$fx/content/posts/future-unlisted.md" "$derived/content/posts/"
      map_site "$site" "$dir" "$site-diag" "$derived" --register-free --drop-unknown
    else
      map_site "$site" "$dir" "$site-diag" "$fx" --register-free --drop-unknown
    fi
    build_site "$site" "$dir" "$site-diag"
    tag="$site-diag"
  done

  # determinism peer for the fallback-feed identity check
  [ -d "$WORK/consumers/multi-en-ja" ] && build_site multi-en-ja "$WORK/consumers/multi-en-ja" "multi-en-ja-diag-2"
  # path-move probe for FX-FEED-MOVE: same content, storage path changed, no declaredId
  if [ -d "$WORK/consumers/trans-v3" ]; then
    mkdir -p "$WORK/consumers/trans-v3/content/posts/nested"
    mv "$WORK/consumers/trans-v3/content/posts/epsilon.md" "$WORK/consumers/trans-v3/content/posts/nested/epsilon.md"
    build_site trans-v3 "$WORK/consumers/trans-v3" "trans-v3-moved-diag"
  fi

  # dev-preview probes (DEV_ONLY / PRESENT on the `dev` surface)
  [ -d "$WORK/consumers/single-en" ] && dev_probe single-en "$WORK/consumers/single-en" /posts/hello-world/ /posts/unlisted-post/ /posts/noindex-post/ /posts/draft-post/ /posts/scheduled-post/ /posts/expired-post/
  [ -d "$WORK/consumers/state-combos" ] && dev_probe state-combos "$WORK/consumers/state-combos" /posts/future-unlisted/
}

outcomes_for() { # SITE TAG MODE FIXTURES [extra args...]
  local site="$1" tag="$2" mode="$3" fixtures="$4"; shift 4
  run_cmd outcomes "$OUT/logs/40-outcomes-$tag.log" -- node "$HERE/check-outcomes.mjs" \
    --site "$site" --dist "$WORK/dists/$tag" --build-exit "$(cat "$WORK/build-exit-$tag" 2>/dev/null || echo 1)" \
    --log "$OUT/logs/30-build-$tag.log" --out "$OUT/outcomes/$tag.tsv" --mode "$mode" \
    --fixtures "$fixtures" --expected "$OUT/frozen-rows/expected-outcomes-SP-05.tsv" "$@"
}
# NOTE: bash function shadows the outcomes_for name only; the inner name below
# avoids recursion ambiguity.
outcomes_run() { outcomes_for "$@"; }

phase_outcomes() {
  echo "== outcomes =="
  outcomes_run single-en              single-en-binding BINDING "FX-STATE-PUBLIC,FX-STATE-UNLISTED,FX-STATE-NOINDEX,FX-STATE-DRAFT,FX-STATE-SCHEDULED,FX-STATE-EXPIRED,FX-MARKDOWN-EXT"
  outcomes_run state-combos           state-combos-binding BINDING "FX-STATE-FUTURE-UNLISTED"
  outcomes_run base-blog              base-blog-binding BINDING "FX-LANG-BASE,FX-ROBOTS-BASE,FX-BASE-URLS" --base /blog/
  outcomes_run cjk-zh-ja              cjk-zh-ja-binding BINDING "FX-CJK"
  outcomes_run multi-en-ja            multi-en-ja-binding BINDING "FX-CJK-XML,FX-FEED-STABLE-ID,FX-FEED-FALLBACK-ID"
  outcomes_run feed-migration         feed-migration-binding BINDING "FX-FEED-LEGACY-GUID"
  outcomes_run trans-v2               trans-v2-binding BINDING "FX-FEED-RENAME,FX-TRANS-V2" --peer-dist "$WORK/dists/trans-v1-diag"
  outcomes_run trans-v3               trans-v3-binding BINDING "FX-FEED-MOVE,FX-TRANS-V3" --move-dist "$WORK/dists/trans-v3-moved-diag"
  outcomes_run neg-dup-id             neg-dup-id-binding BINDING "FX-FEED-COLLISION"
  outcomes_run timezone-tokyo         timezone-tokyo-binding BINDING "FX-TZ-BARE-DATE,FX-TZ-EXPLICIT-INSTANT,FX-TZ-EXPIRY-BOUNDARY,FX-TZ-EXPIRY-EXPIRED"

  outcomes_run single-en              single-en-diag DIAGNOSTIC "FX-STATE-PUBLIC,FX-STATE-UNLISTED,FX-STATE-NOINDEX,FX-STATE-DRAFT,FX-STATE-SCHEDULED,FX-STATE-EXPIRED,FX-MARKDOWN-EXT" --dev-tsv "$OUT/logs/50-dev-single-en.tsv"
  outcomes_run state-combos           state-combos-diag DIAGNOSTIC "FX-STATE-FUTURE-UNLISTED" --dev-tsv "$OUT/logs/50-dev-state-combos.tsv"
  outcomes_run base-blog              base-blog-diag DIAGNOSTIC "FX-LANG-BASE,FX-ROBOTS-BASE,FX-BASE-URLS" --base /blog/
  outcomes_run cjk-zh-ja              cjk-zh-ja-diag DIAGNOSTIC "FX-CJK"
  outcomes_run multi-en-ja            multi-en-ja-diag DIAGNOSTIC "FX-CJK-XML,FX-FEED-STABLE-ID,FX-FEED-FALLBACK-ID" --peer-dist "$WORK/dists/multi-en-ja-diag-2"
  outcomes_run feed-migration         feed-migration-diag DIAGNOSTIC "FX-FEED-LEGACY-GUID"
  outcomes_run trans-v2               trans-v2-diag DIAGNOSTIC "FX-FEED-RENAME,FX-TRANS-V2" --peer-dist "$WORK/dists/trans-v1-diag"
  outcomes_run trans-v3               trans-v3-diag DIAGNOSTIC "FX-FEED-MOVE,FX-TRANS-V3" --move-dist "$WORK/dists/trans-v3-moved-diag"
  outcomes_run neg-dup-id             neg-dup-id-diag DIAGNOSTIC "FX-FEED-COLLISION"
  outcomes_run timezone-tokyo         timezone-tokyo-diag DIAGNOSTIC "FX-TZ-BARE-DATE,FX-TZ-EXPLICIT-INSTANT,FX-TZ-EXPIRY-BOUNDARY,FX-TZ-EXPIRY-EXPIRED"

  cat "$OUT"/outcomes/*-binding.tsv > "$WORK/binding-all.tsv.raw"
  awk 'NR==1 || !/^outcome_id\t/' "$WORK/binding-all.tsv.raw" > "$OUT/outcome-coverage.tsv"
  cat "$OUT"/outcomes/*-diag.tsv > "$WORK/diag-all.tsv.raw"
  awk 'NR==1 || !/^outcome_id\t/' "$WORK/diag-all.tsv.raw" > "$OUT/outcome-coverage-diagnostic.tsv"
  write_fixture_consumption
}

write_fixture_consumption() {
  local table="
FX-BASE-URLS:base-blog
FX-CJK:cjk-zh-ja
FX-CJK-XML:multi-en-ja
FX-FEED-COLLISION:neg-dup-id
FX-FEED-FALLBACK-ID:multi-en-ja
FX-FEED-LEGACY-GUID:feed-migration
FX-FEED-MOVE:trans-v3
FX-FEED-RENAME:trans-v2
FX-FEED-STABLE-ID:multi-en-ja
FX-LANG-BASE:base-blog
FX-MARKDOWN-EXT:single-en
FX-ROBOTS-BASE:base-blog
FX-STATE-DRAFT:single-en
FX-STATE-EXPIRED:single-en
FX-STATE-FUTURE-UNLISTED:state-combos
FX-STATE-NOINDEX:single-en
FX-STATE-PUBLIC:single-en
FX-STATE-SCHEDULED:single-en
FX-STATE-UNLISTED:single-en
FX-TRANS-V2:trans-v2
FX-TRANS-V3:trans-v3
FX-TZ-BARE-DATE:timezone-tokyo
FX-TZ-EXPIRY-BOUNDARY:timezone-tokyo
FX-TZ-EXPIRY-EXPIRED:timezone-tokyo
FX-TZ-EXPLICIT-INSTANT:timezone-tokyo"
  printf 'fixture_id\tsite\tbinding_map\tdiagnostic_map\tbinding_build_exit\tdiagnostic_build_exit\n' > "$OUT/fixture-consumption.tsv"
  local row fx site be de
  for row in $table; do
    fx="${row%%:*}"; site="${row##*:}"
    be=$(cat "$WORK/build-exit-$site-binding" 2>/dev/null || echo missing)
    de=$(cat "$WORK/build-exit-$site-diag" 2>/dev/null || echo missing)
    printf '%s\t%s\t%s\t%s\t%s\t%s\n' "$fx" "$site" "mapping/$site-binding.tsv" "mapping/$site-diag.tsv" "$be" "$de" >> "$OUT/fixture-consumption.tsv"
  done
}

phase_controls() {
  echo "== controls =="
  run_cmd controls "$OUT/logs/60-controls.log" -- node "$HERE/controls.mjs" --out "$OUT/controls/controls.tsv"
  local rc; rc=$(last_exit "$OUT/logs/60-controls.log")
  [ "$rc" = "0" ] && ok controls "negative controls: every detector caught its planted defect" "controls/controls.tsv" \
                  || bad controls "one or more negative controls failed to detect the planted defect" "controls/controls.tsv"
}

phase_aggregate() {
  echo "== aggregate =="
  run_cmd aggregate "$OUT/logs/70-aggregate.log" -- node "$HERE/aggregate.mjs" \
    --out "$OUT" --gate-rows "$OUT/frozen-rows/gate-outcome-coverage-SP-05.tsv" \
    --binding "$OUT/outcome-coverage.tsv" --diagnostic "$OUT/outcome-coverage-diagnostic.tsv" \
    --expected "$OUT/frozen-rows/expected-outcomes-SP-05.tsv" --coverage "$OUT/frozen-rows/gate-coverage-SP-05.tsv" \
    --consumption "$OUT/fixture-consumption.tsv"
  local rc; rc=$(last_exit "$OUT/logs/70-aggregate.log")
  [ "$rc" = "0" ] && ok aggregate "coverage + gate verdict computed" "gate-verdicts.tsv" \
                  || bad aggregate "aggregate exit=$rc" "logs/70-aggregate.log"
  [ -f "$OUT/gate-assertions.tsv" ] && cat "$OUT/gate-assertions.tsv" >> "$OUT/assertions.tsv"
  cat "$OUT/gate-verdicts.tsv" 2>/dev/null | sed -n '2p'
}

case "${1:-all}" in
  frozen) phase_frozen ;;
  sites) phase_sites ;;
  outcomes) phase_outcomes ;;
  controls) phase_controls ;;
  aggregate) phase_aggregate ;;
  all)
    init_records
    phase_frozen
    phase_sites
    phase_outcomes
    phase_controls
    phase_aggregate
    ;;
  *) echo "usage: $0 {frozen|sites|outcomes|controls|aggregate|all}" >&2; exit 64 ;;
esac
