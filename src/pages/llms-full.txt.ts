import { getSortedPosts } from "@utils/content-utils";
import { removeFileExtension, url } from "@utils/url-utils";
import type { APIRoute } from "astro";
import { siteConfig } from "@/config";

export const prerender = true;

/**
 * llms-full.txt — L5-WP-11A (R7): the full-content companion to llms.txt.
 * Shares the single canonical visibility predicate with llms.txt (draft/
 * private/unlisted excluded via getSortedPosts, noindex filtered here):
 * protected content contributes 0 bytes to this export.
 */
export const GET: APIRoute = async ({ site }) => {
	const base = site ?? new URL(siteConfig.site_url);
	const abs = (path: string) => new URL(url(path), base).href;

	const posts = (await getSortedPosts()).filter(
		(post) => post.data.noindex !== true,
	);

	const sections = posts.map((post) => {
		const link = abs(`/posts/${removeFileExtension(post.id)}/`);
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
