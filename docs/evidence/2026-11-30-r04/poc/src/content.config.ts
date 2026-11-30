import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

// R4 candidate contract: single authoritative schema.
// Derived JSON Schema: `npx astro sync` -> .astro/collections/posts.schema.json
const posts = defineCollection({
	loader: glob({ pattern: "**/*.md", base: "./src/content/posts" }),
	schema: z.strictObject({
		title: z.string().describe("Post title"),
		description: z.string().default("").describe("Summary for SEO/feed/index surfaces"),
		published: z.coerce.date().describe("Publish date, RFC3339"),
		updated: z.coerce.date().optional().describe("Last meaningful content change"),
		draft: z.boolean().default(false).describe("true = excluded from build surfaces"),
		lang: z.string().default("en").describe("BCP47 content language; omitted = site default"),
		translationKey: z.string().optional().describe("Stable identity shared by all translations of one article"),
		tags: z.array(z.string()).default([]),
		category: z.string().default(""),
		image: z.string().default("").describe("Cover, article-relative or site-absolute path"),
		slug: z.string().optional().describe("Overrides the entry id (glob loader reserved field)"),
		password: z.string().default("").describe("Non-empty encrypts the body. SENSITIVE: tools must never echo this value"),
	}),
});

export const collections = { posts };
