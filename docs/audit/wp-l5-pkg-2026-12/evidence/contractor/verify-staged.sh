#!/usr/bin/env bash
set -eu
evidence=$1
mkdir -p "$evidence"
scratch=/home/ian/workspace/l5-pkg-scratch/codex
export TMPDIR="$scratch" TMP="$scratch" TEMP="$scratch"
npm pack --json --pack-destination "$evidence" > "$evidence/pack.json" 2> "$evidence/pack.log"
sha256sum "$evidence/suntory-theme-6.17.0.tgz" > "$evidence/tarball.sha256"
pnpm test:package-boundary > "$evidence/boundary.log" 2>&1 & boundary=$!
printf '%s\n' '{"invalidDecoy":true}' > "$evidence/suntory.config.yaml"
for manager in npm pnpm; do
 (
 set -ex
 fixture="$evidence/$manager"
 mkdir "$fixture"
 cp -a starter/. "$fixture/"
 cd "$fixture"
 node -e 'const fs=require("node:fs");const p=require("./package.json"); delete p.dependencies["suntory-theme"]; fs.writeFileSync("package.json",JSON.stringify(p,null,2));'
 test ! -e node_modules && test ! -e dist
 if test "$manager" = npm; then npm install --prefer-offline --no-audit --registry https://registry.npmjs.org "$evidence/suntory-theme-6.17.0.tgz"; else pnpm add --prefer-offline --registry https://registry.npmjs.org "$evidence/suntory-theme-6.17.0.tgz"; fi
 cd "$evidence"
 BASE_URL=/blog/ "$fixture/node_modules/.bin/astro" build --root "$fixture"
 ) > "$evidence/$manager.log" 2>&1 &
 if [ "$manager" = npm ]; then npm_job=$!; else pnpm_job=$!; fi
done
for name in boundary npm_job pnpm_job; do
 status=0
 wait "${!name}" || status=$?
 printf '%s %s\n' "$name" "$status"
done
