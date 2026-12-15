import rss, { type RSSFeedItem } from "@astrojs/rss";
import { escapeXml, feedEntries, feedTimestamp } from "@utils/feed-utils";
import { url } from "@utils/url-utils";
import type { APIContext } from "astro";
import { siteConfig } from "@/config";
import pkg from "../../package.json";

export { feedPaths as getStaticPaths } from "@utils/feed-utils";
export const prerender = true;

export async function GET(context: APIContext): Promise<Response> {
	const includeContent = (siteConfig.feed?.contentMode ?? "full") === "full";
	const entries = await feedEntries(context.params.locale, includeContent);
	const siteOrigin = context.site ?? new URL(siteConfig.site_url);
	const feedSite = new URL(url("/"), siteOrigin);
	const feedItems: RSSFeedItem[] = entries.map((entry) => ({
		title: entry.title,
		pubDate: entry.published,
		description: entry.description,
		link: new URL(entry.link, siteOrigin).href,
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
		<lastBuildDate>${feedTimestamp(entries).toUTCString()}</lastBuildDate>`,
		items: feedItems,
	});
}
