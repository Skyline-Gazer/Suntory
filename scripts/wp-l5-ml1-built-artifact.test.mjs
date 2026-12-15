import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const dir = process.env.ML1_PACKED_DIST ?? process.env.R8_PACKED_DIST;
const skipPacked = !dir;
const base = "https://example.test/blog/";
const _defaultLocale = "en";
const _locales = ["en", "fr", "ja"];
const read = (name) => readFileSync(join(dir, name), "utf8");

test("M1 default-locale and prefixed post paths", { skip: skipPacked }, () => {
	assert.ok(existsSync(join(dir, "posts/hello/index.html")));
	assert.ok(existsSync(join(dir, "fr/posts/bonjour/index.html")));
	assert.ok(!existsSync(join(dir, "posts/bonjour/index.html")));
	assert.ok(!existsSync(join(dir, "fr/posts/hello/index.html")));
});

test("M3 locale home lists isolate posts", { skip: skipPacked }, () => {
	const enHome = read("index.html");
	const frHome = read("fr/index.html");
	assert.ok(enHome.includes("/posts/hello/"));
	assert.ok(!enHome.includes("/fr/posts/bonjour/"));
	assert.ok(frHome.includes("/fr/posts/bonjour/"));
	assert.ok(!frHome.includes('href="/blog/posts/hello/'));
});

test("M4 alternates use locale-qualified hrefs on both variants", {
	skip: skipPacked,
}, () => {
	for (const [file] of [
		["posts/hello/index.html"],
		["fr/posts/bonjour/index.html"],
	]) {
		const html = read(file);
		assert.ok(
			html.includes(
				'hreflang="en" href="https://example.test/blog/posts/hello/"',
			),
		);
		assert.ok(
			html.includes(
				'hreflang="fr" href="https://example.test/blog/fr/posts/bonjour/"',
			),
		);
		assert.ok(!html.includes(`hreflang="fr" href="${base}posts/hello/"`));
	}
});

test("M5 locale feed entry URLs match HTML canonical", {
	skip: skipPacked,
}, () => {
	const canonical = "https://example.test/blog/fr/posts/bonjour/";
	const html = read("fr/posts/bonjour/index.html");
	const pageCanonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
	assert.equal(pageCanonical, canonical);
	assert.ok(read("fr/rss.xml").includes(canonical));
	assert.ok(read("fr/atom.xml").includes(`href="${canonical}"`));
	assert.ok(read("fr/llms.txt").includes(canonical));
});

test("M6 sitemap lists both locale URLs with hreflang alternates", {
	skip: skipPacked,
}, () => {
	const sitemap = read("sitemap-0.xml");
	const helloEntry = sitemap
		.match(/<url>[\s\S]*?<\/url>/g)
		?.find((entry) =>
			entry.includes("<loc>https://example.test/blog/posts/hello/</loc>"),
		);
	const bonjourEntry = sitemap
		.match(/<url>[\s\S]*?<\/url>/g)
		?.find((entry) =>
			entry.includes("<loc>https://example.test/blog/fr/posts/bonjour/</loc>"),
		);
	assert.ok(helloEntry && bonjourEntry, "both locale post URLs present");
	for (const entry of [helloEntry, bonjourEntry]) {
		assert.ok(entry.includes('hreflang="en"'));
		assert.ok(entry.includes('hreflang="fr"'));
		assert.ok(entry.includes('hreflang="x-default"'));
	}
});

test("M7 non-default post absent from unprefixed route (negative)", {
	skip: skipPacked,
}, () => {
	assert.ok(!existsSync(join(dir, "posts/bonjour/index.html")));
});

test("M9 visibility cases per locale in packed dist", {
	skip: skipPacked,
}, () => {
	const flags = ["draft", "unlisted", "noindex", "future-post"];
	for (const flag of flags) {
		const enRouted = flag !== "draft";
		assert.equal(
			existsSync(join(dir, "posts", flag, "index.html")),
			enRouted,
			`en posts/${flag}`,
		);
		assert.ok(
			!existsSync(join(dir, "fr/posts", flag, "index.html")),
			`fr must not mirror en visibility slug ${flag}`,
		);
		const enHome = read("index.html");
		const frHome = read("fr/index.html");
		if (flag === "draft" || flag === "unlisted" || flag === "future-post") {
			const slugPath = flag === "future-post" ? "future-post" : flag;
			assert.ok(
				!enHome.includes(`/posts/${slugPath}/`),
				`en home excludes ${flag}`,
			);
		}
		if (flag === "future-post") {
			assert.ok(
				!read("sitemap-0.xml").includes("/posts/future-post/"),
				"future post absent from sitemap",
			);
			assert.ok(
				!read("rss.xml").includes("/posts/future-post/"),
				"future post absent from default rss",
			);
		}
		assert.ok(!frHome.includes(`/posts/${flag}/`), `fr home excludes ${flag}`);
	}
});
