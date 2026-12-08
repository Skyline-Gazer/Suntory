import { getSortedPostsForRoutes } from "@utils/content-utils";
import { removeFileExtension, url } from "@utils/url-utils";
import type { APIRoute, GetStaticPaths } from "astro";

export const prerender = true;

/**
 * R7 per-page `.md` mirrors (L5-WP-11A): every publicly routed, indexable
 * post emits a raw-markdown mirror at `/posts/<slug>.md` for LLM ingestion.
 *
 * Route set mirrors src/pages/posts/[...slug].astro via getSortedPostsForRoutes
 * (the canonical route-eligibility predicate) minus `noindex` posts (Devin +
 * CodeRabbit review findings, PR #112): a static `.md` file carries no
 * response headers, so the HTML page's robots meta cannot protect it — the
 * only fail-closed policy for mirrors is not to emit them at all. private
 * never emits; drafts emit in dev only; unlisted emits (direct-URL contract)
 * — so remaining mirror routes and HTML routes agree 1:1.
 *
 * A trailing-slash-free `.md` file is emitted alongside the `/posts/<slug>/`
 * HTML directory; static hosts that cannot serve extensionless paths still
 * resolve the mirror.
 */
export const getStaticPaths: GetStaticPaths = async () => {
	const blogEntries = (await getSortedPostsForRoutes()).filter(
		(entry) => entry.data.noindex !== true,
	);
	return blogEntries.map((entry) => ({
		// Route pattern is /posts/[...slug].md, so the param carries the bare
		// slug: dist/posts/<slug>.md lands next to the /posts/<slug>/ HTML
		// directory (R7 per-page markdown mirrors).
		params: { slug: removeFileExtension(entry.id) },
		props: { entry },
	}));
};

export const GET: APIRoute = async ({ props }) => {
	const { entry } = props as {
		entry: Awaited<ReturnType<typeof getSortedPostsForRoutes>>[number];
	};
	const body = (entry.body ?? "").replace(/\r\n/g, "\n").trimEnd();
	const frontmatterLines = [
		"---",
		`title: ${JSON.stringify(entry.data.title)}`,
	];
	if (entry.data.description) {
		frontmatterLines.push(
			`description: ${JSON.stringify(entry.data.description)}`,
		);
	}
	frontmatterLines.push(`published: ${entry.data.published.toISOString()}`);
	if (entry.data.updated) {
		frontmatterLines.push(`updated: ${entry.data.updated.toISOString()}`);
	}
	if (entry.data.category) {
		frontmatterLines.push(`category: ${JSON.stringify(entry.data.category)}`);
	}
	if (entry.data.tags.length > 0) {
		frontmatterLines.push(
			`tags: [${entry.data.tags.map((tag) => JSON.stringify(tag)).join(", ")}]`,
		);
	}
	frontmatterLines.push(
		`source: ${url(`/posts/${removeFileExtension(entry.id)}/`)}`,
		"---",
		"",
	);
	const markdown = `${frontmatterLines.join("\n")}\n${body}\n`;
	return new Response(markdown, {
		headers: { "Content-Type": "text/markdown; charset=utf-8" },
	});
};
