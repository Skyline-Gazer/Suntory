import { getExportPosts } from "@utils/llms-exports";
import { getPostUrlBySlug, removeFileExtension } from "@utils/url-utils";
import type { APIRoute, GetStaticPaths } from "astro";

export const prerender = true;

// A public Markdown file cannot inherit HTML robots directives or preview rules.
export const getStaticPaths: GetStaticPaths = async () => {
	const blogEntries = await getExportPosts(null);
	return blogEntries.map((entry) => ({
		params: { slug: removeFileExtension(entry.id) },
		props: { entry },
	}));
};

export const GET: APIRoute = async ({ props }) => {
	const { entry } = props as {
		entry: Awaited<ReturnType<typeof getExportPosts>>[number];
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
	frontmatterLines.push(`source: ${getPostUrlBySlug(entry.id)}`, "---", "");
	const markdown = `${frontmatterLines.join("\n")}\n${body}\n`;
	return new Response(markdown, {
		headers: { "Content-Type": "text/markdown; charset=utf-8" },
	});
};
