# Consumer install (`suntory-theme`)

Use Node.js 24.x (minimum 24.0.0). Only Node 24 is supported and tested in CI.
The package declares a minimum version so newer majors may install without
being qualified.

## npm

Copy the contents of `starter/` into a new site directory. In that directory,
install the theme from a tarball produced by `npm pack` in the theme repository.
Use the official npm registry (`https://registry.npmjs.org/`); mirror registries
can omit optional native packages and break installs.

```sh
npm install /path/to/suntory-theme-6.17.0.tgz
npm run build
BASE_URL=/blog/ npm run build
```

Create a post in `content/posts/`:

```sh
npm run new-post -- my-first-post
```

## pnpm

Keep `node-linker=hoisted` in `.npmrc` (the starter template ships this). pnpm’s
default isolated linker symlinks the theme through the global store in a way that
breaks Astro’s compile metadata for injected theme routes.

```sh
pnpm add suntory-theme@6.17.0
pnpm run build
pnpm new-post my-first-post
```

The starter declares Astro, its Svelte integration and Svelte. Keep
those dependencies when adapting the starter. The theme provides its default
icon collections. Astro's image service controls whether it installs Sharp.

## Astro diagnostics (starter)

The in-repo `starter/` template ships `@astrojs/check` and `typescript` as `devDependencies` and
exposes an out-of-the-box check path on the documented Node.js 24.x floor (minimum 24.0.0):

```sh
npm run check
# or: pnpm check
```

If you fork the starter, keep `scripts.check`, those devDependencies, and
`tsconfig.json` aligned with the matrix below when you change theme or Astro pins.

## Compatibility and upgrade matrix

Qualified pins for the current repository release candidate (`suntory-theme` on branch `dev` /
`release/r8-option-a`). CI exercises Node.js 24.x only (minimum 24.0.0); `engines.node` is `>=24.0.0`.
Upgrade the theme and Astro stack together;
do not mix unrelated major versions.

| Surface | Component | Qualified pin |
| --- | --- | --- |
| Runtime | Node.js | `>=24.0.0` (CI: 24.x) |
| Theme package | `suntory-theme` | `6.17.0` |
| Peers (site) | `astro` | `7.4.14` |
| Peers (site) | `@astrojs/svelte` | `9.1.6` |
| Peers (site) | `svelte` | `^5.59.1` |
| Starter dev | `@astrojs/check` | `^0.9.12` |
| Starter dev | `typescript` | `^6.0.3` |
| Config schema | `suntory-config` JSON Schema | `dist/schemas/suntory-config.schema.json` in the packed theme |

Optional peers on the theme (`sharp`, and the same `@astrojs/check` /
`typescript` ranges) remain optional for install size; the starter includes check
tooling for release qualification (#21).

### Astro upgrade policy

- **Patch/minor upgrades**: Upgrade `suntory-theme`, `astro`, and `@astrojs/svelte` together according to the matrix above (or run `npx @astrojs/upgrade` only when a matching `suntory-theme` release declares compatibility with the target Astro version). Do not bypass peer checks with `legacy-peer-deps=true` or resolver overrides.
- **Major Astro bumps**: Major Astro upgrades ship as a coordinated `suntory-theme` major release with migration notes in the changelog.
- **User-visible Astro 7 contract notes**: Content schemas use strict validation (unknown frontmatter keys and duplicate slugs fail the build); missing `content/` directories fail closed (`CONTENT_ROOT_MISSING`), whereas an existing site whose posts are all `draft: true` remains a valid build (`exit 0`, emitting index and `404.html`). Routes preserve `trailingSlash: "always"`.

## Source distribution vs consumer artifacts

Cloning this repository or downloading GitHub **source archives** exposes the
full engineering tree, including governance and historical assets. That source
distribution is **not** the same as the curated npm tarball or copied `starter/`
template (Issue #8 Option A). Filtering consumer artifacts does **not** rewrite
or license-filter public git history; see `docs/release-readiness.md` and Issue #6.
