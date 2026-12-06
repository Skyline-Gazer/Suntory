// Disposable Shared PoC candidate C1 successor. The integration reads the site-owned
// YAML config in Node and exposes only a default-deny public projection to routes.
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ConfigError, loadSiteConfig, publicProjection, redact } from "./src/config.js";
import { assertContentTree } from "./src/content-tree.js";
import { suntoryConfigServerBoundary } from "./src/server-boundary.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const route = (...parts) => path.join(here, "src/routes", ...parts);

const DEFAULT_ROUTES = [
  ["/[...path]", "default/[...path].astro"],
  ["/sitemap.xml", "default/sitemap.xml.js"],
  ["/rss.xml", "default/rss.xml.js"],
  ["/atom.xml", "default/atom.xml.js"],
  ["/llms.txt", "default/llms.txt.js"],
  ["/llms-full.txt", "default/llms-full.txt.js"],
  ["/posts/[...slug].md", "default/posts/[...slug].md.js"],
  ["/index-export.json", "default/index-export.json.js"],
];

const LOCALE_ROUTES = [
  ["/[locale]/[...path]", "locale/[locale]/[...path].astro"],
  ["/[locale]/sitemap.xml", "locale/[locale]/sitemap.xml.js"],
  ["/[locale]/rss.xml", "locale/[locale]/rss.xml.js"],
  ["/[locale]/atom.xml", "locale/[locale]/atom.xml.js"],
  ["/[locale]/llms.txt", "locale/[locale]/llms.txt.js"],
  ["/[locale]/llms-full.txt", "locale/[locale]/llms-full.txt.js"],
  ["/[locale]/posts/[...slug].md", "locale/[locale]/posts/[...slug].md.js"],
  ["/[locale]/index-export.json", "locale/[locale]/index-export.json.js"],
];

export default function suntoryTheme(rawOptions = {}) {
  if (rawOptions === null || typeof rawOptions !== "object" || Array.isArray(rawOptions)) {
    throw new ConfigError("CONFIG_TYPE", { file: "astro.config.mjs", path: "suntoryTheme", expected: "object", receivedType: redact(rawOptions), fix: "pass { configFile }" });
  }
  for (const key of Object.keys(rawOptions)) {
    if (key !== "configFile") {
      throw new ConfigError("CONFIG_UNKNOWN_KEY", { file: "astro.config.mjs", path: `suntoryTheme.${key}`, expected: "configFile", receivedType: redact(rawOptions[key]), fix: "remove the unknown option; values are redacted" });
    }
  }
  const configFile = rawOptions.configFile ?? "suntory.config.yaml";
  if (typeof configFile !== "string" || configFile.trim() === "") {
    throw new ConfigError("CONFIG_FILE", { file: "astro.config.mjs", path: "suntoryTheme.configFile", expected: "non-empty relative path", receivedType: redact(configFile), fix: "use e.g. suntory.config.yaml" });
  }

  return {
    name: "suntory-theme",
    hooks: {
      "astro:config:setup": ({ config, command, injectRoute, updateConfig, logger }) => {
        if (!config.site) {
          throw new ConfigError("CONFIG_SITE_REQUIRED", { file: "astro.config.mjs", path: "site", expected: "absolute site URL", receivedType: "absent", fix: "set site; sitemap, feeds and canonical URLs require it" });
        }

        const root = fileURLToPath(config.root);
        const siteConfig = loadSiteConfig({ root, configFile, env: process.env });
        const tree = assertContentTree({ root, config: siteConfig });
        for (const deprecation of siteConfig.deprecations ?? []) logger.warn(deprecation);
        for (const warning of tree.warnings) logger.warn(warning);

        const projection = publicProjection(siteConfig, {
          site: new URL(String(config.site)).href,
          base: config.base,
          isProd: command === "build" || command === "preview",
        });
        const serialized = JSON.stringify(projection);

        updateConfig({
          vite: {
            plugins: [
              suntoryConfigServerBoundary(),
              {
                name: "suntory-theme:public",
                resolveId(id) {
                  if (id === "suntory-theme:public") return "\0suntory-theme:public";
                },
                load(id) {
                  if (id === "\0suntory-theme:public") return `export default ${serialized};`;
                },
              },
            ],
          },
        });

        for (const [pattern, file] of [...DEFAULT_ROUTES, ...LOCALE_ROUTES]) {
          injectRoute({ pattern, entrypoint: route(file), prerender: true });
        }
        logger.info(`suntory-theme 0.0.0-poc.5: ${tree.files} posts, ${tree.ids} url ids, ${DEFAULT_ROUTES.length + LOCALE_ROUTES.length} routes`);
      },
    },
  };
}
