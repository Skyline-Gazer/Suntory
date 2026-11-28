import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
	escapeXml,
	renderFeedHtml,
	sanitizeMdxForFeed,
} from "../../src/utils/feed-text.mjs";

test("sanitizeMdxForFeed strips top-level MDX imports and components", () => {
	const mdx = [
		"import { MdxShowcase } from \"@components/mdx/MdxShowcase.astro\";",
		"",
		"text before",
		"",
		"<Card>label</Card>",
		"",
		"end",
	].join("\n");
	assert.equal(
		sanitizeMdxForFeed(mdx),
		["", "text before", "", "label", "", "end"].join("\n").trim(),
	);
});

test("sanitizeMdxForFeed keeps import statements inside fenced code", () => {
	const mdx = [
		"import { x } from \"y\";",
		"",
		"```ts",
		"import { z } from \"pkg\";",
		"export const demo = 1;",
		"```",
		"",
		"<Card>label</Card>",
	].join("\n");
	const cleaned = sanitizeMdxForFeed(mdx);
	assert.doesNotMatch(cleaned, /import \{ x \}/);
	assert.match(cleaned, /import \{ z \} from "pkg";/);
	assert.match(cleaned, /export const demo = 1;/);
});

test("renderFeedHtml renders through the site remark/rehype pipeline", async () => {
	const html = await renderFeedHtml(":::note\nImportant detail\n:::\n\nA 3:4 shot.");
	assert.doesNotMatch(html, /:::note/);
	assert.match(html, /<aside>/);
	assert.match(html, /Important detail/);
	assert.match(html, /3:4/);
});

test("rss.xml escapes the language attribute (F-49)", () => {
	const source = readFileSync(new URL("../../src/pages/rss.xml.ts", import.meta.url), "utf8");
	assert.match(
		source,
		/customData: `<language>\$\{escapeXml\(siteConfig\.lang\)\}<\/language>`/,
	);
});
