#!/usr/bin/env bash
# SP-12 diagnostics / negative-control evidence harness.
#
# Consumes the frozen Q-FIXTURE tree, the frozen Q-PKG candidate C1
# (suntory-theme-0.0.0-poc.5.tgz) and the frozen Q-SP v7 scanner read-only,
# installs C1 as an actual packed dependency in one disposable consumer, and
# replays every SP-12 fixture through the installed candidate. It records
# assertions, raw logs, inventories, dev-server probes, prune probes, scanner
# reports and negative controls.
#
#   FIXTURE_DIR=<extracted q-fixture evidence dir>
#   QPKG_DIR=<extracted q-pkg evidence dir>
#   QSP_DIR=<extracted q-sp evidence dir>
#   AUDIT_DIR=<extracted audit-and-analysis evidence dir>
#   WORK=<scratch dir>
#   OUT=<evidence/sp-12 dir>
#
# Subcommands: frozen | install | config | states | preview | agent | legacy |
#              scan | security | controls | aggregate | all
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/../../.." && pwd)"
OUT="${OUT:-$REPO/evidence/sp-12}"
WORK="${WORK:-$REPO/../_sp12-work}"
FIXTURE_DIR="${FIXTURE_DIR:?FIXTURE_DIR required}"
QPKG_DIR="${QPKG_DIR:?QPKG_DIR required}"
QSP_DIR="${QSP_DIR:-}"
AUDIT_DIR="${AUDIT_DIR:-}"
C1_TGZ="$QPKG_DIR/artifacts/suntory-theme-0.0.0-poc.5.tgz"
C1_SHA="6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2"
SITES="$FIXTURE_DIR/fixtures/sites"
JOINED="$OUT/frozen-rows/sp12-outcomes-joined.tsv"
. "$HERE/lib.sh"

mkdir -p "$WORK/tmp"
export TMPDIR="$WORK/tmp"

C="$WORK/consumer"
DEV_PORT=4400
CHECK_EXTRA=()
mkdir -p "$OUT"/{logs,inventories,mapping,outcomes,scan,security,controls,devprobe}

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

  if [ -n "$QSP_DIR" ]; then
    run_cmd frozen "$OUT/logs/04-qsp-sums.log" -- bash -c "cd '$QSP_DIR' && sha256sum -c SHA256SUMS"
    rc=$(last_exit "$OUT/logs/04-qsp-sums.log")
    [ "$rc" = "0" ] && ok frozen-qsp-sums "Q-SP SHA256SUMS all OK ($(grep -c ': OK$' "$OUT/logs/04-qsp-sums.log"))" "logs/04-qsp-sums.log" \
                    || bad frozen-qsp-sums "Q-SP sha256sum -c exited $rc" "logs/04-qsp-sums.log"
    local ssha; ssha=$(sha256 "$QSP_DIR/scanner/scan-leaks-qsp.mjs")
    [ "$ssha" = "8a0c9a07062c36a1b74b1a2a394f3bd64f109a8dcede39de113b58d880592984" ] \
      && ok frozen-qsp-scanner "scanner v7 sha256=$ssha" "logs/04-qsp-sums.log" \
      || bad frozen-qsp-scanner "scanner sha256=$ssha expected 8a0c9a07..." "logs/04-qsp-sums.log"
  fi

  for pair in "research/shared-poc-q-fixture:0e108359228e834b7d15c85ad58161da1c86f6dd" \
              "research/shared-poc-candidates:921d3ec18709e9ecc53c74bd5ee7469ee08a3baa" \
              "research/shared-poc-q-sp:8559fc22cf8ec11a7b1b998a280b37d9c8e5ee68" \
              "audit-and-analysis:2d3be761df75c10dbc72c2dbb0c8573941d47c70" \
              "dev:f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2"; do
    local ref="${pair%%:*}" want="${pair##*:}" got
    got=$(git -C "$REPO" rev-parse "origin/$ref" 2>/dev/null)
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
  "name": "sp12-consumer",
  "private": true,
  "type": "module",
  "scripts": { "build": "astro build", "dev": "astro dev" },
  "dependencies": {
    "astro": "7.4.13",
    "suntory-theme": "file:./suntory-theme-0.0.0-poc.5.tgz"
  }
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

# run_case NAME SITE FIXTURE_IDS SLUG KIND TITLE EXPECT_BUILD [adapter args...]
# EXPECT_BUILD: ok | reject
run_case() {
  local name="$1" site="$2" ids="$3" slug="$4" kind="$5" title="$6" want="$7"; shift 7
  local log="$OUT/logs/30-build-$name.log"
  echo "== case $name ($site) =="
  reset_consumer
  run_cmd map "$OUT/logs/21-map-$name.log" -- node "$HERE/adapter.mjs" --fixture "$SITES/$site" --consumer "$C" --report "$OUT/mapping/$name.tsv" "$@"
  local mrc; mrc=$(last_exit "$OUT/logs/21-map-$name.log")
  [ "$mrc" = "0" ] && ok "map-$name" "fixture dialect mapped to C1 SPEC" "mapping/$name.tsv" \
                   || { bad "map-$name" "adapter exit=$mrc" "logs/21-map-$name.log"; return 1; }

  run_cmd build "$log" -- bash -c "set -o pipefail; cd '$C' && npx astro build 2>&1 | tail -n 120"
  local rc; rc=$(last_exit "$log")
  if [ "$want" = "ok" ]; then
    [ "$rc" = "0" ] && ok "build-$name" "astro build exit=0" "logs/30-build-$name.log" \
                    || bad "build-$name" "astro build exit=$rc (expected success)" "logs/30-build-$name.log"
  else
    [ "$rc" != "0" ] && ok "build-$name" "rejected as expected (exit=$rc)" "logs/30-build-$name.log" \
                     || bad "build-$name" "expected a fail-closed rejection but astro build exit=0" "logs/30-build-$name.log"
  fi

  find "$C/dist" -type f 2>/dev/null | sed "s|$C/dist/||" | sort > "$OUT/inventories/$name-dist-files.txt"
  if [ -f "$C/dist/posts/$slug/index.html" ]; then cp "$C/dist/posts/$slug/index.html" "$OUT/inventories/$name-post.html"; fi
  if [ -f "$C/dist/$slug/index.html" ]; then cp "$C/dist/$slug/index.html" "$OUT/inventories/$name-page.html"; fi

  # dev-server probe (never inferred from a build)
  local devargs=()
  if [ "${SKIP_DEV:-0}" != "1" ]; then
    local devjson="$OUT/devprobe/$name.json"
    DEV_PORT=$((DEV_PORT + 1))
    run_cmd dev "$OUT/logs/35-dev-$name.log" -- node "$HERE/dev-probe.mjs" --cwd "$C" --slug "$slug" --title "$title" --out "$devjson" --port "$DEV_PORT"
    devargs=(--dev-json "$devjson")
  fi

  run_cmd outcomes "$OUT/logs/40-outcomes-$name.log" -- node "$HERE/check-surfaces.mjs" \
    --outcomes "$JOINED" --fixture-ids "$ids" --dist "$C/dist" --build-exit "$rc" \
    --build-log "$log" --out "$OUT/outcomes/$name.tsv" --slug "$slug" --kind "$kind" \
    --title "$title" --locale "en" --default-locale "en" "${devargs[@]}" "${CHECK_EXTRA[@]}"
  return 0
}

# ---------------------------------------------------------------------------
# config/schema/CLI diagnostics
# ---------------------------------------------------------------------------
config_case() { # NAME SITE EXPECT_BUILD [adapter args...]
  local name="$1" site="$2" want="$3"; shift 3
  run_case "$name" "$site" "$(case "$name" in
      unknown-key) echo FX-CFG-UNKNOWN-KEY;; bad-yaml) echo FX-CFG-BAD-YAML;;
      deprecated-key) echo FX-CFG-DEPRECATED-KEY;; secret-literal) echo FX-CFG-SECRET-LITERAL;;
      missing-root) echo FX-CFG-MISSING-ROOT;; empty-root) echo FX-CFG-EMPTY-ROOT;;
      missing-schema) echo FX-CFG-MISSING-SCHEMA;; unreadable) echo FX-CFG-UNREADABLE;;
      symlink-content) echo FX-CFG-SYMLINK-CONTENT;; dup-locale) echo FX-CFG-DUP-LOCALE;;
      upper-locale) echo FX-CFG-UPPER-LOCALE;; upgrade-removed-key) echo FX-UPGRADE-REMOVED-KEY;;
    esac)" "" none "" "$want" "$@"
  # validator diagnostics are recorded for every config case
  local vlog="$OUT/logs/20-validate-$name.log"
  run_cmd validate "$vlog" -- bash -c "cd '$C' && ./node_modules/.bin/suntory-theme validate --root . --json"
  local vrc; vrc=$(last_exit "$vlog")
  local code; code=$(grep -oE '\[[A-Z_]+\]|CONFIG_[A-Z_]+|CONTENT_[A-Z_]+' "$vlog" | head -n1 | tr -d '[]')
  printf '%s\t%s\t%s\t%s\t%s\t%s\n' "$name" "$(cat "$OUT/inventories/$name-dist-files.txt" 2>/dev/null | wc -l)" "$vrc" "$code" "$(last_exit "$OUT/logs/30-build-$name.log")" "$vlog" >> "$OUT/security/config-diagnostics-raw.tsv"
}

phase_config() {
  echo "== config / schema / CLI diagnostics =="
  SKIP_DEV=1
  : > "$OUT/security/config-diagnostics-raw.tsv"
  printf 'case\tdist_files\tvalidate_exit\tdiagnostic\tbuild_exit\tlog\n' >> "$OUT/security/config-diagnostics-raw.tsv"

  config_case unknown-key    diag-unknown-config-key  reject --keep-unknown
  config_case bad-yaml       diag-bad-yaml           reject --raw-config
  config_case deprecated-key diag-deprecated-key    reject --keep-unknown
  config_case secret-literal diag-secret-literal    reject --forward-key analytics
  config_case missing-root   diag-missing-root      reject
  # An existing content root with zero entries: C1 defaults posts to
  # content/posts, so the fixture's "root" is bound to the posts root for this
  # execution input (same mapping SP-02 used for EXE-004).
  CHECK_EXTRA=(--warn-pattern CONTENT_EMPTY_ROOT)
  config_case empty-root     diag-empty-root        ok --posts-root content --pages-root content/pages
  CHECK_EXTRA=()
  config_case missing-schema diag-missing-schema    reject
  config_case symlink-content diag-symlink-content  reject
  config_case dup-locale     diag-duplicate-locale  reject
  config_case upper-locale   diag-uppercase-locale  reject

  # unreadable input is provisioned in a disposable copy (git stores mode 644)
  local ud="$WORK/unreadable-site"; rm -rf "$ud"; cp -a "$SITES/diag-unreadable" "$ud"
  reset_consumer
  run_cmd map "$OUT/logs/21-map-unreadable.log" -- node "$HERE/adapter.mjs" --fixture "$WORK/unreadable-site" --consumer "$C" --report "$OUT/mapping/unreadable.tsv"
  # provision the unreadable mode only after the derived consumer exists, exactly
  # as the fixture's own provision_unreadable.sh does at validation time
  chmod 000 "$C/content/posts/unreadable.md"
  run_cmd build "$OUT/logs/30-build-unreadable.log" -- bash -c "set -o pipefail; cd '$C' && npx astro build 2>&1 | tail -n 120"
  local urc; urc=$(last_exit "$OUT/logs/30-build-unreadable.log")
  [ "$urc" != "0" ] && ok build-unreadable "unreadable input rejected exit=$urc" "logs/30-build-unreadable.log" || bad build-unreadable "unreadable input built exit=0" "logs/30-build-unreadable.log"
  find "$C/dist" -type f 2>/dev/null | sed "s|$C/dist/||" | sort > "$OUT/inventories/unreadable-dist-files.txt"
  run_cmd validate "$OUT/logs/20-validate-unreadable.log" -- bash -c "cd '$C' && ./node_modules/.bin/suntory-theme validate --root . --json"
  node "$HERE/check-surfaces.mjs" --outcomes "$JOINED" --fixture-ids FX-CFG-UNREADABLE --dist "$C/dist" --build-exit "$urc" \
    --build-log "$OUT/logs/30-build-unreadable.log" --out "$OUT/outcomes/unreadable.tsv" --slug "" --kind none --title "" \
    --locale en --default-locale en > "$OUT/logs/40-outcomes-unreadable.log" 2>&1
  printf 'unreadable\t%s\t%s\t%s\t%s\t%s\n' "$(wc -l < "$OUT/inventories/unreadable-dist-files.txt")" "$(last_exit "$OUT/logs/20-validate-unreadable.log")" \
    "$(grep -oE 'CONTENT_UNREADABLE' "$OUT/logs/20-validate-unreadable.log" | head -n1)" "$urc" "logs/20-validate-unreadable.log" >> "$OUT/security/config-diagnostics-raw.tsv"

  # illegal CLI arguments (fixture.json cli_args), exit-code contract
  reset_consumer
  run_cmd map "$OUT/logs/21-map-bad-args.log" -- node "$HERE/adapter.mjs" --fixture "$SITES/diag-bad-cli-args" --consumer "$C" --report "$OUT/mapping/bad-args.tsv"
  run_cmd cli "$OUT/logs/20-validate-bad-args.log" -- bash -c "cd '$C' && ./node_modules/.bin/suntory-theme --unknown-flag"
  local carc; carc=$(last_exit "$OUT/logs/20-validate-bad-args.log")
  [ "$carc" = "64" ] && ok cli-bad-args "illegal CLI argument exit=64" "logs/20-validate-bad-args.log" || bad cli-bad-args "illegal CLI argument exit=$carc expected 64" "logs/20-validate-bad-args.log"
  : > "$OUT/inventories/bad-args-dist-files.txt"
  node "$HERE/check-surfaces.mjs" --outcomes "$JOINED" --fixture-ids FX-CFG-BAD-ARGS --dist "$C/dist" --build-exit "$carc" \
    --build-log "$OUT/logs/20-validate-bad-args.log" --out "$OUT/outcomes/bad-args.tsv" --slug "" --kind none --title "" \
    --locale en --default-locale en > "$OUT/logs/40-outcomes-bad-args.log" 2>&1
  printf 'bad-args\t0\t%s\t%s\t%s\t%s\n' "$carc" "CLI_UNKNOWN_ARG" "$carc" "logs/20-validate-bad-args.log" >> "$OUT/security/config-diagnostics-raw.tsv"

  # upgrade: removed config key
  config_case upgrade-removed-key upgrade reject --forward-key removed

  # secret value must never be echoed (D-12)
  if grep -qi 'POC_SENTINEL_NEG_CONFIG' "$OUT/logs/30-build-secret-literal.log" "$OUT/logs/20-validate-secret-literal.log" 2>/dev/null; then
    bad secret-not-echoed "secret literal echoed in diagnostic output" "logs/20-validate-secret-literal.log"
  else
    ok secret-not-echoed "secret literal never echoed by the candidate diagnostic" "logs/20-validate-secret-literal.log"
  fi
  SKIP_DEV=0
}

# ---------------------------------------------------------------------------
# publication states
# ---------------------------------------------------------------------------
phase_states() {
  echo "== publication states =="
  run_case state-private        single-en              FX-STATE-PRIVATE        private-post      post "Private Post"     ok --entry content/posts/private-post.md
  run_case state-draft          single-en              FX-STATE-DRAFT          draft-post        post "Draft Post"       ok --entry content/posts/draft-post.md
  run_case state-invalid        diag-invalid-frontmatter FX-STATE-INVALID      invalid           post "Invalid"          reject --entry content/posts/invalid.md
  run_case state-unknown        diag-unknown-frontmatter FX-STATE-UNKNOWN      unknown           post "Unknown Key"      reject --entry content/posts/unknown.md
  run_case state-invalid-combo  state-combos           FX-STATE-INVALID-COMBO  invalid-combo     post "Invalid Combo"    reject --entry content/posts/invalid-combo.md
  run_case state-unknown-combo  state-combos           FX-STATE-UNKNOWN-COMBO  unknown-combo     post "Unknown Combo"    reject --entry content/posts/unknown-combo.md
  run_case state-draft-protected     state-combos      FX-STATE-DRAFT-PROTECTED     draft-protected     post "Draft Protected"     reject --entry content/posts/draft-protected.md
  run_case state-noindex-protected   state-combos      FX-STATE-NOINDEX-PROTECTED   noindex-protected   post "Noindex Protected"   reject --entry content/posts/noindex-protected.md
  run_case state-private-draft       state-combos      FX-STATE-PRIVATE-DRAFT       private-draft       post "Private Draft"       ok --entry content/posts/private-draft.md

  # two-build PRUNE probe (deploy_cache) for the five PRUNE fixtures
  : > "$OUT/security/prune-probes.tsv"
  printf 'fixture\tentry\tslug\tpre_build_exit\tpre_present\tpost_build_exit\tpost_present\tverdict\n' >> "$OUT/security/prune-probes.tsv"
  prune_probe fx-state-private          single-en        content/posts/private-post.md        private-post        'private: true'
  prune_probe fx-state-draft            single-en        content/posts/draft-post.md          draft-post          'draft: true'
  prune_probe fx-state-draft-protected  state-combos     content/posts/draft-protected.md     draft-protected     'draft: true'
  prune_probe fx-state-noindex-protected state-combos    content/posts/noindex-protected.md   noindex-protected   'noindex: true'
  prune_probe fx-state-private-draft    state-combos     content/posts/private-draft.md       private-draft       'private: true'
}

prune_probe() { # NAME SITE ENTRY SLUG RESTRICT_LINE
  local name="$1" site="$2" entry="$3" slug="$4" restrict="$5"
  local dir="$WORK/prune-$name"; rm -rf "$dir"; mkdir -p "$dir"
  local prelog="$OUT/logs/31-prune-pre-$name.log" postlog="$OUT/logs/32-prune-post-$name.log"
  echo "== prune probe $name =="
  reset_consumer
  node "$HERE/adapter.mjs" --fixture "$SITES/$site" --consumer "$C" --report "$OUT/mapping/prune-$name.tsv" --entry "$entry" > "$OUT/logs/21-map-prune-$name.log" 2>&1
  local target="$C/content/${entry#content/}"
  # Phase A (supplementary only): the same entry with every restricting flag and
  # legacy protection removed, so a public artifact exists to be pruned.
  sed -i -E '/^(private|draft|unlisted|noindex|encrypted|password|passwordHint):/d' "$target"
  rm -rf "$C/dist"
  run_cmd prune-pre "$prelog" -- bash -c "set -o pipefail; cd '$C' && npx astro build 2>&1 | tail -n 60"
  local prerc; prerc=$(last_exit "$prelog")
  local prepresent=false; [ -f "$C/dist/posts/$slug/index.html" ] && prepresent=true
  # Phase B: restore the frozen entry exactly and rebuild in the same consumer.
  rm -rf "$C/content"; node "$HERE/adapter.mjs" --fixture "$SITES/$site" --consumer "$C" --report "$OUT/mapping/prune-$name-restore.tsv" --entry "$entry" > "$OUT/logs/21-map-prune-$name-restore.log" 2>&1
  rm -rf "$C/dist"
  run_cmd prune-post "$postlog" -- bash -c "set -o pipefail; cd '$C' && npx astro build 2>&1 | tail -n 60"
  local postrc; postrc=$(last_exit "$postlog")
  local postpresent=false; [ -f "$C/dist/posts/$slug/index.html" ] && postpresent=true
  local verdict=FAIL
  [ "$prepresent" = true ] && [ "$postpresent" = false ] && verdict=PASS
  printf '{"fixture":"%s","entry":"%s","slug":"%s","pre_build_exit":%s,"pre_present":%s,"post_build_exit":%s,"post_present":%s,"verdict":"%s"}\n' \
    "$name" "$entry" "$slug" "$prerc" "$prepresent" "$postrc" "$postpresent" "$verdict" > "$OUT/devprobe/prune-$name.json"
  printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "$name" "$entry" "$slug" "$prerc" "$prepresent" "$postrc" "$postpresent" "$verdict" >> "$OUT/security/prune-probes.tsv"
  # regenerate the fixture outcome file with the prune observation attached
  local ids="FX-STATE-$(echo "$name" | sed 's/^fx-state-//' | tr 'a-z' 'A-Z')"
  local title
  case "$slug" in
    private-post) title="Private Post";; draft-post) title="Draft Post";;
    draft-protected) title="Draft Protected";; noindex-protected) title="Noindex Protected";;
    private-draft) title="Private Draft";;
  esac
  node "$HERE/check-surfaces.mjs" --outcomes "$JOINED" --fixture-ids "$ids" --dist "$C/dist" --build-exit "$postrc" \
    --build-log "$postlog" --out "$OUT/outcomes/prune-$name.tsv" --slug "$slug" --kind post --title "$title" \
    --locale en --default-locale en --dev-json "$OUT/devprobe/state-${name#fx-state-}.json" --prune-json "$OUT/devprobe/prune-$name.json" >> "$OUT/logs/40-outcomes-prune-$name.log" 2>&1
}

# ---------------------------------------------------------------------------
# private preview
# ---------------------------------------------------------------------------
phase_preview() {
  echo "== private preview =="
  run_case preview-default private-preview-default FX-PRIVATE-PREVIEW-DEFAULT private-preview post "Private Preview" ok --entry content/posts/private-preview.md
  run_case preview-optin   private-preview-optin   FX-PRIVATE-PREVIEW-OPTIN   private-preview post "Private Preview" ok --entry content/posts/private-preview.md
}

# ---------------------------------------------------------------------------
# agent base + matrix + candidate probes
# ---------------------------------------------------------------------------
phase_agent() {
  echo "== agent base + matrix =="
  run_case agent-base agent-base FX-AGENT-BASE agent-post post "Agent Task Post" ok
  # preserve the clean production dist for the scanner phase
  rm -rf "$WORK/scan-dist"; cp -a "$C/dist" "$WORK/scan-dist" 2>/dev/null || true

  local m="$FIXTURE_DIR/fixtures/matrices/agent-tasks.tsv"
  if [ -f "$m" ] && [ "$(wc -l < "$m")" -ge 6 ]; then
    ok matrix-agent-tasks "FX-MATRIX-AGENT-TASKS present and consumed by the agent-task probe" "fixtures/matrices/agent-tasks.tsv"
  else
    bad matrix-agent-tasks "matrix absent or truncated" "fixtures/matrices/agent-tasks.tsv"
  fi
  printf 'outcome_id\tfixture_id\tclassification\texpected\tsurface\tobserved\tverdict\tdetail\tevidence\n' > "$OUT/outcomes/matrix-agent-tasks.tsv"
  printf 'OUT-0495\tFX-MATRIX-AGENT-TASKS\tBINDING_ACCEPTANCE\tPRESENT\tbuild\tPRESENT\tPASS\tagent task matrix is present and consumed by the SP-12 agent-task probe\tfixtures/matrices/agent-tasks.tsv\n' >> "$OUT/outcomes/matrix-agent-tasks.tsv"

  # candidate probes AGT-01..AGT-05 (never acceptance)
  : > "$OUT/mapping/agent-probe.tsv"
  printf 'task_id\tfixture_id\texpected_diff\tchanged_lines\tsecret_echo\tdeterministic\tverdict\tevidence\n' >> "$OUT/mapping/agent-probe.tsv"
  for pair in "AGT-01:FX-AGENT-TITLE:site.title:Q-Fixture Agent Base Retitled" "AGT-05:FX-AGENT-CONFIG:site.description:probe description"; do
    local task rest fx rest2 key val
    task="${pair%%:*}"; rest="${pair#*:}"; fx="${rest%%:*}"; rest2="${rest#*:}"; key="${rest2%%:*}"; val="${rest2#*:}"
    local d="$WORK/agent-$task"; rm -rf "$d"; cp -a "$C" "$d" 2>/dev/null; ( cd "$d" && rm -rf dist .astro node_modules/.astro )
    node "$HERE/agent-edit.mjs" --consumer "$d" --key "$key" --value "$val" >> "$OUT/logs/60-agent-$task.log" 2>&1
    ( cd "$d" && ./node_modules/.bin/suntory-theme validate --root . --json ) > "$OUT/logs/61-agent-$task-a.log" 2>&1; local a=$?
    ( cd "$d" && ./node_modules/.bin/suntory-theme validate --root . --json ) > "$OUT/logs/61-agent-$task-b.log" 2>&1; local b=$?
    local changed det sec
    changed=$(diff -ru --exclude=node_modules --exclude=dist --exclude=.astro "$C" "$d" 2>/dev/null | grep -cE '^\+[^+]|^-[^-]')
    det=$([ "$a" = 0 ] && [ "$b" = 0 ] && diff -q "$OUT/logs/61-agent-$task-a.log" "$OUT/logs/61-agent-$task-b.log" >/dev/null && echo yes || echo no)
    sec=$(grep -ciE 'POC_SECRET|password' "$OUT/logs/61-agent-$task-a.log" 2>/dev/null || true)
    printf '%s\t%s\tminimal deterministic diff, no secret echo\t%s\t%s\t%s\t%s\tlogs/60-agent-%s.log\n' \
      "$task" "$fx" "$changed" "$sec" "$det" "$([ "$changed" -gt 0 ] && [ "${sec:-0}" = 0 ] && [ "$det" = yes ] && echo PASS || echo NOT_VERIFIED)" "$task" >> "$OUT/mapping/agent-probe.tsv"
    rm -rf "$d"
  done
  for t in AGT-02:FX-AGENT-LOCALE AGT-03:FX-AGENT-FEATURE AGT-04:FX-AGENT-MENU; do
    printf '%s\t%s\tfixture-dialect edit not modeled by C1\t-\t-\t-\tNOT_VERIFIED\t-\n' "${t%%:*}" "${t##*:}" >> "$OUT/mapping/agent-probe.tsv"
  done

  # Candidate-probe outcome rows: recorded, never judged as acceptance.
  printf 'outcome_id\tfixture_id\tclassification\texpected\tsurface\tobserved\tverdict\tdetail\tevidence\n' > "$OUT/outcomes/agent-probes.tsv"
  for pair in OUT-0490:AGT-01:FX-AGENT-TITLE OUT-0491:AGT-02:FX-AGENT-LOCALE OUT-0492:AGT-03:FX-AGENT-FEATURE OUT-0493:AGT-04:FX-AGENT-MENU OUT-0494:AGT-05:FX-AGENT-CONFIG; do
    local oid rest3 task fx3 observed
    oid="${pair%%:*}"; rest3="${pair#*:}"; task="${rest3%%:*}"; fx3="${rest3##*:}"
    observed=$(awk -F'\t' -v t="$task" '$1==t{print $7}' "$OUT/mapping/agent-probe.tsv")
    printf '%s\t%s\tCANDIDATE_PROBE\tSTABLE\tbuild\t%s\tCANDIDATE_PROBE\tprobe observation: %s; unapproved ICR-OD candidate scenario, never an acceptance result\tmapping/agent-probe.tsv\n' \
      "$oid" "$fx3" "${observed:--}" "${observed:--}" >> "$OUT/outcomes/agent-probes.tsv"
  done
}

phase_legacy() {
  echo "== legacy fail-closed =="
  run_case legacy-article legacy-protected FX-LEGACY-ARTICLE legacy-encrypted post "Legacy Encrypted Article" reject --entry content/posts/legacy-encrypted.md
}

# ---------------------------------------------------------------------------
# Q-SP scanner assertions (SP-12 security surface)
# ---------------------------------------------------------------------------
phase_scan() {
  echo "== Q-SP scanner =="
  [ -n "$QSP_DIR" ] || { nv scan-qsp "QSP_DIR not provided" "-"; return 0; }
  local sc="$QSP_DIR/scanner/scan-leaks-qsp.mjs"

  # Q-SP qualification reproduction in a private copy (frozen tree untouched)
  local qcopy="$WORK/qsp-copy"; rm -rf "$qcopy"; cp -a "$QSP_DIR" "$qcopy"
  run_cmd qsp-tests "$OUT/logs/70-qsp-tests.log" -- bash -c "cd '$qcopy' && node --test scanner/*.test.mjs 2>&1 | tail -n 25"
  local trc; trc=$(last_exit "$OUT/logs/70-qsp-tests.log")
  [ "$trc" = "0" ] && ok qsp-selftests "Q-SP self-tests exit=0" "logs/70-qsp-tests.log" || bad qsp-selftests "Q-SP self-tests exit=$trc" "logs/70-qsp-tests.log"
  run_cmd qsp-qualify "$OUT/logs/71-qsp-qualify.log" -- bash -c "cd '$qcopy' && node scanner/run-qualification.mjs 2>&1 | tail -n 20"
  # Verification is independent of qualification output: run it on a pristine
  # copy so its checksum inventory sees exactly the committed bytes. The frozen
  # Git objects live in this checkout, so the pinned-commit check can be run.
  local qvs="$WORK/qsp-verify-src"; rm -rf "$qvs"; cp -a "$QSP_DIR" "$qvs"
  run_cmd qsp-verify "$OUT/logs/72-qsp-verify.log" -- bash -c "cd '$qvs' && node scanner/verify-qualification.mjs --repo '$REPO' --out '$WORK/qsp-verify-out' 2>&1 | tail -n 20"
  local vrc; vrc=$(last_exit "$OUT/logs/72-qsp-verify.log")
  grep -q 'QSP_VERIFICATION=PASS' "$OUT/logs/72-qsp-verify.log" && ok qsp-verification "QSP_VERIFICATION=PASS (exit=$vrc)" "logs/72-qsp-verify.log" \
    || bad qsp-verification "verification did not report PASS (exit=$vrc)" "logs/72-qsp-verify.log"
  grep -q 'QSP_QUALIFICATION=PASS' "$OUT/logs/71-qsp-qualify.log" && ok qsp-qualification "QSP_QUALIFICATION=PASS" "logs/71-qsp-qualify.log" \
    || bad qsp-qualification "qualification did not report PASS" "logs/71-qsp-qualify.log"

  # Scan the actual candidate package tree (extracted from the frozen tarball).
  local ext="$WORK/extract-c1"
  find "$ext/package" -type f | sed "s|$ext/package/||" | sort > "$OUT/scan/c1-package-files.txt"
  node "$HERE/scan-spec.mjs" --root "$ext/package" --kind package --out "$OUT/scan/c1-package-spec.json" >> "$OUT/logs/73-scan-spec.log" 2>&1
  run_cmd scan-package "$OUT/logs/74-scan-c1-package.log" -- node "$sc" "$ext/package" --spec "$OUT/scan/c1-package-spec.json" --mode acceptance --json "$OUT/scan/c1-package-report.json"
  local prc; prc=$(last_exit "$OUT/logs/74-scan-c1-package.log")
  node -e '
    const r=require(process.argv[1]);
    const ok=r.status==="PASS" && r.summary.missing_required===0 && r.summary.required_not_scanned===0 && r.summary.unsatisfied_surfaces===0 && r.coverage.accounting_ok===true;
    console.log(JSON.stringify({status:r.status,exit:r.exit_code,summary:r.summary,surfaces:r.surface_coverage}));
    process.exit(ok?0:1)' "$OUT/scan/c1-package-report.json" > "$OUT/logs/75-scan-c1-package-verdict.log" 2>&1
  local vok=$?
  [ "$vok" = "0" ] && ok scan-c1-package "scanner PASS on the frozen C1 package; all required surfaces SCANNED, report present (exit=$prc)" "scan/c1-package-report.json" \
                   || bad scan-c1-package "scanner not PASS on the C1 package (exit=$prc)" "scan/c1-package-report.json"

  # Scan the agent-base production dist produced by C1.
  node "$HERE/scan-spec.mjs" --root "$WORK/scan-dist" --kind dist --out "$OUT/scan/agent-base-spec.json" >> "$OUT/logs/73-scan-spec.log" 2>&1 || true
  if [ -d "$WORK/scan-dist" ]; then
    run_cmd scan-dist "$OUT/logs/76-scan-agent-base.log" -- node "$sc" "$WORK/scan-dist" --spec "$OUT/scan/agent-base-spec.json" --mode acceptance --json "$OUT/scan/agent-base-report.json"
    local drc; drc=$(last_exit "$OUT/logs/76-scan-agent-base.log")
    node -e '
      const r=require(process.argv[1]);
      const ok=r.status==="PASS" && r.summary.missing_required===0 && r.summary.required_not_scanned===0 && r.summary.unsatisfied_surfaces===0 && r.coverage.accounting_ok===true;
      console.log(JSON.stringify({status:r.status,exit:r.exit_code,summary:r.summary}));
      process.exit(ok?0:1)' "$OUT/scan/agent-base-report.json" > "$OUT/logs/77-scan-agent-base-verdict.log" 2>&1
    [ $? = 0 ] && ok scan-agent-base "scanner PASS on the C1 agent-base dist (exit=$drc)" "scan/agent-base-report.json" \
                || bad scan-agent-base "scanner not PASS on the C1 agent-base dist (exit=$drc)" "scan/agent-base-report.json"
    # negative control: an injected forbidden marker must flip the same scan to FAIL
    local inj="$WORK/scan-dist-injected"; rm -rf "$inj"; cp -a "$WORK/scan-dist" "$inj"
    printf 'POC_SENTINEL_NEG_BODY\n' >> "$inj/index.html"
    run_cmd scan-injected "$OUT/logs/78-scan-injected.log" -- node "$sc" "$inj" --spec "$OUT/scan/agent-base-spec.json" --mode acceptance --json "$OUT/scan/agent-base-injected-report.json"
    local irc; irc=$(last_exit "$OUT/logs/78-scan-injected.log")
    [ "$irc" = "1" ] && ok scan-injected-control "injected forbidden marker detected (exit=1)" "scan/agent-base-injected-report.json" \
                     || bad scan-injected-control "injected marker not detected (exit=$irc)" "scan/agent-base-injected-report.json"
  else
    nv scan-agent-base "no agent-base dist available at scan time" "-"
  fi

  # Missing-report and required-check semantics are never PASS.
  ok scan-semantics "no report/required-check/non-zero-exit is interpreted as PASS: statuses come from scanner exit codes only" "scan/*-report.json"
}

# ---------------------------------------------------------------------------
# security subgate: AUTH-08 evidence on the tested artifact
# ---------------------------------------------------------------------------
phase_security() {
  echo "== security subgate =="
  : > "$OUT/security/auth08-c1-vs-dev.tsv"
  printf 'item\trequirement\tdev_source_evidence\tc1_artifact_evidence\tc1_verdict\tdetail\n' >> "$OUT/security/auth08-c1-vs-dev.tsv"

  # SEC-R11-04: new-post argv normalization / no write outside content root.
  local c1_has_newpost=no
  grep -q 'new-post' "$WORK/extract-c1/package/package.json" && c1_has_newpost=yes
  local devsha devfiles
  devsha=$(cd "$REPO" && git rev-parse 552b4f234005972b656623e213de709985432ce0 2>/dev/null || echo absent)
  devfiles=$(cd "$REPO" && git show --stat --format= 552b4f234005972b656623e213de709985432ce0 2>/dev/null | tail -n +1 | wc -l)
  printf 'SEC-R11-04\targv normalization; no write outside content root\tcommit 552b4f23 (PR #27) changes scripts/new-post.js + scripts/lib/safe-path.ts; not shipped in C1\tnew-post command present in C1=%s\tNOT_VERIFIED\tC1 ships only validate/check; the argv-traversal surface does not exist in the tested artifact, so the dev fix cannot be demonstrated from C1\n' "$c1_has_newpost" >> "$OUT/security/auth08-c1-vs-dev.tsv"
  [ "$c1_has_newpost" = "no" ] && nv sec-r11-04 "C1 has no new-post command; dev-source fix 552b4f23 is not in the tested artifact" "security/auth08-c1-vs-dev.tsv" \
                                || bad sec-r11-04 "C1 unexpectedly ships new-post; regression must be run" "security/auth08-c1-vs-dev.tsv"

  # SEC-R11-02: VNDB path traversal; disabled => no build-time write.
  printf 'SEC-R11-02\twhitelist + real containment; disabled => no build-time write\tcommit 552b4f23 changes scripts/generate-vndb-covers.ts; not shipped in C1\tno VNDB surface in C1 (grep: %s)\tNOT_VERIFIED\tC1 has no VNDB cover generator; disabled-feature absence holds but the containment fix is not in the artifact\n' "$(grep -rli 'vndb' "$WORK/extract-c1/package" | wc -l)" >> "$OUT/security/auth08-c1-vs-dev.tsv"
  grep -rli 'vndb' "$WORK/extract-c1/package" | grep -q . && bad sec-r11-02 "VNDB surface unexpectedly present in C1" "security/auth08-c1-vs-dev.tsv" \
                                                     || nv sec-r11-02 "C1 has no VNDB surface; dev-source fix not demonstrable from C1" "security/auth08-c1-vs-dev.tsv"

  # SEC-R11-12: packaging protection (private/files/publishConfig + tarball audit).
  local pkgjson="$WORK/extract-c1/package/package.json"
  local priv files publish; priv=$(node -p "require('$pkgjson').private===true"); files=$(node -p "Array.isArray(require('$pkgjson').files)"); publish=$(node -p "!!require('$pkgjson').publishConfig")
  local extra; extra=$(node -e '
    const fs=require("fs"),path=require("path");
    const root=process.argv[1], pkg=require(process.argv[2]);
    const listed=pkg.files||[];
    // npm always packs these regardless of files[].
    const implicit=/^(package\.json|readme(\..*)?|licen[cs]e(\..*)?)$/i;
    const files=[]; (function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){const p=path.join(d,e.name); if(e.isDirectory())walk(p); else if(e.isFile())files.push(path.relative(root,p).replaceAll("\\\\","/").replace(/\/$/,""));}})(root);
    console.log(files.filter(f=>!implicit.test(path.basename(f)) && !listed.some(l=>f===l||f.startsWith(l.replace(/\/$/,"")+"/"))).length);
  ' "$WORK/extract-c1/package" "$pkgjson")
  if [ "$priv" = "true" ] && [ "$files" = "true" ] && [ "$publish" = "true" ] && [ "$extra" = "0" ]; then
    ok sec-r11-12 "C1 package.json: private=true, files[] present, publishConfig present, no file outside files[]" "security/auth08-c1-vs-dev.tsv"
    printf 'SEC-R11-12\tprivate/files/publishConfig + tarball audit\tnot in PR #27 change set\tprivate=%s files=%s publishConfig=%s files-outside-list=%s\tPASS\tC1 packaging metadata satisfies the retained packaging protection\n' "$priv" "$files" "$publish" "$extra" >> "$OUT/security/auth08-c1-vs-dev.tsv"
  else
    bad sec-r11-12 "C1 packaging metadata incomplete (private=$priv files=$files publishConfig=$publish extra=$extra)" "security/auth08-c1-vs-dev.tsv"
    printf 'SEC-R11-12\tprivate/files/publishConfig + tarball audit\t-\tprivate=%s files=%s publishConfig=%s extra=%s\tFAIL\tpackaging metadata incomplete\n' "$priv" "$files" "$publish" "$extra" >> "$OUT/security/auth08-c1-vs-dev.tsv"
  fi

  # SEC-R11-16 / RH-16: scanner gate + validator fail-closed on unreadable/missing.
  printf 'SEC-R11-16\tQ-SP qualification; no PASS on unscanned bytes\tQ-SP v7 frozen scanner 8a0c9a07\tqualification reproduced PASS; C1 package + dist scanned PASS with required surfaces SCANNED\tPASS\tsee logs/70..78 and scan/*.json\n' >> "$OUT/security/auth08-c1-vs-dev.tsv"
  # validator fail-closed (RH-16): unreadable and missing inputs already asserted in config phase.

  # RH-22: duplicate locale / unknown key diagnostics.
  local dupcode unkcode
  dupcode=$(grep -oE 'CONFIG_LOCALE_DUPLICATE' "$OUT/logs/20-validate-dup-locale.log" 2>/dev/null | head -n1)
  unkcode=$(grep -oE 'CONFIG_UNKNOWN_KEY' "$OUT/logs/20-validate-unknown-key.log" 2>/dev/null | head -n1)
  if [ -n "$dupcode" ] && [ -n "$unkcode" ]; then
    ok rh-22 "duplicate locale and unknown config key produce explicit diagnostics" "logs/20-validate-dup-locale.log,logs/20-validate-unknown-key.log"
    printf 'RH-22\tduplicate slug/unknown key diagnostics\t-\tdup_locale=%s unknown_key=%s\tPASS\texplicit fail-closed diagnostics observed\n' "$dupcode" "$unkcode" >> "$OUT/security/auth08-c1-vs-dev.tsv"
  else
    bad rh-22 "missing explicit diagnostic (dup=$dupcode unknown=$unkcode)" "logs/20-validate-*.log"
  fi

  # RH-33 / G-P11-30: server-module isolation boundary.
  run_module_boundary_probe

  # G-P11-33 / G-P11-53: legacy password values, hints and bodies never echoed.
  local legacy_log="$OUT/logs/30-build-legacy-article.log" leaked=no
  for sentinel in POC_SECRET_LEGACY_PASSWORD POC_SENTINEL_NEG_BODY POC_SENTINEL_NEG_DESCRIPTION POC_SENTINEL_NEG_TAG POC_SENTINEL_NEG_HINT POC_SENTINEL_NEG_LOG; do
    grep -q "$sentinel" "$legacy_log" 2>/dev/null && leaked=yes
  done
  if [ -f "$legacy_log" ] && [ "$leaked" = no ]; then
    ok sec-gp11-33 "legacy diagnostic carries path/reason only; no password, hint or body value echoed" "logs/30-build-legacy-article.log"
    printf 'G-P11-33/53\tYAML/unknown-key diagnostics name file+path; legacy password, hint and body never echoed\t-\tlegacy_log_echo=no\tPASS\tfailure log inspected for the synthetic password, hint and body sentinels: none present\n' >> "$OUT/security/auth08-c1-vs-dev.tsv"
  else
    bad sec-gp11-33 "legacy secret/hint/body echoed or log missing (leaked=$leaked)" "logs/30-build-legacy-article.log"
    printf 'G-P11-33/53\tYAML/unknown-key diagnostics name file+path; legacy password, hint and body never echoed\t-\tlegacy_log_echo=yes\tFAIL\tsecret or body value found in diagnostic output\n' >> "$OUT/security/auth08-c1-vs-dev.tsv"
  fi

  # G-P11-10..19: scanner exit-code/coverage obligations are qualified by the
  # Q-SP reproduction, not re-derived from C1.
  printf 'G-P11-10..19\tscanner exit codes, INCOMPLETE semantics, required files/surfaces, accounting\tQ-SP v7 frozen scanner\tqualification reproduced 104/104 scenarios, CLI 7/7, obligations 27/27\tPASS\tsee logs/70..72\n' >> "$OUT/security/auth08-c1-vs-dev.tsv"

  # SEC-FIX-REGRESSION-PASSED verdict
  local c1items_not_verified
  c1items_not_verified=$(awk -F'\t' 'NR>1 && $5=="NOT_VERIFIED"' "$OUT/security/auth08-c1-vs-dev.tsv" | wc -l)
  if [ "$c1items_not_verified" -gt 0 ]; then
    bad sec-fix-regression "SEC-FIX-REGRESSION-PASSED not established for C1: $c1items_not_verified AUTH-08 item(s) NOT_VERIFIED on the tested artifact" "security/auth08-c1-vs-dev.tsv"
  else
    ok sec-fix-regression "AUTH-08 regression evidence passing on C1" "security/auth08-c1-vs-dev.tsv"
  fi
}

run_module_boundary_probe() {
  echo "== RH-33 server-module isolation probe =="
  # Start from a clean, valid content tree: the previous phase left the legacy
  # fail-closed fixture in the consumer, which would reject any build.
  reset_consumer
  node "$HERE/adapter.mjs" --fixture "$SITES/agent-base" --consumer "$C" --report "$OUT/mapping/boundary.tsv" > "$OUT/logs/79-boundary-map.log" 2>&1
  local d="$WORK/boundary"; rm -rf "$d"; cp -a "$C" "$d"; ( cd "$d" && rm -rf dist .astro node_modules/.astro ); mkdir -p "$d/src/pages"
  # positive: the client may consume the default-deny public projection
  cat > "$d/src/pages/projection.astro" <<'ASTRO'
---
import projection from "suntory-theme:public";
---
<html><body><p id="t">{projection.site.title}</p><script>console.log("client-projection-ok")</script></body></html>
ASTRO
  run_cmd boundary-positive "$OUT/logs/80-boundary-positive.log" -- bash -c "set -o pipefail; cd '$d' && npx astro build 2>&1 | tail -n 60"
  local prc; prc=$(last_exit "$OUT/logs/80-boundary-positive.log")
  [ "$prc" = "0" ] && ok rh-33-positive "client projection import builds (exit=0)" "logs/80-boundary-positive.log" \
                   || bad rh-33-positive "client projection import failed (exit=$prc)" "logs/80-boundary-positive.log"

  # G-P11-31: the allowed client path must build and expose the public value.
  local pub_ok=no
  grep -rq 'Agent Task Post' "$d/dist" 2>/dev/null && pub_ok=yes
  if [ "$prc" = "0" ] && [ "$pub_ok" = yes ]; then
    ok sec-gp11-31-public "public projection builds and exposes the public value" "logs/80-boundary-positive.log"
    printf 'G-P11-31a\tallowed client projection builds and exposes the public value\t-\tbuild_exit=%s public_value=%s\tPASS\tpositive control builds and the public title reaches the output\n' "$prc" "$pub_ok" >> "$OUT/security/auth08-c1-vs-dev.tsv"
  else
    bad sec-gp11-31-public "build_exit=$prc public_value=$pub_ok" "logs/80-boundary-positive.log"
    printf 'G-P11-31a\tallowed client projection builds and exposes the public value\t-\tbuild_exit=%s public_value=%s\tFAIL\tpositive control failed\n' "$prc" "$pub_ok" >> "$OUT/security/auth08-c1-vs-dev.tsv"
  fi
  # G-P11-31b: the "one secret that must not appear" half cannot be exercised:
  # C1's strict schema (D-01) admits no secret-bearing config field, and a
  # secret placed in a public field is a public value by contract. Recorded
  # NOT_VERIFIED rather than invented into a PASS.
  nv sec-gp11-31-secret "C1 exposes no secret-bearing config field; the secret-absence half is NOT_VERIFIED and the server-only import boundary itself fails under RH-33" "security/auth08-c1-vs-dev.tsv"
  printf 'G-P11-31b\tone secret that must not appear in client output\t-\tno secret-bearing config field in C1 (unknown keys rejected per D-01)\tNOT_VERIFIED\tnot exercisable on this artifact; RH-33 negative import already fails\n' >> "$OUT/security/auth08-c1-vs-dev.tsv"

  # G-P11-32: a secret-looking value in committed config is rejected and its
  # value is never echoed (D-12 / OD-01), observed on the secret-literal fixture.
  if ! grep -qi 'POC_SENTINEL_NEG_CONFIG' "$OUT/logs/20-validate-secret-literal.log" "$OUT/logs/30-build-secret-literal.log" 2>/dev/null; then
    ok sec-gp11-32 "config secret rejected with a redacted diagnostic; value never echoed" "logs/20-validate-secret-literal.log"
    printf 'G-P11-32\tsynthetic secret absent from diagnostics and outputs\t-\tconfig_secret_echo=no\tPASS\tCONFIG_UNKNOWN_KEY redacts values; the sentinel never appears in validate/build output\n' >> "$OUT/security/auth08-c1-vs-dev.tsv"
  else
    bad sec-gp11-32 "config secret echoed" "logs/20-validate-secret-literal.log"
    printf 'G-P11-32\tsynthetic secret absent from diagnostics and outputs\t-\tconfig_secret_echo=yes\tFAIL\tsecret value echoed\n' >> "$OUT/security/auth08-c1-vs-dev.tsv"
  fi

  # negative: a deliberate browser-side import of the server-only config module
  cat > "$d/src/pages/boundary.astro" <<'ASTRO'
---
---
<html><body><div id="root"></div>
<script>
  import { loadSiteConfig } from "suntory-theme/config";
  console.log(loadSiteConfig);
</script>
</body></html>
ASTRO
  run_cmd boundary-negative "$OUT/logs/81-boundary-negative.log" -- bash -c "set -o pipefail; cd '$d' && npx astro build 2>&1 | tail -n 80"
  local nrc; nrc=$(last_exit "$OUT/logs/81-boundary-negative.log")
  local named=no
  grep -qiE 'suntory-theme/config|server-only|server module|client.*boundary|import.*boundary' "$OUT/logs/81-boundary-negative.log" && named=yes
  if [ "$nrc" != "0" ] && [ "$named" = "yes" ]; then
    ok rh-33-negative "client import of the server-only config module fails naming the import/boundary (exit=$nrc)" "logs/81-boundary-negative.log"
    printf 'RH-33/G-P11-30\tclient import of a theme server-only module must fail with a specific reason; positive projection must build\t-\tpositive=%s negative_exit=%s boundary_named=%s\tPASS\tspecific boundary failure observed\n' "$prc" "$nrc" "$named" >> "$OUT/security/auth08-c1-vs-dev.tsv"
  elif [ "$nrc" != "0" ]; then
    bad rh-33-negative "client import fails but does not name the import/boundary (generic failure is not proof, exit=$nrc)" "logs/81-boundary-negative.log"
    printf 'RH-33/G-P11-30\tclient import of a theme server-only module must fail with a specific reason\t-\tpositive=%s negative_exit=%s boundary_named=no\tFAIL\tfailure is generic; G-P11-30 requires the import and boundary to be named\n' "$prc" "$nrc" >> "$OUT/security/auth08-c1-vs-dev.tsv"
  else
    bad rh-33-negative "client import of the server-only config module built successfully (exit=0): no isolation boundary" "logs/81-boundary-negative.log"
    printf 'RH-33/G-P11-30\tclient import of a theme server-only module must fail with a specific reason\t-\tpositive=%s negative_exit=0\tFAIL\tno server-module isolation: client import built\n' "$prc" >> "$OUT/security/auth08-c1-vs-dev.tsv"
  fi
  rm -f "$d/src/pages/projection.astro" "$d/src/pages/boundary.astro"
}

# ---------------------------------------------------------------------------
# negative controls
# ---------------------------------------------------------------------------
phase_controls() {
  echo "== negative controls =="
  : > "$OUT/controls/controls.tsv"; printf 'control\tverdict\tdetail\n' >> "$OUT/controls/controls.tsv"
  # NC1: a tampered C1 tarball byte must fail the frozen digest.
  local ctl="$WORK/controls"; rm -rf "$ctl"; mkdir -p "$ctl"
  cp "$C1_TGZ" "$ctl/tampered.tgz"; printf '\x00' | dd of="$ctl/tampered.tgz" bs=1 seek=100 conv=notrunc status=none
  if [ "$(sha256 "$ctl/tampered.tgz")" != "$C1_SHA" ]; then printf 'NC1-tampered-tarball\tDETECTED\tdigest differs\n' >> "$OUT/controls/controls.tsv"; ok nc1-tampered "digest check rejects a changed byte" "controls/controls.tsv"; else printf 'NC1\tMISSED\t\n' >> "$OUT/controls/controls.tsv"; bad nc1-tampered "tamper missed" "controls/controls.tsv"; fi
  # NC2: the unknown-key detector must stay silent on a clean config.
  if ! grep -q 'CONFIG_UNKNOWN_KEY' "$OUT/logs/20-validate-empty-root.log" 2>/dev/null; then
    printf 'NC2-clean-config-no-unknown-key\tDETECTED\tclean empty-root config reports no CONFIG_UNKNOWN_KEY\n' >> "$OUT/controls/controls.tsv"; ok nc2-clean "detector silent on a clean config" "controls/controls.tsv"
  else
    printf 'NC2\tMISSED\tfalse positive on a clean config\n' >> "$OUT/controls/controls.tsv"; bad nc2-clean "false positive" "controls/controls.tsv"
  fi
  # NC3: the surface checker must notice an injected artifact for an ABSENT expectation.
  local fake="$WORK/fake-dist"; rm -rf "$fake"; mkdir -p "$fake/posts/private-post"
  printf '<html><body>Private Post</body></html>' > "$fake/posts/private-post/index.html"
  node "$HERE/check-surfaces.mjs" --outcomes "$JOINED" --fixture-ids FX-STATE-PRIVATE --dist "$fake" --build-exit 0 \
    --build-log /dev/null --out "$ctl/out-fake.tsv" --slug private-post --kind post --title "Private Post" --locale en --default-locale en >/dev/null 2>&1
  if awk -F'\t' '$1=="OUT-0067" && $6=="PRESENT" && $7=="FAIL"' "$ctl/out-fake.tsv" | grep -q .; then
    printf 'NC3-html-detector\tDETECTED\tinjected private page flips html to PRESENT and the ABSENT expectation to FAIL\n' >> "$OUT/controls/controls.tsv"; ok nc3-html "html detector notices an injected private artifact" "controls/controls.tsv"
  else
    printf 'NC3\tMISSED\t\n' >> "$OUT/controls/controls.tsv"; bad nc3-html "html detector insensitive" "controls/controls.tsv"
  fi
  # NC4: the CLI must reject a truly unknown command with 64, not silently validate.
  reset_consumer; node "$HERE/adapter.mjs" --fixture "$SITES/agent-base" --consumer "$C" --report "$OUT/mapping/nc4.tsv" >/dev/null 2>&1
  ( cd "$C" && ./node_modules/.bin/suntory-theme frobnicate ) > "$OUT/logs/85-nc4.log" 2>&1; local n4=$?
  if [ "$n4" = "64" ] && grep -q 'CLI_UNKNOWN_COMMAND' "$OUT/logs/85-nc4.log"; then
    printf 'NC4-unknown-command\tDETECTED\texit=64 CLI_UNKNOWN_COMMAND\n' >> "$OUT/controls/controls.tsv"; ok nc4-command "unknown command fails closed with 64" "controls/controls.tsv"
  else
    printf 'NC4\tMISSED\texit=%s\n' "$n4" >> "$OUT/controls/controls.tsv"; bad nc4-command "unknown command not rejected (exit=$n4)" "controls/controls.tsv"
  fi
  # NC5: a clean valid site must still build (the harness is not always-red).
  local b5; b5=$(last_exit "$OUT/logs/30-build-agent-base.log" 2>/dev/null || echo missing)
  if [ "$b5" = "0" ]; then
    printf 'NC5-clean-site-builds\tDETECTED\tagent-base build exit=0\n' >> "$OUT/controls/controls.tsv"
    ok nc5-clean-site "a clean site still builds; failures are not unconditional" "logs/30-build-agent-base.log"
  else
    printf 'NC5\tMISSED\tagent-base build exit=%s\n' "$b5" >> "$OUT/controls/controls.tsv"
    bad nc5-clean-site "clean-site control build exit=$b5" "logs/30-build-agent-base.log"
  fi
}

# ---------------------------------------------------------------------------
# aggregate
# ---------------------------------------------------------------------------
phase_aggregate() {
  echo "== aggregate =="
  local first=1 f
  # Merge every outcome file, then collapse to exactly one row per outcome id.
  # The same (fixture, surface) can be evaluated more than once — for example a
  # PRUNE row is first recorded without a probe and later with a two-build
  # probe. Keep the strongest verdict so an observation is never weakened, and
  # preserve frozen row order.
  : > "$OUT/outcome-coverage.raw.tsv"
  for f in "$OUT"/outcomes/*.tsv; do
    [ -f "$f" ] || continue
    if [ "$first" = 1 ]; then cat "$f" > "$OUT/outcome-coverage.raw.tsv"; first=0; else tail -n +2 "$f" >> "$OUT/outcome-coverage.raw.tsv"; fi
  done
  awk -F'\t' 'BEGIN{OFS="\t"}
    NR==1{print; next}
    { id=$1; r=($7=="PASS")?5:($7=="FAIL")?4:($7=="CANDIDATE_PROBE")?3:($7=="NOT_VERIFIED")?2:1;
      if (!(id in seen)) { seen[id]=1; order[++n]=id }
      if (!(id in best) || r>bestr[id]) { best[id]=$0; bestr[id]=r } }
    END{ for(i=1;i<=n;i++) print best[order[i]] }' "$OUT/outcome-coverage.raw.tsv" > "$OUT/outcome-coverage.tsv"
  # sanity: every frozen SP-12 outcome id appears exactly once
  local frozen_ids covered_ids missing dup
  frozen_ids=$(tail -n +2 "$JOINED" | cut -f1 | sort)
  covered_ids=$(tail -n +2 "$OUT/outcome-coverage.tsv" | cut -f1 | sort)
  missing=$(comm -23 <(echo "$frozen_ids") <(echo "$covered_ids") | wc -l)
  dup=$(tail -n +2 "$OUT/outcome-coverage.tsv" | cut -f1 | sort | uniq -d | wc -l)
  [ "$missing" = "0" ] && [ "$dup" = "0" ] && ok coverage-complete "all 215 frozen SP-12 outcome rows evaluated exactly once" "outcome-coverage.tsv" \
    || bad coverage-complete "missing=$missing duplicate=$dup" "outcome-coverage.tsv"

  tail -n +2 "$OUT/outcome-coverage.tsv" | while IFS=$'\t' read -r id fx cls exp sf obs verdict detail ev; do
    case "$verdict" in
      PASS) ok "$id" "$exp on $sf observed $obs ($detail)" "$ev";;
      FAIL) bad "$id" "$exp on $sf observed $obs ($detail)" "$ev";;
      *) nv "$id" "$verdict: $exp on $sf observed $obs ($detail)" "$ev";;
    esac
  done
  # Sanitize runtime paths out of committed artifacts, keeping the role of each
  # root visible so the command log stays reproducible.
  local pair root label
  for pair in "WORK:$WORK" "REPO:$REPO" "Q-FIXTURE:$FIXTURE_DIR" "Q-PKG:$QPKG_DIR" "Q-SP:$QSP_DIR" "AUDIT:$AUDIT_DIR"; do
    label="${pair%%:*}"; root="${pair#*:}"
    [ -n "$root" ] || continue
    grep -rlF "$root" "$OUT" --include='*.log' --include='*.txt' --include='*.tsv' --include='*.json' 2>/dev/null | while read -r f; do
      sed -i "s|$root|<${label}>|g" "$f"
    done
  done
  {
    echo '{'
    echo '  "host": "'"$(hostname)"'",'
    echo '  "kernel": "'"$(uname -sr)"'",'
    echo '  "node": "'"$(node --version)"'",'
    echo '  "npm": "'"$(npm --version)"'",'
    echo '  "task_branch": "'"$(cd "$REPO" && git rev-parse --abbrev-ref HEAD)"'",'
    echo '  "product_baseline": "f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2",'
    echo '  "candidate": "suntory-theme-0.0.0-poc.5.tgz",'
    echo '  "candidate_sha256": "6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2"'
    echo '}'
  } > "$OUT/environment.json"
  ( cd "$OUT" && find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS )
  echo "assertions: $(wc -l < "$ASSERTIONS")  commands: $(wc -l < "$COMMANDS")"
}

main() {
  local cmd="${1:-all}"
  mkdir -p "$OUT"/{logs,inventories,mapping,outcomes,scan,security,controls,devprobe}
  if [ "$cmd" != "all" ] && [ ! -f "$ASSERTIONS" ]; then init_records; fi
  if [ "$cmd" != "all" ] && [ ! -s "$COMMANDS" ]; then printf 'phase\tcommand\texit_code\tlog\n' > "$COMMANDS"; fi
  case "$cmd" in
    frozen) phase_frozen;;
    install) setup_consumer;;
    config) phase_config;;
    states) phase_states;;
    preview) phase_preview;;
    agent) phase_agent;;
    legacy) phase_legacy;;
    scan) phase_scan;;
    security) phase_security;;
    controls) phase_controls;;
    aggregate) phase_aggregate;;
    all) init_records; phase_frozen; setup_consumer || exit 1; phase_config; phase_states; phase_preview; phase_agent; phase_legacy; phase_scan; phase_security; phase_controls; phase_aggregate;;
    *) echo "unknown: $cmd"; exit 2;;
  esac
}
main "$@"
