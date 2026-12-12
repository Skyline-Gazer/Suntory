set -eu
source "$S/env"
cd "$S/$1/$2"
bundle(){
 mkdir -p "content/posts/$1"
 printf '%s\n' --- "title: TITLE-$3" "id: $3" 'published: 2026-01-01' "$2" --- "BODY-$3 [note](note.bin)" > "content/posts/$1/index.md"
 echo "ATTACH-$3" > "content/posts/$1/note.bin"
}
for c in "${@:3}"; do
 label=$1.$2.$c
 rm -rf .astro node_modules/.astro
 cp -a "$W/starter/content/." content/
 cp "$W/starter/suntory.config.yaml" .
 case $c in
 public)
 printf '\ndevPrivatePreview: true\n' >>suntory.config.yaml
 bundle group/chapter 'lang: zh-CN' chapter
 bundle local 'lang: zh-CN' local
 bundle default/nested '' nested
 bundle mdtest '' mdtest
 mv content/posts/mdtest/index.{md,markdown}
 bundle hidden 'draft: true' hidden
 bundle direct 'unlisted: true' direct
 bundle robots 'noindex: true' robots;;
 plain) bundle legacy 'private: true' legacy;;
 quoted) bundle legacy '"private": true' legacy;;
 alias) bundle legacy $'noindex: &flag true\nprivate: *flag' legacy;;
 tagged) bundle legacy 'private: !!bool true' legacy;;
 off) bundle legacy 'private: false' legacy;;
 password|passwordHint|encrypted) bundle legacy "$c: true" legacy;;
 cross) bundle open '' open; bundle hidden 'draft: true' hidden; ln -s ../hidden/note.bin content/posts/open/link.bin;;
 escape) bundle open '' open; echo EXTERNAL >outside.bin; ln -s ../../../outside.bin content/posts/open/link.bin;;
 collision) bundle open '' open; echo OTHER >content/posts/open/NOTE.bin;;
 esac
 mkdir -p "$S/results/$label"
 find content -type f -exec sha256sum {} + |sort >"$S/results/$label/input"
 run "$label" "$2" run build -- --force || true
 sha256sum -c "$S/results/$label/input" >"$S/results/$label/check"
 for f in content dist; do if test -d "$f"; then mv "$f" "$S/results/$label"; fi; done
done
