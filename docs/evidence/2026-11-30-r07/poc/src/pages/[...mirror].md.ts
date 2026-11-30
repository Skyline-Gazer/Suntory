import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection } from "astro:content";
import {
  cleanMarkdown,
  eligibility,
  generateMirror,
  mirrorPathForHtmlPath,
  postHtmlPath,
  resolveLocale,
  type ExportContext,
} from "../utils/llms-export";
import { ABOUT_HTML_PATH, ABOUT_MD } from "../utils/static-pages";

/** One ctx factory so every call site shares the same contract values. */
function makeCtx(): ExportContext {
  return {
    siteUrl: "https://example.com",
    basePath: import.meta.env.BASE_URL.replace(/\/$/, ""),
    defaultLocale: "en",
    locales: ["ja"],
    now: new Date(),
    indexDescriptionMaxLength: 200,
    excludeTags: ["secret", "private"],
    excludeCategories: [],
  };
}

const MIRRORS = ["about/index"];

export const getStaticPaths: GetStaticPaths = async () => {
  if (process.env.POIC_DISABLE === "1") return [];
  const ctx = makeCtx();
  const all = await getCollection("posts");
  const paths = all
    .filter((post) => eligibility(post, ctx).eligible)
    .map((post) => {
      const { locale, slug } = resolveLocale(post.id, ctx);
      const mirror = mirrorPathForHtmlPath(postHtmlPath(slug, locale, ctx));
      return mirror.replace(/^\/|\.md$/g, "");
    });
  return [...MIRRORS, ...paths].map((mirror) => ({ params: { mirror } }));
};

/** Static-page mirrors reuse the exact same head/body scheme as posts. */
function staticMirror(canonicalHtmlPath: string, markdown: string, ctx: ExportContext): string {
  const head = [
    "<!--",
    `canonical: ${ctx.siteUrl}${ctx.basePath}${canonicalHtmlPath}`,
    `llms-index: ${ctx.siteUrl}${ctx.basePath}/llms.txt`,
    "-->",
    "",
  ].join("\n");
  return `${head}${cleanMarkdown(markdown)}\n`;
}

export const GET: APIRoute = async ({ params }) => {
  const ctx = makeCtx();
  const mirror = `/${params.mirror}.md`;
  if (mirror === mirrorPathForHtmlPath(ABOUT_HTML_PATH)) {
    return new Response(staticMirror(ABOUT_HTML_PATH, ABOUT_MD, ctx), {
      headers: { "Content-Type": "text/markdown; charset=utf-8" },
    });
  }
  const all = await getCollection("posts");
  const post = all.find((p) => {
    if (!eligibility(p, ctx).eligible) return false;
    const { locale, slug } = resolveLocale(p.id, ctx);
    return mirrorPathForHtmlPath(postHtmlPath(slug, locale, ctx)) === mirror;
  });
  if (!post) return new Response("Not Found", { status: 404 });
  return new Response(generateMirror(post, ctx), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
};
