set -eu
evidence=$1
site="$evidence/pnpm"
fixture="$site/content/posts/containment-control"
outside="$evidence/attachment-outside-content.bin"
schema="$site/src/content.config.ts"
mkdir "$fixture"
printf '%s\n' 'outside-content control' > "$outside"
printf '%s\n' '---' 'title: Containment control' 'id: containment-control' 'slug: containment-control' 'published: 2026-01-01' '---' 'Contained post.' > "$fixture/index.md"
ln -s "$outside" "$fixture/escaping.bin"
cd "$evidence"
status=0
BASE_URL=/blog/ "$site/node_modules/.bin/astro" build --root "$site" > "$evidence/packed-attachment-escape.log" 2>&1 || status=$?
echo "$status" > "$evidence/packed-attachment-escape.exit"
unlink "$fixture/escaping.bin"
unlink "$fixture/index.md"
rmdir "$fixture"
test "$status" -ne 0
rg -q 'ATTACHMENT_.*(ESCAPE|SYMLINK)' "$evidence/packed-attachment-escape.log"
test ! -e "$site/dist/posts/containment-control/escaping.bin"
mv "$schema" "$evidence/content-schema-backup.ts"
trap 'mv "$evidence/content-schema-backup.ts" "$schema"' EXIT
status=0
BASE_URL=/blog/ "$site/node_modules/.bin/astro" build --root "$site" > "$evidence/packed-schema-missing.log" 2>&1 || status=$?
echo "$status" > "$evidence/packed-schema-missing.exit"
test "$status" -ne 0
rg -q 'CONTENT_SCHEMA_MISSING' "/home/ian/workspace/l5-pkg-gate-scratch/gate/evidence-19793cd0a/packed-schema-missing.log"
