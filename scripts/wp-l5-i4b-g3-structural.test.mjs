// WP-L5-I4B — G3 structural assertion (five render sites carry url + iconify branches)
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

function countBranches(source) {
	const imgs = (source.match(/kind === "url"/g) ?? []).length;
	const icons = (source.match(/kind === "iconify"/g) ?? []).length;
	return { imgs, icons };
}

test("G3 both nav components use shared resolver import", () => {
	for (const file of [
		"src/components/layout/DropdownMenu.astro",
		"src/components/layout/NavMenuPanel.astro",
	]) {
		const src = readFileSync(file, "utf8");
		assert.match(src, /resolveNavIcon/);
		assert.match(src, /nav-icon-utils/);
	}
});

test("G3 five sites include img and Icon branches", () => {
	const dropdown = readFileSync(
		"src/components/layout/DropdownMenu.astro",
		"utf8",
	);
	const mobile = readFileSync(
		"src/components/layout/NavMenuPanel.astro",
		"utf8",
	);
	const d = countBranches(dropdown);
	const m = countBranches(mobile);
	assert.ok(d.imgs >= 3, "dropdown url branches");
	assert.ok(d.icons >= 3, "dropdown iconify branches");
	assert.ok(m.imgs >= 2, "mobile url branches");
	assert.ok(m.icons >= 2, "mobile iconify branches");
});

test("G3 negative control: no bare icon-only guard without resolver", () => {
	const dropdown = readFileSync(
		"src/components/layout/DropdownMenu.astro",
		"utf8",
	);
	assert.doesNotMatch(
		dropdown,
		/\{processedLink\.icon && <Icon name=\{processedLink\.icon\}/,
	);
});
