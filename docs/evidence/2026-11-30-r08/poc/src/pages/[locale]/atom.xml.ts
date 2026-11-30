import type { APIRoute } from "astro";
import { buildAtom } from "../../lib/feeds.js";
import { LOCALES } from "../../data/posts.js";

export function getStaticPaths() {
	return Object.keys(LOCALES).filter((l) => LOCALES[l].prefix).map((locale) => ({
		params: { locale: LOCALES[locale].prefix },
		props: { locale },
	}));
}

export const GET: APIRoute = ({ props }) => buildAtom(props.locale, `${LOCALES[props.locale].prefix}/atom.xml`);
