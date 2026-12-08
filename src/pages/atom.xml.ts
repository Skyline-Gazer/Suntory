import {
	getFeedIdentitiesForPosts,
	getSortedPosts,
} from "@utils/content-utils";
import { buildAtomFeed, renderFeedEntries } from "@utils/feed-utils";
import type { APIContext } from "astro";
import { profileConfig, siteConfig } from "@/config";
import pkg from "../../package.json";

export const prerender = true;

export async function GET(context: APIContext): Promise<Response> {
	const includeContent = (siteConfig.feed?.contentMode ?? "full") === "full";
	// Canonical visibility (L5-WP-10): noindex posts stay out of feeds too.
	const blog = (await getSortedPosts()).filter(
		(post) => post.data.noindex !== true,
	);
	// E-R2-002 v1.1 (BLK-02=A): uniform locale-qualified URNs; missing ids
	// fail closed at build with an actionable diagnostic.
	const feedUrns = await getFeedIdentitiesForPosts(blog);
	const entries = await renderFeedEntries(blog, { includeContent, feedUrns });
	const site = context.site ?? new URL(siteConfig.site_url);
	const xml = buildAtomFeed({
		site,
		title: siteConfig.title,
		subtitle: siteConfig.subtitle || siteConfig.description || "",
		entries,
		authorName: profileConfig.name,
		generator: `Firefly v${pkg.version}`,
		includeContent,
	});
	return new Response(xml, {
		headers: { "Content-Type": "application/atom+xml; charset=utf-8" },
	});
}
