import type { APIRoute } from "astro";
import { buildRss } from "../lib/feeds.js";

// Default locale (root) feed. rss() returns a Response — return it directly.
export const GET: APIRoute = async () => {
	return buildRss("en", "rss.xml");
};
