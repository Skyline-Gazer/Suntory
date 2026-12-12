set -ex
cd adapter
cp astro.config.mjs ../adapter-static.mjs
trap 'cp ../adapter-static.mjs astro.config.mjs' EXIT
sed -i 's/output: "static"/output: "server"/' astro.config.mjs
BASE_URL=/blog/ npm run build
