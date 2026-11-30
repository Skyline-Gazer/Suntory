// serialize-links mode: per-page lastmod + exact reciprocal hreflang links
// derived from the shared model (runs inside the sitemap integration).
import { publishedEntries, LOCALES, DEFAULT_LOCALE, localPath } from "../data/posts.js";

const BASE = process.env.POC_BASE || "/";

function pageUrl(locale, slug) {
	const normalized = BASE.endsWith("/") ? BASE : `${BASE}/`;
	return new URL(
		normalized.replace(/^\//, "") + localPath(locale, slug).replace(/^\//, ""),
		"https://poc.example.com",
	).href;
}

export function serializeLinks(item) {
	const entry = publishedEntries().find((e) => item.url === pageUrl(e.locale, e.slug));
	if (!entry) return item;
	const cluster = publishedEntries().filter((c) => c.slug === entry.slug);
	const links = cluster.map((c) => ({
		url: pageUrl(c.locale, c.slug),
		hreflang: LOCALES[c.locale].hreflang,
	}));
	const en = cluster.find((c) => c.locale === DEFAULT_LOCALE);
	if (en) links.push({ url: pageUrl(en.locale, en.slug), hreflang: "x-default" });
	return { ...item, lastmod: new Date(entry.updated ?? entry.published), links };
}
