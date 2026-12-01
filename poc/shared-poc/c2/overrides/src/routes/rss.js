import { getCollection } from "astro:content";
import { localeFromId, stripLocale } from "../i18n.js";
import { eligible, selectPosts } from "../lifecycle.js";
import { config, lifecycleContext } from "../runtime.js";
import { absolute } from "../url.js";
import { esc } from "../xml.js";

export async function getStaticPaths() {
  return config.locales.map((locale) => ({ params: { locale }, props: { locale } }));
}

export async function GET({ props }) {
  const { locale } = props;
  const context = lifecycleContext();
  const posts = selectPosts(
    (await getCollection("posts")).filter((post) => localeFromId(post.id, config) === locale),
    context,
    "listed",
  ).slice(0, config.feedLimit);

  const items = posts
    .map((post) => {
      const life = eligible(post.data, context);
      const url = absolute(`/${locale}/posts/${stripLocale(post.id, config)}/`);
      const description = life.protectedMeta ? "" : post.data.description;
      return `    <item>
      <title>${esc(post.data.title)}</title>
      <link>${esc(url)}</link>
      <guid isPermaLink="true">${esc(url)}</guid>
      <pubDate>${post.data.published.toUTCString()}</pubDate>
      <description>${esc(description)}</description>
    </item>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(config.siteTitle)} (${esc(locale)})</title>
    <link>${esc(absolute(`/${locale}/`))}</link>
    <description>${esc(config.siteDescription)}</description>
    <language>${esc(locale)}</language>
    <atom:link href="${esc(absolute(`/${locale}/rss.xml`))}" rel="self" type="application/rss+xml"/>
${items}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
