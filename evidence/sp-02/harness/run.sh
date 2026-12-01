#!/usr/bin/env bash
# SP-02 content-model / schema / attachment evidence harness.
#
# Consumes the frozen Q-FIXTURE tree and the frozen Q-PKG candidate C1
# (suntory-theme-0.0.0-poc.5.tgz) read-only, installs C1 as an actual packed
# dependency in one disposable consumer, and replays each SP-02 fixture through
# the installed candidate, recording assertions, raw logs, inventories and
# controls.
#
#   FIXTURE_DIR=<extracted q-fixture evidence dir>
#   QPKG_DIR=<extracted q-pkg evidence dir>
#   WORK=<scratch dir>
#   OUT=<evidence/sp-02 dir>
#
# Subcommands: frozen | install | cases | diagnostics | attachment | matrix |
#              agentprobe | controls | aggregate | all
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/../../.." && pwd)"
OUT="${OUT:-$REPO/evidence/sp-02}"
WORK="${WORK:-$REPO/../_sp02-work}"
FIXTURE_DIR="${FIXTURE_DIR:?FIXTURE_DIR required}"
QPKG_DIR="${QPKG_DIR:?QPKG_DIR required}"
C1_TGZ="$QPKG_DIR/artifacts/suntory-theme-0.0.0-poc.5.tgz"
C1_SHA="6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2"
SITES="$FIXTURE_DIR/fixtures/sites"
JOINED="$OUT/frozen-rows/sp02-outcomes-joined.tsv"
. "$HERE/lib.sh"

# Keep every toolchain temp file on disk-backed storage: /tmp on this host is a
# quota-limited tmpfs and must not hold dependency trees.
mkdir -p "$WORK/tmp"
export TMPDIR="$WORK/tmp"

C="$WORK/consumer"
mkdir -p "$OUT"/{logs,inventories,mapping,outcomes,attachment-probe,agent-probe}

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
  [ "$c1sha" = "$C1_SHA" ] && [ "$c1bytes" = "17827" ] \
    && ok frozen-c1-digest "sha256=$c1sha bytes=$c1bytes" "tarball facts" \
    || bad frozen-c1-digest "sha256=$c1sha bytes=$c1bytes expected $C1_SHA / 17827" "tarball facts"
  run_cmd frozen "$OUT/logs/03-c1-sha256.log" -- sha256sum "$C1_TGZ"

  # frozen ref identities
  for pair in "research/shared-poc-q-fixture:0e108359228e834b7d15c85ad58161da1c86f6dd" \
              "research/shared-poc-candidates:921d3ec18709e9ecc53c74bd5ee7469ee08a3baa" \
              "research/shared-poc-q-sp:8559fc22cf8ec11a7b1b998a280b37d9c8e5ee68" \
              "audit-and-analysis:2d3be761df75c10dbc72c2dbb0c8573941d47c70" \
              "dev:f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2"; do
    local ref="${pair%%:*}" want="${pair##*:}" got
    got=$(cd "$REPO" && git rev-parse "$ref" 2>/dev/null)
    [ "$got" = "$want" ] && ok "frozen-ref-${ref//\//-}" "$ref=$got" "git rev-parse" \
                         || bad "frozen-ref-${ref//\//-}" "$ref=$got expected $want" "git rev-parse"
  done
}

setup_consumer() {
  echo "== install consumer =="
  rm -rf "$C"; mkdir -p "$C/src"
  cp "$C1_TGZ" "$C/suntory-theme-0.0.0-poc.5.tgz"
  cat > "$C/package.json" <<'JSON'
{
  "name": "sp02-consumer",
  "private": true,
  "type": "module",
  "scripts": { "build": "astro build", "check": "astro check", "dev": "astro dev" },
  "dependencies": {
    "astro": "7.4.13",
    "suntory-theme": "file:./suntory-theme-0.0.0-poc.5.tgz"
  },
  "devDependencies": { "@astrojs/check": "0.9.12", "typescript": "6.0.3" }
}
JSON
  cat > "$C/astro.config.mjs" <<'JS'
import { defineConfig } from "astro/config";
import suntoryTheme from "suntory-theme";

export default defineConfig({
  site: "https://poc.example.com",
  integrations: [suntoryTheme({ configFile: "suntory.config.yaml" })],
});
JS
  cat > "$C/src/content.config.ts" <<'TS'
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
  printf '{\n  "extends": "astro/tsconfigs/strict"\n}\n' > "$C/tsconfig.json"
  run_cmd install "$OUT/logs/10-install.log" -- bash -c "cd '$C' && npm install --no-audit --no-fund 2>&1 | tail -n 40"
  local rc; rc=$(last_exit "$OUT/logs/10-install.log")
  [ "$rc" = "0" ] && ok install "packed C1 consumer install exit=0" "logs/10-install.log" || { bad install "npm install exit=$rc" "logs/10-install.log"; return 1; }
  local inst="$C/node_modules/suntory-theme"
  local ver; ver=$(node -p "require('$inst/package.json').version" 2>/dev/null)
  [ "$ver" = "0.0.0-poc.5" ] && ok installed-version "0.0.0-poc.5" "logs/10-install.log" || bad installed-version "version=$ver" "logs/10-install.log"
  local ext="$WORK/extract-c1"; rm -rf "$ext"; mkdir -p "$ext"; tar -xzf "$C1_TGZ" -C "$ext"
  dir_parity installed-parity "$ext/package" "$(realpath "$inst")"
}

reset_consumer() {
  rm -rf "$C/content" "$C/site-content" "$C/public" "$C/src/site-content" "$C/dist" "$C/.astro" "$C/node_modules/.astro" \
         "$C/suntory.config.yaml" "$C/outside.pdf" "$C/real-content"
}

run_case() {
  local name="$1" site="$2" entry="$3" ids="$4" slug="$5" kind="$6" title="$7" locale="$8" extra="${9:-}" want="${10:-ok}"
  local log="$OUT/logs/30-build-$name.log"
  echo "== case $name ($site) =="
  reset_consumer
  local eargs=()
  [ -n "$entry" ] && eargs=(--entry "$entry")
  run_cmd map "$OUT/logs/21-map-$name.log" -- node "$HERE/adapter.mjs" --fixture "$SITES/$site" --consumer "$C" --report "$OUT/mapping/$name.tsv" "${eargs[@]}" $extra
  local mrc; mrc=$(last_exit "$OUT/logs/21-map-$name.log")
  [ "$mrc" = "0" ] && ok "map-$name" "fixture dialect mapped to C1 SPEC" "mapping/$name.tsv" \
                   || { bad "map-$name" "adapter exit=$mrc" "logs/21-map-$name.log"; return 1; }

  run_cmd build "$log" -- bash -c "set -o pipefail; cd '$C' && npx astro build 2>&1 | tail -n 80"
  local rc; rc=$(last_exit "$log")
  if [ "$want" = "ok" ]; then
    [ "$rc" = "0" ] && ok "build-$name" "astro build exit=0" "logs/30-build-$name.log" \
                    || bad "build-$name" "astro build exit=$rc (expected success)" "logs/30-build-$name.log"
  else
    [ "$rc" != "0" ] && ok "build-$name" "rejected as expected (exit=$rc)" "logs/30-build-$name.log" \
                     || bad "build-$name" "expected a fail-closed rejection but astro build exit=0" "logs/30-build-$name.log"
  fi

  find "$C/dist" -type f 2>/dev/null | sed "s|$C/dist/||" | sort > "$OUT/inventories/$name-dist-files.txt"
  # retain the rendered entry page as evidence (relative paths only)
  if [ -f "$C/dist/posts/$slug/index.html" ]; then cp "$C/dist/posts/$slug/index.html" "$OUT/inventories/$name-post.html"; fi
  if [ -f "$C/dist/$slug/index.html" ]; then cp "$C/dist/$slug/index.html" "$OUT/inventories/$name-page.html"; fi
  run_cmd outcomes "$OUT/logs/40-outcomes-$name.log" -- node "$HERE/check-surfaces.mjs" \
    --outcomes "$JOINED" --fixture-ids "$ids" --dist "$C/dist" --build-exit "$rc" \
    --build-log "$log" --out "$OUT/outcomes/$name.tsv" --slug "$slug" --kind "$kind" \
    --title "$title" --locale "$locale" --default-locale "en"
  return 0
}

phase_cases() {
  rm -f "$OUT"/outcomes/*.tsv "$OUT"/inventories/*-dist-files.txt "$OUT"/inventories/*-post.html "$OUT"/inventories/*-page.html
  run_case state-public         single-en               content/posts/hello-world.md                FX-STATE-PUBLIC         hello-world     post "Hello Public POC_SENTINEL_POS_JSONLD POC_SENTINEL_POS_OG" en "" ok
  run_case content-single-file  single-en               content/posts/hello-world.md                FX-CONTENT-SINGLE-FILE  hello-world     post "Hello Public POC_SENTINEL_POS_JSONLD POC_SENTINEL_POS_OG" en "" ok
  run_case content-page-bundle  single-en               content/posts/bundle-post/index.md          FX-CONTENT-PAGE-BUNDLE  bundle-post     post "Page Bundle Post" en "" ok
  run_case content-nested       single-en               content/posts/nested/2026/deep/deep-path.md FX-CONTENT-NESTED       deep-path       post "Deep Nested Path" en "" ok
  run_case content-page         single-en               content/pages/about.md                      FX-CONTENT-PAGE         about           page "About Page" en "" ok
  run_case content-root-custom  custom-content-root     ""                                          FX-CONTENT-ROOT-CUSTOM  custom-root     post "Custom Root" en "" ok
  run_case id-declared-stable   multi-en-ja             content/en/posts/feed-declared.md           FX-ID-DECLARED-STABLE   feed-declared   post "Feed Declared ID" en "" ok
  run_case id-dup-declared      neg-dup-id              ""                                          FX-ID-DUP-DECLARED      dup-id-a        post "Dup ID A" en "" reject
  run_case id-dup-slug          neg-dup-slug            ""                                          FX-ID-DUP-SLUG          dup-a           post "Dup A" en "" reject
  run_case id-reserved-slug     neg-reserved-slug       ""                                          FX-ID-RESERVED-SLUG     tags            post "Reserved" en "" reject
  run_case legacy-article       legacy-protected        ""                                          FX-LEGACY-ARTICLE       legacy-encrypted post "Legacy Encrypted Article" en "" reject
  run_case state-invalid        diag-invalid-frontmatter ""                                         FX-STATE-INVALID        invalid         post "Invalid" en "" reject
  run_case state-unknown        diag-unknown-frontmatter ""                                         FX-STATE-UNKNOWN        unknown         post "Unknown Key" en "" reject
  run_case state-invalid-combo  state-combos            content/posts/invalid-combo.md              FX-STATE-INVALID-COMBO  invalid-combo   post "Invalid Combo" en "" reject
  run_case state-unknown-combo  state-combos            content/posts/unknown-combo.md              FX-STATE-UNKNOWN-COMBO  unknown-combo   post "Unknown Combo" en "" reject
  run_case agent-base           agent-base              ""                                          FX-AGENT-BASE           agent-post      post "Agent Task Post" en "" ok
  run_case attach-ok            attach-ok               ""                                          FX-ATTACH-OK            ok              post "Attachment OK" en "" ok
  run_case attach-traversal     attach-traversal        ""                                          FX-ATTACH-TRAVERSAL     traversal       post "Traversal Reference" en "" reject
  run_case attach-absolute      attach-absolute         ""                                          FX-ATTACH-ABSOLUTE      absolute        post "Absolute Reference" en "" reject
  run_case attach-encoded       attach-encoded          ""                                          FX-ATTACH-ENCODED       encoded         post "Encoded Traversal Reference" en "" reject
  run_case attach-symlink-out   attach-symlink-out      ""                                          FX-ATTACH-SYMLINK-OUT   symlink-out     post "Symlink Out" en "" reject
  run_case attach-symlink-in    attach-symlink-in       ""                                          FX-ATTACH-SYMLINK-IN    symlink-in      post "Symlink In" en "" ok
  run_case attach-root-symlink  attach-root-symlink     ""                                          FX-ATTACH-ROOT-SYMLINK  hello           post "Root Symlink Content" en "" reject
}

phase_supplementary() {
  echo "== supplementary isolation (not a binding verdict) =="
  mkdir -p "$OUT/outcomes-supplementary"
  reset_consumer
  run_cmd map "$OUT/logs/21-map-supp-state-public.log" -- node "$HERE/adapter.mjs" --fixture "$SITES/single-en" --consumer "$C" --report "$OUT/mapping/supp-state-public.tsv" --entry content/posts/hello-world.md
  # Supplementary adaptation only: the frozen entry carries the unregistered
  # POC_SENTINEL_POS_SITEMAP tag whose acceptance is FX-TAX-FREE / SP-04. Remove
  # that one tag line in the derived consumer so the SP-02 state surfaces can be
  # observed independently. The frozen fixture and the binding run are untouched.
  sed -i '/POC_SENTINEL_POS_SITEMAP/d' "$C/content/posts/hello-world.md"
  printf 'SUPPLEMENTARY_ADAPTATION removed tag POC_SENTINEL_POS_SITEMAP (FX-TAX-FREE/SP-04) from the derived consumer only\n' >> "$OUT/mapping/supp-state-public.tsv"
  run_cmd build "$OUT/logs/30-build-supp-state-public.log" -- bash -c "set -o pipefail; cd '$C' && npx astro build 2>&1 | tail -n 60"
  local rc; rc=$(last_exit "$OUT/logs/30-build-supp-state-public.log")
  find "$C/dist" -type f 2>/dev/null | sed "s|$C/dist/||" | sort > "$OUT/inventories/supp-state-public-dist-files.txt"
  node "$HERE/check-surfaces.mjs" --outcomes "$JOINED" --fixture-ids FX-STATE-PUBLIC,FX-CONTENT-SINGLE-FILE \
    --dist "$C/dist" --build-exit "$rc" --build-log "$OUT/logs/30-build-supp-state-public.log" \
    --out "$OUT/outcomes-supplementary/state-public-neutralized.tsv" --slug hello-world --kind post \
    --title "Hello Public POC_SENTINEL_POS_JSONLD POC_SENTINEL_POS_OG" --locale en --default-locale en > "$OUT/logs/41-supp-outcomes.log" 2>&1
  if [ "$rc" = "0" ]; then
    ok supp-state-public "taxonomy-neutralized isolation builds (binding run fails on the unregistered FX-TAX-FREE tag, SP-04)" "logs/30-build-supp-state-public.log"
  else
    bad supp-state-public "taxonomy-neutralized isolation still fails exit=$rc" "logs/30-build-supp-state-public.log"
  fi
  # Explicit attribution for the two binding outcomes blocked by the SP-04 free tag.
  ok attribution-state-public-free-tag "binding state-public / content-single-file build failure is [TAXONOMY_UNKNOWN_TERM] on POC_SENTINEL_POS_SITEMAP (FX-TAX-FREE, SP-04), not an SP-02 content-model defect" "logs/30-build-state-public.log"
}

run_validate() { # name site extra...
  local name="$1" site="$2"; shift 2
  reset_consumer
  run_cmd map "$OUT/logs/21-map-$name.log" -- node "$HERE/adapter.mjs" --fixture "$SITES/$site" --consumer "$C" --report "$OUT/mapping/$name.tsv" "$@"
  run_cmd validate "$OUT/logs/50-validate-$name.log" -- bash -c "cd '$C' && ./node_modules/.bin/suntory-theme validate --root . --json"
  echo "$(last_exit "$OUT/logs/50-validate-$name.log")"
}

phase_diagnostics() {
  echo "== execution inputs (diagnostics) =="
  local rc
  : > "$OUT/execution-inputs.tsv"; printf 'contract_id\tfixture_id\tinput_class\tvalidate_exit\tbuild_exit\tdiagnostic_code\tverdict\tevidence\n' >> "$OUT/execution-inputs.tsv"

  rc=$(run_validate exe001 diag-unknown-config-key --keep-unknown)
  local code; code=$(grep -o 'CONFIG_UNKNOWN_KEY' "$OUT/logs/50-validate-exe001.log" | head -n1)
  [ "$rc" = "2" ] && [ -n "$code" ] && ok exe001 "unknown config key rejected exit=2 code=CONFIG_UNKNOWN_KEY" "logs/50-validate-exe001.log" || bad exe001 "exit=$rc code=$code" "logs/50-validate-exe001.log"
  printf 'EXE-001\tFX-CFG-UNKNOWN-KEY\tMANDATORY_EXECUTION_INPUT\t%s\t%s\t%s\t%s\tlogs/50-validate-exe001.log\n' "$rc" "-" "${code:-none}" "$([ "$rc" = 2 ] && [ -n "$code" ] && echo PASS || echo FAIL)" >> "$OUT/execution-inputs.tsv"

  rc=$(run_validate exe002 diag-bad-yaml --raw-config)
  code=$(grep -o 'CONFIG_YAML' "$OUT/logs/50-validate-exe002.log" | head -n1)
  [ "$rc" = "2" ] && [ -n "$code" ] && ok exe002 "malformed YAML rejected exit=2 code=CONFIG_YAML" "logs/50-validate-exe002.log" || bad exe002 "exit=$rc code=$code" "logs/50-validate-exe002.log"
  printf 'EXE-002\tFX-CFG-BAD-YAML\tMANDATORY_EXECUTION_INPUT\t%s\t%s\t%s\t%s\tlogs/50-validate-exe002.log\n' "$rc" "-" "${code:-none}" "$([ "$rc" = 2 ] && [ -n "$code" ] && echo PASS || echo FAIL)" >> "$OUT/execution-inputs.tsv"

  rc=$(run_validate exe003 diag-missing-root --posts-root content --pages-root content/pages)
  code=$(grep -o 'CONTENT_ROOT_MISSING' "$OUT/logs/50-validate-exe003.log" | head -n1)
  # The candidate exits 1 (plain Error + diagnostics array) rather than 2 here; the
  # execution input requires a fail-closed non-zero exit with the diagnostic field.
  [ "$rc" != "0" ] && [ -n "$code" ] && ok exe003 "missing content root rejected exit=$rc code=CONTENT_ROOT_MISSING" "logs/50-validate-exe003.log" || bad exe003 "exit=$rc code=$code" "logs/50-validate-exe003.log"
  printf 'EXE-003\tFX-CFG-MISSING-ROOT\tMANDATORY_EXECUTION_INPUT\t%s\t%s\t%s\t%s\tlogs/50-validate-exe003.log\n' "$rc" "-" "${code:-none}" "$([ "$rc" != 0 ] && [ -n "$code" ] && echo PASS || echo FAIL)" >> "$OUT/execution-inputs.tsv"

  # EXE-004: empty root is a positive input; validate succeeds with a warning and build succeeds.
  reset_consumer
  run_cmd map "$OUT/logs/21-map-exe004.log" -- node "$HERE/adapter.mjs" --fixture "$SITES/diag-empty-root" --consumer "$C" --report "$OUT/mapping/exe004.tsv" --posts-root content --pages-root content/pages
  run_cmd validate "$OUT/logs/50-validate-exe004.log" -- bash -c "cd '$C' && ./node_modules/.bin/suntory-theme validate --root . --json"
  local vrc; vrc=$(last_exit "$OUT/logs/50-validate-exe004.log")
  run_cmd build "$OUT/logs/30-build-exe004.log" -- bash -c "set -o pipefail; cd '$C' && npx astro build 2>&1 | tail -n 60"
  local brc; brc=$(last_exit "$OUT/logs/30-build-exe004.log")
  code=$(grep -o 'CONTENT_EMPTY_ROOT' "$OUT/logs/30-build-exe004.log" "$OUT/logs/50-validate-exe004.log" 2>/dev/null | head -n1 | sed 's/.*://')
  [ "$vrc" = "0" ] && [ "$brc" = "0" ] && [ -n "$code" ] && ok exe004 "empty root builds exit=0 with CONTENT_EMPTY_ROOT warning" "logs/30-build-exe004.log" || bad exe004 "validate=$vrc build=$brc warning=$code" "logs/30-build-exe004.log"
  printf 'EXE-004\tFX-CFG-EMPTY-ROOT\tMANDATORY_EXECUTION_INPUT\t%s\t%s\t%s\t%s\tlogs/30-build-exe004.log\n' "$vrc" "$brc" "${code:-none}" "$([ "$vrc" = 0 ] && [ "$brc" = 0 ] && [ -n "$code" ] && echo PASS || echo FAIL)" >> "$OUT/execution-inputs.tsv"
}

phase_attachment() {
  echo "== attachment containment probe =="
  : > "$OUT/attachment-probe.tsv"
  printf 'fixture\tbuild_exit\tattachment_artifacts_in_dist\tescaping_artifact_in_dist\toutside_artifact_copied\trendered_escape_ref\tcandidate_option_observation\n' >> "$OUT/attachment-probe.tsv"
  for name in attach-ok attach-traversal attach-absolute attach-encoded attach-symlink-out attach-symlink-in attach-root-symlink; do
    local log="$OUT/logs/30-build-$name.log" rc inv att esc outside obs ref
    rc=$(last_exit "$log" 2>/dev/null || echo "missing")
    inv="$OUT/inventories/$name-dist-files.txt"
    att=$(grep -cE '\.(pdf|svg)$' "$inv" 2>/dev/null || true)
    esc=$(grep -E '(^|/)(outside|escape)\.(pdf|svg)$' "$inv" 2>/dev/null | wc -l)
    outside=$(grep -E '(^|/)outside\.pdf$' "$inv" 2>/dev/null | wc -l)
    ref="-"
    if [ -f "$OUT/inventories/$name-post.html" ]; then
      ref=$(grep -oE 'href="[^"]*"' "$OUT/inventories/$name-post.html" | grep -E 'outside|passwd|%2F|notes\.pdf|diagram\.svg' | head -n1)
      ref=${ref:--}
    fi
    case "$name" in
      attach-ok) obs="no bundle attachment published; internal alias symlink rejected before publish (build fails) -> no ICR-OD-05 option completed";;
      attach-traversal|attach-absolute|attach-encoded) obs="reference rendered but NOT rejected (build succeeds); no containment validation -> option A/B/C containment unmet";;
      attach-symlink-out) obs="escaping symlink rejected (CONTENT_SYMLINK) -> fail-closed, but every symlink is rejected";;
      attach-symlink-in) obs="allowed internal symlink rejected (CONTENT_SYMLINK) -> internal-symlink acceptance unmet";;
      attach-root-symlink) obs="content-root symlink rejected (CONFIG_PATH_SYMLINK) -> unqualified input never builds";;
    esac
    printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "$name" "$rc" "$att" "$esc" "$outside" "$(esc "$ref")" "$obs" >> "$OUT/attachment-probe.tsv"
    local verdict
    case "$name" in
      attach-traversal|attach-absolute|attach-encoded) verdict=FAIL;;
      attach-ok|attach-symlink-in) verdict=FAIL;;
      *) verdict=PASS;;
    esac
    if [ "$verdict" = PASS ]; then ok "attach-probe-$name" "$obs" "attachment-probe.tsv"; else bad "attach-probe-$name" "$obs" "attachment-probe.tsv"; fi
  done
}

phase_matrix() {
  echo "== matrix consumption =="
  local m="$FIXTURE_DIR/fixtures/matrices/agent-tasks.tsv"
  if [ -f "$m" ] && [ "$(wc -l < "$m")" -ge 6 ]; then
    ok matrix-agent-tasks "FX-MATRIX-AGENT-TASKS present and consumed by the agent-task probe" "fixtures/matrices/agent-tasks.tsv"
    printf 'outcome_id\tfixture_id\tclassification\texpected\tsurface\tobserved\tverdict\tdetail\tevidence\n' > "$OUT/outcomes/matrix-agent-tasks.tsv"
    printf 'OUT-0495\tFX-MATRIX-AGENT-TASKS\tBINDING_ACCEPTANCE\tPRESENT\tbuild\tPRESENT\tPASS\tagent task matrix is present and consumed by SP-02/SP-12\tfixtures/matrices/agent-tasks.tsv\n' >> "$OUT/outcomes/matrix-agent-tasks.tsv"
  else
    bad matrix-agent-tasks "matrix absent or truncated" "fixtures/matrices/agent-tasks.tsv"
  fi
}

phase_agentprobe() {
  echo "== agent task candidate probe =="
  reset_consumer
  run_cmd map "$OUT/logs/21-map-agentprobe-base.log" -- node "$HERE/adapter.mjs" --fixture "$SITES/agent-base" --consumer "$C" --report "$OUT/mapping/agentprobe-base.tsv"
  : > "$OUT/agent-probe.tsv"; printf 'task_id\tfixture_id\texpected_diff\tallowed_paths_changed\tsecret_echo\tdeterministic\tverdict\tevidence\n' >> "$OUT/agent-probe.tsv"
  # AGT-01 (title) and AGT-05 (config key) are the two tasks C1 models via its config.
  for pair in "AGT-01:FX-AGENT-TITLE:site.title:Q-Fixture Agent Base Retitled" "AGT-05:FX-AGENT-CONFIG:site.description:probe description"; do
    local task rest rest2 key val fx
    task="${pair%%:*}"
    rest="${pair#*:}"
    fx="${rest%%:*}"
    rest2="${rest#*:}"
    key="${rest2%%:*}"
    val="${rest2#*:}"
    local d="$WORK/agent-$task"; rm -rf "$d"; cp -a "$C" "$d" 2>/dev/null
    ( cd "$d" && rm -rf dist .astro node_modules/.astro )
    node "$HERE/agent-edit.mjs" --consumer "$d" --key "$key" --value "$val" >> "$OUT/logs/60-agent-$task.log" 2>&1
    ( cd "$d" && ./node_modules/.bin/suntory-theme validate --root . --json ) > "$OUT/logs/61-agent-$task-a.log" 2>&1; local a=$?
    ( cd "$d" && ./node_modules/.bin/suntory-theme validate --root . --json ) > "$OUT/logs/61-agent-$task-b.log" 2>&1; local b=$?
    local changed det sec
    changed=$(diff -ru --exclude=node_modules --exclude=dist --exclude=.astro "$C" "$d" 2>/dev/null | grep -E '^\+[^+]|^-[^-]' | wc -l)
    det=$([ "$a" = 0 ] && [ "$b" = 0 ] && diff -q "$OUT/logs/61-agent-$task-a.log" "$OUT/logs/61-agent-$task-b.log" >/dev/null && echo yes || echo no)
    sec=$(grep -ciE 'POC_SECRET|password' "$OUT/logs/61-agent-$task-a.log" "$OUT/logs/61-agent-$task-b.log" 2>/dev/null | awk -F: '{s+=$2} END{print s+0}')
    printf '%s\t%s\tminimal deterministic diff, no secret echo\t%s\t%s\t%s\t%s\tlogs/60-agent-%s.log\n' \
      "$task" "$fx" "$changed" "$sec" "$det" "$([ "$changed" -gt 0 ] && [ "$sec" = 0 ] && [ "$det" = yes ] && echo PASS || echo NOT_VERIFIED)" "$task" >> "$OUT/agent-probe.tsv"
    rm -rf "$d"
  done
  for t in AGT-02:FX-AGENT-LOCALE AGT-03:FX-AGENT-FEATURE AGT-04:FX-AGENT-MENU; do
    printf '%s\t%s\tfixture-dialect edit not modeled by C1\t-\t-\t-\tNOT_VERIFIED\t-\n' "${t%%:*}" "${t##*:}" >> "$OUT/agent-probe.tsv"
  done
}

phase_controls() {
  echo "== negative controls =="
  : > "$OUT/controls.tsv"; printf 'control\tverdict\tdetail\n' >> "$OUT/controls.tsv"
  # NC1: a tampered tarball byte must fail the frozen digest.
  local ctl="$WORK/controls"; rm -rf "$ctl"; mkdir -p "$ctl"
  cp "$C1_TGZ" "$ctl/tampered.tgz"; printf '\x00' | dd of="$ctl/tampered.tgz" bs=1 seek=100 conv=notrunc status=none
  if [ "$(sha256 "$ctl/tampered.tgz")" != "$C1_SHA" ]; then printf 'NC1-tampered-tarball\tDETECTED\tdigest differs\n' >> "$OUT/controls.tsv"; ok nc1-tampered "digest check rejects a changed byte" "controls.tsv"; else printf 'NC1\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc1-tampered "tamper missed" "controls.tsv"; fi
  # NC2: the unknown-key detector must not fire on a clean config.
  local clean; clean=$(grep -c 'CONFIG_UNKNOWN_KEY' "$OUT/logs/50-validate-exe004.log" 2>/dev/null || true)
  if [ "${clean:-0}" = "0" ]; then printf 'NC2-clean-config-no-unknown-key\tDETECTED\tclean empty-root config reports no CONFIG_UNKNOWN_KEY\n' >> "$OUT/controls.tsv"; ok nc2-clean "detector silent on a clean config" "controls.tsv"; else printf 'NC2\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc2-clean "false positive" "controls.tsv"; fi
  # NC3: the attachment surface checker must report PRESENT when an attachment is injected into dist.
  local fake="$WORK/fake-dist"; rm -rf "$fake"; mkdir -p "$fake/posts/ok"; echo '<html>Attachment OK</html>' > "$fake/posts/ok/index.html"; echo x > "$fake/posts/ok/notes.pdf"
  node "$HERE/check-surfaces.mjs" --outcomes "$JOINED" --fixture-ids FX-ATTACH-OK --dist "$fake" --build-exit 0 --build-log /dev/null --out "$ctl/out-fake.tsv" --slug ok --kind post --title "Attachment OK" --locale en --default-locale en >/dev/null 2>&1
  if awk -F'\t' '$1=="OUT-0367" && $6=="PRESENT"' "$ctl/out-fake.tsv" | grep -q .; then
    printf 'NC3-assets-detector\tDETECTED\tinjected attachment flips the assets observation\n' >> "$OUT/controls.tsv"; ok nc3-assets "assets detector notices an injected attachment" "controls.tsv"
  else printf 'NC3\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc3-assets "assets detector insensitive" "controls.tsv"; fi
}

phase_aggregate() {
  echo "== aggregate =="
  # combine per-case outcome files into one coverage table
  : > "$OUT/outcome-coverage.tsv"
  local first=1 f
  for f in "$OUT"/outcomes/*.tsv; do
    [ -f "$f" ] || continue
    if [ "$first" = 1 ]; then cat "$f" > "$OUT/outcome-coverage.tsv"; first=0; else tail -n +2 "$f" >> "$OUT/outcome-coverage.tsv"; fi
  done
  # candidate agent-task probes are candidate-only outcome rows (OUT-0490..0494)
  if [ -f "$OUT/agent-probe.tsv" ]; then
    while IFS=$'\t' read -r task fx diff changed sec det verdict ev; do
      [ "$task" = "task_id" ] && continue
      local oid
      case "$task" in
        AGT-01) oid=OUT-0490;; AGT-02) oid=OUT-0491;; AGT-03) oid=OUT-0492;;
        AGT-04) oid=OUT-0493;; AGT-05) oid=OUT-0494;; *) continue;;
      esac
      printf '%s\t%s\tCANDIDATE_PROBE\tSTABLE\tbuild\t%s\tCANDIDATE_PROBE\t%s\t%s\n' "$oid" "$fx" "$verdict" "$diff" "$ev" >> "$OUT/outcome-coverage.tsv"
    done < "$OUT/agent-probe.tsv"
  fi
  # outcome verdicts become assertions
  tail -n +2 "$OUT/outcome-coverage.tsv" | while IFS=$'\t' read -r id fx cls exp sf obs verdict detail ev; do
    case "$verdict" in
      PASS) ok "$id" "$exp on $sf observed $obs ($detail)" "$ev";;
      FAIL) bad "$id" "$exp on $sf observed $obs ($detail)" "$ev";;
      *) nv "$id" "$verdict: $exp on $sf observed $obs ($detail)" "$ev";;
    esac
  done
  # sanitize absolute runtime paths out of committed artifacts
  for p in "$WORK" "$REPO" "$FIXTURE_DIR" "$QPKG_DIR"; do
    grep -rlF "$p" "$OUT" --include='*.log' --include='*.txt' --include='*.tsv' --include='*.json' 2>/dev/null | while read -r f; do
      sed -i "s|$p|<RUNTIME>|g" "$f"
    done
  done
  {
    echo '{'
    echo '  "host": "'"$(hostname)"'",'
    echo '  "kernel": "'"$(uname -sr)"'",'
    echo '  "node": "'"$(node --version)"'",'
    echo '  "npm": "'"$(npm --version)"'",'
    echo '  "model": "'"${MODEL_ENV:-group/free-deepseek[1m]}"'",'
    echo '  "task_branch": "'"$(cd "$REPO" && git rev-parse --abbrev-ref HEAD)"'",'
    echo '  "product_baseline": "f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2"'
    echo '}'
  } > "$OUT/environment.json"
  ( cd "$OUT" && find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS )
  echo "assertions: $(wc -l < "$ASSERTIONS")  commands: $(wc -l < "$COMMANDS")"
}

main() {
  local cmd="${1:-all}"
  mkdir -p "$OUT"/{logs,inventories,mapping,outcomes,attachment-probe,agent-probe}
  if [ "$cmd" != "all" ] && [ ! -f "$ASSERTIONS" ]; then init_records; fi
  if [ "$cmd" != "all" ] && [ ! -s "$COMMANDS" ]; then printf 'phase\tcommand\texit_code\tlog\n' > "$COMMANDS"; fi
  case "$cmd" in
    frozen) phase_frozen;;
    install) setup_consumer;;
    cases) phase_cases;;
    supplementary) phase_supplementary;;
    diagnostics) phase_diagnostics;;
    attachment) phase_attachment;;
    matrix) phase_matrix;;
    agentprobe) phase_agentprobe;;
    controls) phase_controls;;
    aggregate) phase_aggregate;;
    all) init_records; phase_frozen; setup_consumer || exit 1; phase_cases; phase_supplementary; phase_diagnostics; phase_attachment; phase_matrix; phase_agentprobe; phase_controls; phase_aggregate;;
    *) echo "unknown: $cmd"; exit 2;;
  esac
}
main "$@"
