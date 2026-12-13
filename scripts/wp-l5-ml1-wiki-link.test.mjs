import assert from "node:assert/strict";
import { test } from "node:test";
import { getPostUrl } from "../src/utils/url-utils.ts";

test("wiki-link plugin resolves via getPostUrl for target locale (M2/M7)", () => {
	// remark-wiki-link.js routes internal links through getPostUrl(postId, locale, defaultLocale).
	assert.equal(getPostUrl("bonjour", "fr", "en"), "/fr/posts/bonjour/");
	assert.equal(getPostUrl("hello", "en", "en"), "/posts/hello/");
});
