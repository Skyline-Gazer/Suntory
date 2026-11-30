import { LOCALES, ENTRIES, builds, indexable, pagePath, localPath } from "../data/posts.js";
// each with the shared eligibility filter (PoC variant D).
import sitemap from "@astrojs/sitemap";

const BASE = process.env.POC_BASE || "/";

function fullUrl(path) {
	const normalized = BASE.endsWith("/") ? BASE : `${BASE}/`;
	return new URL(normalized.replace(/^\//, "") + path.replace(/^\//, ""), "https://poc.example.com").href;
}

function localeOfPath(url, locale) {
	const prefix = LOCALES[locale].prefix;
	return prefix ? url.includes(`/${prefix}/`) : !Object.values(LOCALES).some((m) => m.prefix && url.includes(`/${m.prefix}/`));
}

export const perLocaleIntegrations = Object.keys(LOCALES).map((locale) =>
	sitemap({
		filenameBase: `sitemap-${locale}`,
		filter: (page) => {
			if (!localeOfPath(page, locale)) return false;
			const isHome = page === fullUrl(localPath(locale, ""));
			const eligible = ENTRIES.some(
				(e) => builds(e) && indexable(e) && e.locale === locale && page === fullUrl(pagePath(e)),
			);
			return eligible || isHome;
		},
	}),
);
