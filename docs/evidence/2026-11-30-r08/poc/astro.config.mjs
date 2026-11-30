import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

// POC_SITEMAP_MODE: native-i18n | serialize-links | per-locale
// POC_BASE: e.g. /blog/ (base-path variant)
// POC_RENAME=1: rename fixture slug (GUID stability variant E)
const mode = process.env.POC_SITEMAP_MODE || "native-i18n";
const base = process.env.POC_BASE || undefined;

const { sitemapFilter, sitemapI18nMap } = await import("./src/lib/sitemap.js");

const integrations = [];
if (mode === "native-i18n") {
	integrations.push(sitemap({ i18n: sitemapI18nMap, filter: sitemapFilter }));
} else if (mode === "serialize-links") {
	const { serializeLinks } = await import("./src/lib/sitemap-serialize.js");
	integrations.push(sitemap({ serialize: serializeLinks, filter: sitemapFilter }));
} else if (mode === "per-locale") {
	const { perLocaleIntegrations } = await import("./src/lib/per-locale-sitemap.js");
	integrations.push(...perLocaleIntegrations);
}

export default defineConfig({
	site: "https://poc.example.com",
	...(base ? { base } : {}),
	trailingSlash: "always",
	integrations,
	i18n: {
		defaultLocale: "en",
		locales: ["en", "ja", "zh-cn", "fr"],
		routing: { prefixDefaultLocale: false },
	},
});
