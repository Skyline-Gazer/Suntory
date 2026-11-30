import type { APIRoute } from "astro";
import { buildAtom, LOCALE_LIST } from "../../lib/feeds.js";
import { LOCALES } from "../../data/posts.js";

export function getStaticPaths() {
	return LOCALE_LIST.filter((l) => LOCALES[l].prefix).map((locale) => ({
		params: { locale: LOCALES[locale].prefix },
		props: { locale },
	}));
}

export const GET: APIRoute = ({ props }) => {
	const xml = buildAtom(props.locale, `${LOCALES[props.locale].prefix}/atom.xml`);
	return new Response(xml, {
		headers: { "Content-Type": "application/atom+xml; charset=utf-8" },
	});
};
