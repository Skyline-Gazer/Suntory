#!/usr/bin/env bash
set -euo pipefail
repo=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
run=${1:?Usage: bash poc/run.sh /absolute/empty/work-directory-sharing-a-parent-with-the-theme}
[[ $run = /* && ! -e $run ]]
mkdir -p "$run"
export ASTRO_TELEMETRY_DISABLED=1
export NODE_USE_ENV_PROXY=1
export npm_config_registry=${npm_config_registry:-https://registry.npmjs.org}

logged() {
  local log=$1
  shift
  printf '%q ' "$@" | tee "$run/$log.command"
  printf '\n' | tee -a "$run/$log.command"
  /usr/bin/time -f 'elapsed=%e exit=%x' "$@" 2>&1 | tee "$run/$log.log"
}

(cd "$repo" && npm pack --ignore-scripts --json --pack-destination "$run") > "$run/package.json"
artifact="$run/$(node -p 'require(process.argv[1])[0].filename' "$run/package.json")"
sha256sum "$artifact" > "$run/package.sha256"
version=$(node -p 'require(process.argv[1])[0].version' "$run/package.json")
upgrade_version=${version%.*}.1
mkdir "$run/upgrade-source"
tar -xzf "$artifact" --strip-components=1 -C "$run/upgrade-source"
(cd "$run/upgrade-source" && npm version "$upgrade_version" --no-git-tag-version &&
  npm pack --ignore-scripts --json --pack-destination "$run" > "$run/upgrade-package.json")
upgrade_artifact="$run/$(node -p 'require(process.argv[1])[0].filename' "$run/upgrade-package.json")"
sha256sum "$upgrade_artifact" > "$run/upgrade-package.sha256"

install=(npm install --legacy-peer-deps --prefer-offline --fetch-retries=0 --no-save --no-audit --no-fund)
site_inventory() {
  node "$repo/poc/inventory.mjs" "$site" astro.config.mjs content package.json public site.json src > "$1"
}
theme_inventory() {
  node "$repo/poc/inventory.mjs" "$package" "${theme_files[@]}" > "$1"
}
verify_unchanged() {
  site_inventory "$run/$1-site-after.json"
  theme_inventory "$run/$1-theme-after.json"
  cmp "$run/$mode-site-before.json" "$run/$1-site-after.json"
  cmp "$2" "$run/$1-theme-after.json"
}
serve() {
  local label=$1
  shift
  port=$(python3 -c 'import socket; s = socket.socket(); s.bind(("127.0.0.1", 0)); print(s.getsockname()[1]); s.close()')
  url="http://127.0.0.1:$port/"
  printf '%q ' "$@" "$port" > "$run/$label-server.command"
  (cd "$site" && exec "$@" "$port") > "$run/$label-server.log" 2>&1 &
  server=$!
  trap 'kill "$server" 2>/dev/null || true' EXIT
  # Astro dev cold start measured 19.6 s; budget must cover slow dependency re-optimization.
  curl --retry 30 --retry-connrefused --retry-delay 1 --retry-max-time 180 --max-time 60 -fsS "$url" -o /dev/null
}
stop() {
  kill "$server"
  wait "$server" || true
  trap - EXIT
}
assert_rss_version() {
  curl -fsS "${url}rss.xml" | python3 -c 'import sys, xml.etree.ElementTree as ET; version = ET.parse(sys.stdin).findtext("channel/templateThemeVersion"); print(version); assert version == sys.argv[1]' "$1"
}

for mode in linked packed; do
  site="$run/$mode"
  mkdir "$site"
  cp -a "$repo/poc/site/." "$site/"
  site_inventory "$run/$mode-site-before.json"
  target=$repo
  [[ $mode == linked ]] || target=$artifact
  (cd "$site" && logged "$mode-install" "${install[@]}" "$target")
  (cd "$site" && npm ls --all --json > "$run/$mode-dependencies.json" 2> "$run/$mode-dependencies.log") || true
  package=$(realpath "$site/node_modules/firefly")
  if [[ $mode == linked ]]; then
    [[ -L "$site/node_modules/firefly" && $package == "$repo" ]]
    theme_files=(firefly.config.mjs package.json public src svelte.config.js theme.mjs)
  else
    [[ ! -L "$site/node_modules/firefly" && $package == "$site/node_modules/firefly" ]]
    theme_files=(.)
  fi
  printf '%s\n' "$package" > "$run/$mode-resolved-path.txt"
  theme_inventory "$run/$mode-theme-before.json"
  for temperature in cold warm; do
    (cd "$site" && logged "$mode-build-$temperature" npm run build)
    verify_unchanged "$mode-build-$temperature" "$run/$mode-theme-before.json"
  done
  serve "$mode" python3 -m http.server --bind 127.0.0.1 --directory "$site/dist"
  logged "$mode-browser" node "$repo/poc/browser.mjs" "$url" "$run" "$mode"
  assert_rss_version "$version" > "$run/$mode-rss-version.txt"
  stop
  verify_unchanged "$mode-preview" "$run/$mode-theme-before.json"
  # --ignore-lock also disables Astro's agent-detected auto-backgrounding of `dev`.
  serve "$mode-dev" node_modules/.bin/astro dev --host 127.0.0.1 --ignore-lock --port
  logged "$mode-dev-browser" node "$repo/poc/browser.mjs" "$url" "$run" dev
  stop
  verify_unchanged "$mode-dev" "$run/$mode-theme-before.json"
  if [[ $mode == packed ]]; then

    for phase in upgrade rollback; do
      target=$upgrade_artifact expected=$upgrade_version
      if [[ $phase == rollback ]]; then target=$artifact expected=$version; fi
      (cd "$site" && logged "$phase-install" "${install[@]}" "$target")
      [[ ! -L "$site/node_modules/firefly" && $(realpath "$site/node_modules/firefly") == "$package" ]]
      theme_inventory "$run/$phase-theme-before.json"
      site_inventory "$run/$phase-site-before.json"
      cmp "$run/packed-site-before.json" "$run/$phase-site-before.json"
      (cd "$site" && logged "$phase-build" npm run build)
      serve "$phase" python3 -m http.server --bind 127.0.0.1 --directory "$site/dist"
      assert_rss_version "$expected" > "$run/$phase-rss-version.txt"
      stop
      verify_unchanged "$phase" "$run/$phase-theme-before.json"
    done
    cmp "$run/packed-theme-before.json" "$run/rollback-theme-before.json"
  fi
done
cmp "$run/linked-site-before.json" "$run/packed-site-before.json"
