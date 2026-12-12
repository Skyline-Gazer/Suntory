set -exo pipefail
for d in source original; do
 rev=$H; dest=$S
 if [[ $d == original ]];then rev=$O; dest=$S/original;fi
 mkdir "$d"
 git -C "$R" archive "$rev" | tar -xC "$d"
 ln -s "$R/node_modules" "$d/node_modules"
 (cd "$d"; npm pack --json --pack-destination "$dest" >"$dest/pack.json"; sha256sum "$dest"/*.tgz; jq '.[0].entryCount' "$dest/pack.json")
done
cd "$S/source"
npm pack --dry-run --json >"$S/dry.json"
