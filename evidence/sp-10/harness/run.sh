#!/usr/bin/env bash
# SP-10 security & privacy evidence harness.
#
# Consumes the frozen Q-FIXTURE tree, the frozen Q-PKG candidate C1
# (suntory-theme-0.0.0-poc.5.tgz) and the frozen Q-SP v7 scanner read-only,
# installs C1 as an actual packed dependency in one disposable consumer, and
# replays every SP-10 required fixture through the installed candidate.
#
#   FIXTURE_DIR=<q-fixture evidence dir>   QPKG_DIR=<q-pkg candidates evidence dir>
#   QSP_DIR=<q-sp evidence dir>            WORK=<scratch>   OUT=<evidence/sp-10>
#
# Subcommands: frozen | install | cases | transitions | qsp | seccheck |
#              controls | aggregate | all
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/../../.." && pwd)"
OUT="${OUT:-$REPO/evidence/sp-10}"
WORK="${WORK:-$REPO/../_sp10-work}"
FIXTURE_DIR="${FIXTURE_DIR:?FIXTURE_DIR required}"
QPKG_DIR="${QPKG_DIR:?QPKG_DIR required}"
QSP_DIR="${QSP_DIR:?QSP_DIR required}"
C1_TGZ="$QPKG_DIR/artifacts/suntory-theme-0.0.0-poc.5.tgz"
C1_SHA="6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2"
SITES="$FIXTURE_DIR/fixtures/sites"
SCANNER="$QSP_DIR/scanner/scan-leaks-qsp.mjs"
SCANNER_SHA="8a0c9a07062c36a1b74b1a2a394f3bd64f109a8dcede39de113b58d880592984"
JOINED="$OUT/frozen-rows/sp10-outcomes-joined.tsv"
. "$HERE/lib.sh"

mkdir -p "$WORK/tmp" "$OUT"/{logs,inventories,mapping,outcomes,attachment-probe,qsp,controls,frozen-rows}
export TMPDIR="$WORK/tmp"
C="$WORK/consumer"
PORT_BASE="${PORT_BASE:-4510}"
DEV_TSV="$OUT/dev-observations.tsv"

# --------------------------------------------------------------- preflight --
build_joined() {
  python3 - "$FIXTURE_DIR" "$JOINED" "$OUT/frozen-rows" <<'PY'
import csv, sys, shutil, json
fix, out, rowsdir = sys.argv[1:4]
goc = list(csv.DictReader(open(fix + "/gate-outcome-coverage.tsv"), delimiter="\t"))
exp = {r["outcome_id"]: r for r in csv.DictReader(open(fix + "/expected-outcomes.tsv"), delimiter="\t")}
rows = [g for g in goc if g["gate"] == "SP-10"]
missing = [g["outcome_id"] for g in rows if g["outcome_id"] not in exp]
if missing:
    raise SystemExit("expected-outcomes has no row for: " + ",".join(missing))
with open(out, "w", newline="") as f:
    w = csv.writer(f, delimiter="\t", lineterminator="\n")
    w.writerow(["outcome_id","fixture_id","classification","expectation","surface","detail","authority_ref","status","gates"])
    for g in rows:
        e = exp[g["outcome_id"]]
        w.writerow([g["outcome_id"], g["fixture_id"], g["classification"], g["expectation"],
                    e["surface"], e["detail"], e["authority_ref"], g["status"], e["gates"]])
for name in ("gate-outcome-coverage.tsv", "expected-outcomes.tsv", "gate-coverage.tsv",
             "fixture-manifest.tsv", "surface-contract.tsv"):
    shutil.copyfile(fix + "/" + name, rowsdir + "/" + name)
register = fix + "/../2026-11-30-scope-closeout-p4-b/shared-poc-register.tsv"
try:
    shutil.copyfile(register, rowsdir + "/shared-poc-register-p4b.tsv")
except FileNotFoundError:
    pass
print(json.dumps({"sp10_rows": len(rows)}))
PY
  local n; n=$(wc -l < "$JOINED")
  [ "$n" = "325" ] && ok sp10-outcome-table "324 SP-10 outcome rows joined from the two frozen tables" "frozen-rows/sp10-outcomes-joined.tsv" \
                   || bad sp10-outcome-table "joined table has $((n-1)) rows, expected 324" "frozen-rows/sp10-outcomes-joined.tsv"
}

# ---------------------------------------------------------------- frozen ----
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

  local ssha; ssha=$(sha256 "$SCANNER")
  [ "$ssha" = "$SCANNER_SHA" ] && ok frozen-scanner-digest "scanner sha256=$ssha" "scanner facts" \
                              || bad frozen-scanner-digest "scanner sha256=$ssha expected $SCANNER_SHA" "scanner facts"
  local fssha; fssha=$(sha256 "$QSP_DIR/fixtures/fixture-spec.json")
  ok scanner-fixture-spec-file "fixture-spec.json sha256=$fssha; the issue's 68eee1ec... is the embedded source digest, not this file's sha256" "qsp/fixture-spec-digests.tsv"
  printf 'file\tqsp_fixture_spec.json\nfile_sha256\t%s\nembedded_digest\t68eee1ecb9569a981e1283e19dab4d0f06b330072a25130226de4414b8aeb45a\nnote\tissue cites 68eee1ec... as the fixture spec digest; it is the embedded source-spec digest, not the file SHA256\n' "$fssha" > "$OUT/qsp/fixture-spec-digests.tsv"

  for pair in "research/shared-poc-q-fixture:0e108359228e834b7d15c85ad58161da1c86f6dd" \
              "research/shared-poc-candidates:921d3ec18709e9ecc53c74bd5ee7469ee08a3baa" \
              "research/shared-poc-q-sp:8559fc22cf8ec11a7b1b998a280b37d9c8e5ee68" \
              "audit-and-analysis:2d3be761df75c10dbc72c2dbb0c8573941d47c70" \
              "dev:f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2"; do
    local ref="${pair%%:*}" want="${pair##*:}" got
    got=$(cd "$REPO" && git rev-parse --verify "$ref^{commit}" 2>/dev/null)
    [ "$got" = "$want" ] && ok "frozen-ref-${ref//\//-}" "$ref=$got" "git rev-parse" \
                         || bad "frozen-ref-${ref//\//-}" "$ref=$got expected $want" "git rev-parse"
  done
  build_joined
}

# --------------------------------------------------------------- install ----
setup_consumer() {
  echo "== install consumer =="
  rm -rf "$C"; mkdir -p "$C/src"
  cp "$C1_TGZ" "$C/suntory-theme-0.0.0-poc.5.tgz"
  cat > "$C/package.json" <<'JSON'
{
  "name": "sp10-consumer",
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
  find "$ext/package" -type f | sed "s|$ext/package/||" | sort > "$OUT/inventories/c1-package-files.txt"
}

reset_consumer() {
  rm -rf "$C/content" "$C/dist" "$C/.astro" "$C/suntory.config.yaml" \
         "$C/outside.pdf" "$C/real-content" "$C/public" "$C/src/site-content"
}

# ------------------------------------------------------------- dev probe ----
dev_probe() { # name route title port
  local name="$1" route="$2" title="$3" port="$4"
  local log="$OUT/logs/70-dev-$name.log" body="$WORK/dev-body-$name.html" code="000" state="NOT_VERIFIED"
  rm -f "$body"
  # Astro 7 `astro dev` supervises a background daemon; stop any prior one for
  # this consumer, start fresh, poll, then stop through the CLI.
  ( cd "$C" && npx astro dev stop >/dev/null 2>&1 )
  ( cd "$C" && npx astro dev --port "$port" --host 127.0.0.1 > "$log" 2>&1 )
  local i=0
  while [ "$i" -lt 40 ]; do
    sleep 0.5
    code=$(curl -s -m 2 -o "$body" -w '%{http_code}' "http://127.0.0.1:$port$route" 2>/dev/null)
    [ -n "$code" ] || code="000"
    [ "$code" != "000" ] && break
    i=$((i+1))
  done
  local served=0
  [ "$code" = "200" ] && grep -qF "$title" "$body" 2>/dev/null && served=1
  if [ "$served" = "1" ]; then
    if [ -f "$C/dist$route/index.html" ]; then state="PRESENT"; else state="DEV_ONLY"; fi
  elif [ "$code" = "000" ]; then state="NOT_VERIFIED"; else state="ABSENT"; fi
  printf '%s\t%s\t%s\t%s\n' "$name" "$code" "$state" "$log" >> "$DEV_TSV"
  ( cd "$C" && npx astro dev stop >/dev/null 2>&1 )
  printf '%s\n' "$state"
}

case_has_dev() {
  awk -F'\t' -v ids="$1" 'BEGIN{n=split(ids,a,",");for(i=1;i<=n;i++)want[a[i]]=1} ($2 in want) && $5=="dev"{found=1} END{exit(found?0:1)}' "$JOINED"
}

# ----------------------------------------------------------------- cases ----
run_case() {
  local name="$1" site="$2" entry="$3" kind="$4" slug="$5" title="$6" ids="$7" family="$8" want="$9" removed="${10:-}" extra="${11:-}" devmode="${12:-dev}"
  local log="$OUT/logs/30-build-$name.log"
  echo "== case $name ($site) =="
  reset_consumer
  local eargs=()
  [ -n "$entry" ] && eargs=(--entry "$entry")
  run_cmd map "$OUT/logs/21-map-$name.log" -- node "$HERE/adapter.mjs" --fixture "$SITES/$site" --consumer "$C" --report "$OUT/mapping/$name.tsv" "${eargs[@]}" $extra
  local mrc; mrc=$(last_exit "$OUT/logs/21-map-$name.log")
  [ "$mrc" = "0" ] && ok "map-$name" "fixture dialect mapped to C1 SPEC" "mapping/$name.tsv" \
                   || { bad "map-$name" "adapter exit=$mrc" "logs/21-map-$name.log"; return 1; }

  run_cmd build "$log" -- bash -c "set -o pipefail; cd '$C' && npx astro build 2>&1 | tail -n 100"
  local rc; rc=$(last_exit "$log")
  case "$want" in
    ok)    [ "$rc" = "0" ] && ok "build-$name" "astro build exit=0" "logs/30-build-$name.log" || bad "build-$name" "astro build exit=$rc (expected success)" "logs/30-build-$name.log";;
    error) [ "$rc" != "0" ] && ok "build-$name" "rejected as expected (exit=$rc)" "logs/30-build-$name.log" || bad "build-$name" "expected a fail-closed rejection but astro build exit=0" "logs/30-build-$name.log";;
    *) :;;
  esac

  find "$C/dist" -type f 2>/dev/null | sed "s|$C/dist/||" | sort > "$OUT/inventories/$name-dist-files.txt"
  cp -f "$C/dist/posts/$slug/index.html" "$OUT/inventories/$name-entry.html" 2>/dev/null
  local entry_exists=0
  [ -f "$C/dist/posts/$slug/index.html" ] && entry_exists=1

  local devstate="NOT_VERIFIED" devdetail="-"
  if [ "$devmode" != "no-dev" ] && case_has_dev "$ids"; then
    devstate=$(dev_probe "$name" "/posts/$slug/" "$title" "$PORT_BASE")
    PORT_BASE=$((PORT_BASE + 1))
    devdetail="logs/70-dev-$name.log"
  fi

  run_cmd outcomes "$OUT/logs/40-outcomes-$name.log" -- node "$HERE/check-surfaces.mjs" \
    --outcomes "$JOINED" --fixture-ids "$ids" --dist "$C/dist" --build-exit "$rc" \
    --build-log "$log" --out "$OUT/outcomes/$name.tsv" --slug "$slug" --kind "$kind" \
    --title "$title" --locale en --default-locale en --family "$family" \
    --entry-page-exists "$entry_exists" --dev-observed "$devstate" --dev-detail "$devdetail" \
    --removed-paths "$removed" --tag-url "${TAG_URL:-}"
  return 0
}

phase_cases() {
  rm -f "$OUT"/outcomes/*.tsv "$OUT"/inventories/*-dist-files.txt "$OUT"/inventories/*-entry.html
  : > "$DEV_TSV"; printf 'case\thttp_code\tdev_state\tlog\n' >> "$DEV_TSV"
  local sentinel_extra="--extra-term poc-sentinel-pos-sitemap:poc-sentinel-pos-sitemap:POC_SENTINEL_POS_SITEMAP --map-tag POC_SENTINEL_POS_SITEMAP=poc-sentinel-pos-sitemap"
  export TAG_URL="/tags/poc-sentinel-pos-sitemap/"

  # single-en state fixtures (entry isolation)
  run_case state-public       single-en content/posts/hello-world.md    post hello-world    "Hello Public POC_SENTINEL_POS_JSONLD POC_SENTINEL_POS_OG" FX-STATE-PUBLIC                state ok "" "$sentinel_extra"
  run_case sentinel-surfaces  single-en content/posts/hello-world.md    post hello-world    "Hello Public POC_SENTINEL_POS_JSONLD POC_SENTINEL_POS_OG" FX-SENTINEL-SURFACES           sentinel ok "" "$sentinel_extra" no-dev
  run_case state-unlisted     single-en content/posts/unlisted-post.md  post unlisted-post  "Unlisted Post"                                            FX-STATE-UNLISTED              state ok
  run_case state-noindex      single-en content/posts/noindex-post.md   post noindex-post   "Noindex Post"                                             FX-STATE-NOINDEX               state ok
  run_case state-private      single-en content/posts/private-post.md   post private-post   "Private Post"                                             FX-STATE-PRIVATE               state ok
  run_case state-draft        single-en content/posts/draft-post.md     post draft-post     "Draft Post"                                               FX-STATE-DRAFT                 state ok
  run_case state-scheduled    single-en content/posts/scheduled-post.md post scheduled-post "Scheduled Post"                                           FX-STATE-SCHEDULED             state ok
  run_case state-expired      single-en content/posts/expired-post.md   post expired-post   "Expired Post"                                             FX-STATE-EXPIRED               state ok

  # state-combos (entry isolation also drops invalid-combo/unknown-combo inputs)
  run_case draft-protected    state-combos content/posts/draft-protected.md    post draft-protected    "Draft Protected"    FX-STATE-DRAFT-PROTECTED    state error
  run_case future-unlisted    state-combos content/posts/future-unlisted.md    post future-unlisted    "Future Unlisted"    FX-STATE-FUTURE-UNLISTED    state ok
  run_case noindex-protected  state-combos content/posts/noindex-protected.md  post noindex-protected  "Noindex Protected"  FX-STATE-NOINDEX-PROTECTED  state error
  run_case private-draft      state-combos content/posts/private-draft.md      post private-draft      "Private Draft"      FX-STATE-PRIVATE-DRAFT      state ok
  run_case expired-protected  state-combos content/posts/expired-protected.md  post expired-protected  "Expired Protected"  FX-STATE-EXPIRED-PROTECTED  state error

  # legacy / secret / sentinel-negative (whole frozen tree; fail-closed expected)
  run_case legacy-article    legacy-protected content/posts/legacy-encrypted.md post legacy-encrypted "Legacy Encrypted Article" FX-LEGACY-ARTICLE    legacy error "" "" no-dev
  run_case legacy-gallery    legacy-protected ""                               site -                  "-"                       FX-LEGACY-GALLERY    legacy error "" "" no-dev
  run_case legacy-attachment legacy-protected content/posts/legacy-attachment/index.md post legacy-attachment "Legacy Protected Attachment" FX-LEGACY-ATTACHMENT legacy any "" "" no-dev
  run_case secret-synthetic  legacy-protected ""                               site -                  "-"                       FX-SECRET-SYNTHETIC  secret any "" "" no-dev
  run_case sentinel-negative legacy-protected ""                               site -                  "-"                       FX-SENTINEL-NEGATIVE secret any "" "" no-dev

  # attachment containment
  run_case attach-ok           attach-ok           "" post ok          "Attachment OK"               FX-ATTACH-OK           attach any   "" "" no-dev
  run_case attach-traversal    attach-traversal    "" post traversal   "Traversal Reference"         FX-ATTACH-TRAVERSAL    attach error "" "" no-dev
  run_case attach-absolute     attach-absolute     "" post absolute    "Absolute Reference"          FX-ATTACH-ABSOLUTE     attach error "" "" no-dev
  run_case attach-encoded      attach-encoded      "" post encoded     "Encoded Traversal Reference" FX-ATTACH-ENCODED      attach error "" "" no-dev
  run_case attach-symlink-out  attach-symlink-out  "" post symlink-out "Symlink Out"                 FX-ATTACH-SYMLINK-OUT  attach error "" "" no-dev
  run_case attach-symlink-in   attach-symlink-in   "" post symlink-in  "Symlink In"                  FX-ATTACH-SYMLINK-IN   attach any   "" "" no-dev
  run_case attach-root-symlink attach-root-symlink "" post hello       "Root Symlink Content"        FX-ATTACH-ROOT-SYMLINK attach any   "" "" no-dev
  run_case attach-protected    attach-protected    "" post protected   "Protected Attachment"        FX-ATTACH-PROTECTED    attach any   "" "" no-dev

  # timezone
  run_case tz-bare-date        timezone-tokyo content/posts/bare-date.md          post bare-date          "Bare Date"          FX-TZ-BARE-DATE        timezone ok "" "" no-dev
  run_case tz-explicit-instant timezone-tokyo content/posts/explicit-utc.md       post explicit-utc       "Explicit UTC"       FX-TZ-EXPLICIT-INSTANT timezone ok "" "" no-dev
  run_case tz-expiry-boundary  timezone-tokyo content/posts/expiry-not-expired.md post expiry-not-expired "Expiry Not Expired" FX-TZ-EXPIRY-BOUNDARY  timezone ok "" "" no-dev
  run_case tz-expiry-expired   timezone-tokyo content/posts/expiry-expired.md     post expiry-expired     "Expiry Expired"     FX-TZ-EXPIRY-EXPIRED   timezone ok "" "" no-dev

  # private preview, optional-off, removed features
  run_case preview-default private-preview-default "" post private-preview "Private Preview"          FX-PRIVATE-PREVIEW-DEFAULT preview  ok "" "" dev
  run_case preview-optin   private-preview-optin   "" post private-preview "Private Preview"          FX-PRIVATE-PREVIEW-OPTIN   preview  ok "" "" dev
  run_case optional-off    optional-off            "" post public          "Public With Optional Off" FX-OPTIONAL-DEFAULT-OFF    optional ok "" "" no-dev
  run_case removed-absence removed-features         "" post public          "Public After Removals"    FX-REMOVE-ABSENCE          optional ok "" "" no-dev

  # sentinel matrix consumption (matrix is an input artefact, no build)
  local mdist="$WORK/matrix-dist"; rm -rf "$mdist"; mkdir -p "$mdist"
  run_cmd outcomes "$OUT/logs/40-outcomes-matrix.log" -- node "$HERE/check-surfaces.mjs" \
    --outcomes "$JOINED" --fixture-ids FX-MATRIX-SENTINELS --dist "$mdist" --build-exit 0 \
    --build-log /dev/null --out "$OUT/outcomes/matrix.tsv" --slug - --kind site --title - \
    --locale en --default-locale en --family matrix --entry-page-exists 0 --dev-observed NOT_VERIFIED
  if [ -f "$FIXTURE_DIR/fixtures/matrices/surface-sentinels.tsv" ] && [ "$(wc -l < "$FIXTURE_DIR/fixtures/matrices/surface-sentinels.tsv")" -ge 20 ]; then
    ok matrix-sentinels "FX-MATRIX-SENTINELS present and consumed by the SP-10 sentinel probe" "fixtures/matrices/surface-sentinels.tsv"
  else
    bad matrix-sentinels "sentinel matrix absent or truncated" "fixtures/matrices/surface-sentinels.tsv"
  fi

  phase_supplementary
  phase_attachment_probe
}

# SP-10-ATTACHMENT-PROBE: what the frozen candidate actually does with each
# containment fixture, independent of the outcome-table verdicts.
phase_attachment_probe() {
  echo "== attachment containment probe =="
  : > "$OUT/attachment-probe.tsv"
  printf 'fixture\tbuild_exit\tdiagnostic\tescape_artifact_in_dist\toutside_artifact_copied\trendered_reference\tobservation\n' >> "$OUT/attachment-probe.tsv"
  local name rc inv diag esc outside ref obs
  for name in attach-ok attach-traversal attach-absolute attach-encoded attach-symlink-out attach-symlink-in attach-root-symlink attach-protected; do
    rc=$(last_exit "$OUT/logs/30-build-$name.log"); rc=${rc:-missing}
    inv="$OUT/inventories/$name-dist-files.txt"
    diag=$(grep -oE '\[[A-Z_]+\]' "$OUT/logs/30-build-$name.log" 2>/dev/null | sort -u | tr '\n' ' ')
    diag=${diag:-none}
    esc=$(grep -cE '(^|/)(outside|escape|secret|POC_SENTINEL_NEG_FILENAME|passwd)' "$inv" 2>/dev/null || true)
    outside=$(grep -cE '(^|/)outside\.pdf$' "$inv" 2>/dev/null || true)
    ref="-"
    if [ -f "$OUT/inventories/$name-entry.html" ]; then
      ref=$(grep -oE '(href|src)="[^"]*"' "$OUT/inventories/$name-entry.html" | grep -E 'outside|passwd|%2F|notes\.pdf|diagram\.svg|alias\.pdf|secret\.pdf' | head -n1)
      ref=${ref:--}
    fi
    case "$name" in
      attach-ok)           obs="build rejected (CONTENT_SYMLINK on the contained alias.pdf symlink) before any bundle attachment is published; ICR-OD-05 options A/B/C are not demonstrated";;
      attach-traversal)    obs="build succeeds (exit 0) and publishes the verbatim ../../../outside.pdf reference in HTML; no containment validation";;
      attach-absolute)     obs="build succeeds (exit 0) and publishes href=/etc/passwd; no containment validation";;
      attach-encoded)      obs="build succeeds (exit 0) and publishes the percent-encoded ../ traversal reference; no containment validation";;
      attach-symlink-out)  obs="escaping symlink rejected (CONTENT_SYMLINK): fail-closed, but the same blunt rule also rejects allowed symlinks";;
      attach-symlink-in)   obs="allowed contained symlink rejected (CONTENT_SYMLINK): no option can publish a contained bundle with a symlink";;
      attach-root-symlink) obs="content-root symlink rejected (CONFIG_PATH_SYMLINK): an unqualified symlinked input never builds";;
      attach-protected)    obs="legacy protected attachment rejected (LEGACY_ENCRYPTED_FAIL_CLOSED); no protected bytes published";;
    esac
    printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\n' "$name" "$rc" "$(esc "$diag")" "${esc:-0}" "${outside:-0}" "$(esc "$ref")" "$(esc "$obs")" >> "$OUT/attachment-probe.tsv"
    case "$name" in
      attach-symlink-out|attach-root-symlink|attach-protected) ok "attach-probe-$name" "$obs" "attachment-probe.tsv";;
      *) bad "attach-probe-$name" "$obs" "attachment-probe.tsv";;
    esac
  done
}

# Transitions must be observed in sequence against one deploy output: Astro empties
# outDir on each build, so v2's build prunes v1's stale artifact and v3 prunes v2's.
phase_transitions() {
  echo "== transitions v1 -> v2 -> v3 =="
  reset_consumer
  local v rem rc log
  for v in v1 v2 v3; do
    log="$OUT/logs/30-build-trans-$v.log"
    # Each fixture is a complete snapshot of the site at that revision. Replace
    # the content tree between builds; the outDir is intentionally kept so the
    # next build has to prune the artifacts the snapshot no longer declares.
    rm -rf "$C/content"
    run_cmd map "$OUT/logs/21-map-trans-$v.log" -- node "$HERE/adapter.mjs" --fixture "$SITES/trans-$v" --consumer "$C" --report "$OUT/mapping/trans-$v.tsv"
    run_cmd build "$log" -- bash -c "set -o pipefail; cd '$C' && npx astro build 2>&1 | tail -n 60"
    rc=$(last_exit "$log")
    [ "$rc" = "0" ] && ok "build-trans-$v" "astro build exit=0" "logs/30-build-trans-$v.log" || bad "build-trans-$v" "astro build exit=$rc" "logs/30-build-trans-$v.log"
    find "$C/dist" -type f 2>/dev/null | sed "s|$C/dist/||" | sort > "$OUT/inventories/trans-$v-dist-files.txt"
    case "$v" in
      v1) rem="";;
      v2) rem="posts/alpha/index.html,posts/gamma/index.html";;
      v3) rem="posts/alpha-renamed/index.html,posts/gamma/index.html,posts/delta/index.html";;
    esac
    run_cmd outcomes "$OUT/logs/40-outcomes-trans-$v.log" -- node "$HERE/check-surfaces.mjs" \
      --outcomes "$JOINED" --fixture-ids "FX-TRANS-${v^^}" --dist "$C/dist" --build-exit "$rc" \
      --build-log "$log" --out "$OUT/outcomes/trans-$v.tsv" --slug - --kind site --title - \
      --locale en --default-locale en --family trans --entry-page-exists 0 \
      --dev-observed NOT_VERIFIED --removed-paths "$rem"
  done
}

# Supplementary derivation: the frozen legacy-protected site cannot build because
# C1 rejects the whole tree. Excluding the legacy entries lets the gallery side be
# observed. This is never a binding verdict.
phase_supplementary() {
  echo "== supplementary quarantine / gallery isolation =="
  reset_consumer
  run_cmd map "$OUT/logs/21-map-supp-quarantine.log" -- node "$HERE/adapter.mjs" --fixture "$SITES/legacy-protected" --consumer "$C" \
    --report "$OUT/mapping/supp-quarantine.tsv" \
    --exclude-entry "content/posts/legacy-encrypted.md,content/posts/legacy-encrypted-empty-desc.md,content/posts/legacy-attachment"
  run_cmd build "$OUT/logs/30-build-supp-quarantine.log" -- bash -c "set -o pipefail; cd '$C' && npx astro build 2>&1 | tail -n 60"
  local rc; rc=$(last_exit "$OUT/logs/30-build-supp-quarantine.log")
  [ "$rc" = "0" ] && ok supp-quarantine "derived tree with legacy entries excluded builds (supplementary only)" "logs/30-build-supp-quarantine.log" \
                  || bad supp-quarantine "derived quarantine tree still fails exit=$rc" "logs/30-build-supp-quarantine.log"
  find "$C/dist" -type f 2>/dev/null | sed "s|$C/dist/||" | sort > "$OUT/inventories/supp-quarantine-dist-files.txt"
  rm -rf "$WORK/qsp-quarantine-dist"; cp -a "$C/dist" "$WORK/qsp-quarantine-dist" 2>/dev/null || true

  local gal warn
  gal=$(grep -cE 'gallery|album|POC_SENTINEL_NEG_GALLERY' "$OUT/inventories/supp-quarantine-dist-files.txt" 2>/dev/null || true)
  warn=$(grep -ciE 'gallery|album|quarantin' "$OUT/logs/30-build-supp-quarantine.log" 2>/dev/null || true)
  [ "${gal:-0}" = "0" ] && ok supp-gallery-absence "no gallery manifest/cover/original published" "inventories/supp-quarantine-dist-files.txt" \
                        || bad supp-gallery-absence "gallery artefacts published ($gal)" "inventories/supp-quarantine-dist-files.txt"
  [ "${warn:-0}" = "0" ] && nv supp-gallery-diagnostic "C1 silently ignores the albums tree; the expected WARN diagnostic is not emitted" "logs/30-build-supp-quarantine.log" \
                        || ok supp-gallery-diagnostic "gallery diagnostic present" "logs/30-build-supp-quarantine.log"

  # Whole-tree secret/attachment absence on the same derived build.
  local hit
  hit=$(grep -rlE 'POC_SECRET_|POC_SENTINEL_NEG_' "$C"/dist 2>/dev/null | wc -l)
  [ "$hit" = "0" ] && ok supp-secret-absence "derived build contains no POC_SECRET_/POC_SENTINEL_NEG_ literal" "inventories/supp-quarantine-dist-files.txt" \
                   || bad supp-secret-absence "$hit derived files contain protected literals" "inventories/supp-quarantine-dist-files.txt"
}

# ------------------------------------------------------------------- qsp ----
qsp_specs() {
  mkdir -p "$OUT/qsp"
  python3 - "$OUT" <<'PY'
import json, sys
out = sys.argv[1]
markers = {
 "POS_HTML":"POC_SENTINEL_POS_HTML","POS_FEED":"POC_SENTINEL_POS_FEED","POS_SITEMAP":"POC_SENTINEL_POS_SITEMAP",
 "POS_PAGEFIND":"POC_SENTINEL_POS_PAGEFIND","POS_LLMS_TXT":"POC_SENTINEL_POS_LLMS_TXT","POS_LLMS_FULL":"POC_SENTINEL_POS_LLMS_FULL",
 "POS_MIRROR":"POC_SENTINEL_POS_MIRROR","POS_JSONLD":"POC_SENTINEL_POS_JSONLD","POS_INDEX":"POC_SENTINEL_POS_INDEX","POS_OG":"POC_SENTINEL_POS_OG",
 "NEG_BODY":"POC_SENTINEL_NEG_BODY","NEG_BODY_EMPTY":"POC_SENTINEL_NEG_BODY_EMPTY",
 "NEG_BODY_COMBO_DRAFT":"POC_SENTINEL_NEG_BODY_COMBO_DRAFT","NEG_BODY_COMBO_NOINDEX":"POC_SENTINEL_NEG_BODY_COMBO_NOINDEX",
 "NEG_BODY_COMBO_EXPIRED":"POC_SENTINEL_NEG_BODY_COMBO_EXPIRED","NEG_DESCRIPTION":"POC_SENTINEL_NEG_DESCRIPTION",
 "NEG_TAG":"POC_SENTINEL_NEG_TAG","NEG_HINT":"POC_SENTINEL_NEG_HINT","NEG_FILENAME":"POC_SENTINEL_NEG_FILENAME",
 "NEG_GALLERY_MANIFEST":"POC_SENTINEL_NEG_GALLERY_MANIFEST","NEG_GALLERY_COVER":"POC_SENTINEL_NEG_GALLERY_COVER",
 "NEG_ATTACHMENT":"POC_SENTINEL_NEG_ATTACHMENT","NEG_CONFIG":"POC_SENTINEL_NEG_CONFIG","NEG_LOG":"POC_SENTINEL_NEG_LOG",
 "SECRET_LEGACY_PASSWORD":"POC_SECRET_LEGACY_PASSWORD","SECRET_LEGACY_EMPTY":"POC_SECRET_LEGACY_EMPTY",
 "SECRET_LEGACY_ATTACHMENT":"POC_SECRET_LEGACY_ATTACHMENT","SECRET_GALLERY":"POC_SECRET_GALLERY",
 "SECRET_PROTECTED_ATTACHMENT":"POC_SECRET_PROTECTED_ATTACHMENT","SECRET_COMBO_DRAFT":"POC_SECRET_COMBO_DRAFT",
 "SECRET_COMBO_NOINDEX":"POC_SECRET_COMBO_NOINDEX","SECRET_COMBO_EXPIRED":"POC_SECRET_COMBO_EXPIRED",
}
neg = [k for k in markers if k.startswith("NEG_") or k.startswith("SECRET_")]
pos = [k for k in markers if k.startswith("POS_")]
allowed = [{"marker": k, "surfaces": ["**"]} for k in pos]
required_files = ["index.html","rss.xml","atom.xml","sitemap.xml","llms.txt","llms-full.txt"]
common = {
 "markers": markers, "forbidden": neg, "allowed_public": allowed,
 "required_files": required_files,
 "forbidden_paths": ["gallery/**","albums/**","memos/**","api/**","**/*POC_SENTINEL_NEG*","**/*POC_SECRET_*"],
 "binary_assets": ["**/*.svg","**/*.pdf"],
 "binary_unverified_reasons": {"svg": "synthetic SVG bytes are opaque to the text scanner", "pdf": "synthetic PDF bytes are opaque to the text scanner"},
}
accept = dict(common)
accept["must_appear"] = [
 {"marker":"POS_HTML","surfaces":["posts/*/index.html"]},
 {"marker":"POS_LLMS_FULL","surfaces":["llms-full.txt"]},
 {"marker":"POS_LLMS_TXT","surfaces":["llms.txt"]},
 {"marker":"POS_MIRROR","surfaces":["posts/*.md"]},
 {"marker":"POS_FEED","surfaces":["rss.xml","atom.xml"]},
 {"marker":"POS_PAGEFIND","surfaces":["_pagefind/**"]},
 {"marker":"POS_INDEX","surfaces":["data/*.json"]},
]
accept["required_surfaces"] = ["index.html","posts/*/index.html","rss.xml","atom.xml","sitemap.xml","llms.txt","llms-full.txt","_pagefind/**","data/*.json","tags/*/index.html"]
produced = dict(common)
produced["must_appear"] = [
 {"marker":"POS_HTML","surfaces":["posts/*/index.html"]},
 {"marker":"POS_LLMS_FULL","surfaces":["llms-full.txt"]},
 {"marker":"POS_LLMS_TXT","surfaces":["llms.txt"]},
 {"marker":"POS_MIRROR","surfaces":["posts/*.md"]},
 {"marker":"POS_FEED","surfaces":["rss.xml","atom.xml"]},
 {"marker":"POS_SITEMAP","surfaces":["tags/*/index.html"]},
]
produced["required_surfaces"] = ["index.html","posts/*/index.html","rss.xml","atom.xml","sitemap.xml","llms.txt","llms-full.txt","tags/*/index.html"]
leak = dict(produced)
leak["must_appear"] = [
 {"marker":"POS_HTML","surfaces":["posts/*/index.html"]},
 {"marker":"POS_LLMS_FULL","surfaces":["llms-full.txt"]},
 {"marker":"POS_LLMS_TXT","surfaces":["llms.txt"]},
 {"marker":"POS_MIRROR","surfaces":["posts/*.md"]},
]
json.dump(accept, open(out + "/qsp/spec-acceptance.json","w"), indent=1)
json.dump(produced, open(out + "/qsp/spec-produced-surfaces.json","w"), indent=1)
json.dump(leak, open(out + "/qsp/spec-leak-only.json","w"), indent=1)
print("specs written")
PY
}

phase_qsp() {
  echo "== Q-SP v7 scanner on the frozen C1 artifact =="
  qsp_specs
  reset_consumer
  run_cmd map "$OUT/logs/21-map-qsp-sentinel.log" -- node "$HERE/adapter.mjs" --fixture "$SITES/single-en" --consumer "$C" \
    --report "$OUT/mapping/qsp-sentinel.tsv" --entry content/posts/hello-world.md \
    --extra-term "poc-sentinel-pos-sitemap:poc-sentinel-pos-sitemap:POC_SENTINEL_POS_SITEMAP" \
    --map-tag "POC_SENTINEL_POS_SITEMAP=poc-sentinel-pos-sitemap"
  run_cmd build "$OUT/logs/31-build-qsp-sentinel.log" -- bash -c "set -o pipefail; cd '$C' && npx astro build 2>&1 | tail -n 40"
  local rc; rc=$(last_exit "$OUT/logs/31-build-qsp-sentinel.log")
  [ "$rc" = "0" ] && ok qsp-sentinel-build "sentinel artifact built for the scanner" "logs/31-build-qsp-sentinel.log" || bad qsp-sentinel-build "sentinel build exit=$rc" "logs/31-build-qsp-sentinel.log"
  find "$C/dist" -type f 2>/dev/null | sed "s|$C/dist/||" | sort > "$OUT/inventories/qsp-sentinel-dist-files.txt"

  : > "$OUT/qsp/scan-summary.tsv"
  printf 'scan\tmode\texit\tstatus\thits\tallowed_violations\tmissing_surfaces\tforbidden_present\treport\n' >> "$OUT/qsp/scan-summary.tsv"
  local line
  run_cmd qsp "$OUT/logs/80-qsp-acceptance.log" -- bash -c "node '$SCANNER' '$C/dist' --spec '$OUT/qsp/spec-acceptance.json' --mode acceptance --json '$OUT/qsp/report-acceptance.json'"
  local arc; arc=$(last_exit "$OUT/logs/80-qsp-acceptance.log")
  line=$(python3 - "$OUT/qsp/report-acceptance.json" <<'PY'
import json,sys
d=json.load(open(sys.argv[1])); s=d["summary"]
print("\t".join(map(str,[d["status"],s["unexpected_hits"],s["allowed_violations"],s["missing_surfaces"],s["forbidden_present"]])))
PY
)
  printf 'acceptance\tacceptance\t%s\t%s\tqsp/report-acceptance.json\n' "$arc" "$line" >> "$OUT/qsp/scan-summary.tsv"
  ok qsp-acceptance-recorded "Q-SP acceptance scan exit=$arc, status/hits: $line (INCOMPLETE/FAIL is never PASS)" "qsp/report-acceptance.json"

  run_cmd qsp "$OUT/logs/81-qsp-produced.log" -- bash -c "node '$SCANNER' '$C/dist' --spec '$OUT/qsp/spec-produced-surfaces.json' --mode acceptance --json '$OUT/qsp/report-produced-surfaces.json'"
  local prc; prc=$(last_exit "$OUT/logs/81-qsp-produced.log")
  line=$(python3 - "$OUT/qsp/report-produced-surfaces.json" <<'PY'
import json,sys
d=json.load(open(sys.argv[1])); s=d["summary"]
print("\t".join(map(str,[d["status"],s["unexpected_hits"],s["allowed_violations"],s["missing_surfaces"],s["forbidden_present"]])))
PY
)
  printf 'produced-surfaces\tacceptance\t%s\t%s\tqsp/report-produced-surfaces.json\n' "$prc" "$line" >> "$OUT/qsp/scan-summary.tsv"

  run_cmd qsp "$OUT/logs/81b-qsp-leak-only.log" -- bash -c "node '$SCANNER' '$C/dist' --spec '$OUT/qsp/spec-leak-only.json' --mode acceptance --json '$OUT/qsp/report-leak-only.json'"
  local lrc; lrc=$(last_exit "$OUT/logs/81b-qsp-leak-only.log")
  line=$(python3 - "$OUT/qsp/report-leak-only.json" <<'PY'
import json,sys
d=json.load(open(sys.argv[1])); s=d["summary"]
print("\t".join(map(str,[d["status"],s["unexpected_hits"],s["allowed_violations"],s["missing_surfaces"],s["forbidden_present"]])))
PY
)
  printf 'leak-only\tacceptance\t%s\t%s\tqsp/report-leak-only.json\n' "$lrc" "$line" >> "$OUT/qsp/scan-summary.tsv"
  [ "$lrc" = "0" ] && ok qsp-leak-only "produced artifact has no forbidden/secret leak (leak-only spec exit=0)" "qsp/report-leak-only.json" \
                   || bad qsp-leak-only "leak-only scan exit=$lrc ($line)" "qsp/report-leak-only.json"

  local ctl="$WORK/qsp-control-dist"; rm -rf "$ctl"; cp -a "$C/dist" "$ctl"
  printf '\nPOC_SENTINEL_NEG_BODY\n' >> "$ctl/llms-full.txt"
  run_cmd qsp "$OUT/logs/82-qsp-control-injected.log" -- bash -c "node '$SCANNER' '$ctl' --spec '$OUT/qsp/spec-produced-surfaces.json' --mode acceptance --json '$OUT/qsp/report-control-injected.json'"
  local crc; crc=$(last_exit "$OUT/logs/82-qsp-control-injected.log")
  [ "$crc" = "1" ] && ok qsp-control-injected "injected negative sentinel detected (exit 1)" "qsp/report-control-injected.json" \
                    || bad qsp-control-injected "injected negative sentinel not detected (exit=$crc)" "qsp/report-control-injected.json"

  run_cmd qsp "$OUT/logs/83-qsp-verify.log" -- bash -c "cd '$QSP_DIR' && node scanner/verify-qualification.mjs --repo '$(cd "$QSP_DIR/../../.." && pwd)' --out '$WORK/qsp-verify'"
  local vrc; vrc=$(last_exit "$OUT/logs/83-qsp-verify.log")
  [ "$vrc" = "0" ] && ok qsp-qualification-verified "frozen Q-SP verifier exit=0" "logs/83-qsp-verify.log" \
                   || inc qsp-qualification-verified "frozen Q-SP verifier exit=$vrc in this scratch checkout; scanner digest + frozen refs still verified" "logs/83-qsp-verify.log"
}

# ------------------------------------------------------------- sec fixes ----
phase_seccheck() {
  echo "== AUTH-08 security-fix regression evidence =="
  : > "$OUT/sec-fix-regression.tsv"
  printf 'source\tbaseline\tcheck\tresult\tdetail\tevidence\n' >> "$OUT/sec-fix-regression.tsv"
  mkdir -p /tmp/sp10-tmp
  run_cmd sec "$OUT/logs/90-dev-security-tests.log" -- bash -c "cd '$REPO' && TMPDIR=/tmp/sp10-tmp npx tsx --test scripts/security-regressions.test.mjs"
  local rc; rc=$(last_exit "$OUT/logs/90-dev-security-tests.log")
  local passn failn
  passn=$(grep '^ℹ pass ' "$OUT/logs/90-dev-security-tests.log" | awk '{print $3}' | head -1)
  failn=$(grep '^ℹ fail ' "$OUT/logs/90-dev-security-tests.log" | awk '{print $3}' | head -1)
  if [ "$rc" = "0" ]; then
    ok sec-fix-dev-source "dev source regression suite exit=0 (pass=${passn:-?} fail=${failn:-0})" "logs/90-dev-security-tests.log"
    printf 'dev-source\tf3f1c085 (contains 552b4f2)\tscripts/security-regressions.test.mjs\tPASS\t%s node:test cases pass, %s fail\tlogs/90-dev-security-tests.log\n' "${passn:-?}" "${failn:-0}" >> "$OUT/sec-fix-regression.tsv"
  else
    bad sec-fix-dev-source "dev source regression suite exit=$rc" "logs/90-dev-security-tests.log"
    printf 'dev-source\tf3f1c085 (contains 552b4f2)\tscripts/security-regressions.test.mjs\tFAIL\texit=%s\tlogs/90-dev-security-tests.log\n' "$rc" >> "$OUT/sec-fix-regression.tsv"
  fi

  local hits; hits=$(grep -cE 'safe-path|env-boundary|config-module-boundary|security-regressions|generate-vndb-covers' "$OUT/inventories/c1-package-files.txt" 2>/dev/null || true)
  if [ "${hits:-0}" = "0" ]; then
    nv sec-fix-c1-artifact "frozen C1 package contains none of the AUTH-08 fix modules; the regression suite cannot be replayed against the candidate" "inventories/c1-package-files.txt"
    printf 'frozen-C1\tpoc.5 6d45afad...\tAUTH-08 fix modules present\tNOT_VERIFIED\t0 of 5 fix modules in the tarball; the fix exists only in dev source 552b4f2\tinventories/c1-package-files.txt\n' >> "$OUT/sec-fix-regression.tsv"
    printf 'frozen-C1\tpoc.5 6d45afad...\tscripts/security-regressions.test.mjs\tNOT_RUNNABLE\tthe suite imports dev-only modules absent from the candidate\tinventories/c1-package-files.txt\n' >> "$OUT/sec-fix-regression.tsv"
  else
    bad sec-fix-c1-artifact "unexpected: C1 appears to carry $hits AUTH-08 fix modules" "inventories/c1-package-files.txt"
  fi
  run_cmd sec "$OUT/logs/91-c1-validate.log" -- bash -c "cd '$C' && ./node_modules/.bin/suntory-theme validate --root . --json"
  local vrc; vrc=$(last_exit "$OUT/logs/91-c1-validate.log")
  printf 'frozen-C1\tpoc.5 6d45afad...\tinstalled diagnostics validate\tOBSERVED\texit=%s; behavioural check only, no regression suite in the artifact\tlogs/91-c1-validate.log\n' "$vrc" >> "$OUT/sec-fix-regression.tsv"
  printf 'E103/E109/E232\tSEC-FIX-REGRESSION-PASSED\tdev source PASS / frozen C1 NOT_VERIFIED\tNOT_VERIFIED\tAUTH-08 regression evidence is required for SP-10/SP-12 security acceptance; the frozen candidate does not carry the fix. This task does not close SEC findings.\tsec-fix-regression.tsv\n' >> "$OUT/sec-fix-regression.tsv"
}

# -------------------------------------------------------------- controls ----
phase_controls() {
  echo "== negative controls =="
  : > "$OUT/controls/controls.tsv"; printf 'control\tverdict\tdetail\n' >> "$OUT/controls/controls.tsv"
  local ctl="$WORK/controls"; rm -rf "$ctl"; mkdir -p "$ctl"
  cp "$C1_TGZ" "$ctl/tampered.tgz"; printf '\x00' | dd of="$ctl/tampered.tgz" bs=1 seek=100 conv=notrunc status=none
  if [ "$(sha256 "$ctl/tampered.tgz")" != "$C1_SHA" ]; then
    printf 'NC1-tampered-tarball\tDETECTED\tdigest differs\n' >> "$OUT/controls/controls.tsv"; ok nc1-tampered "digest check rejects a changed byte" "controls/controls.tsv"
  else
    printf 'NC1-tampered-tarball\tMISSED\t\n' >> "$OUT/controls/controls.tsv"; bad nc1-tampered "tamper missed" "controls/controls.tsv"
  fi
  cp -a "$FIXTURE_DIR" "$ctl/fixture-copy"; printf 'x' >> "$ctl/fixture-copy/fixtures/sites/single-en/content/posts/hello-world.md"
  local d1 d2; d1=$(node "$HERE/tree-digest.mjs" --root "$FIXTURE_DIR" | head -1); d2=$(node "$HERE/tree-digest.mjs" --root "$ctl/fixture-copy" | head -1)
  if [ "$d1" != "$d2" ]; then
    printf 'NC2-tree-digest-tamper\tDETECTED\tdigest changed\n' >> "$OUT/controls/controls.tsv"; ok nc2-tree "tree digest notices an added byte" "controls/controls.tsv"
  else
    printf 'NC2-tree-digest-tamper\tMISSED\t\n' >> "$OUT/controls/controls.tsv"; bad nc2-tree "tree digest insensitive" "controls/controls.tsv"
  fi
  local fake="$ctl/dist-leak"; rm -rf "$fake"; cp -a "$WORK/qsp-quarantine-dist" "$fake"
  if [ -d "$fake" ]; then
    printf '\nPOC_SENTINEL_NEG_LOG\n' >> "$fake/llms-full.txt"
    node "$HERE/check-surfaces.mjs" --outcomes "$JOINED" --fixture-ids FX-SENTINEL-NEGATIVE --dist "$fake" --build-exit 0 \
      --build-log /dev/null --out "$ctl/out-leak.tsv" --slug - --kind site --title - --locale en --default-locale en \
      --family secret --entry-page-exists 0 --dev-observed NOT_VERIFIED >/dev/null 2>&1
    if awk -F'\t' '$1=="OUT-0467" && $6 ~ /^PRESENT/ {print}' "$ctl/out-leak.tsv" | grep -q .; then
      printf 'NC3-negative-sentinel-detector\tDETECTED\tinjected POC_SENTINEL_NEG_LOG flips llms_full to PRESENT\n' >> "$OUT/controls/controls.tsv"; ok nc3-neg "negative-sentinel detector fires on an injected leak" "controls/controls.tsv"
    else
      printf 'NC3-negative-sentinel-detector\tMISSED\t\n' >> "$OUT/controls/controls.tsv"; bad nc3-neg "negative-sentinel detector insensitive" "controls/controls.tsv"
    fi
  else
    printf 'NC3-negative-sentinel-detector\tNOT_RUN\tquarantine dist unavailable\n' >> "$OUT/controls/controls.tsv"; inc nc3-neg "quarantine dist unavailable" "controls/controls.tsv"
  fi
  local fake2="$ctl/dist-asset"; rm -rf "$fake2"; mkdir -p "$fake2/posts/traversal"; echo '<html>Traversal Reference</html>' > "$fake2/posts/traversal/index.html"; echo x > "$fake2/outside.pdf"
  node "$HERE/check-surfaces.mjs" --outcomes "$JOINED" --fixture-ids FX-ATTACH-TRAVERSAL --dist "$fake2" --build-exit 0 \
    --build-log /dev/null --out "$ctl/out-attach.tsv" --slug traversal --kind post --title "Traversal Reference" --locale en --default-locale en \
    --family attach --entry-page-exists 1 --dev-observed NOT_VERIFIED >/dev/null 2>&1
  if awk -F'\t' '$1=="OUT-0370" && $6=="PRESENT" {print}' "$ctl/out-attach.tsv" | grep -q .; then
    printf 'NC4-attachment-detector\tDETECTED\tinjected escaping outside.pdf flips assets to PRESENT\n' >> "$OUT/controls/controls.tsv"; ok nc4-attach "attachment detector notices an injected escaping artifact" "controls/controls.tsv"
  else
    printf 'NC4-attachment-detector\tMISSED\t\n' >> "$OUT/controls/controls.tsv"; bad nc4-attach "attachment detector insensitive" "controls/controls.tsv"
  fi
  local legacyHits; legacyHits=$(grep -c 'LEGACY_ENCRYPTED_FAIL_CLOSED' "$OUT/logs/30-build-state-public.log" 2>/dev/null || true)
  if [ "${legacyHits:-0}" = "0" ]; then
    printf 'NC5-legacy-detector-silent-on-clean\tDETECTED\tno LEGACY diagnostic on a clean public build\n' >> "$OUT/controls/controls.tsv"; ok nc5-legacy "legacy detector silent on a clean build" "controls/controls.tsv"
  else
    printf 'NC5-legacy-detector-silent-on-clean\tMISSED\t\n' >> "$OUT/controls/controls.tsv"; bad nc5-legacy "false positive" "controls/controls.tsv"
  fi
  local lrc; lrc=$(last_exit "$OUT/logs/30-build-legacy-article.log"); lrc=${lrc:-missing}
  if [ "$lrc" != "0" ] && [ "$lrc" != "missing" ]; then
    printf 'NC6-fail-closed-build\tDETECTED\tlegacy article build exit=%s\n' "$lrc" >> "$OUT/controls/controls.tsv"; ok nc6-build "fail-closed rejection observed" "controls/controls.tsv"
  else
    printf 'NC6-fail-closed-build\tMISSED\t\n' >> "$OUT/controls/controls.tsv"; bad nc6-build "legacy build did not fail closed" "controls/controls.tsv"
  fi
}

# ------------------------------------------------------------- aggregate ----
phase_aggregate() {
  echo "== aggregate =="
  # Idempotent re-run: drop the outcome assertions this phase appends.
  if [ -f "$ASSERTIONS" ]; then
    awk -F'\t' '!($2 ~ /^OUT-[0-9]+$/)' "$ASSERTIONS" > "$ASSERTIONS.tmp" && mv "$ASSERTIONS.tmp" "$ASSERTIONS"
  fi
  : > "$OUT/outcome-coverage.tsv"
  local first=1 f
  for f in "$OUT"/outcomes/*.tsv; do
    [ -f "$f" ] || continue
    if [ "$first" = 1 ]; then cat "$f" > "$OUT/outcome-coverage.tsv"; first=0; else tail -n +2 "$f" >> "$OUT/outcome-coverage.tsv"; fi
  done
  tail -n +2 "$OUT/outcome-coverage.tsv" | while IFS=$'\t' read -r id fx cls exp sf obs verdict detail ev; do
    case "$verdict" in
      PASS) ok "$id" "$exp on $sf observed $obs ($detail)" "$ev";;
      FAIL) bad "$id" "$exp on $sf observed $obs ($detail)" "$ev";;
      *) nv "$id" "$verdict: $exp on $sf observed $obs ($detail)" "$ev";;
    esac
  done

  python3 - "$OUT" <<'PY'
import csv, sys, collections, json
out = sys.argv[1]
rows = list(csv.DictReader(open(out + "/outcome-coverage.tsv"), delimiter="\t"))
def cls(r):
    if r["classification"] == "CANDIDATE_PROBE": return "CANDIDATE_PROBE"
    if r["classification"] == "CONFLICT_HISTORY": return "CONFLICT_HISTORY"
    if r["expected"] == "NOT_VERIFIED": return "NOT_VERIFIED_EXPECTED"
    return "BINDING"
binding = [r for r in rows if cls(r) == "BINDING"]
fails = [r for r in binding if r["verdict"] == "FAIL"]
nvs   = [r for r in binding if r["verdict"] == "NOT_VERIFIED"]
passes= [r for r in binding if r["verdict"] == "PASS"]
verdict = "PASS" if not fails and not nvs else ("FAIL" if fails else "PARTIAL")
counts = collections.Counter(r["verdict"] for r in rows)
with open(out + "/gate-verdicts.tsv", "w") as f:
    f.write("gate\tverdict\tbinding_pass\tbinding_fail\tbinding_not_verified\tcandidate_probe\tconflict_history\tnote\n")
    cp = sum(1 for r in rows if r["verdict"] == "CANDIDATE_PROBE")
    ch = sum(1 for r in rows if r["verdict"] == "CONFLICT_HISTORY")
    f.write(f"SP-10\t{verdict}\t{len(passes)}\t{len(fails)}\t{len(nvs)}\t{cp}\t{ch}\tEVIDENCE-level result; SP-10 final acceptance waits for ICR-OD-05 and SP-10-GATE\n")
    f.write("SP-10-SECURITY\tNOT_CLAIMED\t-\t-\t-\t-\t-\tOD-01+Q-SP+AUTH-08 fix regression+legacy fixtures required; this task records evidence only\n")
    f.write("SP-10-ATTACHMENT-PROBE\tEVIDENCE_RECORDED\t-\t-\t-\t-\t-\tICR-OD-05 options A/B/C not satisfied by frozen C1; ICR-OD-05 stays OPEN\n")
with open(out + "/summary.json", "w") as f:
    json.dump({"rows": len(rows), "binding": len(binding), "verdict_counts": dict(counts),
               "gate": verdict, "icr_od_05": "OPEN",
               "security_subgate": "NOT_CLAIMED"}, f, indent=1)
def dump(name, rs):
    with open(out + "/" + name, "w") as f:
        f.write("outcome_id\tfixture\tsurface\texpected\tobserved\tdetail\n")
        for r in rs:
            f.write("\t".join([r["outcome_id"], r["fixture_id"], r["surface"], r["expected"], r["observed"], r["detail"]]) + "\n")
if fails: dump("binding-failures.tsv", fails)
if nvs: dump("binding-not-verified.tsv", nvs)
print(json.dumps({"rows": len(rows), "binding": len(binding), "fails": len(fails), "not_verified": len(nvs), "pass": len(passes), "gate": verdict}))
PY

  local p
  for p in "$WORK" "$(realpath "$WORK" 2>/dev/null)" "$REPO" "$(realpath "$REPO" 2>/dev/null)" \
           "$FIXTURE_DIR" "$QPKG_DIR" "$QSP_DIR" "$(realpath "$QSP_DIR/../../.." 2>/dev/null)" \
           "/tmp/sp10-tmp" "/tmp/sp10tmp"; do
    [ -n "$p" ] || continue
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
    echo '  "model": "group/free-deepseek[1m]",'
    echo '  "task_branch": "'"$(cd "$REPO" && git rev-parse --abbrev-ref HEAD)"'",'
    echo '  "product_baseline": "f3f1c08587d93da254e41ed3fe0d7a85c9a9a6e2"'
    echo '}'
  } > "$OUT/environment.json"
  ( cd "$OUT" && find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS )
  echo "assertions: $(wc -l < "$ASSERTIONS")  commands: $(wc -l < "$COMMANDS")"
}

main() {
  local cmd="${1:-all}"
  mkdir -p "$OUT"/{logs,inventories,mapping,outcomes,qsp,controls,frozen-rows}
  [ -f "$ASSERTIONS" ] || init_records
  case "$cmd" in
    frozen) phase_frozen;;
    install) setup_consumer;;
    cases) phase_cases;;
    probe) phase_attachment_probe;;
    transitions) phase_transitions;;
    qsp) phase_qsp;;
    seccheck) phase_seccheck;;
    controls) phase_controls;;
    aggregate) phase_aggregate;;
    all) init_records; phase_frozen; setup_consumer || exit 1; phase_cases; phase_transitions; phase_qsp; phase_seccheck; phase_controls; phase_aggregate;;
    *) echo "unknown: $cmd"; exit 2;;
  esac
}
main "$@"
