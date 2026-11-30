#!/usr/bin/env bash
# Reproducible R8 PoC build+validation (frozen lockfile). Run from poc/ root.
set -euo pipefail
cd "$(dirname "$0")"
pnpm install --frozen-lockfile
rm -rf dist dist-a dist-b dist-c dist-d dist-e
POC_SITEMAP_MODE=native-i18n                 pnpm build > build-a.log 2>&1 && cp -r dist dist-a && rm -rf dist
POC_SITEMAP_MODE=serialize-links              pnpm build > build-b.log 2>&1 && cp -r dist dist-b && rm -rf dist
POC_SITEMAP_MODE=serialize-links POC_BASE=/blog/ pnpm build > build-c.log 2>&1 && cp -r dist dist-c && rm -rf dist
POC_SITEMAP_MODE=per-locale                   pnpm build > build-d.log 2>&1 && cp -r dist dist-d && rm -rf dist
POC_SITEMAP_MODE=serialize-links POC_RENAME=1 pnpm build > build-e.log 2>&1 && cp -r dist dist-e && rm -rf dist
python3 validate.py
