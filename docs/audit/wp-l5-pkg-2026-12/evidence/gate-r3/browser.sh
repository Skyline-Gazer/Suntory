set -ex
mkdir preview
ln -s "$S/npm/dist" preview/blog
python3 -m http.server 4367 -b 127.0.0.1 -d preview &
server=$!
trap 'kill "$server"' EXIT
cd "$R"
node "$S/search-check.mjs"
