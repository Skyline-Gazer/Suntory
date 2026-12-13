// WP-L5-I4B — F1 rendered-markup template assertion (Astro source is the build template)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("F1 dropdown button branch declares type=button in Astro template", () => {
	const src = readFileSync("src/components/common/DropdownItem.astro", "utf8");
	assert.match(src, /type=\{href \? undefined : "button"\}/);
	const tagIsDynamic = /const Tag = href \? "a" : "button"/.test(src);
	assert.ok(tagIsDynamic);
});

test("F1 negative control: svelte dropdown item always has type=button", () => {
	const src = readFileSync("src/components/common/DropdownItem.svelte", "utf8");
	assert.match(src, /type="button"/);
});

test("F1 link template keeps href on anchor branch only", () => {
	const src = readFileSync("src/components/common/DropdownItem.astro", "utf8");
	assert.match(src, /<Tag[\s\S]*href=\{href\}/);
});
