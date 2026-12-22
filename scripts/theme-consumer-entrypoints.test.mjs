// R9 pnpm — theme routes must use module-relative injectRoute entrypoints.
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
	themePackageRoot,
	themePageEntryUrl,
} from "../src/integration/theme-consumer.ts";

const repoRoot = path.resolve(import.meta.dirname, "..");
const moduleUrl = pathToFileURL(
	path.join(repoRoot, "dist/integration/index.js"),
).href;

test("themePageEntryUrl resolves under package root and not consumer cwd", () => {
	const resolved = fileURLToPath(themePageEntryUrl(moduleUrl, "404.astro"));
	const packageRoot = themePackageRoot(moduleUrl);
	assert.equal(resolved, path.join(packageRoot, "src/pages/404.astro"));
	const fakeConsumer = mkdtempSync(
		path.join(path.dirname(repoRoot), "suntory-pnpm-cwd-"),
	);
	try {
		process.chdir(fakeConsumer);
		const again = fileURLToPath(themePageEntryUrl(moduleUrl, "sponsor.astro"));
		assert.equal(again, path.join(packageRoot, "src/pages/sponsor.astro"));
		assert.ok(!again.startsWith(`${fakeConsumer}${path.sep}`));
	} finally {
		process.chdir(repoRoot);
		rmSync(fakeConsumer, { recursive: true, force: true });
	}
});

test("leading-slash strip would wrongly nest absolute store paths under consumer cwd", () => {
	const storePage =
		"/home/ian/.local/share/pnpm/store/v10/node_modules/suntory-theme/src/pages/sponsor.astro";
	const consumer = "/tmp/suntory-r9-pnpm-fake/site";
	const munged = path.join(consumer, storePage.replace(/^\//, ""));
	assert.equal(
		munged,
		`${consumer}/home/ian/.local/share/pnpm/store/v10/node_modules/suntory-theme/src/pages/sponsor.astro`,
	);
});

test("themePageEntryUrl rejects traversal but allows rest-param segments", () => {
	assert.throws(
		() => themePageEntryUrl(moduleUrl, "../secret.astro"),
		/invalid/,
	);
	assert.throws(
		() => themePageEntryUrl(moduleUrl, "posts/../../secret.astro"),
		/invalid/,
	);
	const resolved = fileURLToPath(
		themePageEntryUrl(moduleUrl, "[...page].astro"),
	);
	assert.match(resolved, /\[\.\.\.page\]\.astro$/);
});
