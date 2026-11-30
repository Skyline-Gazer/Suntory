// per-locale mode: one sitemap integration instance per locale via filenameBase,
// plus a hand-written master sitemap index endpoint and extra index entries.
import { LOCALES, localPath } from "../data/posts.js";
import sitemap from "@astrojs/sitemap";

const BASE = process.env.POC_BASE || "/";

function pageUrl(locale, slug) {
	const normalized = BASE.endsWith("/") ? BASE : `${BASE}/`;
	return new URL(
		normalized.replace(/^\//, "") + localPath(locale, slug).replace(/^\//, ""),
		"https://poc.example.com",
	).href;
}

export const perLocaleIntegrations = Object.entries(LOCALES)
	.filter(([locale, meta]) => meta.prefix !== "" || locale === "en")
	.map(([locale]) =>
		sitemap({
			filenameBase: `sitemap-${locale}`,
			i18n: undefined,
			serialize: (item) => {
				const belongs = locale === "en"
					? !Object.values(LOCALES).some((m) => m.prefix && item.url.includes(`/${m.prefix}/`))
					: item.url.includes(`/${LOCALES[locale].prefix}/`);
				if (!belongs) return undefined;
				return item;
			},
		}),
	);
