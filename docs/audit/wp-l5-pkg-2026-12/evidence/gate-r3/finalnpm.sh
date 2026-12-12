set -e
./run npm-upgrade 'python3 upgrade.py "$S" npm'
./run rebuilt 'BASE_URL=/blog/ npm/node_modules/.bin/astro build --root "$S/npm" --force'
./run browser 'bash browser.sh'
