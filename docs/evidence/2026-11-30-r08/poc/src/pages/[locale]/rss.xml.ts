import type { APIRoute } from "astro";
import { buildRss, LOCALE_LIST } from "../../lib/feeds.js";
import { LOCALES } from "../../data/posts.js";

// Prefixed-locale feeds only (default locale has its own root endpoint).
export function getStaticPaths() {
	return LOCALE_LIST.filter((l) => LOCALES[l].prefix).map((locale) => ({
		params: { locale: LOCALES[locale].prefix },
		props: { locale },
	}));
}

export const GET: APIRoute = async ({ props }) => {
	return buildRss(props.locale, `${LOCALES[props.locale].prefix}/rss.xml`);
};
