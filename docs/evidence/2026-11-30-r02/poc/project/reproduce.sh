#!/usr/bin/env bash
# R2 PoC full reproduction script — closes D2/D3 of the closeout correction round.
# Runs every config variant in a clean directory per variant, records exit codes,
# route manifests, exact bytes, and SHA-256 hashes into ./results/.
# Prereq: node >= 22.23.4, npm >= 9.6.5. No network needed after the first
# `npm ci` (this script does it once, then copies the store-independent install).
set -uo pipefail

SRC="$(cd "$(dirname "$0")" && pwd)"
WORK="${R02_POC_WORK:-/tmp/r02-poc-repro}"
RESULTS="$WORK/results"
mkdir -p "$RESULTS"
rm -rf "$RESULTS"/*

# ---- one clean install -------------------------------------------------------
echo "== install =="
rm -rf "$WORK/install"
cp -r "$SRC" "$WORK/install"
rm -rf "$WORK/install/results" "$WORK/install/node_modules" "$WORK/install/dist"
(cd "$WORK/install" && npm ci --no-audit --no-fund --registry=https://registry.npmjs.org/) > "$RESULTS/npm-ci.log" 2>&1
echo "npm ci exit=$?"
sha256sum "$SRC/package-lock.json" | tee "$RESULTS/lockfile.sha256"

# variant list: name, expected_exit, note, config (default configs/<name>.mjs)
VARIANTS="
c1 0 automatic-prefix-false
c2 0 prefix-true-output-unchanged
c3 0 bogus-routing-fallback-key-silently-ignored
c4 0 locale-fallback-redirect-stubs
c4r 0 locale-fallback-rewrite-mixed-lang
c5 0 base-path-compose
c6 1 i18n-import-without-config-fails
c6-clean 0 true-monolingual-no-astro-i18n-import c6
c7-dup2 0 duplicate-locale-accepted-silently
c7-upper2 1 uppercase-locale-late-failure
c7-baddefault 1 default-locale-not-in-locales
c8 0 inject-route-compose
d2-single 0 true-monolingual-site-en-only-content c6
"

run_variant() {
  local name="$1" expected="$2" note="$3" cfgname="${4:-$1}"
  local dir="$WORK/run-$name"
  echo "== variant $name ($note) =="
  rm -rf "$dir"
  cp -r "$WORK/install" "$dir"
  rm -rf "$dir/dist"

  # variant-specific source adjustments
  case "$name" in
    c6-clean)
      python3 - "$dir" <<'PY'
import re, sys
p = sys.argv[1] + "/src/pages/index.astro"
s = open(p).read()
s = s.replace('import { getRelativeLocaleUrl, getAbsoluteLocaleUrl } from "astro:i18n";\n', '')
s = re.sub(r'\{getRelativeLocaleUrl\(l, "/demo/"\)\}\|\{getAbsoluteLocaleUrl\(l, "/demo/"\)\}', 'el', s)
open(p, 'w').write(s)
PY
      ;;
    d2-single)
      # genuinely monolingual site: en content only, no fr/ja pages, no astro:i18n usage
      rm -rf "$dir/src/pages/fr" "$dir/src/pages/ja"
      python3 - "$dir" <<'PY'
import re, sys
d = sys.argv[1]
p = d + "/src/pages/index.astro"
s = open(p).read()
s = s.replace('import { getRelativeLocaleUrl, getAbsoluteLocaleUrl } from "astro:i18n";\n', '')
s = re.sub(r'\{getRelativeLocaleUrl\(l, "/demo/"\)\}\|\{getAbsoluteLocaleUrl\(l, "/demo/"\)\}', 'el', s)
open(p, 'w').write(s)
p = d + "/src/pages/[lang]/posts/[slug].astro"
s = open(p).read()
s = s.replace('{ params: { lang: "fr", slug: "hello" }, props: { real: true } },\n', '')
open(p, 'w').write(s)
PY
      ;;
  esac

  local log="$RESULTS/$name.log"
  (cd "$dir" && npx astro build --config "configs/$cfgname.mjs") > "$log" 2>&1
  local code=$?
  echo "$name" exit=$code > "$RESULTS/$name.status"
  echo "  exit=$code expected=$expected"

  # manifest: routes, bytes, hashes
  {
    echo "variant: $name"
    echo "exit: $code"
    echo "expected_exit: $expected"
    echo "note: $note"
    echo "astro_version: $(cat "$dir/node_modules/astro/package.json" | python3 -c 'import json,sys;print(json.load(sys.stdin)["version"])')"
    if [ -d "$dir/dist" ]; then
      echo "--- dist manifest (bytes sha256 path) ---"
      python3 - "$dir/dist" <<'PY'
import hashlib, os, sys
root = sys.argv[1]
paths = []
for dirpath, _, files in os.walk(root):
    for f in files:
        paths.append(os.path.join(dirpath, f))
for p in sorted(paths):
    b = open(p, 'rb').read()
    print(len(b), hashlib.sha256(b).hexdigest(), os.path.relpath(p, root))
html = [p for p in paths if p.endswith('.html')]
js = [p for p in paths if p.endswith('.js')]
print("html_count:", len(html))
print("html_bytes_total:", sum(os.path.getsize(p) for p in html))
print("js_count:", len(js))
print("js_bytes_total:", sum(os.path.getsize(p) for p in js))
print("dist_total_bytes:", sum(os.path.getsize(p) for p in paths))
print("dist_file_count:", len(paths))
PY
    else
      echo "dist: ABSENT"
    fi
  } > "$RESULTS/$name.manifest"

  # validation checks for expected-failure variants
  case "$name" in
    c6)  grep -q "i18nNotEnabled" "$log" && echo "check: i18nNotEnabled present" >> "$RESULTS/$name.manifest" ;;
    c7-upper2) grep -q "MissingLocale" "$log" && echo "check: MissingLocale present" >> "$RESULTS/$name.manifest" ;;
    c7-baddefault) grep -q "not present in the i18n.locales" "$log" && echo "check: config-load error present" >> "$RESULTS/$name.manifest" ;;
  esac
}

echo "$VARIANTS" | while read -r name expected note cfg; do
  [ -z "$name" ] && continue
  run_variant "$name" "$expected" "$note" "${cfg:-$name}"
done

echo "== summary =="
cat "$RESULTS"/*.status
echo "results dir: $RESULTS"
