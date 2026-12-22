# Suntory thin starter (in-repo, not published)

Copy this directory into a new workspace, install the **packed** `suntory-theme` tarball
(no workspace links), then run `npm run build` or `pnpm run build`.

## New posts

After installing dependencies, scaffold a post under `content/posts/`:

```sh
npm run new-post -- my-first-post
pnpm new-post my-first-post
# or: pnpm run new-post my-first-post  (do not use npm's "--" with pnpm)
```

## Typecheck

After installing dependencies (including devDependencies), run Astro diagnostics:

```sh
npm run check
pnpm check
```

## Deployment adapter (consumer-owned)

The starter uses static output by default. To deploy on Cloudflare Workers or another
platform:

1. Install your adapter in **this** site, for example `npm install @astrojs/cloudflare`.
2. Add it to `astro.config.mjs` and set `output: "server"` as your platform requires.
3. Configure Wrangler or the platform dashboard yourself.
