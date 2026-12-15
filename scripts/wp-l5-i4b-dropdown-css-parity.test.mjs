// WP-L5-I4B — F5 structural parity between DropdownMenu.astro and main.css
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const REQUIRED_SNIPPETS = [
	".dropdown-menu",
	"invisible",
	'.dropdown-container:has([aria-expanded="true"]) .dropdown-menu',
	"visible",
	'.dropdown-container:has([aria-expanded="true"]) .dropdown-content',
	'addEventListener("focusout"',
];

test("F5 required dropdown visibility rules exist in both copies", () => {
	const astro = readFileSync(
		"src/components/layout/DropdownMenu.astro",
		"utf8",
	);
	const main = readFileSync("src/styles/main.css", "utf8");
	for (const snippet of REQUIRED_SNIPPETS) {
		if (snippet.startsWith("addEventListener")) {
			assert.match(
				astro,
				new RegExp(snippet.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
			);
			continue;
		}
		assert.match(
			astro,
			new RegExp(snippet.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
			`astro: ${snippet}`,
		);
		assert.match(
			main,
			new RegExp(snippet.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
			`main: ${snippet}`,
		);
	}
});

test("F5 negative control: legacy focus-within-only menu open rule removed from main", () => {
	const main = readFileSync("src/styles/main.css", "utf8");
	assert.doesNotMatch(
		main,
		/\.dropdown-container:focus-within \.dropdown-menu[\s\S]*?pointer-events-auto(?! visible)/,
	);
});
