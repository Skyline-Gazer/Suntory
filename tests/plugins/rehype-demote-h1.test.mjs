import assert from "node:assert/strict";
import { test } from "node:test";

import { siteMarkdownProcessor } from "../../src/utils/markdown-processor.mjs";

const renderer = await siteMarkdownProcessor.createRenderer({});

async function render(markdown, fileURL) {
	const { code } = await renderer.render(markdown, { fileURL });
	return code;
}

const POST_URL = new URL("file:///site/src/content/posts/demo.md");
const ABOUT_URL = new URL("file:///site/src/content/spec/about.md");

test("demotes body h1 to h2 inside post content", async () => {
	const html = await render("# Title Bar Takes Over\n\nBody text.\n", POST_URL);
	assert.match(html, /<h2[^>]*>/);
	assert.doesNotMatch(html, /<h1[^>]*>/);
});

test("demotes every post h1 while lower levels keep their depth", async () => {
	const html = await render("# First\n\n## Second\n\n### Third\n", POST_URL);
	assert.doesNotMatch(html, /<h1/);
	assert.match(html, /<h2[^>]*id="first"/);
	assert.match(html, /<h2[^>]*id="second"/);
	assert.match(html, /<h3[^>]*id="third"/);
});

test("leaves non-post markdown (about) h1 untouched", async () => {
	const html = await render("# About This Site\n", ABOUT_URL);
	assert.match(html, /<h1[^>]*>/);
});
