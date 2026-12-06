// Content-contract factories for the consumer's src/content.config.ts.
// The internal id encodes storageId::urlSlug so path identity survives a slug edit
// even though Astro's public collection entry does not expose filePath.
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { slugify } from "./slug.js";

function localeOfEntry(entry, { locales, defaultLocale }) {
  const first = slugify(entry.replaceAll("\\", "/").split("/")[0]);
  return locales.includes(first) && first !== defaultLocale ? first : defaultLocale;
}

export function makeGenerateId({ locales, defaultLocale }) {
  return ({ entry, data }) => {
    const locale = localeOfEntry(entry, { locales, defaultLocale });
    const withoutExt = entry.replace(/\.(md|mdx|markdown)$/i, "");
    const segments = withoutExt.split("/").filter((segment) => segment !== "index");
    const firstNorm = segments.length > 0 ? slugify(segments[0]) : "";
    const scoped = segments.length > 1 && locales.includes(firstNorm) && firstNorm !== defaultLocale ? segments.slice(1) : segments;
    const storageBase = scoped.map(slugify).filter(Boolean).join("/");
    if (!storageBase) {
      throw new Error(`[CONTENT_EMPTY_SLUG] entry=${entry} fix=rename the file or set a frontmatter slug`);
    }
    const storageId = locale === defaultLocale ? storageBase : `${locale}/${storageBase}`;
    const urlSlug = data.slug ? String(data.slug) : storageBase;
    return `${storageId}::${urlSlug}`;
  };
}

export function postSchema() {
  return ({ image }) =>
    z
      .strictObject({
        title: z.string().min(1),
        published: z.string(),
        updated: z.string().optional(),
        expiresAt: z.string().optional(),
        draft: z.boolean().default(false),
        private: z.boolean().default(false),
        unlisted: z.boolean().default(false),
        noindex: z.boolean().default(false),
        id: z.string().optional(),
        declaredId: z.string().optional(),
        slug: z.string().optional(),
        translationKey: z.string().optional(),
        tags: z.array(z.string()).default([]),
        description: z.string().default(""),
        attachments: z.array(z.string()).optional(),
        image: image().optional(),
      })
      .transform((data) => ({
        ...data,
        // Internal declaredId derives only from explicit frontmatter id (E-R2-002).
        declaredId: data.id,
      }));
}

export function pageSchema() {
  return z
    .strictObject({
      title: z.string().min(1),
      description: z.string().default(""),
      updated: z.string().optional(),
      slug: z.string().optional(),
      id: z.string().optional(),
      declaredId: z.string().optional(),
      noindex: z.boolean().default(false),
    })
    .transform((data) => ({
      ...data,
      // Internal declaredId derives only from explicit frontmatter id (E-R2-002).
      declaredId: data.id,
    }));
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
