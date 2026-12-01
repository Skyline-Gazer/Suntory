#!/usr/bin/env bash
# Provision the unreadable-input fixture in a disposable copy.
# The committed tree keeps a readable file because Git does not store mode 000.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
src="$here/fixtures/sites/diag-unreadable"
dst="$(mktemp -d)"
cp -a "$src/." "$dst/"
chmod 000 "$dst/content/posts/unreadable.md"
printf '%s\n' "$dst"
