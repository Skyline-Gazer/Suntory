set -e
./run schema 'bash -x containment-schema.sh "$S"'
./run pnpm-upgrade 'python3 upgrade.py "$S" pnpm'
