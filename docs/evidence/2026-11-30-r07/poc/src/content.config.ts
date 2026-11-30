import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const posts = defineCollection({
  loader: glob({ base: "./src/content/posts", pattern: "**/*.{md,mdx}" }),
  schema: z.object({
    title: z.string(),
    published: z.coerce.date(),
    updated: z.coerce.date().optional(),
    draft: z.boolean().optional().default(false),
    description: z.string().optional().default(""),
    tags: z.array(z.string()).optional().default([]),
    category: z.string().optional().default(""),
    lang: z.string().optional().default(""),
    /** encrypted content: password lives only in frontmatter; body must never be emitted */
    encrypted: z.boolean().optional().default(false),
    password: z.union([z.string(), z.number()]).optional(),
    passwordHint: z.string().optional().default(""),
    /** scheduled publication: eligible only once build-time now() passes date */
    publishedAt: z.coerce.date().optional(),
    expiredAt: z.coerce.date().optional(),
    unlisted: z.boolean().optional().default(false),
    noindex: z.boolean().optional().default(false),
    /** translation identity across locales */
    translationKey: z.string().optional(),
    permalink: z.string().optional(),
    alias: z.string().optional(),
  }),
});
export const collections = { posts };
