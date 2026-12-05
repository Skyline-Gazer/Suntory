import config from "suntory-theme:public";
import { forSurface, loadPages, loadPosts, sortPosts, translationsOf } from "./data.js";
import { indexExportForLocale, stripMarkdownDirectives, uniformFeedUrn } from "./publication.js";
import { formatRfc822, parseInstant } from "./dates.js";
import { absolute, archivePath, localePrefix, pagePath, postPath, tagPath } from "./paths.js";
import { termFor, termIdsOf } from "./taxonomy.js";
import { esc } from "./xml.js";

const XML = { "Content-Type": "application/xml; charset=utf-8" };
const TEXT = { "Content-Type": "text/plain; charset=utf-8" };
const MARKDOWN = { "Content-Type": "text/markdown; charset=utf-8" };
const JSON = { "Content-Type": "application/json; charset=utf-8" };

function instant(value, { endOfDay = false } = {}) {
  return parseInstant(value, { timeZone: config.site.timeZone, endOfDay });
}

function postDate(item, key = "published", endOfDay = false) {
  return instant(item.entry.data[key], { endOfDay });
}

function lastModified(item) {
  return item.entry.data.updated ? postDate(item, "updated") : postDate(item);
}

function localePosts(posts, locale, surface) {
  return forSurface(posts.filter((item) => item.identity.locale === locale), surface);
}

function sitemap(locale, posts, pages) {
  const urls = [];
  urls.push({
    loc: absolute(`${localePrefix(locale)}/`),
    alternates: config.locales.supported.map((value) => ({ hreflang: value, href: absolute(`${localePrefix(value)}/`) })),
  });
  urls.push({ loc: absolute(archivePath(locale, 1)) });

  const terms = new Set();
  for (const item of localePosts(posts, locale, "sitemap")) for (const termId of termIdsOf(item.entry)) terms.add(termId);
  for (const termId of [...terms].sort()) {
    const term = termFor(config, termId, locale);
    urls.push({ loc: absolute(tagPath(locale, term.slug)) });
  }

  for (const item of localePosts(posts, locale, "sitemap")) {
    const alternates = translationsOf(item, posts)
      .filter((candidate) => candidate.publication.sitemap === true)
      .map((candidate) => ({
        hreflang: candidate.identity.locale,
        href: absolute(postPath(candidate)),
      }));
    const defaultVariant = alternates.find((alternate) => alternate.hreflang === config.locales.default);
    if (defaultVariant) alternates.push({ hreflang: "x-default", href: defaultVariant.href });
    urls.push({ loc: absolute(postPath(item)), lastmod: lastModified(item).toISOString(), alternates });
  }

  for (const item of pages.filter((page) => page.identity.locale === locale && page.publication.sitemap === true)) {
    urls.push({
      loc: absolute(pagePath(item)),
      ...(item.entry.data.updated ? { lastmod: instant(item.entry.data.updated).toISOString() } : {}),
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
  return new Response(xml, { headers: XML });
}

function rss(locale, posts) {
  const items = localePosts(posts, locale, "feed").slice(0, config.feeds.maxItems);
  const body = items
    .map(
      (item) => `    <item>
      <title>${esc(item.entry.data.title)}</title>
      <link>${esc(absolute(postPath(item)))}</link>
      <guid isPermaLink="false">${esc(uniformFeedUrn(item.identity))}</guid>
      <pubDate>${esc(formatRfc822(postDate(item)))}</pubDate>
      <description>${esc(item.entry.data.description)}</description>
    </item>`,
    )
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(config.site.title)} (${esc(locale)})</title>
    <link>${esc(absolute(`${localePrefix(locale)}/`))}</link>
    <description>${esc(config.site.description)}</description>
    <language>${esc(locale)}</language>
    <lastBuildDate>${esc(formatRfc822(new Date(config.buildInstant)))}</lastBuildDate>
    <atom:link href="${esc(absolute(`${localePrefix(locale)}/rss.xml`))}" rel="self" type="application/rss+xml"/>
${body}
  </channel>
</rss>
`;
  return new Response(xml, { headers: XML });
}

function atom(locale, posts) {
  const items = localePosts(posts, locale, "feed").slice(0, config.feeds.maxItems);
  const entries = items
    .map(
      (item) => `  <entry>
    <title>${esc(item.entry.data.title)}</title>
    <link href="${esc(absolute(postPath(item)))}"/>
    <id>${esc(uniformFeedUrn(item.identity))}</id>
    <updated>${esc(lastModified(item).toISOString())}</updated>
    <published>${esc(postDate(item).toISOString())}</published>
    <summary>${esc(item.entry.data.description)}</summary>
  </entry>`,
    )
    .join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="${esc(locale)}">
  <title>${esc(config.site.title)} (${esc(locale)})</title>
  <link href="${esc(absolute(`${localePrefix(locale)}/atom.xml`))}" rel="self"/>
  <link href="${esc(absolute(`${localePrefix(locale)}/`))}"/>
  <id>${esc(absolute(`${localePrefix(locale)}/`))}</id>
  <updated>${esc(config.buildInstant)}</updated>
  <subtitle>${esc(config.site.description)}</subtitle>
${entries}
</feed>
`;
  return new Response(xml, { headers: XML });
}

function llms(locale, posts) {
  const items = localePosts(posts, locale, "llms");
  const lines = items.map((item) => `- [${item.entry.data.title}](${absolute(postPath(item))})${item.entry.data.description ? `: ${item.entry.data.description}` : ""}`);
  const body = `# ${config.site.title} (${locale})

> ${config.site.description || "Shared PoC candidate content export"}

## Posts

${lines.join("\n")}
`;
  return new Response(body, { headers: TEXT });
}

function llmsFull(locale, posts) {
  const items = localePosts(posts, locale, "llms");
  const body = items
    .map((item) => `# ${item.entry.data.title}\n\n${absolute(postPath(item))}\n\n${item.entry.body ?? ""}`)
    .join("\n\n---\n\n");
  return new Response(`${body}\n`, { headers: TEXT });
}

export async function respond(kind, locale, params = {}) {
  const resolvedLocale = locale ?? config.locales.default;
  const posts = sortPosts(await loadPosts(config), config);
  const pages = await loadPages(config);
  switch (kind) {
    case "sitemap":
      return sitemap(resolvedLocale, posts, pages);
    case "rss":
      return rss(resolvedLocale, posts);
    case "atom":
      return atom(resolvedLocale, posts);
    case "llms":
      return llms(resolvedLocale, posts);
    case "llms-full":
      return llmsFull(resolvedLocale, posts);
    case "index-export": {
      const records = indexExportForLocale(posts, resolvedLocale, config, (item) => absolute(postPath(item)));
      return new Response(JSON.stringify(records), { headers: JSON });
    }
    case "mirror": {
      const item = posts.find((candidate) => candidate.identity.locale === resolvedLocale && candidate.identity.urlSlug === params.slug);
      if (!item) throw new Error(`[MIRROR_NOT_FOUND] locale=${resolvedLocale} slug=${params.slug} fix=use a mirror-eligible post slug`);
      return new Response(stripMarkdownDirectives(item.entry.body ?? ""), { headers: MARKDOWN });
    }
    default:
      throw new Error(`[SURFACE_UNKNOWN] surface=${kind} fix=use a declared public surface`);
  }
}
