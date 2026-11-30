import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

// POC_SITEMAP_MODE: native-i18n | serialize-links | per-locale
// POC_BASE: e.g. /blog/ for the base-path variant.
const mode = process.env.POC_SITEMAP_MODE || "native-i18n";
const base = process.env.POC_BASE || undefined;

const serialize = mode === "serialize-links"
	? async (item) => {
			const { serializeLinks } = await import("./src/lib/sitemap-serialize.js");
			return serializeLinks(item);
		}
	: undefined;

const integrations = [
	sitemap({
		...(mode === "native-i18n"
			? { i18n: { defaultLocale: "en", locales: { en: "en", ja: "ja", "zh-cn": "zh-Hans", fr: "fr" } } }
			: {}),
		...(serialize ? { serialize } : {}),
	}),
];

if (mode === "per-locale") {
	integrations.length = 0;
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
