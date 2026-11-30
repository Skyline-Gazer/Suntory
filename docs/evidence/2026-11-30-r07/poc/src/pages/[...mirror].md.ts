import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection } from "astro:content";
import {
  cleanMarkdown, eligiblePostsFor, generateMirror, makeCtx,
  mirrorPathForHtmlPath, postHtmlPath, resolveLocale, type ExportContext,
} from "../utils/llms-export";
import { ABOUT_HTML_PATH, ABOUT_MD } from "../utils/static-pages";

/** Mirrors exist ONLY for LLM-export-eligible content (D4): HTML pages are
 * independent and remain published for encrypted/noindex/blocklisted posts. */
const ctx: ExportContext = makeCtx();
const MIRRORS = ctx.prefixDefaultLocale ? ["en/about/index"] : ["about/index"];
const aboutHtmlPath = ctx.prefixDefaultLocale ? "/en/about/" : ABOUT_HTML_PATH;

export const getStaticPaths: GetStaticPaths = async () => {
  if (process.env.POIC_DISABLE === "1") return [];
  const all = await getCollection("posts");
  const paths = eligiblePostsFor(all, ctx.defaultLocale, ctx)
    .map((p) => {
      const { locale, slug } = resolveLocale(p.id, ctx);
      return mirrorPathForHtmlPath(postHtmlPath(slug, locale, ctx)).replace(/^\/|\.md$/g, "");
    });
  for (const l of ctx.locales) {
    eligiblePostsFor(all, l, ctx).forEach((p) => {
      const { locale, slug } = resolveLocale(p.id, ctx);
      paths.push(mirrorPathForHtmlPath(postHtmlPath(slug, locale, ctx)).replace(/^\/|\.md$/g, ""));
    });
  }
  return [...MIRRORS, ...paths].map((mirror) => ({ params: { mirror } }));
};

function staticMirror(canonicalHtmlPath: string, markdown: string): string {
  const base = `${ctx.siteUrl}${ctx.basePath}`;
  return [
    "<!--", `canonical: ${base}${canonicalHtmlPath}`,
    `llms-index: ${base}${ctx.prefixDefaultLocale ? "/en" : ""}/llms.txt`, "-->", "",
  ].join("\n") + cleanMarkdown(markdown) + "\n";
}

export const GET: APIRoute = async ({ params }) => {
  const mirror = `/${params.mirror}.md`;
  if (mirror === mirrorPathForHtmlPath(aboutHtmlPath)) {
    return new Response(staticMirror(aboutHtmlPath, ABOUT_MD), {
      headers: { "Content-Type": "text/markdown; charset=utf-8" },
    });
  }
  const all = await getCollection("posts");
  const post = all.find((p) => mirrorPathForHtmlPath(
    postHtmlPath(resolveLocale(p.id, ctx).slug, resolveLocale(p.id, ctx).locale, ctx),
  ) === mirror);
  if (!post) return new Response("Not Found", { status: 404 });
  return new Response(generateMirror(post, ctx), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });
};
