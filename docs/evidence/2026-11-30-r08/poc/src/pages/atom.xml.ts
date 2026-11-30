import type { APIRoute } from "astro";
import { buildAtom } from "../lib/feeds.js";

export const GET: APIRoute = () => {
	const xml = buildAtom("en", "atom.xml");
	return new Response(xml, {
		headers: { "Content-Type": "application/atom+xml; charset=utf-8" },
	});
};
