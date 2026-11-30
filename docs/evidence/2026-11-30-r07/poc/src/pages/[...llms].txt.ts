import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection } from "astro:content";
import {
  eligiblePostsFor,
  generateFull,
  generateIndex,
  type ExportContext,
  type StaticIndexPage,
} from "../utils/llms-export";

/**
 * One endpoint emits EVERY llms.txt and llms-full.txt (all locales):
 *   /llms.txt  /llms-full.txt            — default locale (unprefixed)
 *   /ja/llms.txt  /ja/llms-full.txt      — locale-scoped equivalents
 * Astro i18n routing (prefixDefaultLocale: false) puts the default locale at
 * the root; non-default locales live in their folders. No implicit mixing:
 * each aggregate holds exactly one locale's eligible public content.
 */
export const getStaticPaths: GetStaticPaths = async () => {
  if (process.env.POIC_DISABLE === "1") return [];
  const files: { params: { llms: string } }[] = [];
  for (const f of ["llms", "llms-full", "ja/llms", "ja/llms-full"]) {
    files.push({ params: { llms: f } });
  }
  return files;
};

const ctx: ExportContext = {
  siteUrl: "https://example.com",
  basePath: import.meta.env.BASE_URL.replace(/\/$/, ""),
  defaultLocale: "en",
  locales: ["ja"],
  now: new Date(),
  indexDescriptionMaxLength: 200,
  excludeTags: ["secret", "private"],
  excludeCategories: [],
};

const SITE_TITLE = "R7 PoC Site";
const SITE_SUMMARY = "Multilingual blog PoC for the LLM Content Export contract.";

const CORE_PAGES: Record<string, StaticIndexPage[]> = {
  en: [
    { title: "Home", htmlPath: "/", description: "Site home and latest articles.", mirrored: false },
    { title: "About", htmlPath: "/about/", description: "About this site.", mirrored: true },
  ],
  ja: [
    { title: "ホーム", htmlPath: "/ja/", description: "サイトのホーム。", mirrored: false },
  ],
};

export const GET: APIRoute = async ({ params }) => {
  if (process.env.POIC_404MODE === "1") {
    return new Response("Not Found", { status: 404 });
  }
  const file = params.llms ?? "";
  const isFull = file.endsWith("llms-full");
  const locale = file.startsWith("ja/") ? "ja" : ctx.defaultLocale;

  const all = await getCollection("posts");
  const posts = eligiblePostsFor(all, locale, ctx);

  const body = isFull
    ? generateFull({ ctx, locale, siteTitle: SITE_TITLE, summary: SITE_SUMMARY, posts })
    : generateIndex({
        ctx,
        locale,
        siteTitle: locale === "en" ? SITE_TITLE : `${SITE_TITLE}（日本語）`,
        summary: SITE_SUMMARY,
        corePages: CORE_PAGES[locale] ?? [],
        posts,
      });

  return new Response(body, {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
};

// keep resolver import referenced for contract completeness
