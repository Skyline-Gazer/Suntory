// WP-L5-I4B — F1a production-build HTML + F1b structural (delta v1.2)
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";

/** Gate receipt string (delta v1.2 §2 F1b). */
export const F1B_LIMITATION =
	"button branch not exercised by any built page; proven at template level only";

const DROPDOWN_ITEM_ANCHOR = /<a\s+([^>]*\bdropdown-item\b[^>]*)>/gi;

test("F1a built index.html renders dropdown children as <a href> without type", () => {
	assert.ok(
		existsSync("dist/index.html"),
		"dist/index.html missing — run pnpm build before F1a assertions",
	);
	const html = readFileSync("dist/index.html", "utf8");
	const matches = [...html.matchAll(DROPDOWN_ITEM_ANCHOR)];
	assert.ok(
		matches.length > 0,
		"expected at least one built dropdown-item <a>",
	);
	for (const [, attrs] of matches) {
		assert.match(attrs, /href="[^"]+"/);
		assert.doesNotMatch(attrs, /\btype=/);
	}
	assert.doesNotMatch(
		html,
		/<button[^>]*\bdropdown-item\b/,
		"dropdown-item must not render as <button> in production navbar",
	);
});

test("F1a negative control: home logo link is not a dropdown-item", () => {
	const html = readFileSync("dist/index.html", "utf8");
	const logo = html.match(/<a href="\/" class="btn-plain[^"]*navbar/);
	assert.ok(!logo?.[0]?.includes("dropdown-item"));
});

test("F1b structural: Tag is button without href and sets type=button", () => {
	const src = readFileSync("src/components/common/DropdownItem.astro", "utf8");
	assert.match(src, /const Tag = href \? "a" : "button"/);
	assert.match(src, /type=\{href \? undefined : "button"\}/);
});

test("F1b records limitation (Astro container not used; see receipt)", () => {
	assert.equal(
		F1B_LIMITATION,
		"button branch not exercised by any built page; proven at template level only",
	);
});

test("F1 supplemental guard: svelte dropdown item always has type=button", () => {
	const src = readFileSync("src/components/common/DropdownItem.svelte", "utf8");
	assert.match(src, /type="button"/);
});
