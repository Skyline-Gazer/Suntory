// R1 PoC: canonical content-contract helper for the consumer's src/content.config.ts.
// Locale roots: files under content/posts/<locale>/ belong to that locale; default locale lives at the root.
// The id (=> URL slug) keeps the non-default locale prefix (/posts/ja/hello-world/) so cross-locale
// slugs never collide; URL topology re-policy is R2's decision (single generateId choke point).
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import githubSlugger from "github-slugger";


// Mirrors Astro's default generateId, then derives lang from the locale root and
// strips it from the id. frontmatter `slug` still wins (glob loader native behavior).
function makeGenerateId(locales, defaultLocale) {
  // Fresh slugger per entry: a shared instance would dedupe identical slugs across
  // entries (github-slugger appends -1), corrupting locale-root identities.
  return ({ entry, data }) => {
    if (data.slug) return String(data.slug);
    const slugger = new githubSlugger();
    const withoutExt = entry.replace(/\.(md|mdx|markdown)$/i, "");
    const segments = withoutExt.split("/").filter((s) => s !== "index");
    let lang = defaultLocale;
    let scoped = segments;
    if (segments.length > 1 && locales.includes(segments[0])) {
      lang = segments[0];
      scoped = segments.slice(1);
    }
    const slug = scoped.map((s) => slugger.slug(s)).join("/");
    return lang === defaultLocale ? slug : `${lang}/${slug}`;
  };
}

export function postSchema() {
  // Schema as a context function: image() comes from SchemaContext, NOT a virtual-module import.
  // Package-side collection configs must not import "astro:content" (virtual module resolves
  // only inside consumer config scope; see PoC log 02).
  return ({ image }) =>
    z.object({
    title: z.string(),
    // published is also the scheduling gate: hidden on every surface until this instant.
    published: z.coerce.date(),
    updated: z.coerce.date().optional(),
    expiresAt: z.coerce.date().optional(),
    draft: z.boolean().default(false),
    unlisted: z.boolean().default(false),
    noindex: z.boolean().default(false),
    password: z.string().default(""),
    lang: z.string().default(""),
    slug: z.string().optional(),
    translationKey: z.string().optional(),
    tags: z.array(z.string()).default([]),
    description: z.string().default(""),
    // Native astro:assets schema helper: resolves + validates relative frontmatter images,
    // fails the build with a positional diagnostic when the file is missing.
    image: image().optional(),
  });
}

export function postsCollection({
  contentDir = "./content/posts",
  locales = ["en"],
  defaultLocale = "en",
} = {}) {
  return {
    loader: glob({
      pattern: "**/*.{md,mdx}",
      base: contentDir,
      generateId: makeGenerateId(locales, defaultLocale),
    }),
    schema: postSchema(),
  };
}
