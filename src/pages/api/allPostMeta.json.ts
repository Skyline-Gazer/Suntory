import { getSortedPosts } from "@/utils/content-utils";
import { formatDateToYYYYMMDD } from "@/utils/date-utils";

export async function GET(): Promise<Response> {
	// Canonical visibility (L5-WP-10/11A): getSortedPosts applies the single
	// canonical predicate (private excluded everywhere; draft/unlisted in
	// prod); noindex posts render at their direct URL but stay out of the
	// discovery index JSON too.
	const posts = (await getSortedPosts()).filter(
		(post) => post.data.noindex !== true,
	);

	const allPostsData = posts
		.map((post) => ({
			id: post.id,
			title: post.data.title,
			description: post.data.description,
			published: post.data.published.getTime(),
			publishedDate: formatDateToYYYYMMDD(post.data.published),
			category: post.data.category || "",
		}))
		// 日历按纯日期排序，忽略置顶
		.sort((a, b) => b.published - a.published);

	return new Response(JSON.stringify(allPostsData));
}
