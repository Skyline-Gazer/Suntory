// The consumer owns content.config.ts. The theme supplies collection factories and
// reads the site-owned YAML in Node/build scope; no server config is exposed to routes.
import { defineCollection } from "astro:content";
import { file } from "astro/loaders";
import { pagesCollection, postsCollection } from "suntory-theme/collections";
import { loadSiteConfig } from "suntory-theme/config";

const site = loadSiteConfig();
const locales = site.locales.supported;
const defaultLocale = site.locales.default;

export const collections = {
  posts: defineCollection(postsCollection({ contentDir: site.content.posts, locales, defaultLocale })),
  pages: defineCollection(pagesCollection({ contentDir: site.content.pages, locales, defaultLocale })),
  links: defineCollection({ loader: file("content/data/links.json") }),
};
