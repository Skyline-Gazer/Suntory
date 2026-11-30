// serialize-links mode: per-page lastmod + exact reciprocal hreflang links from
// the translation GRAPH (translationKey), not URL path shape.
import { ENTRIES, LOCALES, DEFAULT_LOCALE, clusterFor, pagePath, indexable, builds } from "../data/posts.js";

const BASE = process.env.POC_BASE || "/";

function fullUrl(path) {
	const normalized = BASE.endsWith("/") ? BASE : `${BASE}/`;
	return new URL(normalized.replace(/^\//, "") + path.replace(/^\//, ""), "https://poc.example.com").href;
}

const BY_URL = new Map(
	ENTRIES.filter((e) => builds(e) && indexable(e)).map((e) => [fullUrl(pagePath(e)), e]),
);

export function serializeLinks(item) {
	const entry = BY_URL.get(item.url);
	if (!entry) return item;
	const cluster = clusterFor(entry);
	const links = cluster.map((c) => ({
		url: fullUrl(pagePath(c)),
		hreflang: LOCALES[c.locale].hreflang,
	}));
	const en = cluster.find((c) => c.locale === DEFAULT_LOCALE);
	if (en && cluster.length > 1) {
		links.push({ url: fullUrl(pagePath(en)), hreflang: "x-default" });
	}
	return { ...item, lastmod: new Date(entry.updated ?? entry.published), links };
}
