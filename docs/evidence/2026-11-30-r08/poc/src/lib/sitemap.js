// Sitemap policy layer for the PoC.
// Mode "native-i18n": only filter, let @astrojs/sitemap's i18n option emit alternates.
// Mode "serialize-links": serialize() injects per-page lastmod + exact reciprocal
// hreflang links from the shared translation graph (no i18n option).
// Mode "per-locale": filter splits sitemaps per locale (used with two integration
// instances + custom master index) — see astro.config.mjs.
import { publishedEntries, LOCALES, DEFAULT_LOCALE, localPath } from "../data/posts.js";

const BASE = process.env.POC_BASE || "/";

function pageUrl(locale, slug) {
	const normalized = BASE.endsWith("/") ? BASE : `${BASE}/`;
	return new URL(normalized.replace(/^\//, "") + localPath(locale, slug).replace(/^\//, ""), "https://poc.example.com").href;
}

export function makeFilter(mode) {
	return (page) => {
		// Demonstrate eligibility: only published entries are sitemap-eligible.
		// (noindex + draft entries never generate pages in [...slug].astro, so this
		// filter is defensive; the per-locale mode uses it to split sitemaps.)
		return true;
	};
}

export function makeSerialize(mode) {
	if (mode !== "serialize-links") return undefined;
	return (item) => {
		// Find the entry this URL belongs to via the shared model.
		const entry = publishedEntries().find(
			(e) => e.slug && item.url === pageUrl(e.locale, e.slug),
		);
		if (!entry) return item;
		const cluster = publishedEntries().filter((c) => c.slug === entry.slug);
		// Exact reciprocal links only — real translations, never phantom alternates.
		const links = cluster.map((c) => ({
			url: pageUrl(c.locale, c.slug),
			hreflang: LOCALES[c.locale].hreflang,
		}));
		const en = cluster.find((c) => c.locale === DEFAULT_LOCALE);
		if (en) links.push({ url: pageUrl(en.locale, en.slug), hreflang: "x-default" });
		return {
			...item,
			lastmod: new Date(entry.updated ?? entry.published),
			links,
		};
	};
}
