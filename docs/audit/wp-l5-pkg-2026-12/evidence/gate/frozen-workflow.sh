git cat-file -e "${L5_BASELINE}^{commit}"

run_package_tests() {
  local package="$1" test_file="$2"
  shift 2
  if [[ ! -f "$test_file" ]]; then
    if git diff --quiet "$L5_BASELINE" HEAD -- "$@"; then
      echo "$package: NOT APPLICABLE; package implementation is absent"
      return 0
    fi
    echo "::error::$package changed the product tree but $test_file is missing"
    return 1
  fi
  echo "+ node --import tsx --test $test_file"
  node --import tsx --test "$test_file"
}

run_package_tests WP-02 scripts/plantuml-boundary.test.mjs \
  src/config/plantumlConfig.ts src/plugins/remark-plantuml.js src/plugins/rehype-plantuml.mjs
run_package_tests WP-03 scripts/config-defaults.test.mjs \
  src/config/announcementConfig.ts src/config/backgroundWallpaper.ts src/config/booknavConfig.ts \
  src/config/sponsorConfig.ts src/config/commentConfig.ts src/config/analyticsConfig.ts \
  src/config/friendsConfig.ts src/config/coverImageConfig.ts
run_package_tests WP-04 scripts/base-path.test.mjs \
  scripts/site-root.ts scripts/run-pagefind.ts src/pages/robots.txt.ts src/utils/url-utils.ts
run_package_tests WP-10 scripts/quarantine-safety.test.mjs \
  scripts/quarantine-bad-posts.mjs src/content.config.ts src/utils/crypto-utils.ts \
  src/components/features/EncryptedPost.astro src/components/features/EncryptedContent.astro
run_package_tests WP-11A scripts/config-schema.test.mjs \
  src/integration/config-schema.ts src/integration/index.ts src/integration/public-projection.ts \
  scripts/lib/content-identity.ts scripts/lib/attachment-containment.ts
run_package_tests WP-11C-PUBLISH scripts/attachment-containment.test.mjs \
  src/integration/attachment-publisher.ts
run_package_tests WP-11B scripts/router-budget.test.mjs \
  scripts/router-budget.test.mjs astro.config.mjs src/styles/transition.css
run_package_tests WP-11C scripts/build-fingerprint.test.mjs \
  scripts/lib/build-fingerprint.ts
run_package_tests WP-11C-PERF scripts/perf-budget-gate.test.mjs \
  scripts/perf-budget-gate.mjs

if [[ -f scripts/base-path.test.mjs ]]; then
  echo "+ BASE_URL=/blog/ pnpm build"
  rm -rf -- dist
  BASE_URL=/blog/ pnpm build
else
  echo "WP-04 subpath build: NOT APPLICABLE; package implementation is absent"
fi

# Performance_Budget = B gate: rebuild the root-path dist (the
# subpath build above replaced it), then evaluate every frozen
# ceiling. Runs in --telemetry mode while the registered baseline
# debts (critical CSS, post HTML size — see
# docs/performance-baseline.md "Registered baseline debt") remain
# open: the verdict counts stay visible in CI without blocking
# every dev PR. Enforcement (exit 1) switches on by removing the
# flag once the debts close; --strict-determinism additionally
# makes the determinism rows hard failures.
#
# Metric honesty (Sourcery review finding, PR #117): the measured
# wall clock is this repo's 16-post demo build, not a scale-300
# fixture, so it is recorded as demoBuildWallMs (a proxy metric)
# alongside the scale300BuildWallMs key the gate reads — the gate
# keeps evaluating the proxy until a scale-300 fixture lands in CI.
# Determinism/clock-leak counts are measured per-run: two builds of
# the same tree are diffed (page bytes must be identical) and the
# RSS lastBuildDate clock leak is counted from the shipped feeds.
echo "+ BASE_URL=/ pnpm build (root-path dist for the budget gate)"
rm -rf -- dist
gate_start=$(date +%s%3N)
BASE_URL=/ pnpm build
gate_end=$(date +%s%3N)
echo "determinism probe: rebuilding the same tree"
cp -r dist /home/ian/workspace/l5-pkg-gate-scratch/gate/evidence-19793cd0a/dist-determinism-probe
rm -rf -- dist
BASE_URL=/ pnpm build
probe_end=$(date +%s%3N)          # Per-file diff over "sha256  ./relative-path" lines: both sides run
# find from inside their own tree, so paths are directly comparable
# (a comm over the two raw listings would compare `./x` against
# `dist/x` and report every file as a diff). LC_ALL=C keeps the
# collation byte-order, which diff requires. Exit-code honesty
# (Devin review finding, PR #117): the workflow shell runs with
# `-e -o pipefail`, where `diff` exits 1 on differences and `grep`
# exits 1 on zero matches — both are *expected* outcomes here, not
# errors. awk counts without ever exiting nonzero, and the diff
# status is captured explicitly: 1 = differences counted, anything
# >1 (unreadable tree, xargs failure) aborts the step for real.
diff_status=0
determinism_diffs=$(diff \
  <(cd /home/ian/workspace/l5-pkg-gate-scratch/gate/evidence-19793cd0a/dist-determinism-probe && find . -name "*.html" -type f | LC_ALL=C sort | xargs sha256sum) \
  <(cd dist && find . -name "*.html" -type f | LC_ALL=C sort | xargs sha256sum) \
  | awk '/^</{ n += 1 } END { print n + 0 }') || diff_status=$?
if [ "$diff_status" -gt 1 ]; then
  echo "determinism inventory failed (diff exit $diff_status)"; exit 1
fi
clock_leaks=$((grep -l "lastBuildDate" dist/rss.xml 2>/dev/null || test "$?" -eq 1) | wc -l)
rm -rf /home/ian/workspace/l5-pkg-gate-scratch/gate/evidence-19793cd0a/dist-determinism-probe
# scale300BuildWallMs proxy: ONE demo build (gate_end - gate_start),
# not the probe span — gate_start→probe_end covers TWO builds (the
# root-path build plus the determinism probe's rebuild), which
# double-counted the wall clock and failed the 30 s ceiling on an
# 18 s build (CI run 48138889698: 37172 ms reported). The probe
# rebuild's own duration is recorded separately as
# determinismProbeWallMs for the baseline record.
printf '{"scale300BuildWallMs": %s, "demoBuildWallMs": %s, "determinismProbeWallMs": %s, "fixtureScale": 16, "determinismDiffCount": %s, "clockLeakCount": %s, "runnerClass": "%s", "toolchain": {"node": "%s"}}\n' \
  "$((gate_end - gate_start))" "$((gate_end - gate_start))" "$((probe_end - gate_end))" "$determinism_diffs" "$clock_leaks" \
  "local-Linux" "$(node --version)" > /home/ian/workspace/l5-pkg-gate-scratch/gate/evidence-19793cd0a/budget-manifest.json
node scripts/perf-budget-gate.mjs --dist dist --manifest /home/ian/workspace/l5-pkg-gate-scratch/gate/evidence-19793cd0a/budget-manifest.json --telemetry
