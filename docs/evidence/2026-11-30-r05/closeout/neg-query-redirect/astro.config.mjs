import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { taxonomyAliases } from "./src/taxonomy/alias-plugin.ts";

// R05_BASE=blog → base path 变体（D2/D7）；其余环境开关见 registry.ts
const base = process.env.R05_BASE === "blog" ? "/blog" : "/";

export default defineConfig({
	site: "https://example.com",
	base,
	trailingSlash: "always",
	build: { format: "directory" },
	i18n: {
		locales: ["zh", "en", "ja"],
		defaultLocale: "zh",
		routing: { prefixDefaultLocale: false },
	},
	integrations: [
		sitemap({ i18n: { defaultLocale: "zh", locales: { zh: "zh-CN", en: "en", ja: "ja" } } }),
		taxonomyAliases(),
	],
	// (a) 已验证：静态配置 redirect → meta-refresh 桩（非 HTTP 301）
	redirects: {
		"/tags/legacy-ai/": "/tags/ai/",
		"/archive/?tag=ai": "/tags/ai/",
	},
});
