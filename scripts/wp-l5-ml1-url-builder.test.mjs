import assert from "node:assert/strict";
import { test } from "node:test";
import * as urlUtils from "../src/utils/url-utils.ts";

function withBaseUrl(base, fn) {
	const prev = process.env.BASE_URL;
	if (base === undefined) delete process.env.BASE_URL;
	else process.env.BASE_URL = base;
	try {
		return fn();
	} finally {
		if (prev === undefined) delete process.env.BASE_URL;
		else process.env.BASE_URL = prev;
	}
}

test("M2 getPostUrl prefixes non-default locales only", () => {
	const url = withBaseUrl(undefined, () =>
		urlUtils.getPostUrl("hello.md", "fr", "en"),
	);
	assert.equal(url, "/fr/posts/hello/");
	assert.equal(urlUtils.getPostUrl("hello.md", "en", "en"), "/posts/hello/");
});

test("M2 getPostUrl respects BASE_URL", () => {
	const url = withBaseUrl("/blog/", () =>
		urlUtils.getPostUrl("a/b.md", "ja", "en"),
	);
	assert.equal(url, "/blog/ja/posts/a/b/");
});

test("M2 negative: unprefixed path is not used for foreign locale", () => {
	const foreign = urlUtils.getPostUrl("x.md", "fr", "en");
	const wrong = urlUtils.getPostUrl("x.md", "en", "en");
	assert.notEqual(foreign, wrong);
	assert.ok(!foreign.startsWith("/posts/"));
});
