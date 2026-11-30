import rss from "@astrojs/rss";

// Measurement probe: reproduce the PRODUCT feed pattern exactly — pass a
// RELATIVE (url()-style) item link into @astrojs/rss and observe what the
// serializer emits. validate.py parses this file and records the behavior
// (not a contract assertion).
export const GET = async () =>
	rss({
		title: "probe",
		description: "probe",
		site: "https://poc.example.com",
		items: [
			{ title: "rel-link", link: "/hello-world/", pubDate: new Date("2026-05-01T00:00:00Z") },
		],
	});
