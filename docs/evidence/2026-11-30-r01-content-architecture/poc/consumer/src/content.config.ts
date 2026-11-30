// The consumer owns content.config.ts. The theme only supplies collection factories
// pointed at the CONSUMER's content directories — content never lives in the package.
import { defineCollection } from "astro:content";
import { file } from "astro/loaders";
import { postsCollection } from "suntory-theme/collections";

export const collections = {
  posts: defineCollection(
    postsCollection({
      contentDir: "./content/posts",
      locales: ["en", "ja"],
      defaultLocale: "en",
    }),
  ),
  // Native file() loader: user data without any theme help.
  links: defineCollection(file("content/data/links.json")),
};
