// The consumer owns content.config.ts. The theme supplies collection factories pointed
// at the consumer's content directories; no content ever lives in the package.
import { defineCollection } from "astro:content";
import { file } from "astro/loaders";
import { pagesCollection, postsCollection } from "suntory-theme/collections";

const locales = ["en", "ja"];
const defaultLocale = "en";

export const collections = {
  posts: defineCollection(postsCollection({ locales, defaultLocale })),
  pages: defineCollection(pagesCollection({ locales, defaultLocale })),
  links: defineCollection({ loader: file("content/data/links.json") }),
};
