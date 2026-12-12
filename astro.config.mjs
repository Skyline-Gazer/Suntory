import { setMaxListeners } from "node:events";
import { join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import cloudflare from "@astrojs/cloudflare";
import mdx from "@astrojs/mdx";
import svelte from "@astrojs/svelte";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, fontProviders } from "astro/config";
import icon from "astro-icon";
import { legacyGalleryGuard } from "./scripts/lib/legacy-gallery-guard.ts";
import { normalizeBaseUrl } from "./scripts/site-root.ts";
import suntoryTheme from "./src/integration/index";
import {
	themeExpressiveCode,
	themeMarkdown,
} from "./src/integration/theme-markdown.mjs";
import { commentConfig, fontConfig, fontsList, siteConfig } from "./src/config";
import { themeSitemap } from "./src/integration/theme-sitemap.mjs";
import { collectUsedFontCssVars } from "./src/utils/fontHelper";

if (process.env.NODE_ENV === "development") {
	setMaxListeners(20);
}

const basePath = normalizeBaseUrl(process.env.BASE_URL);

const adapter = process.env.CF_WORKERS
	? cloudflare({
			prerenderEnvironment: "node",
		})
	: undefined;

// https://astro.build/config
export default defineConfig({
	site: siteConfig.site_url,

	base: basePath,
	trailingSlash: "always",

	// 字体配置 - 只加载实际使用的字体，跳过未引用的以加快构建
	fonts: (() => {
		// 禁用字体功能时直接返回空数组，跳过 Astro Font API 集成
		if (!fontConfig.enable) return [];

		const used = collectUsedFontCssVars(fontConfig);
		return fontsList
			.filter((f) => used.has(f.cssVariable))
			.map((f) => {
				let provider;
				switch (f.provider) {
					case "google":
						provider = fontProviders.google();
						break;
					case "fontsource":
						provider = fontProviders.fontsource();
						break;
					case "local":
						provider = fontProviders.local();
						break;
					case "bunny":
						provider = fontProviders.bunny();
						break;
					case "fontshare":
						provider = fontProviders.fontshare();
						break;
					case "npm":
						provider = fontProviders.npm();
						break;
					default:
						provider = f.provider;
				}
				return { ...f, provider };
			});
	})(),

	adapter,

	// 图像优化配置
	image: {
		// 组件可自行传入 layout/widths；这里只控制 Markdown 正文图片
		layout: "none",
	},

	integrations: [
		// suntory-theme integration (ICR-OD-05=A attachment publication wiring,
		// L5-WP-11C): publishes leaf-bundle attachments to
		// posts/<qualifiedId>/<reference> at astro:build:done, and enforces
		// the site YAML schema when a consumer carries suntory.config.yaml.
		// This repo keeps its site config in src/config/*.ts and has no
		// suntory.config.yaml, so a resolver shim synthesizes the minimal
		// schema-valid config from src/config (title + site lang); a consumer
		// with a real YAML file passes its own parser instead.
		suntoryTheme({
			parseYaml: () => {
				// siteConfig.lang is SITE_LANG form (zh_CN); the schema wants a
				// lowercase BCP-47 tag (zh-cn).
				const lang = String(siteConfig.lang).toLowerCase().replaceAll("_", "-");
				return {
					site: { title: siteConfig.title },
					locales: { default: lang, supported: [lang] },
				};
			},
		}),
		icon({
			include: {
				"material-symbols": ["*"],
				"fa7-brands": ["*"],
				"fa7-regular": ["*"],
				"fa7-solid": ["*"],
				"simple-icons": ["*"],
				mdi: ["*"],
				mingcute: ["*"],
			},
		}),
		themeExpressiveCode(),
		svelte(),
		themeSitemap(
			fileURLToPath(new URL("./src/content/posts", import.meta.url)),
			basePath,
		),
		legacyGalleryGuard(),
		mdx(),
	],
	markdown: themeMarkdown(),
	vite: {
		plugins: [tailwindcss()],
		server: {
			watch: {
				ignored: ["**/package/**", "**/Firefly-docs/**"],
			},
		},
		resolve: {
			alias: {
				"@rehype-callouts-theme": `rehype-callouts/theme/${siteConfig.post.rehypeCallouts.theme}`,
			},
		},
		build: {
			minify: "esbuild",
			esbuildOptions: {
				minify: true,
				// 删除 debugger 语句；console.log / console.debug 无副作用，未使用返回值时会被 dead code elimination 移除，
				// console.warn / console.error 保留，确保生产环境出错时仍有日志可查
				drop: ["debugger"],
				pure: ["console.log", "console.debug"],
			},
			rollupOptions: {
				onwarn(warning, warn) {
					// temporarily suppress this warning
					if (
						warning.message.includes("is dynamically imported by") &&
						warning.message.includes("but also statically imported by")
					) {
						return;
					}
					warn(warning);
				},
			},
			// CSS 优化
			cssCodeSplit: true,
			cssMinify: "esbuild",
			assetsInlineLimit: 4096,
		},
	},
});
