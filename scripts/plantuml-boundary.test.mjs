import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const repoRoot = path.resolve(import.meta.dirname, "..");
const distRoot = path.join(repoRoot, "dist");

function walkFiles(dir) {
	return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const full = path.join(dir, entry.name);
		if (entry.isSymbolicLink()) return [];
		return entry.isDirectory() ? walkFiles(full) : [full];
	});
}

test("F-40 built dist/ emits zero plantuml.com URLs, zero .plantuml-container DOM, zero theme-switch scripts, and highlights plantuml via Expressive Code", () => {
	assert.equal(
		existsSync(distRoot),
		true,
		"dist/ directory must exist; run `pnpm build` before verifying built output",
	);

	const siteRoot = existsSync(path.join(distRoot, "client"))
		? path.join(distRoot, "client")
		: distRoot;

	const textExtensions = new Set([
		".html",
		".js",
		".mjs",
		".cjs",
		".css",
		".xml",
		".json",
		".txt",
		".svg",
	]);
	const matches = [];
	for (const file of walkFiles(distRoot)) {
		if (!textExtensions.has(path.extname(file).toLowerCase())) {
			continue;
		}
		const content = readFileSync(file, "utf8");
		if (/plantuml\.com/i.test(content)) {
			matches.push(path.relative(repoRoot, file));
		}
	}
	assert.deepEqual(
		matches,
		[],
		`expected 0 plantuml.com URLs in dist/, found in: ${matches.join(", ")}`,
	);

	const postHtmlPath = path.join(
		siteRoot,
		"posts",
		"markdown-plantuml",
		"index.html",
	);
	assert.equal(
		existsSync(postHtmlPath),
		true,
		`expected built post at ${path.relative(repoRoot, postHtmlPath)}`,
	);

	const postHtml = readFileSync(postHtmlPath, "utf8");
	assert.equal(
		/plantuml-container|plantuml-diagram-container|plantuml-image|data-plantuml-/i.test(
			postHtml,
		),
		false,
		"expected 0 PlantUML container/image DOM markers when PlantUML is disabled",
	);
	assert.equal(
		/plantumlThemeInit|plantuml-theme-switch/i.test(postHtml),
		false,
		"expected 0 plantuml-theme-switch inline scripts when PlantUML is disabled",
	);
	const block = postHtml.match(
		/<pre data-language="plantuml">([\s\S]*?)<\/pre>/,
	)?.[1];
	assert.ok(block?.includes("@startuml"), "missing PlantUML source");
	const tokenColors = new Set(
		Array.from(
			block.matchAll(/<span style="--0:([^;"]+)/g),
			([, color]) => color,
		),
	);
	assert.ok(
		tokenColors.size > 1,
		"PlantUML source uses the plain-text fallback",
	);
});
