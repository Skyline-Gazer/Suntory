set -ex
mkdir -p plan-input/{link,nested}
cp -a old-link-orchard plan-input/link/orchard
cp -a old-link-vault plan-input/link/vault
cp -a old-nested-orchard plan-input/nested/orchard
node --import "$R/node_modules/tsx/dist/loader.mjs" plans.mjs
cmp plan-input/link/vault/sub/fig.bin plan-output/old/link/posts/open-route/alias.bin
cmp plan-input/nested/orchard/group/chapter/note.bin plan-output/old/nested/posts/open-route/group/chapter/note.bin
test ! -e plan-output/source
