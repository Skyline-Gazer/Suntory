# Suntory thin starter (in-repo, not published)

Copy this directory into a new workspace, install the **packed** `suntory-theme` tarball
(no workspace links), then run `npm run build` or `pnpm run build`.

## Deployment adapter (consumer-owned)

`suntory-theme` ships with static output only. To deploy on Cloudflare Workers or another
platform:

1. Install your adapter in **this** site, for example `npm install @astrojs/cloudflare`.
2. Add it to `astro.config.mjs` and set `output: "server"` as your platform requires.
3. Configure Wrangler or the platform dashboard yourself.

