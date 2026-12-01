// Disposable Shared PoC candidate (C1). Native Astro integration only:
// injectRoute for every surface, updateConfig for redirect + the config virtual module.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ConfigError, validateOptions } from "./src/config.js";
import { assertContentTree } from "./src/content-tree.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const route = (...parts) => path.join(here, "src/routes", ...parts);

const ROUTES = [
  ["/", "redirect.astro"],
  ["/[locale]", "home.astro"],
  ["/[locale]/posts/[...slug]", "posts.astro"],
  ["/[locale]/tags/[...tag]", "tags.astro"],
  ["/[locale]/archive/[...page]", "archive.astro"],
  ["/[locale]/[...page]", "page.astro"],
  ["/[locale]/sitemap.xml", "sitemap.js"],
  ["/[locale]/rss.xml", "rss.js"],
  ["/[locale]/atom.xml", "atom.js"],
  ["/[locale]/llms.txt", "llms.js"],
  ["/[locale]/llms-full.txt", "llms-full.js"],
  ["/[locale]/posts/[...slug].md", "mirror.js"],
];

export default function suntoryTheme(rawOptions = {}) {
  const options = validateOptions(rawOptions);
  return {
    name: "suntory-theme",
    hooks: {
      "astro:config:setup": ({ config, injectRoute, updateConfig, logger }) => {
        if (!config.site) {
          throw new ConfigError(
            "CONFIG_SITE_REQUIRED",
            "site",
            "absolute site URL",
            null,
            "set site in astro.config.mjs; sitemap, feeds and canonical URLs require it",
          );
        }

        for (const message of options.deprecations) logger.warn(message);

        const serialized = JSON.stringify({
          ...options,
          site: new URL(String(config.site)).href,
          base: config.base,
        });

        updateConfig({
          // The redirect is a route, not config.redirects: Astro's redirects ignore base.
          vite: {
            plugins: [
              {
                name: "suntory-theme:config",
                resolveId(id) {
                  if (id === "suntory-theme:config") return "\0suntory-theme:config";
                },
                load(id) {
                  if (id === "\0suntory-theme:config") return `export default ${serialized};`;
                },
              },
            ],
          },
        });

        assertContentTree({
          root: fileURLToPath(config.root),
          locales: options.locales,
          defaultLocale: options.defaultLocale,
        });

        for (const [pattern, file] of ROUTES) {
          injectRoute({ pattern, entrypoint: route(file), prerender: true });
        }
        logger.info(`suntory-theme ${options.version}: injected ${ROUTES.length} routes`);
      },
    },
  };
}
