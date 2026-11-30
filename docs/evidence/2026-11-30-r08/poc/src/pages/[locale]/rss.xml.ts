import type { APIRoute } from "astro";
import { buildRss } from "../../lib/feeds.js";
import { LOCALES } from "../../data/posts.js";

// Prefixed-locale feeds (default locale has its own root endpoint).
export function getStaticPaths() {
	return Object.keys(LOCALES).filter((l) => LOCALES[l].prefix).map((locale) => ({
		params: { locale: LOCALES[locale].prefix },
		props: { locale },
	}));
}

export const GET: APIRoute = async ({ props }) => buildRss(props.locale);
