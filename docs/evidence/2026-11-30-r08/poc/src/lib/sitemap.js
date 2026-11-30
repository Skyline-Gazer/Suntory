// Eligibility + locale map consumed by the sitemap integration. All decisions
// derive from the shared model — no path guessing (R8-D7).
import { ENTRIES, LOCALES, builds, indexable, pagePath } from "../data/posts.js";

const BASE = process.env.POC_BASE || "/";

function fullUrl(path) {
	const normalized = BASE.endsWith("/") ? BASE : `${BASE}/`;
	return new URL(normalized.replace(/^\//, "") + path.replace(/^\//, ""), "https://poc.example.com").href;
}

const ELIGIBLE_PATHS = new Set(ENTRIES.filter((e) => builds(e) && indexable(e)).map((e) => fullUrl(pagePath(e))));
const INELIGIBLE_PATHS = new Set(ENTRIES.filter((e) => builds(e) && !indexable(e)).map((e) => fullUrl(pagePath(e))));

/** filter(): drops drafts (never built), noindex + encrypted pages (built but not indexable). */
export function sitemapFilter(page) {
	if (INELIGIBLE_PATHS.has(page)) return false;
	return true;
}

export const sitemapI18nMap = {
	defaultLocale: "en",
	locales: Object.fromEntries(Object.keys(LOCALES).map((l) => [l, LOCALES[l].hreflang])),
};

export { fullUrl };
