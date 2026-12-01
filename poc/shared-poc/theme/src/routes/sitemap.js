import { getCollection } from "astro:content";
import { localeFromId, stripLocale, translationsOf } from "../i18n.js";
import { eligible, selectPosts } from "../lifecycle.js";
import { config, lifecycleContext } from "../runtime.js";
import { slugify } from "../slug.js";
import { absolute } from "../url.js";
import { esc } from "../xml.js";

export async function getStaticPaths() {
  return config.locales.map((locale) => ({ params: { locale }, props: { locale } }));
}

export async function GET({ props }) {
  const { locale } = props;
  const context = lifecycleContext();
  const all = await getCollection("posts");
  const posts = selectPosts(
    all.filter((post) => localeFromId(post.id, config) === locale),
    context,
    "indexed",
  );
  const pages = (await getCollection("pages")).filter(
    (page) => localeFromId(page.id, config) === locale && !page.data.noindex,
  );

  const urls = [];
  urls.push({
    loc: absolute(`/${locale}/`),
    alternates: config.locales.map((value) => ({ hreflang: value, href: absolute(`/${value}/`) })),
  });
  urls.push({ loc: absolute(`/${locale}/archive/`) });

  const terms = new Set();
  for (const post of posts) for (const tag of post.data.tags) terms.add(slugify(tag));
  for (const term of [...terms].sort()) urls.push({ loc: absolute(`/${locale}/tags/${term}/`) });

  for (const post of posts) {
    const translations = translationsOf(post, all, config).filter((entry) => eligible(entry.data, context).indexed);
    urls.push({
      loc: absolute(`/${locale}/posts/${stripLocale(post.id, config)}/`),
      lastmod: (post.data.updated ?? post.data.published).toISOString(),
      alternates: translations.map((entry) => ({
        hreflang: localeFromId(entry.id, config),
        href: absolute(`/${localeFromId(entry.id, config)}/posts/${stripLocale(entry.id, config)}/`),
      })),
    });
  }

  for (const page of pages) {
    urls.push({
      loc: absolute(`/${locale}/${stripLocale(page.id, config)}/`),
      lastmod: page.data.updated?.toISOString(),
    });
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls
  .map(
    (url) =>
      `  <url><loc>${esc(url.loc)}</loc>${url.lastmod ? `<lastmod>${esc(url.lastmod)}</lastmod>` : ""}${(url.alternates ?? [])
        .map((alternate) => `<xhtml:link rel="alternate" hreflang="${esc(alternate.hreflang)}" href="${esc(alternate.href)}"/>`)
        .join("")}</url>`,
  )
  .join("\n")}
</urlset>
`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}
