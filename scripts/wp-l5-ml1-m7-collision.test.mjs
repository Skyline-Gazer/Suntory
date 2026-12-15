import assert from "node:assert/strict";
import { test } from "node:test";
import { assertUniquePostSlugsForLocale } from "../src/lib/post-slug-collision.ts";

const duplicatePosts = [
	{
		id: "dup.md",
		filePath: "content/posts/a.md",
		data: {},
		collection: "posts",
	},
	{
		id: "dup.md",
		filePath: "content/posts/b.md",
		data: {},
		collection: "posts",
	},
];

test("M7 same-locale duplicate slug fails with POST_SLUG_COLLISION", () => {
	assert.throws(
		() => assertUniquePostSlugsForLocale(duplicatePosts, "en"),
		(err) =>
			err instanceof Error &&
			err.message.includes("[POST_SLUG_COLLISION]") &&
			err.message.includes("locale=en") &&
			!err.message.includes("body"),
	);
});
