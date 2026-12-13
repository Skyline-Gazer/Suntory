import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import sitemap from "@astrojs/sitemap";
import { parseFrontmatter } from "astro/markdown";
import { fromHtml } from "hast-util-from-html";
import { siteConfig } from "../config";
import {
	isLoadedPostFileName,
	postRouteIdFromFile,
} from "../lib/content-loader";
import { isPostRoutable, isPublishedAsOfBuild } from "../lib/post-visibility";

function coercePublished(value) {
	if (value instanceof Date) return value;
	if (typeof value === "string" || typeof value === "number") {
		const parsed = new Date(value);
		if (!Number.isNaN(parsed.getTime())) return parsed;
	}
	return null;
}

function toRelativePath(pathname) {
	return decodeURIComponent(pathname).replace(/^\/+|\/+$/g, "");
}

function sitemapRoute(pathname, basePath) {
	return basePath !== "/" && pathname.startsWith(basePath)
		? pathname.slice(basePath.length - 1)
		: pathname;
}

/** @param {string} postsDir @param {import('node:fs').Dirent} entry @param {string} dir */
function scanEntry(postsDir, entry, dir) {
	const child = join(dir, entry.name);
	if (entry.isSymbolicLink()) {
		let target;
		try {
			target = statSync(child);
		} catch {
			return;
		}
		if (target.isDirectory()) {
			scan(postsDir, child);
			return;
		}
		if (!target.isFile() || !isLoadedPostFileName(entry.name)) return;
	} else if (entry.isDirectory()) {
		scan(postsDir, child);
		return;
	} else if (!entry.isFile() || !isLoadedPostFileName(entry.name)) {
		return;
	}

	try {
		const raw = readFileSync(child, "utf-8");
		const data = parseFrontmatter(raw).frontmatter;
		const published = coercePublished(data.published);
		if (
			!isPostRoutable(data, true) ||
			data.noindex === true ||
			data.unlisted === true ||
			(published && !isPublishedAsOfBuild(published))
		) {
			const routeId = postRouteIdFromFile({
				postsDir,
				filePath: child,
				declaredSlug: data.slug,
			});
			if (routeId) hidden.add(routeId);
		}
	} catch {
		// unreadable files fail closed later via the content schema
	}
}

// Slugs of posts excluded from the sitemap by the canonical visibility
// predicate before the Astro content store is available.
const hidden = new Set();

/** @param {string} postsDir @param {string} dir */
function scan(postsDir, dir) {
	let entries;
	try {
		entries = readdirSync(dir, { withFileTypes: true });
	} catch {
		return;
	}
	for (const entry of entries) {
		scanEntry(postsDir, entry, dir);
	}
}

/** @param {string} postsDir */
export function scanHiddenSlugs(postsDir) {
	hidden.clear();
	if (existsSync(postsDir)) scan(postsDir, postsDir);
	return hidden;
}

/** @param {string} postsDir @param {string} basePath @param {string} pathname */
export function isSitemapHiddenPost(postsDir, basePath, pathname) {
	const hiddenSitemapSlugs = scanHiddenSlugs(postsDir);
	const routed = sitemapRoute(pathname, basePath);
	if (!routed.startsWith("/posts/")) return false;
	const slug = toRelativePath(routed)
		.replace(/^posts\//, "")
		.replace(/\/$/, "");
	return hiddenSitemapSlugs.has(slug);
}

/** @param {string} postsDir @param {string} basePath */
export function themeSitemap(postsDir, basePath) {
	const hiddenSitemapSlugs = scanHiddenSlugs(postsDir);
	let output;
	const integration = sitemap({
		// Consume Layout's emitted alternates, including declaredId translations
		// with unrelated slugs. No second grouping or inferred locale prefixes.
		serialize(item) {
			const route = sitemapRoute(new URL(item.url).pathname, basePath);
			const file = new URL(`.${route}index.html`, output);
			if (!existsSync(file)) return undefined;
			const html = readFileSync(file, "utf8");
			const doc = fromHtml(html.slice(0, html.indexOf("</head>") + 7));
			const head = doc.children
				.find((n) => n.tagName === "html")
				?.children.find((n) => n.tagName === "head");
			const links = head?.children
				.filter(
					(n) =>
						n.tagName === "link" &&
						n.properties.rel?.includes("alternate") &&
						n.properties.hrefLang,
				)
				.map(({ properties }) => ({
					lang: properties.hrefLang,
					url: properties.href,
				}));
			return { ...item, links };
		},
		filter: (page) => {
			// 根据页面开关配置过滤sitemap
			const url = new URL(page);
			const pathname = sitemapRoute(url.pathname, basePath);
			// Canonical visibility (L5-WP-10, OD-03/ICR-OD-16): posts flagged
			// draft/noindex/unlisted are excluded from sitemap-*.xml.
			// The set is computed once at config load from the content store.
			if (pathname.startsWith("/posts/")) {
				// Sitemap URLs are percent-encoded; hiddenSitemapSlugs holds raw
				// filesystem slugs, so decode before comparing (toRelativePath
				// also strips trailing slashes from the route).
				const slug = toRelativePath(pathname)
					.replace(/^posts\//, "")
					.replace(/\/$/, "");
				if (hiddenSitemapSlugs.has(slug)) return false;
			}
			if (pathname === "/friends/" && !siteConfig.pages.friends) {
				return false;
			}
			if (pathname === "/guestbook/" && !siteConfig.pages.guestbook) {
				return false;
			}
			if (pathname === "/booknav/" && !siteConfig.pages.booknav) {
				return false;
			}
			if (pathname === "/bilibili/" && !siteConfig.pages.bilibili) {
				return false;
			}
			if (pathname === "/bangumi/" && !siteConfig.pages.bangumi) {
				return false;
			}
			if (pathname === "/vndb/" && !siteConfig.pages.vndb) {
				return false;
			}
			if (pathname === "/myanimelist/" && !siteConfig.pages.mal) {
				return false;
			}
			if (pathname === "/sponsor/" && !siteConfig.pages.sponsor) {
				return false;
			}
			return true;
		},
	});

	const buildDone = integration.hooks["astro:build:done"];
	integration.hooks["astro:build:done"] = (context) => {
		output = context.dir;
		return buildDone(context);
	};
	integration.hooks["astro:config:setup"] = ({ injectRoute }) => {
		for (const format of ["rss", "atom"]) {
			injectRoute({
				pattern: `/[locale]/${format}.xml`,
				entrypoint: new URL(
					`../../src/pages/${format}.xml.ts`,
					import.meta.url,
				),
			});
		}
	};
	return integration;
}
