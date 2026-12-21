# Commands executed (representative)

```bash
# Evidence + theme worktree
mkdir -p /tmp/s154-audit-g23-writable/docs/audit/wp-simplify-decouple-ci-2026-12/personal-blog-pilot-g26/raw
git clone /home/ian/workspace/Suntory /tmp/personal-blog-pilot-g26-theme
cd /tmp/personal-blog-pilot-g26-theme && git checkout b6eec48002f4f186b0afa840c81d1a737a90c020
pnpm install && npm pack

# Consumer site (npm per docs/consumer-install.md)
rm -rf /tmp/personal-blog-pilot-g26-site && mkdir -p /tmp/personal-blog-pilot-g26-site
cp -a starter/. /tmp/personal-blog-pilot-g26-site/
cd /tmp/personal-blog-pilot-g26-site
npm_config_registry=https://registry.npmjs.org/ npm install /tmp/personal-blog-pilot-g26-theme/suntory-theme-6.17.0.tgz
# edit suntory.config.yaml; create content/posts/pilot-first-post.md
npm run dev -- --host 127.0.0.1 --port 4321
curl -sS http://127.0.0.1:4321/
curl -sS http://127.0.0.1:4321/posts/pilot-first-post/
# second edit to content/posts/pilot-first-post.md; curl post again
npm run build
npm install /tmp/personal-blog-pilot-g26-theme/suntory-theme-6.17.0.tgz  # upgrade path
sha256sum suntory.config.yaml content/posts/*.md
```

## new-post reference (theme repo)
```bash
cd /tmp/personal-blog-pilot-g26-theme && pnpm new-post pilot-scaffold-test
# creates src/content/posts/pilot-scaffold-test.md
```
