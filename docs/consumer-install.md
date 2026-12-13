# Consumer install (`suntory-theme`)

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

## pnpm

```sh
pnpm add /path/to/suntory-theme-6.17.0.tgz
pnpm run build
```

The starter declares Astro, its Svelte integration and Svelte. Keep
those dependencies when adapting the starter. The theme provides its default
icon collections. Astro's image service controls whether it installs Sharp. Install
`@astrojs/check` and `typescript` in your site to run Astro diagnostics.
