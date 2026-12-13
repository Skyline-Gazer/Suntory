import { getExportPosts } from "@utils/llms-exports";
import { getPostUrl } from "@utils/url-utils";
import type { APIRoute } from "astro";
// @ts-expect-error Virtual module injected by suntoryTheme at config time.
import projection from "suntory-theme:public";
import { siteConfig } from "@/config";
import type { PublicProjection } from "@/integration/public-projection";
import { canonicalPostLocale } from "@/utils/content-utils";

const { locales } = projection as PublicProjection;

export const prerender = true;

export const GET: APIRoute = async ({ site, params }) => {
	const base = site ?? new URL(siteConfig.site_url);
	const posts = await getExportPosts(params.locale);

	const sections = posts.map((post) => {
		const postLocale = canonicalPostLocale(post, locales.default);
		const link = new URL(
			getPostUrl(post.id, postLocale, locales.default),
			base,
		).href;
		const description = post.data.description || "";
		const body = (post.body ?? "").replace(/\r\n/g, "\n").trimEnd();
		const heading = description
			? `# ${post.data.title}\n\n${description}`
			: `# ${post.data.title}`;
		return `${heading}\n\nSource: ${link}\n\n${body}`;
	});

	const body = `# ${siteConfig.title}

> ${siteConfig.description || siteConfig.subtitle || ""}

Full-text export of every publicly listed post. For titles and links only,
see llms.txt.

${sections.join("\n\n---\n\n")}
`;
	return new Response(body, {
		headers: { "Content-Type": "text/plain; charset=utf-8" },
	});
};
