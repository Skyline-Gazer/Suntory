import assert from "node:assert/strict";
import test from "node:test";

import { remarkFields } from "../../../src/plugins/markdown/remark-fields.mjs";

/** Wraps remarkFields and returns what it feeds to the real parser. */
function rewrite(source) {
	const fake = { parser: (s) => s };
	remarkFields.call(fake);
	return fake.parser(source);
}

test("rewrites spaced field containers outside fences (F-4)", () => {
	assert.equal(rewrite("::: field mood"), ':::field{name="mood"}');
	assert.equal(rewrite("::: field-group"), ":::field-group");
	assert.equal(rewrite("::: field"), ":::field");
	assert.equal(rewrite(':::field{name="mood"}'), ':::field{name="mood"}');
});

test("keeps field syntax verbatim inside fenced code blocks (F-4)", () => {
	const source = [
		"before",
		"",
		"```md",
		"::: field x",
		"```",
		"",
		"::: field real",
	].join("\n");
	assert.equal(
		rewrite(source),
		[
			"before",
			"",
			"```md",
			"::: field x",
			"```",
			"",
			':::field{name="real"}',
		].join("\n"),
	);
});

test("keeps field syntax verbatim inside tilde fences (F-4)", () => {
	assert.equal(
		rewrite(["~~~", "::: field x", "~~~"].join("\n")),
		["~~~", "::: field x", "~~~"].join("\n"),
	);
});

test("keeps field syntax verbatim inside fence content (F-4)", () => {
	assert.equal(
		rewrite(["~~~ts", 'const s = "::: field x";', "~~~"].join("\n")),
		["~~~ts", 'const s = "::: field x";', "~~~"].join("\n"),
	);
});
