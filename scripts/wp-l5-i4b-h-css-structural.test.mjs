// WP-L5-I4B — H1/H3 structural checks on main.css
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const H1_CLASSES = [
	"btn-plain",
	"btn-regular",
	"dropdown-item",
	"text-90",
	"text-75",
	"text-50",
	"text-30",
	"text-25",
];

test("H1 each named class declares plain color and dark override", () => {
	const css = readFileSync("src/styles/main.css", "utf8");
	for (const cls of H1_CLASSES) {
		const blockRe = new RegExp(
			`\\.${cls.replace(".", "\\.")}\\s*\\{[^}]*color:\\s*[^;]+;`,
		);
		assert.match(css, blockRe, `${cls} light color`);
		const darkRe = new RegExp(
			`:is\\(\\.dark[\\s\\S]*?\\.${cls.replace(".", "\\.")}[\\s\\S]*?color:\\s*[^;]+;`,
		);
		assert.match(css, darkRe, `${cls} dark color`);
	}
});

test("H3 diff touch negative control: unrelated selector unchanged pattern", () => {
	const css = readFileSync("src/styles/main.css", "utf8");
	assert.match(css, /\.btn-card\s*\{/);
	assert.doesNotMatch(css, /\.btn-card\s*\{[^}]*:is\(\.dark/);
});
