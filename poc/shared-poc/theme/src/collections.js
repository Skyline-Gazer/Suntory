// Content-contract factories for the consumer's src/content.config.ts.
// Content stays in the consumer; the package only supplies the loader and schema.
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { slugify } from "./slug.js";

export function makeGenerateId({ locales, defaultLocale }) {
  return ({ entry, data }) => {
    if (data.slug) return String(data.slug);
    const withoutExt = entry.replace(/\.(md|mdx|markdown)$/i, "");
    const segments = withoutExt.split("/").filter((segment) => segment !== "index");
    let lang = defaultLocale;
    let scoped = segments;
    if (segments.length > 1 && locales.includes(segments[0])) {
      lang = segments[0];
      scoped = segments.slice(1);
    }
    const slug = scoped.map(slugify).filter(Boolean).join("/");
    if (!slug) {
      throw new Error(`[CONTENT_EMPTY_SLUG] entry=${entry} fix=rename the file or set a frontmatter slug`);
    }
    return lang === defaultLocale ? slug : `${lang}/${slug}`;
  };
}

export function postSchema() {
  // Context form: image() comes from SchemaContext, not a virtual-module import.
  return ({ image }) =>
    z.strictObject({
      title: z.string().min(1),
      published: z.coerce.date(),
      updated: z.coerce.date().optional(),
      expiresAt: z.coerce.date().optional(),
      draft: z.boolean().default(false),
      unlisted: z.boolean().default(false),
      noindex: z.boolean().default(false),
      password: z.string().default(""),
      lang: z.string().optional(),
      slug: z.string().optional(),
      translationKey: z.string().optional(),
      tags: z.array(z.string()).default([]),
      description: z.string().default(""),
      image: image().optional(),
    });
}

export function pageSchema() {
  return z.strictObject({
    title: z.string().min(1),
    description: z.string().default(""),
    updated: z.coerce.date().optional(),
    slug: z.string().optional(),
    lang: z.string().optional(),
    noindex: z.boolean().default(false),
  });
}

export function postsCollection({ contentDir = "./content/posts", locales = ["en"], defaultLocale = "en" } = {}) {
  return {
    loader: glob({ pattern: "**/*.{md,mdx}", base: contentDir, generateId: makeGenerateId({ locales, defaultLocale }) }),
    schema: postSchema(),
  };
}

export function pagesCollection({ contentDir = "./content/pages", locales = ["en"], defaultLocale = "en" } = {}) {
  return {
    loader: glob({ pattern: "**/*.{md,mdx}", base: contentDir, generateId: makeGenerateId({ locales, defaultLocale }) }),
    schema: pageSchema(),
  };
}
