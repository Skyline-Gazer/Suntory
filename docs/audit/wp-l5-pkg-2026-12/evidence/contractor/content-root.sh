set -eu
evidence=$1
site="$evidence/pnpm"
mv "$site/content" "$site/content-fixture-backup"
cp "$site/astro.config.mjs" "$evidence/astro-config-backup.mjs"
trap 'mv "$site/content-fixture-backup" "$site/content"; cp "$evidence/astro-config-backup.mjs" "$site/astro.config.mjs"' EXIT
cd "$evidence"
status=0
BASE_URL=/blog/ "$site/node_modules/.bin/astro" build --root "$site" > "$evidence/content-root-missing.log" 2>&1 || status=$?
test "$status" -ne 0
rg -q 'CONTENT_ROOT_MISSING' "$evidence/content-root-missing.log"
printf '%s\n' "$status" > "$evidence/content-root-missing.exit"
sed -i 's/suntoryTheme({ parseYaml: parse })/suntoryTheme({ parseYaml: parse, allowEmptyContent: true })/' "$site/astro.config.mjs"
status=0
BASE_URL=/blog/ "$site/node_modules/.bin/astro" build --root "$site" > "$evidence/content-root-allowed.log" 2>&1 || status=$?
printf '%s\n' "$status" > "$evidence/content-root-allowed.exit"
rg -q 'CONTENT_ROOT_EMPTY' "$evidence/content-root-allowed.log"
test "$status" -eq 0
