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

  const entries = posts
    .map((post) => {
      const life = eligible(post.data, context);
      const url = absolute(`/${locale}/posts/${stripLocale(post.id, config)}/`);
      const summary = life.protectedMeta ? "" : post.data.description;
      return `  <entry>
    <title>${esc(post.data.title)}</title>
    <link href="${esc(url)}"/>
    <id>${esc(url)}</id>
    <updated>${(post.data.updated ?? post.data.published).toISOString()}</updated>
    <published>${post.data.published.toISOString()}</published>
    <summary>${esc(summary)}</summary>
  </entry>`;
    })
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${esc(locale)}">
  <title>${esc(config.siteTitle)} (${esc(locale)})</title>
  <link href="${esc(absolute(`/${locale}/atom.xml`))}" rel="self"/>
  <link href="${esc(absolute(`/${locale}/`))}"/>
  <id>${esc(absolute(`/${locale}/`))}</id>
  <updated>${posts[0] ? (posts[0].data.updated ?? posts[0].data.published).toISOString() : "1970-01-01T00:00:00.000Z"}</updated>
  <subtitle>${esc(config.siteDescription)}</subtitle>
${entries}
</feed>
`;
  return new Response(xml, { headers: { "Content-Type": "application/atom+xml; charset=utf-8" } });
}
