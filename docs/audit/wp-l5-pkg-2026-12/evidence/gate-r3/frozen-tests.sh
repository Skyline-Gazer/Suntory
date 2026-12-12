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

