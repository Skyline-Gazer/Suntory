// Issue #8 / #21 — release-time engines, peers, starter check path, documented matrix parity.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const repoRoot = join(import.meta.dirname, "..");
const readJson = (rel) => JSON.parse(readFileSync(join(repoRoot, rel), "utf8"));
const readText = (rel) => readFileSync(join(repoRoot, rel), "utf8");

function loadMatrix() {
	const theme = JSON.parse(
		readFileSync(join(repoRoot, "package.json"), "utf8"),
	);
	const starter = JSON.parse(
		readFileSync(join(repoRoot, "starter/package.json"), "utf8"),
	);
	const nodeMajor = readFileSync(
		join(repoRoot, ".node-version"),
		"utf8",
	).trim();
	const peers = theme.peerDependencies ?? {};
	return {
		nodeFloor: `>=${nodeMajor}.0.0`,
		themeVersion: theme.version,
		astro: peers.astro,
		astroSvelte: peers["@astrojs/svelte"],
		svelte: peers.svelte,
		checkPeer: peers["@astrojs/check"],
		typescriptPeer: peers.typescript,
		starterAstro: starter.dependencies?.astro,
		starterSvelteIntegration: starter.dependencies?.["@astrojs/svelte"],
		starterSvelte: starter.dependencies?.svelte,
		starterTheme: starter.dependencies?.["suntory-theme"],
		starterCheckDev: starter.devDependencies?.["@astrojs/check"],
		starterTypescriptDev: starter.devDependencies?.typescript,
		schemaPath: "dist/schemas/suntory-config.schema.json",
	};
}

test("#21 release compatibility matrix is internally consistent", () => {
	const theme = readJson("package.json");
	const starter = readJson("starter/package.json");
	const matrix = loadMatrix();

	assert.equal(theme.engines?.node, matrix.nodeFloor);
	assert.equal(starter.engines?.node, matrix.nodeFloor);
	assert.equal(starter.scripts?.check, "astro check");
	assert.equal(starter.dependencies?.astro, matrix.astro);
	assert.equal(starter.dependencies?.["@astrojs/svelte"], matrix.astroSvelte);
	assert.equal(starter.dependencies?.svelte, matrix.svelte);
	assert.equal(starter.dependencies?.["suntory-theme"], matrix.themeVersion);
	assert.equal(matrix.starterCheckDev, matrix.checkPeer);
	assert.equal(matrix.starterTypescriptDev, matrix.typescriptPeer);
	assert.ok(
		readFileSync(join(repoRoot, matrix.schemaPath), "utf8").includes("$schema"),
		"suntory-config schema must ship in dist/",
	);
});

test("consumer-install documents the versioned matrix and Node floor", () => {
	const matrix = loadMatrix();
	const doc = readText("docs/consumer-install.md");
	for (const token of [
		matrix.nodeFloor,
		matrix.themeVersion,
		matrix.astro,
		matrix.astroSvelte,
		"Compatibility and upgrade matrix",
		"npm run check",
	]) {
		assert.match(doc, new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
	}
});

test("release-readiness documents #6 historical source-distribution limitation", () => {
	const doc = readText("docs/release-readiness.md");
	assert.match(doc, /#6|Issue #6/i);
	assert.match(doc, /does \*\*not\*\* rewrite, redact, or license-filter/i);
	assert.match(doc, /source distribution/i);
});
