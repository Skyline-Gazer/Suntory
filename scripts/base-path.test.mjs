import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import * as urlUtils from "../src/utils/url-utils.ts";
import * as siteRoot from "./site-root.ts";

const repoRoot = path.resolve(import.meta.dirname, "..");

function withBaseUrl(base, fn) {
	const prev = process.env.BASE_URL;
	if (base === undefined) {
		delete process.env.BASE_URL;
	} else {
		process.env.BASE_URL = base;
	}
	try {
		return fn();
	} finally {
		if (prev === undefined) {
			delete process.env.BASE_URL;
		} else {
			process.env.BASE_URL = prev;
		}
	}
}

function runAstroBuild(baseUrl, context) {
	const output = mkdtempSync(
		path.join(repoRoot, "node_modules", ".suntory-base-path-"),
	);
	context.after(() => rmSync(output, { recursive: true, force: true }));
	const env = { ...process.env };
	if (baseUrl === undefined) {
		delete env.BASE_URL;
	} else {
		env.BASE_URL = baseUrl;
	}
	const result = spawnSync(
		"pnpm",
		["exec", "astro", "build", "--force", "--outDir", output],
		{
			cwd: repoRoot,
			env,
			encoding: "utf-8",
			shell: process.platform === "win32",
		},
	);
	assert.equal(
		result.status,
		0,
		`astro build failed for BASE_URL=${baseUrl ?? "(unset)"}:\n${result.stdout}\n${result.stderr}`,
	);
	return output;
}

test("url-utils: joinUrl, url(), external passthrough, canonical URLs, and isArticleDetailPage", () => {
	assert.equal(
		typeof urlUtils.joinUrl,
		"function",
		"joinUrl must be exported from src/utils/url-utils.ts",
	);

	assert.equal(urlUtils.joinUrl("", "/", "/posts/demo/"), "/posts/demo/");
	assert.equal(
		urlUtils.joinUrl("", "/sub/", "/posts/demo/"),
		"/sub/posts/demo/",
	);
	assert.equal(
		urlUtils.joinUrl("", "/sub", "/posts/demo/"),
		"/sub/posts/demo/",
	);
	assert.equal(
		urlUtils.joinUrl("https://example.com/", "/posts/demo/"),
		"https://example.com/posts/demo/",
	);

	withBaseUrl("/", () => {
		assert.equal(urlUtils.url("/posts/demo/"), "/posts/demo/");
		assert.equal(urlUtils.url("rss.xml"), "/rss.xml");
		assert.equal(
			urlUtils.url("https://example.com/a/b"),
			"https://example.com/a/b",
		);
		assert.equal(
			urlUtils.url("http://example.com/a/b"),
			"http://example.com/a/b",
		);
		assert.equal(
			urlUtils.url("//cdn.example.com/x.js"),
			"//cdn.example.com/x.js",
		);
		assert.equal(
			urlUtils.getCanonicalUrl(
				new URL("https://example.com/archive/?tag=astro"),
			),
			"https://example.com/archive/",
		);
		assert.equal(
			urlUtils.getCanonicalUrl(new URL("https://example.com/search/?q=test")),
			"https://example.com/search/",
		);
		assert.equal(
			urlUtils.getCanonicalUrl(new URL("https://example.com/2/")),
			"https://example.com/2/",
		);
	});

	withBaseUrl("/sub/", () => {
		assert.equal(urlUtils.url("/posts/demo/"), "/sub/posts/demo/");
		assert.equal(urlUtils.url("/rss.xml"), "/sub/rss.xml");
		assert.equal(urlUtils.url("/"), "/sub/");
		assert.equal(
			urlUtils.url("https://example.com/a/b"),
			"https://example.com/a/b",
		);
		assert.equal(
			urlUtils.getCanonicalUrl(
				new URL("https://example.com/sub/archive/?category=tech"),
			),
			"https://example.com/sub/archive/",
		);
		assert.equal(
			urlUtils.getCanonicalUrl(
				new URL("https://example.com/sub/search/?q=hello"),
			),
			"https://example.com/sub/search/",
		);
	});

	assert.equal(urlUtils.isArticleDetailPage("/sub/projects/"), false);
	assert.equal(urlUtils.isArticleDetailPage("/sub/projects/demo/"), true);
	assert.equal(urlUtils.isArticleDetailPage("/sub/posts/"), false);
	assert.equal(urlUtils.isArticleDetailPage("/sub/posts/demo/"), true);
});

test("site-root & run-pagefind helpers resolve base URLs and output roots cleanly", async () => {
	assert.equal(
		typeof siteRoot.normalizeBaseUrl,
		"function",
		"normalizeBaseUrl must be exported from scripts/site-root.ts",
	);
	assert.equal(siteRoot.normalizeBaseUrl(undefined), "/");
	assert.equal(siteRoot.normalizeBaseUrl(""), "/");
	assert.equal(siteRoot.normalizeBaseUrl("/"), "/");
	assert.equal(siteRoot.normalizeBaseUrl("/blog"), "/blog/");
	assert.equal(siteRoot.normalizeBaseUrl("blog"), "/blog/");
	assert.equal(siteRoot.normalizeBaseUrl("///blog///"), "/blog/");

	const tmp = mkdtempSync(path.join(tmpdir(), "suntory-site-root-"));
	try {
		mkdirSync(path.join(tmp, "dist"), { recursive: true });
		assert.equal(siteRoot.resolveSiteRoot(tmp), path.join(tmp, "dist"));
		mkdirSync(path.join(tmp, "dist", "client"), { recursive: true });
		assert.equal(
			siteRoot.resolveSiteRoot(tmp),
			path.join(tmp, "dist", "client"),
		);
	} finally {
		rmSync(tmp, { recursive: true, force: true });
	}

	const runPagefind = await import("./run-pagefind.ts");
	assert.equal(
		typeof runPagefind.buildPagefindArgs,
		"function",
		"buildPagefindArgs must be exported from scripts/run-pagefind.ts",
	);
	assert.deepEqual(runPagefind.buildPagefindArgs("dist/client"), [
		"--site",
		"dist/client",
	]);
});

test("feed-utils retains sanitize-html (SD-02)", () => {
	const feedUtilsSource = readFileSync(
		path.join(repoRoot, "src", "utils", "feed-utils.ts"),
		"utf-8",
	);
	assert.match(
		feedUtilsSource,
		/import\s+sanitizeHtml\s+from\s+"sanitize-html"/,
	);
	assert.match(feedUtilsSource, /sanitizeHtml\(/);
});

function assertRetainedSurfaces(output, base) {
	const sitemap = readFileSync(path.join(output, "sitemap-0.xml"), "utf8");
	assert.ok(sitemap.includes(`${base}posts/code-examples/`));
	assert.doesNotMatch(
		sitemap,
		/\/(?:posts\/encrypted-demo|gallery\/encrypted-test|dynamic\/comments)\//,
	);

	const wiki = readFileSync(
		path.join(output, "posts/guide/firefly-wiki-link/index.html"),
		"utf8",
	);
	assert.ok(wiki.includes(`href="${base}posts/code-examples/#`));

	const llms = readFileSync(path.join(output, "llms.txt"), "utf8");
	assert.ok(llms.includes(`${base}posts/code-examples/)`));
	if (base !== "/") assert.ok(!llms.includes(`${base}${base.slice(1)}posts/`));

	const article = readFileSync(
		path.join(output, "posts/code-examples/index.html"),
		"utf8",
	);
	const image = article.match(
		/<meta property="og:image" content="([^"]+)"/,
	)?.[1];
	assert.equal(new URL(image).pathname, `${base}og/code-examples.png`);
}
test("built artifacts under BASE_URL=/ allow /_astro/ and emit root-prefixed discovery/feed URLs", (context) => {
	const output = runAstroBuild("/", context);
	assertRetainedSurfaces(output, "/");

	const robots = readFileSync(path.join(output, "robots.txt"), "utf-8");
	assert.doesNotMatch(robots, /Disallow:\s*\/_astro\//);
	assert.match(robots, /^Disallow:\s*\/archive\/\?tag=/m);
	assert.match(robots, /^Sitemap:\s*https?:\/\/[^/\s]+\/sitemap-index\.xml$/m);

	const rss = readFileSync(path.join(output, "rss.xml"), "utf-8");
	assert.match(rss, /<channel>[\s\S]*?<link>https?:\/\/[^/<\s]+\/<\/link>/);
	assert.match(
		rss,
		/<item>[\s\S]*?<link>https?:\/\/[^/<\s]+\/posts\/[^<\s]+<\/link>/,
	);

	const atom = readFileSync(path.join(output, "atom.xml"), "utf-8");
	assert.match(atom, /<id>https?:\/\/[^/<\s]+\/<\/id>/);
	assert.match(
		atom,
		/<link rel="self" href="https?:\/\/[^/<\s]+\/atom\.xml"\/>/,
	);
	assert.match(
		atom,
		/<entry>[\s\S]*?<link rel="alternate" href="https?:\/\/[^/<\s]+\/posts\/[^"\s]+"\/>/,
	);

	const indexHtml = readFileSync(path.join(output, "index.html"), "utf-8");
	assert.match(
		indexHtml,
		/<link[^>]+rel="alternate"[^>]+type="application\/rss\+xml"[^>]+href="https?:\/\/[^/"\s]+\/rss\.xml"/,
	);
	assert.match(
		indexHtml,
		/<link[^>]+rel="alternate"[^>]+type="application\/atom\+xml"[^>]+href="https?:\/\/[^/"\s]+\/atom\.xml"/,
	);
});

test("built artifacts under BASE_URL=/blog/ allow /_astro/ and prefix all discovery/feed/sitemap URLs with /blog/", (context) => {
	const output = runAstroBuild("/blog/", context);
	assertRetainedSurfaces(output, "/blog/");

	const robots = readFileSync(path.join(output, "robots.txt"), "utf-8");
	assert.doesNotMatch(robots, /Disallow:\s*.*\/_astro\//);
	assert.match(robots, /^Disallow:\s*\/blog\/archive\/\?tag=/m);
	assert.match(robots, /^Disallow:\s*\/blog\/archive\/\?category=/m);
	assert.match(robots, /^Disallow:\s*\/blog\/archive\/\?uncategorized=/m);
	assert.match(
		robots,
		/^Sitemap:\s*https?:\/\/[^/\s]+\/blog\/sitemap-index\.xml$/m,
	);

	const rss = readFileSync(path.join(output, "rss.xml"), "utf-8");
	assert.match(
		rss,
		/<channel>[\s\S]*?<link>https?:\/\/[^/<\s]+\/blog\/<\/link>/,
	);
	const rssItemLinks = [
		...rss.matchAll(/<item>[\s\S]*?<link>([^<]+)<\/link>/g),
	].map((m) => m[1]);
	assert.ok(rssItemLinks.length > 0, "rss.xml must contain at least one item");
	for (const link of rssItemLinks) {
		assert.match(
			link,
			/^https?:\/\/[^/]+\/blog\/posts\//,
			`rss item link missing /blog/ prefix: ${link}`,
		);
	}

	const atom = readFileSync(path.join(output, "atom.xml"), "utf-8");
	assert.match(atom, /<id>https?:\/\/[^/<\s]+\/blog\/<\/id>/);
	assert.match(
		atom,
		/<link rel="alternate" href="https?:\/\/[^/<\s]+\/blog\/"\/>/,
	);
	assert.match(
		atom,
		/<link rel="self" href="https?:\/\/[^/<\s]+\/blog\/atom\.xml"\/>/,
	);
	const atomEntryLinks = [
		...atom.matchAll(/<entry>[\s\S]*?<link rel="alternate" href="([^"]+)"\/>/g),
	].map((m) => m[1]);
	assert.ok(
		atomEntryLinks.length > 0,
		"atom.xml must contain at least one entry",
	);
	for (const link of atomEntryLinks) {
		assert.match(
			link,
			/^https?:\/\/[^/]+\/blog\/posts\//,
			`atom entry link missing /blog/ prefix: ${link}`,
		);
	}

	const indexHtml = readFileSync(path.join(output, "index.html"), "utf-8");
	assert.match(
		indexHtml,
		/<link[^>]+rel="alternate"[^>]+type="application\/rss\+xml"[^>]+href="https?:\/\/[^/"\s]+\/blog\/rss\.xml"/,
	);
	assert.match(
		indexHtml,
		/<link[^>]+rel="alternate"[^>]+type="application\/atom\+xml"[^>]+href="https?:\/\/[^/"\s]+\/blog\/atom\.xml"/,
	);

	const rssHtml = readFileSync(path.join(output, "rss", "index.html"), "utf-8");
	assert.match(rssHtml, /data-url="https?:\/\/[^/"\s]+\/blog\/rss\.xml"/);
	assert.match(rssHtml, /href="\/blog\/posts\/[^"]+"/);

	const atomHtml = readFileSync(
		path.join(output, "atom", "index.html"),
		"utf-8",
	);
	assert.match(atomHtml, /data-url="https?:\/\/[^/"\s]+\/blog\/atom\.xml"/);
	assert.match(atomHtml, /href="\/blog\/posts\/[^"]+"/);
});
