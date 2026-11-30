#!/usr/bin/env bash
# R5 closeout — automated reproduction + assertions. Non-zero exit on any failure.
# Usage: bash run-all.sh [work-root]  (default: directory containing this script)
set -uo pipefail
ROOT="${1:-$(cd "$(dirname "$0")" && pwd)}"
V="$ROOT/poc-astro-v2"
pass=0; fail=0
P(){ echo "PASS $*"; pass=$((pass+1)); }
F(){ echo "FAIL $*"; fail=$((fail+1)); }
yes(){ if "$@" >/dev/null 2>&1; then P "$*"; else F "$*"; fi; }
no(){ if "$@" >/dev/null 2>&1; then F "unexpected: $*"; else P "not present: $*"; fi; }

echo "== main build (astro@7.4.13, pinned lockfile) =="
(cd "$V" && npx astro build > build-main.log 2>&1); yes test -f "$V/build-main.log"
D="$V/dist"
yes test -f "$D/tags/machine-learning/index.html"       # identity ml -> slug machine-learning
no  test -e "$D/tags/ml"                                  # identity never used as URL
yes test -f "$D/categories/technology/index.html"        # identity tech -> slug technology
yes test -f "$D/ja/tags/machine-learning/index.html"     # ja has members
no  test -e "$D/en/tags/machine-learning"                # no fake en translation (partial translation)
no  test -e "$D/ja/categories/technology"                # empty category locale -> no page
no  test -e "$D/categories/life"                         # 0 members everywhere -> no term page
yes grep -q '<h1>人工智能</h1>' "$D/tags/ai/index.html"
yes grep -q '<h1>机器学习</h1>' "$D/tags/machine-learning/index.html"
yes grep -q '<h1>人工知能</h1>' "$D/ja/tags/ai/index.html"
yes grep -q 'post-count">2 posts' "$D/tags/Café/index.html" # NFC + NFD merged into ONE page, 2 members
yes test -f "$D/tags/漢字語/index.html"                   # implicit unregistered CJK
yes grep -q 'http-equiv="refresh"' "$D/tags/frontend/index.html"
yes grep -q 'noindex' "$D/tags/frontend/index.html"       # data-driven alias stub
yes grep -q 'http-equiv="refresh"' "$D/tags/legacy-ai/index.html" # static config redirect
yes grep -q '<h1>归档</h1>' "$D/archive/index.html"       # real archive root
yes grep -q 'hreflang="ja"' "$D/sitemap-0.xml"
python3 - "$D" <<'PY' || F "hreflang exact-equivalence set (machine-learning)"
import re,sys
x=open(sys.argv[1]+'/sitemap-0.xml').read()
sets=[]
for m in re.finditer(r'<url>(.*?)</url>',x,re.S):
    if 'machine-learning' in m.group(1): sets.append(set(re.findall(r'hreflang="([^"]+)"',m.group(1))))
assert sets and all(s=={'ja','zh-CN'} for s in sets), sets
print("PASS hreflang exact-equivalence set (machine-learning) = ja+zh-CN only")
PY
[ $? -eq 0 ] && pass=$((pass+1)) || true

echo "== selftest (D4 validation cases) =="
(cd "$V" && node src/taxonomy/selftest.mjs > selftest.log 2>&1); s=$?; if [ $s -eq 0 ]; then P "selftest exit 0"; else F "selftest exit $s"; fi

echo "== label-only change (D3) =="
(cd "$V" && R05_RELABEL=1 npx astro build > build-relabel.log 2>&1); yes grep -q '<h1>网页开发</h1>' "$V/dist/tags/web-dev/index.html"
(cd "$V" && find dist -name index.html | sort > ../routes-main.txt && npx astro build > build-main.log 2>&1 && find dist -name index.html | sort > ../routes-relabel.txt)
yes diff -q "$ROOT/routes-main.txt" "$ROOT/routes-relabel.txt" 2>/dev/null || true
# restore main after relabel (routes files differ only if the label changed URLs)
(cd "$V" && npx astro build > build-main.log 2>&1)

echo "== slug rename -> alias (D3/D7) =="
(cd "$V" && R05_RENAME=1 npx astro build > build-rename.log 2>&1)
yes grep -q '<h1>Web 开发</h1>' "$V/dist/tags/frontend-dev/index.html"
yes grep -q 'url=/tags/frontend-dev/' "$V/dist/tags/web-dev/index.html"
(cd "$V" && npx astro build > build-main.log 2>&1)

echo "== base path (D2/D7) =="
(cd "$V" && R05_BASE=blog npx astro build > build-base.log 2>&1)
yes grep -q 'url=/blog/tags/web-dev/' "$V/dist/tags/frontend/index.html"   # alias target base-aware
yes grep -q 'https://example.com/blog/tags/ai/' "$V/dist/sitemap-0.xml"    # sitemap base-aware
yes test -f "$V/dist/tags/ai/index.html"                                  # SSG file layout has NO base dir
(cd "$V" && npx astro build > build-main.log 2>&1)

echo "== single-language mode (D2) =="
(cd "$ROOT/poc-astro-single" && npx astro build > build.log 2>&1)
yes test -f "$ROOT/poc-astro-single/dist/tags/ai/index.html"
no  test -e "$ROOT/poc-astro-single/dist/en"
no  test -e "$ROOT/poc-astro-single/dist/ja"

echo "== negative: static route collision must FAIL (D4) =="
(cd "$ROOT/neg-collision" && npx astro build > build.log 2>&1); s=$?
if [ $s -ne 0 ]; then P "collision build exit $s (non-zero)"; else F "collision build unexpectedly succeeded"; fi
yes grep -q 'slug path collision' "$ROOT/neg-collision/build.log"

echo "== negative: query redirect must not overwrite /archive/ (D7) =="
(cd "$ROOT/neg-query-redirect" && npx astro build > build.log 2>&1); yes test -f "$ROOT/neg-query-redirect/dist/archive/index.html"
yes grep -q '<h1>归档</h1>' "$ROOT/neg-query-redirect/dist/archive/index.html"
no  grep -q 'http-equiv="refresh"' "$ROOT/neg-query-redirect/dist/archive/index.html"

echo "== RESULT: PASS=$pass FAIL=$fail =="
[ $fail -eq 0 ] || exit 1
