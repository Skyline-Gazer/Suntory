// WP-L5-I4A item B — tag/category schema + wiki-link preview normalization (unit).
import assert from "node:assert/strict";
import { test } from "node:test";
import { parsePostsFrontmatter } from "../src/collections.ts";
import {
	normalizeWikiLinkCategory,
	normalizeWikiLinkTags,
} from "../src/plugins/remark-wiki-link.js";

test("B1 trims, drops empty, and deduplicates tags per post", () => {
	const { tags } = parsePostsFrontmatter({
		title: "t",
		published: new Date("2020-01-01"),
		tags: ["  foo ", "foo", "", "bar", " bar "],
	});
	assert.deepEqual(tags, ["foo", "bar"]);
});

test("B1 negative control: already-normal tags unchanged", () => {
	const { tags } = parsePostsFrontmatter({
		title: "t",
		published: new Date("2020-01-01"),
		tags: ["alpha", "beta"],
	});
	assert.deepEqual(tags, ["alpha", "beta"]);
});

test("B2 trims category and normalizes whitespace-only to empty string", () => {
	const spaced = parsePostsFrontmatter({
		title: "t",
		published: new Date("2020-01-01"),
		category: "  fixtures  ",
	});
	assert.equal(spaced.category, "fixtures");

	const blank = parsePostsFrontmatter({
		title: "t",
		published: new Date("2020-01-01"),
		category: "   ",
	});
	assert.equal(blank.category, "");
});

test("B2 null category keeps null handling", () => {
	const { category } = parsePostsFrontmatter({
		title: "t",
		published: new Date("2020-01-01"),
		category: null,
	});
	assert.equal(category, null);
});

test("B3 strict schema still rejects unknown keys", () => {
	assert.throws(() =>
		parsePostsFrontmatter({
			title: "t",
			published: new Date("2020-01-01"),
			unknownKey: true,
		}),
	);
});

test("B4 wiki-link preview applies the same tag and category normalization", () => {
	assert.deepEqual(normalizeWikiLinkTags(["  foo ", "foo", "", "bar"]), [
		"foo",
		"bar",
	]);
	assert.equal(normalizeWikiLinkCategory("  cat  "), "cat");
});

test("B4 negative control: wiki-link tags that need no trim stay as-is", () => {
	assert.deepEqual(normalizeWikiLinkTags(["plain"]), ["plain"]);
	assert.equal(normalizeWikiLinkCategory("plain"), "plain");
});
