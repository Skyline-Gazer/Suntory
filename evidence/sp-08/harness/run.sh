#!/usr/bin/env bash
# SP-08 upgrade / rollback / user-file-protection harness (G-P11-42).
#
# Consumes the frozen Q-FIXTURE SITE-UPGRADE tree and the frozen Q-PKG C1
# (suntory-theme-0.0.0-poc.5.tgz) and C2 (suntory-theme-0.0.0-poc.6.tgz)
# read-only, installs each as an actual packed dependency, runs C1 -> C2 -> C1,
# and records assertions, raw logs, hash inventories and negative controls.
#
#   FIXTURE_DIR=<extracted q-fixture evidence dir>
#   QPKG_DIR=<extracted q-pkg evidence dir>
#   QSP_DIR=<extracted q-sp evidence dir>
#   P4B_DIR=<extracted scope-closeout-p4-b evidence dir>
#   P4E_DIR=<extracted scope-closeout-p4-e evidence dir>
#   WORK=<scratch dir>   OUT=<evidence/sp-08 dir>
#
# Subcommands: frozen | tarball | upgrade | removed-key | controls | aggregate | all
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
REPO="$(cd "$HERE/../../.." && pwd)"
OUT="${OUT:-$REPO/evidence/sp-08}"
WORK="${WORK:-$(cd "$REPO/.." && pwd)/_work/sp08}"
FIXTURE_DIR="${FIXTURE_DIR:?FIXTURE_DIR required}"
QPKG_DIR="${QPKG_DIR:?QPKG_DIR required}"
QSP_DIR="${QSP_DIR:-}"
P4B_DIR="${P4B_DIR:-}"
P4E_DIR="${P4E_DIR:-}"
export TMPDIR="$WORK/tmp"
mkdir -p "$TMPDIR"
C1_TGZ="$QPKG_DIR/artifacts/suntory-theme-0.0.0-poc.5.tgz"
C2_TGZ="$QPKG_DIR/artifacts/suntory-theme-0.0.0-poc.6.tgz"
C1_SHA="6d45afad72dee58f449fad84fabc8132da195056165160652cc9ff42eae5c4d2"
C2_SHA="8ad22bc68619eb711fdd3243d5391d3ada1857dcf7b29423b998ba6b3470ad38"
C1_BYTES=17827
C2_BYTES=17970
UPGRADE_SITE="$FIXTURE_DIR/fixtures/sites/upgrade"
REMOVED_KEYS="removed.music.enable,removed.gallery.enable"
. "$HERE/lib.sh"

mkdir -p "$OUT"/{logs,inventories,tarball,mapping,outcomes,upgrade,frozen-rows}

# ---------------------------------------------------------------- helpers
install_pkg() { # DIR MANAGER PHASE ASSERT_ID
  local dir="$1" manager="$2" phase="$3" id="$4"
  local log="$OUT/logs/20-install-$phase.log"
  echo "== install $phase =="
  if [ "$manager" = "npm" ]; then
    run_cmd install "$log" -- bash -c "set -o pipefail; cd '$dir' && npm install --no-audit --no-fund 2>&1 | tail -n 40"
  else
    run_cmd install "$log" -- bash -c "set -o pipefail; cd '$dir' && pnpm install --reporter=append-only 2>&1 | tail -n 60"
  fi
  local rc; rc=$(last_exit "$log")
  [ "$rc" = "0" ] && ok "$id" "packed install exit=0" "logs/20-install-$phase.log" \
                   || bad "$id" "packed install exit=$rc" "logs/20-install-$phase.log"
}

build_consumer() { # DIR PHASE ASSERT_ID
  local dir="$1" phase="$2" id="$3"
  local log="$OUT/logs/30-build-$phase.log"
  echo "== build $phase =="
  run_cmd build "$log" -- bash -c "set -o pipefail; cd '$dir' && ./node_modules/.bin/astro build 2>&1 | tail -n 80"
  local rc; rc=$(last_exit "$log")
  [ "$rc" = "0" ] && ok "$id" "astro build exit=0" "logs/30-build-$phase.log" \
                   || bad "$id" "astro build exit=$rc" "logs/30-build-$phase.log"
}

installed_version() { # DIR
  node -p "require('$(printf '%s' "$1" | sed "s/'/\\\\'/g")/node_modules/suntory-theme/package.json').version" 2>/dev/null
}

check_version() { # DIR EXPECTED ASSERT_ID EVIDENCE_LOG
  local dir="$1" expected="$2" id="$3" ev="$4" got
  got=$(installed_version "$dir")
  [ "$got" = "$expected" ] && ok "$id" "installed version=$got" "$ev" \
                           || bad "$id" "installed version=${got:-absent} expected=$expected" "$ev"
}

set_dep() { # DIR TARBALL_BASENAME
  node -e '
    const fs=require("fs"); const p=JSON.parse(fs.readFileSync(process.argv[1]+"/package.json","utf8"));
    p.dependencies["suntory-theme"]="file:./_vendor/"+process.argv[2];
    fs.writeFileSync(process.argv[1]+"/package.json", JSON.stringify(p,null,2)+"\n");
  ' "$1" "$2"
}

lockfile_name() { [ "$1" = "npm" ] && echo package-lock.json || echo pnpm-lock.yaml; }

snapshot() { # DIR PREFIX TAG
  local dir="$1" prefix="$2" tag="$3" lock; lock=$(lockfile_name "$4")
  inventory "$dir" "$prefix-full.tsv"
  user_inventory "$dir" "$prefix-user.tsv"
  node -e '
    const fs=require("fs"),crypto=require("crypto"),path=require("path");
    const [dir,lock,tag]=process.argv.slice(1);
    const pj=JSON.parse(fs.readFileSync(path.join(dir,"package.json"),"utf8"));
    const out={tag, dependency:pj.dependencies["suntory-theme"], lockfile:lock,
      lockfile_sha256: fs.existsSync(path.join(dir,lock)) ? crypto.createHash("sha256").update(fs.readFileSync(path.join(dir,lock))).digest("hex") : null,
      installed_version: (()=>{try{return JSON.parse(fs.readFileSync(path.join(dir,"node_modules/suntory-theme/package.json"),"utf8")).version}catch{return null}})()};
    console.log(JSON.stringify(out,null,2));
  ' "$dir" "$lock" "$tag" > "$prefix-manifest.json"
}

changed_paths() { # OLD_INV NEW_INV OUT_FILE
  awk 'NR==FNR{a[$2]=$1;next}{b[$2]=$1}
       END{for(p in a) if(!(p in b)||a[p]!=b[p]) print p;
           for(p in b) if(!(p in a)) print p}' "$1" "$2" | sort > "$3"
}

# ---------------------------------------------------------------- frozen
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

  local c1sha c1b c2sha c2b
  c1sha=$(sha256 "$C1_TGZ"); c1b=$(stat -c %s "$C1_TGZ")
  c2sha=$(sha256 "$C2_TGZ"); c2b=$(stat -c %s "$C2_TGZ")
  { echo "C1 $c1sha $c1b"; echo "C2 $c2sha $c2b"; } > "$OUT/tarball/facts.txt"
  [ "$c1sha" = "$C1_SHA" ] && [ "$c1b" = "$C1_BYTES" ] \
    && ok frozen-c1-digest "sha256=$c1sha bytes=$c1b" "tarball/facts.txt" \
    || bad frozen-c1-digest "sha256=$c1sha bytes=$c1b expected $C1_SHA / $C1_BYTES" "tarball/facts.txt"
  [ "$c2sha" = "$C2_SHA" ] && [ "$c2b" = "$C2_BYTES" ] \
    && ok frozen-c2-digest "sha256=$c2sha bytes=$c2b" "tarball/facts.txt" \
    || bad frozen-c2-digest "sha256=$c2sha bytes=$c2b expected $C2_SHA / $C2_BYTES" "tarball/facts.txt"

  run_cmd frozen "$OUT/logs/03-c1-c2-sha256.log" -- bash -c "sha256sum '$C1_TGZ' '$C2_TGZ'"
  { sha256sum "$C1_TGZ" "$C2_TGZ"; echo "expected C1 $C1_SHA $C1_BYTES"; echo "expected C2 $C2_SHA $C2_BYTES"; } \
    > "$OUT/logs/04-digest-readback.txt"

  if [ -n "$QSP_DIR" ] && [ -f "$QSP_DIR/scanner/scan-leaks-qsp.mjs" ]; then
    local ssha; ssha=$(sha256 "$QSP_DIR/scanner/scan-leaks-qsp.mjs")
    [ "$ssha" = "8a0c9a07062c36a1b74b1a2a394f3bd64f109a8dcede39de113b58d880592984" ] \
      && ok frozen-qsp-scanner-digest "scanner sha256=$ssha (SP-08 has no scanner obligation; recorded only)" "logs/05-qsp-scanner.txt" \
      || bad frozen-qsp-scanner-digest "scanner sha256=$ssha" "logs/05-qsp-scanner.txt"
    { sha256sum "$QSP_DIR/scanner/scan-leaks-qsp.mjs"; echo "SP-08 has no scanner obligation (register security_gate_refs=RH-25, security_acceptance_binding=NONE); recorded only"; } > "$OUT/logs/05-qsp-scanner.txt"
  else
    nv frozen-qsp-scanner-digest "Q-SP scanner not supplied; SP-08 has no scanner obligation" "-"
  fi

  phase_frozen_rows
}

phase_frozen_rows() {
  echo "== frozen rows =="
  local reg="$P4B_DIR/shared-poc-register.tsv" gate="$P4B_DIR/integrated-security-gate.tsv"
  if [ -f "$reg" ]; then
    { head -1 "$reg"; grep -P '^SP-08\t' "$reg"; } > "$OUT/frozen-rows/register-SP-08.tsv"
    [ "$(wc -l < "$OUT/frozen-rows/register-SP-08.tsv")" = "2" ] && ok frozen-row-register "register SP-08 row copied" "frozen-rows/register-SP-08.tsv" \
      || bad frozen-row-register "register SP-08 row missing" "frozen-rows/register-SP-08.tsv"
  else bad frozen-row-register "P4B_DIR/shared-poc-register.tsv absent" "-"; fi
  if [ -f "$gate" ]; then
    { head -1 "$gate"; grep -P '^G-P11-42\t' "$gate"; } > "$OUT/frozen-rows/integrated-security-gate-G-P11-42.tsv"
    [ "$(wc -l < "$OUT/frozen-rows/integrated-security-gate-G-P11-42.tsv")" = "2" ] && ok frozen-row-gp1142 "G-P11-42 row copied" "frozen-rows/integrated-security-gate-G-P11-42.tsv" \
      || bad frozen-row-gp1142 "G-P11-42 row missing" "frozen-rows/integrated-security-gate-G-P11-42.tsv"
  else bad frozen-row-gp1142 "integrated-security-gate.tsv absent" "-"; fi
  local gc="$FIXTURE_DIR/gate-coverage.tsv" goc="$FIXTURE_DIR/gate-outcome-coverage.tsv" eo="$FIXTURE_DIR/expected-outcomes.tsv"
  { head -1 "$gc"; grep -P '^SP-08\t' "$gc"; } > "$OUT/frozen-rows/gate-coverage-SP-08.tsv"
  { head -1 "$goc"; grep -P '^SP-08\t' "$goc"; } > "$OUT/frozen-rows/gate-outcome-coverage-SP-08.tsv"
  { head -1 "$eo"; grep -P '^OUT-048[6-9]\t' "$eo"; } > "$OUT/frozen-rows/expected-outcomes-SP-08.tsv"
  [ "$(($(wc -l < "$OUT/frozen-rows/gate-coverage-SP-08.tsv")-1))" = "1" ] && ok frozen-row-gate-coverage "SP-08 gate-coverage row copied" "frozen-rows/gate-coverage-SP-08.tsv" || bad frozen-row-gate-coverage "gate-coverage SP-08 row count != 1" "frozen-rows/gate-coverage-SP-08.tsv"
  [ "$(($(wc -l < "$OUT/frozen-rows/gate-outcome-coverage-SP-08.tsv")-1))" = "4" ] && ok frozen-row-gate-outcome-coverage "4 SP-08 binding outcome rows copied" "frozen-rows/gate-outcome-coverage-SP-08.tsv" || bad frozen-row-gate-outcome-coverage "gate-outcome-coverage SP-08 row count != 4" "frozen-rows/gate-outcome-coverage-SP-08.tsv"
  [ "$(($(wc -l < "$OUT/frozen-rows/expected-outcomes-SP-08.tsv")-1))" = "4" ] && ok frozen-row-expected-outcomes "OUT-0486..0489 copied" "frozen-rows/expected-outcomes-SP-08.tsv" || bad frozen-row-expected-outcomes "expected-outcomes row count != 4" "frozen-rows/expected-outcomes-SP-08.tsv"
}

# ---------------------------------------------------------------- tarball
phase_tarball() {
  echo "== tarball overlay =="
  local c1="$WORK/extract-c1" c2="$WORK/extract-c2"
  rm -rf "$c1" "$c2"; mkdir -p "$c1" "$c2"
  tar -xzf "$C1_TGZ" -C "$c1"; tar -xzf "$C2_TGZ" -C "$c2"
  run_cmd tarball "$OUT/logs/10-tarball-listing.log" -- bash -c "tar -tzf '$C1_TGZ' | sort > '$OUT/tarball/listing-c1.txt'; tar -tzf '$C2_TGZ' | sort > '$OUT/tarball/listing-c2.txt'"
  ( cd "$c1/package" && find . -type f | sort ) > "$OUT/tarball/files-c1.txt"
  ( cd "$c2/package" && find . -type f | sort ) > "$OUT/tarball/files-c2.txt"
  diff "$OUT/tarball/files-c1.txt" "$OUT/tarball/files-c2.txt" > "$OUT/tarball/file-set-diff.txt" 2>&1
  local fsdiff; fsdiff=$(wc -l < "$OUT/tarball/file-set-diff.txt")
  [ "$fsdiff" = "0" ] && ok tarball-file-set-identical "C1 and C2 packed file sets identical" "tarball/file-set-diff.txt" \
    || bad tarball-file-set-identical "file sets differ ($fsdiff diff lines)" "tarball/file-set-diff.txt"

  ( cd "$c1/package" && find . -type f | sort | xargs sha256sum ) | sed 's|  \./|  |' > "$OUT/tarball/hashes-c1.txt"
  ( cd "$c2/package" && find . -type f | sort | xargs sha256sum ) | sed 's|  \./|  |' > "$OUT/tarball/hashes-c2.txt"
  changed_paths "$OUT/tarball/hashes-c1.txt" "$OUT/tarball/hashes-c2.txt" "$OUT/tarball/overlay-changed-paths.txt"
  local expected="package.json
src/config.d.ts
src/config.js
src/respond.js"
  if [ "$(cat "$OUT/tarball/overlay-changed-paths.txt")" = "$expected" ]; then
    ok tarball-overlay-changed-set "overlay changed set = package.json,src/config.d.ts,src/config.js,src/respond.js" "tarball/overlay-changed-paths.txt"
  else
    bad tarball-overlay-changed-set "overlay changed set=[$(tr '\n' ',' < "$OUT/tarball/overlay-changed-paths.txt")] expected 4 files" "tarball/overlay-changed-paths.txt"
  fi
  { echo "C1 version: $(node -p "require('$c1/package/package.json').version")"; echo "C2 version: $(node -p "require('$c2/package/package.json').version")"; } > "$OUT/tarball/versions.txt"
  grep -q 'C1 version: 0.0.0-poc.5' "$OUT/tarball/versions.txt" && grep -q 'C2 version: 0.0.0-poc.6' "$OUT/tarball/versions.txt" \
    && ok tarball-versions "C1=0.0.0-poc.5 C2=0.0.0-poc.6" "tarball/versions.txt" || bad tarball-versions "unexpected versions" "tarball/versions.txt"

  # lifecycle scripts and consumer content must be absent in both packed trees
  local badlife=0
  for pkg in "$c1/package/package.json" "$c2/package/package.json"; do
    node -e 'const p=require(process.argv[1]);const k=Object.keys(p.scripts||{});process.exit(k.some(s=>/^(pre|post)?(install|prepare|prepublish|prepack)$/.test(s))?1:0)' "$pkg" || badlife=1
  done
  [ "$badlife" = "0" ] && ok tarball-no-lifecycle-scripts "no install/prepare/prepack lifecycle scripts" "tarball/files-c1.txt" || bad tarball-no-lifecycle-scripts "lifecycle script present" "tarball/files-c1.txt"
  if grep -qE '^package/(content|public|src/content|test|tests|fixtures)/' "$OUT/tarball/files-c1.txt"; then
    bad tarball-no-consumer-content "consumer content/test/fixture files packed" "tarball/files-c1.txt"
  else ok tarball-no-consumer-content "no consumer content/test/fixture files packed" "tarball/files-c1.txt"; fi
}

# ---------------------------------------------------------------- upgrade
run_manager() {
  local manager="$1"
  local dir="$WORK/consumers/$manager"
  local tag="upgrade-$manager"
  local lock
  lock=$(lockfile_name "$manager")
  echo "== upgrade/rollback ($manager) =="

  run_cmd scaffold "$OUT/logs/19-scaffold-$tag.log" -- node "$HERE/map-upgrade-fixture.mjs" --stage scaffold \
    --fixture "$UPGRADE_SITE" --consumer "$dir" --c1 "$C1_TGZ" --c2 "$C2_TGZ" --manager "$manager"
  [ "$(last_exit "$OUT/logs/19-scaffold-$tag.log")" = "0" ] || { bad "scaffold-$tag" "scaffold failed" "logs/19-scaffold-$tag.log"; return; }

  install_pkg "$dir" "$manager" "c1-$manager" "upgrade-c1-install-$manager"
  run_cmd map "$OUT/logs/21-map-$tag.log" -- node "$HERE/map-upgrade-fixture.mjs" --stage map \
    --fixture "$UPGRADE_SITE" --consumer "$dir" --report "$OUT/mapping/upgrade-$manager.tsv"
  [ "$(last_exit "$OUT/logs/21-map-$tag.log")" = "0" ] && ok "map-$tag" "fixture dialect mapped to candidate SPEC" "mapping/upgrade-$manager.tsv" \
    || bad "map-$tag" "adapter failed" "logs/21-map-$tag.log"

  check_version "$dir" "0.0.0-poc.5" "upgrade-version-c1-$manager" "logs/20-install-c1-$manager.log"
  build_consumer "$dir" "c1-$manager" "upgrade-c1-build-$manager"
  snapshot "$dir" "$OUT/upgrade/$manager-before" "C1" "$manager"
  find "$dir/dist" -type f 2>/dev/null | sed "s|$dir/dist/||" | sort > "$OUT/inventories/$manager-dist-c1.txt"

  # --- removed key at C1 (config swap, restored afterwards)
  removed_key_probe "$dir" "c1-$manager" "$manager"

  # --- upgrade to C2
  set_dep "$dir" "suntory-theme-0.0.0-poc.6.tgz"
  install_pkg "$dir" "$manager" "c2-$manager" "upgrade-c2-install-$manager"
  check_version "$dir" "0.0.0-poc.6" "upgrade-version-c2-$manager" "logs/20-install-c2-$manager.log"
  build_consumer "$dir" "c2-$manager" "upgrade-c2-build-$manager"
  snapshot "$dir" "$OUT/upgrade/$manager-upgrade" "C2" "$manager"
  find "$dir/dist" -type f 2>/dev/null | sed "s|$dir/dist/||" | sort > "$OUT/inventories/$manager-dist-c2.txt"
  changed_paths "$OUT/upgrade/$manager-before-full.tsv" "$OUT/upgrade/$manager-upgrade-full.tsv" "$OUT/upgrade/$manager-changed-upgrade.txt"

  # --- removed key at C2 + deprecated-key supplemental probe
  removed_key_probe "$dir" "c2-$manager" "$manager"
  deprecated_key_probe "$dir" "c2-$manager" "$manager"

  # --- rollback to C1
  set_dep "$dir" "suntory-theme-0.0.0-poc.5.tgz"
  install_pkg "$dir" "$manager" "rollback-$manager" "upgrade-rollback-install-$manager"
  check_version "$dir" "0.0.0-poc.5" "upgrade-version-rollback-$manager" "logs/20-install-rollback-$manager.log"
  build_consumer "$dir" "rollback-$manager" "upgrade-rollback-build-$manager"
  snapshot "$dir" "$OUT/upgrade/$manager-rollback" "C1" "$manager"
  find "$dir/dist" -type f 2>/dev/null | sed "s|$dir/dist/||" | sort > "$OUT/inventories/$manager-dist-rollback.txt"
  changed_paths "$OUT/upgrade/$manager-before-full.tsv" "$OUT/upgrade/$manager-rollback-full.tsv" "$OUT/upgrade/$manager-changed-rollback.txt"

  # --- restore via the protocol's frozen-install path
  local rlog="$OUT/logs/40-restore-$manager.log"
  if [ "$manager" = "npm" ]; then
    run_cmd restore "$rlog" -- bash -c "set -o pipefail; cd '$dir' && npm ci --no-audit --no-fund 2>&1 | tail -n 30"
  else
    run_cmd restore "$rlog" -- bash -c "set -o pipefail; cd '$dir' && pnpm install --frozen-lockfile --reporter=append-only 2>&1 | tail -n 40"
  fi
  [ "$(last_exit "$rlog")" = "0" ] && ok "restore-$manager" "lockfile restore install exit=0" "logs/40-restore-$manager.log" \
    || bad "restore-$manager" "restore install exit=$(last_exit "$rlog")" "logs/40-restore-$manager.log"
  check_version "$dir" "0.0.0-poc.5" "restore-version-$manager" "logs/40-restore-$manager.log"

  # --- outcomes from recorded artifacts
  local v1 v2 vr
  v1=$(node -p "require('$OUT/upgrade/$manager-before-manifest.json').installed_version")
  v2=$(node -p "require('$OUT/upgrade/$manager-upgrade-manifest.json').installed_version")
  vr=$(node -p "require('$OUT/upgrade/$manager-rollback-manifest.json').installed_version")
  run_cmd outcomes "$OUT/logs/41-outcomes-$manager.log" -- node "$HERE/check-outcomes.mjs" \
    --manager "$manager" \
    --before "$OUT/upgrade/$manager-before-user.tsv" \
    --upgrade "$OUT/upgrade/$manager-upgrade-user.tsv" \
    --rollback "$OUT/upgrade/$manager-rollback-user.tsv" \
    --changed-upgrade "$OUT/upgrade/$manager-changed-upgrade.txt" \
    --changed-rollback "$OUT/upgrade/$manager-changed-rollback.txt" \
    --lockfile "$lock" \
    --build-c1 "$(last_exit "$OUT/logs/30-build-c1-$manager.log")" \
    --build-c2 "$(last_exit "$OUT/logs/30-build-c2-$manager.log")" \
    --build-rollback "$(last_exit "$OUT/logs/30-build-rollback-$manager.log")" \
    --version-c1 "$v1" --version-c2 "$v2" --version-rollback "$vr" \
    --removed-build-c1 "$(last_exit "$OUT/logs/50-removed-key-build-c1-$manager.log")" \
    --removed-build-c2 "$(last_exit "$OUT/logs/50-removed-key-build-c2-$manager.log")" \
    --removed-diag-c1 "$OUT/upgrade/$manager-removed-key-c1-$manager.txt" \
    --removed-diag-c2 "$OUT/upgrade/$manager-removed-key-c2-$manager.txt" \
    --removed-keys "$REMOVED_KEYS" \
    --out "$OUT/outcomes/$manager.tsv"

  # mirror outcome verdicts into assertions
  tail -n +2 "$OUT/outcomes/$manager.tsv" | while IFS=$'\t' read -r id fx sf exp obs verdict detail ev; do
    case "$verdict" in PASS) ok "$id-$manager" "$exp on $sf observed $obs ($detail)" "$ev";;
      FAIL) bad "$id-$manager" "$exp on $sf observed $obs ($detail)" "$ev";;
      *) nv "$id-$manager" "$detail" "$ev";; esac
  done

  # dedicated G-P11-42 assertions
  if diff -q "$OUT/upgrade/$manager-before-user.tsv" "$OUT/upgrade/$manager-upgrade-user.tsv" >/dev/null \
     && diff -q "$OUT/upgrade/$manager-before-user.tsv" "$OUT/upgrade/$manager-rollback-user.tsv" >/dev/null; then
    ok "user-data-stable-$manager" "content/config/public/src identical across C1->C2->C1" "upgrade/$manager-*-user.tsv"
  else bad "user-data-stable-$manager" "user inventory differs across upgrade/rollback" "upgrade/$manager-*-user.tsv"; fi
  local cu; cu=$(tr '\n' ',' < "$OUT/upgrade/$manager-changed-upgrade.txt" | sed 's/,$//')
  [ "$cu" = "package.json,$lock" ] && ok "manifests-only-$manager" "changed set = package.json,$lock" "upgrade/$manager-changed-upgrade.txt" \
    || bad "manifests-only-$manager" "changed set=[$cu] expected package.json,$lock" "upgrade/$manager-changed-upgrade.txt"
  if diff -q <(grep 'suntory.config.yaml$' "$OUT/upgrade/$manager-before-user.tsv") <(grep 'suntory.config.yaml$' "$OUT/upgrade/$manager-rollback-user.tsv") >/dev/null; then
    ok "rollback-user-config-$manager" "rollback did not rewrite suntory.config.yaml" "upgrade/$manager-rollback-user.tsv"
  else bad "rollback-user-config-$manager" "suntory.config.yaml changed across rollback" "upgrade/$manager-rollback-user.tsv"; fi
}

removed_key_probe() { # DIR PHASE MANAGER
  local dir="$1" phase="$2" manager="$3"
  local cfg="$dir/suntory.config.yaml" bak="$dir/suntory.config.yaml.sp08bak" orig="$dir/suntory.config.yaml.sp08orig" tmp="$dir/sp08-removed.config.yaml"
  cp "$cfg" "$bak"
  cp "$cfg" "$orig"
  cp "$cfg" "$tmp"
  cat >> "$tmp" <<'YAML'
removed:
  music:
    enable: true
  gallery:
    enable: true
YAML
  local diag="$OUT/upgrade/$manager-removed-key-$phase.txt"
  local vlog="$OUT/logs/50-removed-key-validate-$phase.log"
  local blog="$OUT/logs/50-removed-key-build-$phase.log"
  run_cmd removed-key-validate "$vlog" -- bash -c "cd '$dir' && ./node_modules/.bin/suntory-theme validate --root . --config sp08-removed.config.yaml --json"
  cp "$tmp" "$cfg"
  run_cmd removed-key-build "$blog" -- bash -c "set -o pipefail; cd '$dir' && ./node_modules/.bin/astro build 2>&1 | tail -n 60"
  cp "$bak" "$cfg"
  { echo "== validate --json =="; cat "$vlog"; echo "== build =="; cat "$blog"; } > "$diag"
  local rc; rc=$(last_exit "$blog")
  [ "$rc" != "0" ] && ok "removed-key-fails-$phase" "build exit=$rc (fails closed)" "logs/50-removed-key-build-$phase.log" \
                   || bad "removed-key-fails-$phase" "build exit=0; removed key did not fail the build" "logs/50-removed-key-build-$phase.log"
  if grep -qF 'removed.music.enable' "$diag" || grep -qF 'removed.gallery.enable' "$diag"; then
    ok "removed-key-names-$phase" "diagnostic names a removed key" "upgrade/$manager-removed-key-$phase.txt"
  else bad "removed-key-names-$phase" "diagnostic does not name any removed key (removed.music.enable/removed.gallery.enable)" "upgrade/$manager-removed-key-$phase.txt"; fi
  # the restored user config must be byte-identical to the pre-probe config
  if cmp -s "$cfg" "$orig"; then ok "removed-key-config-restored-$phase" "user config restored byte-identically" "upgrade/$manager-removed-key-$phase.txt"; else bad "removed-key-config-restored-$phase" "user config not restored" "-"; fi
  rm -f "$bak" "$orig" "$tmp"
}

deprecated_key_probe() { # DIR PHASE MANAGER
  local dir="$1" phase="$2" manager="$3"
  local cfg="$dir/suntory.config.yaml" bak="$dir/suntory.config.yaml.sp08bak" tmp="$dir/sp08-deprecated.config.yaml"
  cp "$cfg" "$bak"; cp "$cfg" "$tmp"
  printf 'feeds:\n  limit: 5\n' >> "$tmp"
  cp "$tmp" "$cfg"
  local blog="$OUT/logs/51-deprecated-key-build-$phase.log"
  run_cmd deprecated-key-build "$blog" -- bash -c "set -o pipefail; cd '$dir' && ./node_modules/.bin/astro build 2>&1 | tail -n 60"
  cp "$bak" "$cfg"; rm -f "$bak" "$tmp"
  local rc; rc=$(last_exit "$blog")
  if [ "$rc" = "0" ] && grep -qF 'CONFIG_DEPRECATED_KEY' "$blog" && grep -qF 'feeds.limit' "$blog"; then
    ok "supplemental-deprecated-key-named-$phase" "C2 emits CONFIG_DEPRECATED_KEY naming feeds.limit (supplemental, not a binding outcome)" "logs/51-deprecated-key-build-$phase.log"
  else
    nv "supplemental-deprecated-key-named-$phase" "deprecated-key probe exit=$rc naming=$(grep -c CONFIG_DEPRECATED_KEY "$blog")" "logs/51-deprecated-key-build-$phase.log"
  fi
}

phase_upgrade() {
  run_manager npm
  run_manager pnpm
  # cross-manager agreement on binding outcomes
  if [ -f "$OUT/outcomes/npm.tsv" ] && [ -f "$OUT/outcomes/pnpm.tsv" ]; then
    if diff -q <(cut -f1,6 "$OUT/outcomes/npm.tsv") <(cut -f1,6 "$OUT/outcomes/pnpm.tsv") >/dev/null; then
      ok outcome-manager-parity "npm and pnpm binding-outcome verdicts agree" "outcomes/npm.tsv,outcomes/pnpm.tsv"
    else bad outcome-manager-parity "npm and pnpm binding-outcome verdicts differ" "outcomes/npm.tsv,outcomes/pnpm.tsv"; fi
  else bad outcome-manager-parity "outcome files missing" "-"; fi
}

# ---------------------------------------------------------------- controls
phase_controls() {
  echo "== negative controls =="
  local ctl="$WORK/controls"; rm -rf "$ctl"; mkdir -p "$ctl"
  : > "$OUT/controls.tsv"; printf 'control\tverdict\tdetail\n' >> "$OUT/controls.tsv"

  # NC1 tampered C2 byte must fail the frozen digest
  cp "$C2_TGZ" "$ctl/tampered-c2.tgz"
  printf '\x00' | dd of="$ctl/tampered-c2.tgz" bs=1 seek=100 conv=notrunc status=none
  if [ "$(sha256 "$ctl/tampered-c2.tgz")" != "$C2_SHA" ]; then
    printf 'NC1-tampered-c2\tDETECTED\ttampered copy digest differs\n' >> "$OUT/controls.tsv"; ok nc1-tampered-c2 "digest check rejects a changed C2 byte" "controls.tsv"
  else printf 'NC1-tampered-c2\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc1-tampered-c2 "tamper not detected" "controls.tsv"; fi

  # NC2 user-hash comparison must notice a one-byte user file change
  mkdir -p "$ctl/a/content" "$ctl/b/content"
  printf 'same\n' > "$ctl/a/content/user-post.md"; printf 'same\n' > "$ctl/b/content/user-post.md"
  user_inventory "$ctl/a" "$ctl/ua.tsv"; user_inventory "$ctl/b" "$ctl/ub.tsv"
  if diff -q "$ctl/ua.tsv" "$ctl/ub.tsv" >/dev/null; then same_detected=0; else same_detected=1; fi
  printf 'diff\n' > "$ctl/b/content/user-post.md"; user_inventory "$ctl/b" "$ctl/ub2.tsv"
  if diff -q "$ctl/ua.tsv" "$ctl/ub2.tsv" >/dev/null; then diff_detected=0; else diff_detected=1; fi
  if [ "$same_detected" = "0" ] && [ "$diff_detected" = "1" ]; then
    printf 'NC2-user-hash-sensitivity\tDETECTED\tidentical trees compare equal; one changed file compares unequal\n' >> "$OUT/controls.tsv"; ok nc2-user-hash-sensitivity "user inventory is sensitive to a one-byte change" "controls.tsv"
  else printf 'NC2-user-hash-sensitivity\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc2-user-hash-sensitivity "user inventory sensitivity failed (same=$same_detected diff=$diff_detected)" "controls.tsv"; fi

  # NC3 removed-key naming detector must accept a diagnostic that names the key
  printf '[CONFIG_UNKNOWN_KEY] path=removed.music.enable fix=remove\n' > "$ctl/synthetic-diag.txt"
  if grep -qF 'removed.music.enable' "$ctl/synthetic-diag.txt"; then
    printf 'NC3-naming-detector\tDETECTED\tsynthetic diagnostic naming removed.music.enable is recognised\n' >> "$OUT/controls.tsv"; ok nc3-naming-detector "naming detector recognises a diagnostic that names the key" "controls.tsv"
  else printf 'NC3-naming-detector\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc3-naming-detector "naming detector failed" "controls.tsv"; fi

  # NC4 changed-path detector must report an injected user-file change
  cp "$ctl/ua.tsv" "$ctl/inv-a.tsv"; cp "$ctl/ub2.tsv" "$ctl/inv-b.tsv"
  changed_paths "$ctl/inv-a.tsv" "$ctl/inv-b.tsv" "$ctl/changed.txt"
  if grep -q '^content/user-post.md$' "$ctl/changed.txt"; then
    printf 'NC4-changed-path-sensitivity\tDETECTED\tinjected content change reported\n' >> "$OUT/controls.tsv"; ok nc4-changed-path-sensitivity "changed-path detector reports an injected user-file change" "controls.tsv"
  else printf 'NC4-changed-path-sensitivity\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc4-changed-path-sensitivity "changed-path detector missed an injected change" "controls.tsv"; fi

  # NC5 overlay-set predicate must reject an injected fifth changed file
  { cat "$OUT/tarball/overlay-changed-paths.txt"; echo "src/injected.js"; } | sort > "$ctl/overlay-plus.txt"
  if [ "$(cat "$ctl/overlay-plus.txt")" = "$(cat "$OUT/tarball/overlay-changed-paths.txt")" ]; then
    printf 'NC5-overlay-set-sensitivity\tMISSED\t\n' >> "$OUT/controls.tsv"; bad nc5-overlay-set-sensitivity "overlay predicate did not reject an injected path" "controls.tsv"
  else
    printf 'NC5-overlay-set-sensitivity\tDETECTED\tinjected fifth changed path rejected\n' >> "$OUT/controls.tsv"; ok nc5-overlay-set-sensitivity "overlay changed-set predicate rejects an injected fifth path" "controls.tsv"
  fi
}

# ---------------------------------------------------------------- aggregate
phase_aggregate() {
  echo "== aggregate =="
  # force path: the candidate exposes no init/upgrade/force command
  local usage="$OUT/logs/60-cli-usage.txt"
  if [ -x "$WORK/consumers/npm/node_modules/.bin/suntory-theme" ]; then
    run_cmd cli-usage "$usage" -- bash -c "cd '$WORK/consumers/npm' && ./node_modules/.bin/suntory-theme --help"
    if grep -qiE 'force|init|upgrade' "$usage"; then
      ok force-backup "CLI advertises a force/upgrade path (manual backup review required)" "logs/60-cli-usage.txt"
    else
      nv force-backup "candidate CLI exposes only validate/check; no force/init/upgrade path, so 'force path backs up' cannot be exercised" "logs/60-cli-usage.txt"
    fi
  else nv force-backup "installed CLI absent; force path not exercisable" "-"; fi

  # fixture consumption
  {
    printf 'input_id\tfamily\tfixture_path\tscenario\tconsumers\tmapped_markdown\tfixture_bytes_changed\tbuild_result\tnote\tevidence\n'
    printf 'SITE-UPGRADE\tsite\tsites/upgrade\tupgrade site container\tupgrade-npm,upgrade-pnpm\t1\tno\t%s\tcomplete synthetic upgrade site mapped to candidate SPEC; fixture package.json/pnpm-lock dropped (pin forbidden poc.1)\tlogs/30-build-c1-npm.log\n' "$( [ "$(last_exit "$OUT/logs/30-build-c1-npm.log")" = 0 ] && echo PASS || echo FAIL)"
    printf 'FX-UPGRADE-USER-DATA\tupgrade\tsites/upgrade\tuser content/config/public/src hash invariance\tupgrade-npm,upgrade-pnpm\t1\tno\t%s\tOUT-0486/OUT-0487 from recorded inventories\toutcome-coverage.tsv\n' "$(awk -F'\t' '$1=="OUT-0486"{print $6}' "$OUT/outcomes/npm.tsv" 2>/dev/null || echo INCOMPLETE)"
    printf 'FX-UPGRADE-ROLLBACK\tupgrade\tsites/upgrade\trollback rebuild and manifest-only change\tupgrade-npm,upgrade-pnpm\t1\tno\t%s\tOUT-0489 from rollback build + inventories\toutcome-coverage.tsv\n' "$(awk -F'\t' '$1=="OUT-0489"{print $6}' "$OUT/outcomes/npm.tsv" 2>/dev/null || echo INCOMPLETE)"
    printf 'FX-UPGRADE-REMOVED-KEY\tupgrade\tsites/upgrade/suntory.yaml\tremoved config key migration diagnostic\tremoved-key-c1-npm,removed-key-c2-npm,removed-key-c1-pnpm,removed-key-c2-pnpm\t1\tno\t%s\tOUT-0488; removed_keys fed verbatim because candidate SPEC has no removed-feature namespace\toutcome-coverage.tsv\n' "$(awk -F'\t' '$1=="OUT-0488"{print $6}' "$OUT/outcomes/npm.tsv" 2>/dev/null || echo INCOMPLETE)"
  } > "$OUT/fixture-consumption.tsv"

  # combine per-manager outcome files (primary npm first)
  if [ -f "$OUT/outcomes/npm.tsv" ]; then
    cat "$OUT/outcomes/npm.tsv" > "$OUT/outcome-coverage.tsv"
    [ -f "$OUT/outcomes/pnpm.tsv" ] && tail -n +2 "$OUT/outcomes/pnpm.tsv" >> "$OUT/outcome-coverage.tsv"
  else
    printf 'outcome_id\tfixture_id\tsurface\texpected\tobserved\tverdict\tdetail\tevidence\n' > "$OUT/outcome-coverage.tsv"
  fi

  # environment
  node -e '
    const os=require("os"),{execSync}=require("child_process");
    const sh=(c)=>{try{return execSync(c,{encoding:"utf8"}).trim()}catch{return "unknown"}};
    console.log(JSON.stringify({node:process.version,npm:sh("npm --version"),pnpm:sh("pnpm --version"),
      os:os.platform(),arch:os.arch(),release:os.release(),cpus:os.cpus().length,
      build_instant:"2026-12-01T00:00:00Z",timezone:"UTC"},null,2));
  ' > "$OUT/environment.json"

  # sanitize absolute runtime paths out of committed evidence
  for p in "$WORK" "$REPO" "$FIXTURE_DIR" "$QPKG_DIR" "$QSP_DIR" "$P4B_DIR" "$P4E_DIR"; do
    [ -n "$p" ] || continue
    grep -rlF "$p" "$OUT" --include='*.log' --include='*.txt' --include='*.tsv' --include='*.json' --include='*.md' 2>/dev/null | while read -r f; do
      sed -i "s|$p|<RUNTIME>|g" "$f"
    done
  done

  node "$HERE/report.mjs" --evidence "$OUT"
  ( cd "$OUT" && find . -type f ! -name SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS )
  echo "assertions: $(wc -l < "$ASSERTIONS")  commands: $(wc -l < "$COMMANDS")"
}

main() {
  local cmd="${1:-all}"
  mkdir -p "$OUT"/{logs,inventories,tarball,mapping,outcomes,upgrade,frozen-rows}
  if [ "$cmd" != "all" ] && [ ! -f "$ASSERTIONS" ]; then init_records; fi
  if [ "$cmd" != "all" ] && [ ! -s "$COMMANDS" ]; then printf 'phase\tcommand\texit_code\tlog\n' > "$COMMANDS"; fi
  case "$cmd" in
    frozen) phase_frozen;;
    tarball) phase_tarball;;
    upgrade) phase_upgrade;;
    controls) phase_controls;;
    aggregate) phase_aggregate;;
    all)
      init_records
      phase_frozen
      phase_tarball
      phase_upgrade
      phase_controls
      phase_aggregate
      ;;
    *) echo "unknown: $cmd"; exit 2;;
  esac
}
main "$@"
