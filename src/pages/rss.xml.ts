import rss, { type RSSFeedItem } from "@astrojs/rss";
import {
	getFeedIdentitiesForPosts,
	getSortedPosts,
} from "@utils/content-utils";
import { formatDateI18nWithTime } from "@utils/date-utils";
import { escapeXml, renderFeedEntries } from "@utils/feed-utils";
import { url } from "@utils/url-utils";
import type { APIContext } from "astro";
import { siteConfig } from "@/config";
import pkg from "../../package.json";

export const prerender = true;

export async function GET(context: APIContext): Promise<Response> {
	const includeContent = (siteConfig.feed?.contentMode ?? "full") === "full";
	// Canonical visibility (L5-WP-10): noindex posts stay out of feeds too.
	const blog = (await getSortedPosts()).filter(
		(post) => post.data.noindex !== true,
	);
	// E-R2-002 v1.1 (BLK-02=A): validate declaredId/locale and per-locale
	// uniqueness; missing ids fail closed at build with an actionable
	// diagnostic. Uniform locale-qualified URNs `urn:post:<id>:<locale>`.
	const feedUrns = await getFeedIdentitiesForPosts(blog);
	const entries = await renderFeedEntries(blog, { includeContent, feedUrns });
	const siteOrigin = context.site ?? new URL(siteConfig.site_url);
	const feedSite = new URL(url("/"), siteOrigin);
	const feedItems: RSSFeedItem[] = entries.map((entry) => ({
		title: entry.title,
		pubDate: entry.published,
		description: entry.description,
		link: entry.link,
		// Uniform locale-qualified URN identity; isPermaLink=false.
		// escapeXml: a valid declaredId may contain `&` (pct-decoded) — raw
		// interpolation would merge distinct posts' GUIDs (Devin review, PR #112).
		customData: `<guid isPermaLink="false">${escapeXml(entry.feedUrn)}</guid>`,
		...(includeContent ? { content: entry.content } : {}),
	}));
	return rss({
		title: siteConfig.title,
		description: siteConfig.subtitle || "No description",
		site: feedSite,
		customData: `<templateTheme>Firefly</templateTheme>
		<templateThemeVersion>${pkg.version}</templateThemeVersion>
		<templateThemeUrl>https://github.com/CuteLeaf/Firefly</templateThemeUrl>
		<lastBuildDate>${formatDateI18nWithTime(new Date())}</lastBuildDate>`,
		items: feedItems,
	});
}
