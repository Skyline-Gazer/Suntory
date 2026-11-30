// R1 PoC: suntory-theme integration stub.
// Native Astro Integration API only: injectRoute + updateConfig (vite alias for user styles).
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const route = (p) => path.join(here, "src/pages", p);

export default function suntoryTheme(options = {}) {
  const styles = options.styles ?? [];
  return {
    name: "suntory-theme",
    hooks: {
      "astro:config:setup": ({ injectRoute, updateConfig, logger }) => {
        injectRoute({
          pattern: "/posts/[...slug]",
          entrypoint: route("posts/[...slug].astro"),
          prerender: true,
        });
        injectRoute({ pattern: "/rss.xml", entrypoint: route("rss.xml.js"), prerender: true });
        injectRoute({ pattern: "/sitemap.xml", entrypoint: route("sitemap.xml.js"), prerender: true });
        injectRoute({ pattern: "/llms.txt", entrypoint: route("llms.txt.js"), prerender: true });
        injectRoute({ pattern: "/llms-full.txt", entrypoint: route("llms-full.txt.js"), prerender: true });

        // User styles: rolldown-vite alias values must be a string, not an array.
        // "suntory-theme:user-styles" re-exports each user stylesheet via @import chains instead.
        updateConfig({
          vite: {
            resolve: {
              alias: {
                "suntory-theme:user-styles": styles.length
                  ? path.resolve(styles[0])
                  : path.join(here, "src/styles/empty.css"),
              },
            },
          },
        });
        logger.info("suntory-theme 0.1.0: content contract routes injected");
      },
    },
  };
}
