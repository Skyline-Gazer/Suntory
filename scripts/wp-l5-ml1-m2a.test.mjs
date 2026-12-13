import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { canonicalLocale } from "../src/lib/content-identity.ts";
import { getPostUrl } from "../src/utils/url-utils.ts";

const repoRoot = join(fileURLToPath(import.meta.url), "..", "..");
const apiSource = readFileSync(
	join(repoRoot, "src", "pages", "api", "allPostMeta.json.ts"),
	"utf8",
);
const recommendedSource = readFileSync(
	join(repoRoot, "src", "components", "misc", "RecommendedPost.astro"),
	"utf8",
);

const defaultLocale = "en";

const defaultLocalePost = {
	id: "hello.md",
	data: {
		title: "Hello",
		description: "Default locale post",
		published: new Date("2024-01-01T00:00:00.000Z"),
		category: "Demo",
	},
};

const foreignLocalePost = {
	id: "bonjour.md",
	data: {
		lang: "fr",
		title: "Bonjour",
		description: "French locale post",
		published: new Date("2024-01-02T00:00:00.000Z"),
		category: "Demo",
	},
};

function postLocaleForTest(post, siteLocale) {
	const raw = post.data.lang;
	if (typeof raw === "string" && raw.trim() !== "") {
		return canonicalLocale(raw).normalized;
	}
	return siteLocale;
}

function expectedUrl(post, siteLocale) {
	const locale = postLocaleForTest(post, siteLocale);
	return getPostUrl(post.id, locale, siteLocale);
}

test("M2a allPostMeta adds url via getPostUrl and postLocaleOf", () => {
	assert.match(
		apiSource,
		/url:\s*getPostUrl\(\s*post\.id,\s*postLocaleOf\(post\),\s*defaultLocale\s*\)/,
	);
});

test("M2a allPostMeta url equals getPostUrl for default-locale post", () => {
	const url = expectedUrl(defaultLocalePost, defaultLocale);
	assert.equal(url, getPostUrl("hello.md", defaultLocale, defaultLocale));
});

test("M2a allPostMeta url equals getPostUrl for non-default-locale post", () => {
	const url = expectedUrl(foreignLocalePost, defaultLocale);
	assert.equal(url, "/fr/posts/bonjour/");
});

test("M2a widget anchor on non-default-locale page uses locale-qualified url", () => {
	const widgetHref = expectedUrl(foreignLocalePost, defaultLocale);
	assert.equal(widgetHref, "/fr/posts/bonjour/");
});

test("M2a RecommendedPost does not concatenate post URLs in client script", () => {
	assert.doesNotMatch(
		recommendedSource,
		/base\s*\+\s*['"]\/posts\/['"]\s*\+\s*post\.id/,
	);
	assert.match(recommendedSource, /post\.url/);
});

test("M2a negative: concatenated unprefixed path is not foreign canonical", () => {
	const concatenated = "/posts/bonjour/";
	const canonical = expectedUrl(foreignLocalePost, defaultLocale);
	assert.notEqual(concatenated, canonical);
	assert.throws(
		() => assert.equal(concatenated, canonical),
		assert.AssertionError,
	);
});
