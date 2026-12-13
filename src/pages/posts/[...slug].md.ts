import { postLocaleOf, siteLocales } from "@/utils/content-utils";
import { getExportPosts } from "@utils/llms-exports";
import { getPostUrl, removeFileExtension } from "@utils/url-utils";
import type { APIRoute, GetStaticPaths } from "astro";

export const prerender = true;

export const getStaticPaths: GetStaticPaths = async () => {
	const { default: defaultLocale } = siteLocales();
	const blogEntries = await getExportPosts(defaultLocale);
	return blogEntries.map((entry) => ({
		params: { slug: removeFileExtension(entry.id) },
		props: { entry, servedLocale: defaultLocale },
	}));
};

export const GET: APIRoute = async ({ props }) => {
	const { default: defaultLocale } = siteLocales();
	const { entry, servedLocale = defaultLocale } = props as {
		entry: import("astro:content").CollectionEntry<"posts">;
		servedLocale?: string;
	};
	const pageLocale = servedLocale ?? postLocaleOf(entry);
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
		`source: ${getPostUrl(entry.id, pageLocale, defaultLocale)}`,
		"---",
		"",
	);
	const markdown = `${frontmatterLines.join("\n")}\n${body}\n`;
	return new Response(markdown, {
		headers: { "Content-Type": "text/markdown; charset=utf-8" },
	});
};
