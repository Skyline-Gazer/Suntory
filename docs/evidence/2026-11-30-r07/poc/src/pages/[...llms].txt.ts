import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection } from "astro:content";
import {
  eligiblePostsFor, generateFull, generateIndex, generateRootDiscovery,
  makeCtx, type ExportContext, type StaticIndexPage,
} from "../utils/llms-export";

/**
 * One endpoint emits every llms.txt / llms-full.txt for every configured locale.
 * Unprefixed default (prefixDefaultLocale=false): /llms.txt, /llms-full.txt, /ja/...
 * Prefixed default (prefixDefaultLocale=true): /llms.txt is a DISCOVERY-ONLY
 * index; default locale exports move to /en/llms.txt + /en/llms-full.txt.
 * No implicit language mixing in either mode.
 */
const ctx: ExportContext = makeCtx();
const SITE_TITLE = "R7 PoC Site";
const SITE_SUMMARY = "Multilingual blog PoC for the LLM Content Export contract.";
const CORE_PAGES: Record<string, StaticIndexPage[]> = {
  en: ctx.prefixDefaultLocale
    ? [{ title: "About", htmlPath: "/en/about/", description: "About this site.", mirrored: true }]
    : [{ title: "Home", htmlPath: "/", description: "Site home.", mirrored: false },
       { title: "About", htmlPath: "/about/", description: "About this site.", mirrored: true }],
  ja: [{ title: "ホーム", htmlPath: "/ja/", description: "サイトのホーム。", mirrored: false }],
};

export const getStaticPaths: GetStaticPaths = async () => {
  if (process.env.POIC_DISABLE === "1") return [];
  const files = ctx.prefixDefaultLocale
    ? ["llms", "en/llms", "en/llms-full", "ja/llms", "ja/llms-full"]
    : ["llms", "llms-full", "ja/llms", "ja/llms-full"];
  return files.map((llms) => ({ params: { llms } }));
};

export const GET: APIRoute = async ({ params }) => {
  if (process.env.POIC_404MODE === "1") return new Response("Not Found", { status: 404 });
  const file = params.llms ?? "";
  const isFull = file.endsWith("llms-full");
  const locale = file.startsWith("en/") ? "en" : file.startsWith("ja/") ? "ja" : ctx.defaultLocale;
  const isRootDiscovery = ctx.prefixDefaultLocale && !file.includes("/") && !isFull;

  const all = await getCollection("posts");
  const posts = eligiblePostsFor(all, locale, ctx);
  let body: string;
  if (isRootDiscovery) {
    body = generateRootDiscovery({ ctx, siteTitle: SITE_TITLE, summary: SITE_SUMMARY });
  } else if (isFull) {
    body = generateFull({ ctx, locale, siteTitle: SITE_TITLE, summary: SITE_SUMMARY, posts });
  } else {
    body = generateIndex({
      ctx, locale,
      siteTitle: locale === "en" ? SITE_TITLE : `${SITE_TITLE}（日本語）`,
      summary: SITE_SUMMARY, corePages: CORE_PAGES[locale] ?? [], posts,
    });
  }
  return new Response(body, { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
};
