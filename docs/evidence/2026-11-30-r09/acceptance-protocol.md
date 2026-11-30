# R9 — Real Consumer Acceptance Protocol

This protocol defines what "a real consumer can use `suntory-theme`" means, for the future package. It is written to be executed verbatim once the package and starter exist. Until then it is a **specification**, not a result: the only packed consumer executed in R9 was prior-art `shirones@0.1.6`, and the actual `suntory-theme` consumer remains **NOT_VERIFIED**.

## Environment gates

- Node: the lower bound of `engines.node` published in `suntory-theme` (must be ≥ Astro 7.4.13's `22.23.4` unless a documented exception exists).
- npm: a version released ≥ 6 months (tested on npm 11.x) and one older LTS (npm 10.x) when available.
- pnpm: the version pinned by `packageManager` in the starter, via corepack; plus one older pnpm (10.x).
- Registry: default npm registry; repeat once against a mirror to catch `npm ci` optional-dependency bugs (this session hit one).
- Disk/memory budget: ≥ 5 GB free, ≥ 4 GB RAM for a 50-page site (measured peak 3.4 GB RSS on 47 pages).

## A. Fresh install — starter template (npm and pnpm)

```sh
npm create astro@latest my-blog -- --template Skyline-Gazer/suntory-starter --no-install --no-git --yes
cd my-blog && npm install && npm run build && npm run preview
# repeat with pnpm
pnpm create astro@latest my-blog --template Skyline-Gazer/suntory-starter --no-install --no-git --yes
cd my-blog && pnpm install && pnpm build && pnpm preview
```

Pass criteria

1. Zero prompts other than the wizard defaults; no `astro.config.mjs` edit needed by hand.
2. `npm run dev` serves `http://localhost:4321/` with the example post; `astro preview` serves `dist/`.
3. `dist/` contains the post route, `rss.xml`/`atom.xml`, `sitemap-index.xml`, `llms.txt`, `404.html`, and a Pagefind index (unless a feature is disabled by default).
4. `astro check` runs without installing anything extra (`@astrojs/check` + `typescript` are devDependencies).
5. No file outside `node_modules/` and the user-owned paths was modified by `npm install` (hash check, §C).

## B. Existing Astro project — package add

```sh
npm install suntory-theme          # or: pnpm add suntory-theme
# one-line integration in astro.config.mjs (documented, not wizard-dependent)
npm run dev
```

Pass criteria

1. Missing peers fail **fast at `astro:config:setup`** with a per-package list and the exact install command (shirones evidence `09-npm-peer-and-build.txt` is the reference message quality). Hard peers are the host integrations (`astro`, renderer); `sharp` and check tooling are **optional peers** whose absence degrades features with a documented warning, never an install failure (dependency-class split per report §5.3, final split audited at #5).
2. Adding the three-line `src/content.config.ts` re-export yields working collections.
3. `npx suntory-theme init` (if shipped) writes only missing files and reports drift; `--force` backs up to a recoverable directory and never touches `src/content/`.

## C. User-data preservation (upgrade + rollback)

```sh
sha256_user_tree() { find src/content src/components src/layouts src/pages public suntory.config.* astro.config.mjs src/content.config.ts package.json .env* -type f -print0 2>/dev/null | sort -z | xargs -0 sha256sum | sha256sum; }
hash_before=$(sha256_user_tree)
npm install suntory-theme@next                  # or pnpm add suntory-theme@next
hash_upgrade=$(sha256_user_tree)
npm install suntory-theme@previous --save-exact     # package-level rollback (or pnpm add … --save-exact)
# full workspace rollback: restore manifests, then rebuild node_modules per package manager
#   npm:  git restore -- package.json package-lock.json && npm ci        (npm ci wipes node_modules first)
#   pnpm: git restore -- package.json pnpm-lock.yaml && pnpm install --frozen-lockfile
hash_rollback=$(sha256_user_tree)
```

Pass criteria: `hash_before == hash_upgrade == hash_rollback`; only `package.json`, the lockfile and `node_modules/` change; `git status --porcelain` shows no content/config/public file.

## D. Draft / validation / failure recovery

| Scenario | Command | Required behavior |
|---|---|---|
| Draft post | `draft: true`, `npm run dev` vs `npm run build` | Dev renders it; build excludes it from lists, feeds, sitemap, search index, llms, Markdown mirrors |
| Invalid frontmatter | missing `title` / bad `published` | `astro build` exits 1 with field path and expected type (reference: `InvalidContentEntryDataError` format) |
| Unknown frontmatter key | `typoKey` | **Warning-level (exit 0, end-of-build summary)** naming the file and key; never silent (native behavior silently strips — must be changed at schema level; severity per report §12 contract) |
| Duplicate slug | two files with the same `slug` | Build **fails (error-level, non-zero exit)** naming both files; native behavior silently emits one route with a nondeterministic winner |
| Missing content directory | rename `src/content/posts` | **Warning-level summary (exit 0)** that names the directory prominently; native warning-only + silent empty collection must be upgraded to a visible end-of-build summary (severity per report §12 contract) |
| Missing peer | remove `astro` from `package.json` | Fails at config setup with the exact install command |
| Node below `engines` | Node 20 on a Node 22 floor | Preflight warning with the required range; `npx suntory-theme doctor` (optional) reports it |
| Lockfile drift | add dep, `pnpm install --frozen-lockfile` | `ERR_PNPM_OUTDATED_LOCKFILE` names the missing specifier |

## E. npm + pnpm parity

For every scenario above, run once with npm and once with pnpm. Record:

1. install time and `node_modules` size,
2. build result and page count,
3. lockfile diff (one lockfile only, committed),
4. engine/install-script warnings.

**npm is a supported path, not a tolerated one.** The prior-art npm build failure (extensionless ESM import under npm's flat layout) is the exact class of defect the protocol must catch before release.

## F. CI / fresh machine

```sh
git clone <repo> my-blog && cd my-blog
corepack enable && corepack prepare <packageManager-version> --activate
pnpm install --frozen-lockfile && pnpm build      # or npm ci (re-test on npm 10 / upstream registry)
```

Pass criteria: no network beyond the package registry and optional remote-data sources; build succeeds on a container with 4 GB RAM; `.nvmrc`/`NODE_VERSION`/`engines` produce the same Node on Vercel, Cloudflare, Netlify and GitHub Actions.

## G. Base path

```sh
# in the consumer: base "/my-blog" (theme config or astro.config.mjs)
npm run build && grep -R "href=\"/about/" dist | grep -v "/my-blog/about" && echo "FAIL: unprefixed link"
```

Pass criteria: every internal link, asset, feed/llms URL, sitemap `loc`, canonical and hreflang is base-prefixed; `astro preview` and `astro dev` serve the prefixed path; a platform subdomain (e.g. `*.vercel.app` root or GitHub Pages project site) renders fully.

## H. Deployment smoke (no real deployment required)

| Platform | Check | Pass criteria |
|---|---|---|
| Vercel | Git Import wizard | Astro detected; build `pnpm build`; output `dist`; Node from `engines` |
| Cloudflare Pages | Git Import wizard | Build command, output `dist`; `NODE_VERSION`/`.nvmrc` honored; `PNPM_VERSION` set if pnpm 12 needed |
| Netlify | Git Import wizard | Build `npm run build`, publish `dist`; `NODE_VERSION` honored |
| GitHub Pages | Workflow | Action uses Node ≥22; `base` correct for project pages; `.nojekyll` present |
| Cloudflare Workers | `wrangler deploy` | `wrangler.jsonc` assets `./dist`; `not_found_handling` for 404; no adapter needed for SSG |

## I. Migration acceptance

1. **Firefly → `suntory-theme`**: copy `src/content/posts` + `src/content/spec` + `public/`; run the documented mapping script; `astro check` and `astro build` pass with zero schema errors; sample URLs match the old permalink scheme or the documented redirect map is produced.
2. **Hugo → `suntory-theme`**: run the mapping script on a sample Hugo site (`date`→`published`, `lastmod`→`updated`, `categories`→`category`, page bundles preserved); same pass criteria.
3. Both migrations must not require reading theme internals; the mapping table is user docs.

## J. What is not yet verifiable

> Closeout note (D-round): this protocol remains a **specification** for the future package. Residual findings from R9 are handed off via issues #16–#24 (see report §17); #24 is the execution checklist for this protocol once #5 delivers the package and starter.

- The actual `suntory-theme` tarball, starter repo, config schema and docs (do not exist yet).
- Actual deployments (authorized non-goal for #15).
- Cross-platform (Windows/macOS) install behaviors.