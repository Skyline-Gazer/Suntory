import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import sitemap from "@astrojs/sitemap";
import matter from "gray-matter";
import { siteConfig } from "../config";

function toRelativePath(pathname) {
	return decodeURIComponent(pathname).replace(/^\/+|\/+$/g, "");
}

function sitemapRoute(pathname, basePath) {
	return basePath !== "/" && pathname.startsWith(basePath)
		? pathname.slice(basePath.length - 1)
		: pathname;
}

// Slugs of posts excluded from the sitemap by the canonical visibility
// predicate (draft/private/noindex/unlisted). Computed once at config-load
// time by parsing frontmatter with gray-matter (the same YAML semantics the
// content loader uses — CRLF files, inline comments and quoted booleans all
// parse identically) from the posts directory directly — the Astro content
// store is not available at config scope, and a regex scraper over built HTML
// (the old F-34-era approach) is neither canonical nor needed.
function scanHiddenSlugs(postsDir) {
	const hidden = new Set();
	const scan = (dir) => {
		for (const entry of readdirSync(dir, { withFileTypes: true })) {
			if (entry.isSymbolicLink()) continue;
			const child = join(dir, entry.name);
			if (entry.isDirectory()) {
				scan(child);
				continue;
			}
			if (!/\.mdx?$/.test(entry.name)) continue;
			try {
				const raw = readFileSync(child, "utf-8");
				const data = matter(raw).data ?? {};
				if (
					data.draft === true ||
					data.private === true ||
					data.noindex === true ||
					data.unlisted === true
				) {
					// Route ids follow the content loader: the declared `slug`
					// frontmatter wins over the file path (see toPostId in
					// remark-wiki-link.js). index.md names the directory route —
					// compare the exact basename, since endsWith("index.md")
					// false-matches files like "wp10-fixture-noindex.md".
					const declaredSlug =
						typeof data.slug === "string" ? data.slug.trim() : "";
					const slug = declaredSlug
						? declaredSlug
						: entry.name === "index.md" || entry.name === "index.mdx"
							? relative(postsDir, dir)
							: relative(postsDir, child).replace(/\.mdx?$/, "");
					if (slug) hidden.add(slug.replaceAll("\\", "/"));
				}
			} catch {
				// unreadable files fail closed later via the content schema
			}
		}
	};
	if (existsSync(postsDir)) scan(postsDir);
	return hidden;
}

/** @param {string} postsDir @param {string} basePath */
export function themeSitemap(postsDir, basePath) {
	const hiddenSitemapSlugs = scanHiddenSlugs(postsDir);
	return sitemap({
		filter: (page) => {
			// 根据页面开关配置过滤sitemap
			const url = new URL(page);
			const pathname = sitemapRoute(url.pathname, basePath);
			// Canonical visibility (L5-WP-10, OD-03/ICR-OD-16): posts flagged
			// draft/private/noindex/unlisted are excluded from sitemap-*.xml.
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
}
