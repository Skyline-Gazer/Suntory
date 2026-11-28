import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { dropDisabledCorePages } from "../src/utils/llms-utils.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const read = (path) => readFileSync(join(ROOT, path), "utf8");

test("dropDisabledCorePages removes disabled top-level pages but keeps others", () => {
	const disabled = ["about", "skills", "timeline"];
	const corePages = [
		{ title: "About", url: "/about/", description: "" },
		{ title: "Skills", url: "/skills" },
		{ title: "Archive", url: "/posts/", description: "" },
		{ title: "Root", url: "/" },
		{ title: "External", url: "https://example.com/about/" },
	];
	const kept = dropDisabledCorePages(corePages, disabled);
	assert.deepEqual(
		kept.map((page) => page.title),
		["Archive", "Root", "External"],
	);
});

test("dropDisabledCorePages tolerates undefined corePages", () => {
	assert.deepEqual(dropDisabledCorePages(undefined, ["about"]), []);
});

test("F-123 route conflicts fail the build instead of being silently dropped", () => {
	const integration = read("src/integration/index.ts");
	assert.match(integration, /prerenderConflictBehavior: "error"/);
});

test("F-125 disabled-page redirect stubs are removed in astro:build:done", () => {
	const integration = read("src/integration/index.ts");
	assert.match(
		integration,
		/import \{ removeDisabledRedirectStubs \} from "\.\/redirect-stubs\.ts"/,
	);
	assert.match(
		integration,
		/for \(const page of removeDisabledRedirectStubs\(fileURLToPath\(dir\)\)\)/,
	);
	// llms.txt 目录里剔除指向被关闭页面的 corePages
	const llms = read("src/pages/llms.txt.ts");
	assert.match(
		llms,
		/corePages: dropDisabledCorePages\(\s*llmsConfig\.corePages,\s*getDisabledPages\(\),?\s*\)/,
	);
});

test("F-121 hidden albums emit a robots noindex meta", () => {
	const albumPage = read("src/pages/albums/[id]/index.astro");
	assert.match(
		albumPage,
		/\{resolvedAlbum\.hidden && <meta slot="head" name="robots" content="noindex" \/>\}/,
	);
});

test("F-124 both post pages declare their canonical address", () => {
	const layout = read("src/layouts/Layout.astro");
	assert.match(layout, /canonical\?: string/);
	assert.match(layout, /<link rel="canonical" href=\{canonicalUrl\} \/>/);
	const grid = read("src/layouts/MainGridLayout.astro");
	assert.match(grid, /canonical\?: string/);
	assert.match(grid, /canonical=\{canonical\}/);
	for (const page of [
		"src/pages/posts/[...slug].astro",
		"src/pages/[...permalink].astro",
	]) {
		const source = read(page);
		assert.match(source, /canonical=\{canonicalPostUrl\}/);
		// JSON-LD 指向 permalink 规范页，避免双路由分裂收录
		assert.match(source, /url: canonicalPostHref,/);
		assert.match(source, /mainEntityOfPage: canonicalPostHref,/);
	}
});

test("F-9 series post entries expose their canonical URL", () => {
	for (const page of [
		"src/pages/posts/[...slug].astro",
		"src/pages/[...permalink].astro",
	]) {
		const source = read(page);
		assert.match(source, /url: getPostUrl\(entry\),/);
	}
});
