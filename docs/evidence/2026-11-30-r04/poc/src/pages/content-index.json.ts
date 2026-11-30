import { getCollection } from "astro:content";

export const prerender = true;

// Machine-readable public-content index (R4 discovery contract).
// Deterministic: no build clock, stable ordering; draft excluded; encrypted bodies redacted.
export async function GET() {
	const posts = await getCollection("posts");
	const items = posts
		.filter(({ data }) => !data.draft)
		.map(({ id, data }) => ({
			id,
			lang: data.lang,
			translationKey: data.translationKey ?? null,
			title: data.title,
			description: data.password ? "" : data.description,
			published: data.published.toISOString(),
			updated: data.updated?.toISOString() ?? null,
			tags: data.tags,
			category: data.category,
			encrypted: Boolean(data.password),
		}))
		.sort(
			(a, b) =>
				(a.translationKey ?? a.id).localeCompare(b.translationKey ?? b.id) ||
				a.lang.localeCompare(b.lang),
		);
	return new Response(JSON.stringify({ kind: "content-index", version: 1, items }, null, 2), {
		headers: { "Content-Type": "application/json; charset=utf-8" },
	});
}
