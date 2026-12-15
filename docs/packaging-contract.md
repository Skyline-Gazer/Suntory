# Packaging contract (`suntory-theme`)

Single npm package boundary for Issue #5. Authoritative acceptance: `GATE-L5-PKG` on the
`l5-pkg` candidate branch.

## Package identity

- Name: `suntory-theme`
- Membership: `package.json` `files` whitelist; `starter/`, `content/`, `docs/`, and dev tooling are excluded from the tarball.

## Public exports

- `.` — integration entry (`suntoryTheme()`, `suntoryIntegrations()`)
- `./collections`, `./config`, `./public`
- `./MainGridLayout.astro`, `./Footer.astro`, `./styles/*`
- `./bin/cli.mjs` (optional; not required for build)
- `./package.json`

Undeclared deep imports (for example `suntory-theme/src/integration/config-schema.ts`) must not resolve.

## Dependencies

- Runtime packages the theme imports stay in `dependencies`.
- `astro`, `@astrojs/svelte`, and `svelte` are peers.
- `sharp`, `@astrojs/check`, and `typescript` are optional peers.
- Deployment adapters are **consumer-owned** — not declared in any consumer-facing mechanism and not bundled in the tarball.

## Evidence

Gate owners run `npm pack` on the candidate, install the tarball in an isolated directory, and build the in-repo `starter/` without workspace links.
## Runtime files

The package builds JavaScript, declarations and JSON Schema into `dist/`.
The build includes the Markdown plugins in the integration bundle, using the
same Markdown and sitemap configuration as the repository site.

Astro compiles the shipped routes, layouts and components at the consumer
site. Their imports require the theme defaults in `src/config/`, shared
rendering utilities in `src/utils/`, locale dictionaries and their keys in
`src/i18n/`, and the type definitions in `src/types/`. The site uses
`src/constants/` for shared IDs, icon data and image placeholders, and
`src/assets/` for its default avatar, logos and wallpapers. Internal
`src/lib/` contains the content identity and containment helpers used by
the feed and image route.
