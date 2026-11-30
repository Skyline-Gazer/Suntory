import type { APIRoute } from "astro";

const BASE = import.meta.env.BASE_URL || "/";
const MODE = process.env.POC_SITEMAP_MODE || "native-i18n";

// D5 candidate policy: do NOT disallow /_astro/ — Google/Bing evaluate pages
// as fully rendered; blocking render-critical JS/CSS can degrade indexing
// judgment. Static assets carry no confidentiality (public dist); robots is a
// crawl control, not an access control.
// Subpath note: with base=/blog/, assets live at /blog/_astro/ — a root
// Disallow: /_astro/ would not even match; any future disallow must be base-aware.
const SITEMAP_FILES = MODE === "per-locale"
	? ["sitemap-en-index.xml", "sitemap-ja-index.xml", "sitemap-zh-cn-index.xml", "sitemap-fr-index.xml"]
	: ["sitemap-index.xml"];

export const GET: APIRoute = ({ site }) => {
	const origin = site?.origin ?? "https://poc.example.com";
	const normalized = BASE.endsWith("/") ? BASE : `${BASE}/`;
	const lines = SITEMAP_FILES.map((f) => `Sitemap: ${new URL(normalized + f, origin).href}`);
	return new Response(`User-agent: *\n\n${lines.join("\n")}\n`, {
		headers: { "Content-Type": "text/plain; charset=utf-8" },
	});
};
