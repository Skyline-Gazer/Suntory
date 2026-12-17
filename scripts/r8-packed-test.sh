#!/usr/bin/env bash
# Run from repo root after installing the frozen workspace. Only the theme
# comes from the tarball. Peers and dependencies reuse the local resolution.
set -euo pipefail
if [[ -z "${TMPDIR:-}" ]]; then
	echo "TMPDIR must be set to a writable directory" >&2
	exit 1
fi
if [[ ! -d "$TMPDIR" ]]; then
	echo "TMPDIR is not a directory: $TMPDIR" >&2
	exit 1
fi
if [[ ! -w "$TMPDIR" ]]; then
	echo "TMPDIR is not writable: $TMPDIR" >&2
	exit 1
fi
work=$(mktemp -d "${TMPDIR}/r8-packed.XXXXXXXX")
cleanup() { [[ ${R8_KEEP_WORK:-0} == 1 ]] || rm -rf -- "$work"; }
trap cleanup EXIT
node scripts/build-theme-package.mjs
archive=$(npm pack --ignore-scripts --silent --pack-destination "$work")
sha256sum "$work/$archive"
consumer="$work/site"
cp -R starter "$consumer"
theme="$consumer/node_modules/suntory-theme"
mkdir -p "$theme"
tar -xzf "$work/$archive" -C "$theme" --strip-components=1
for name in $(node -p 'const p=require("./package.json"); Object.keys({...p.dependencies,...p.peerDependencies}).join(" ")'); do
    mkdir -p "$(dirname "$consumer/node_modules/$name")"
    ln -s "$PWD/node_modules/$name" "$consumer/node_modules/$name"
done
printf '\n    - fr\n    - ja\n' >> "$consumer/suntory.config.yaml"
posts="$consumer/content/posts"
sed -i 's/id: hello/id: hello%3aworld/' "$posts/hello.md"
sed -e 's/id: hello%3aworld/id: hello%3Aworld\nlang: FR/' \
    -e 's/2026-01-01/2026-02-01T00:00:00Z\nupdated: 2026-02-03/' "$posts/hello.md" > "$posts/bonjour.md"
for flag in draft unlisted noindex; do
    sed "s/id: hello%3aworld/id: $flag\\n$flag: true/" "$posts/hello.md" > "$posts/$flag.md"
done
sed -e 's/id: hello%3aworld/id: future-post/' \
    -e 's/2026-01-01/2099-01-01T00:00:00Z/' "$posts/hello.md" > "$posts/future-post.md"
astro="$PWD/node_modules/.bin/astro"
(cd "$consumer" && BASE_URL=/blog/ "$astro" build)
export R8_PACKED_DIST="$consumer/dist"
find "$R8_PACKED_DIST" -name '*.xml' | sort
grep -o '<url><loc>[^<]*posts/hello/</loc>\(<xhtml:link [^>]*>\)*</url>' "$R8_PACKED_DIST/sitemap-0.xml"
node --test scripts/r8-publication.test.mjs

if [[ ${R8_ML1_PACKED:-0} == 1 ]]; then
    ML1_PACKED_DIST="$R8_PACKED_DIST" node --test scripts/wp-l5-ml1-built-artifact.test.mjs
fi

# Optional destructive control confined to the extracted, disposable copy.
if [[ ${R8_CLOCK_CONTROL:-0} == 1 ]]; then
    sed -i 's/feedTimestamp(entries).toUTCString()/new Date().toUTCString()/' "$theme/src/pages/rss.xml.ts"
    for run in 1 2; do
        (cd "$consumer" && BASE_URL=/blog/ "$astro" build)
        grep -o '<lastBuildDate>[^<]*' "$R8_PACKED_DIST/rss.xml"
        if [[ $run == 1 ]]; then mv "$R8_PACKED_DIST" "$work/prior"; fi
    done
    if cmp -s "$R8_PACKED_DIST/rss.xml" "$work/prior/rss.xml"; then exit 1; fi
    if R8_COMPARE="$work/prior" node --test --test-name-pattern 'R8.5' scripts/r8-publication.test.mjs > "$work/control.log" 2>&1; then
        echo "Determinism check missed injected wall clock" >&2
        exit 1
    fi
    grep -F 'rss.xml' "$work/control.log"
fi
