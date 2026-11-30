import type { APIRoute } from "astro";

const BASE = import.meta.env.BASE_URL || "/";
const MODE = process.env.POC_SITEMAP_MODE || "native-i18n";

// Sitemap discovery lines matching the mode's actual output files.
const SITEMAP_FILES = MODE === "per-locale"
	? ["sitemap-en-index.xml", "sitemap-ja-index.xml", "sitemap-zh-cn-index.xml", "sitemap-fr-index.xml"]
	: ["sitemap-index.xml"];

// robots.txt with base-path correct Sitemap discovery.
export const GET: APIRoute = ({ site }) => {
	const origin = site?.origin ?? "https://poc.example.com";
	const normalized = BASE.endsWith("/") ? BASE : `${BASE}/`;
	const lines = SITEMAP_FILES.map((f) => `Sitemap: ${new URL(normalized + f, origin).href}`);
	return new Response(
		`User-agent: *\nDisallow: /_astro/\n\n${lines.join("\n")}\n`,
		{ headers: { "Content-Type": "text/plain; charset=utf-8" } },
	);
};
