import {
	getSortedPosts,
	postLocaleOf,
	siteLocales,
} from "@/utils/content-utils";
import { formatDateToYYYYMMDD } from "@/utils/date-utils";
import { getPostUrl } from "@/utils/url-utils";

export async function GET(): Promise<Response> {
	// Canonical visibility (L5-WP-10/11A): getSortedPosts applies the single
	// canonical predicate (draft/unlisted in
	// prod); noindex posts render at their direct URL but stay out of the
	// discovery index JSON too.
	const posts = (await getSortedPosts()).filter(
		(post) => post.data.noindex !== true,
	);

	const { default: defaultLocale } = siteLocales();

	const allPostsData = posts
		.map((post) => ({
			id: post.id,
			title: post.data.title,
			description: post.data.description,
			published: post.data.published.getTime(),
			publishedDate: formatDateToYYYYMMDD(post.data.published),
			category: post.data.category || "",
			url: getPostUrl(post.id, postLocaleOf(post), defaultLocale),
		}))
		// 日历按纯日期排序，忽略置顶
		.sort((a, b) => b.published - a.published);

	return new Response(JSON.stringify(allPostsData));
}
