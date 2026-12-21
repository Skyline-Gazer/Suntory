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

```sh
pnpm add /path/to/suntory-theme-6.17.0.tgz
pnpm run build
pnpm run new-post -- my-first-post
```

The starter declares Astro, its Svelte integration and Svelte. Keep
those dependencies when adapting the starter. The theme provides its default
icon collections. Astro's image service controls whether it installs Sharp. Install
`@astrojs/check` and `typescript` in your site to run Astro diagnostics.
