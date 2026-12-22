// Issue #8 / #21 — release-time engines, peers, starter check path, documented matrix parity.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const repoRoot = join(import.meta.dirname, "..");
const readJson = (rel) => JSON.parse(readFileSync(join(repoRoot, rel), "utf8"));
const readText = (rel) => readFileSync(join(repoRoot, rel), "utf8");

export function assertCompatibilityMatrixConsistency({
	theme,
	starter,
	nodeMajor,
	consumerInstallDoc,
	schemaContent,
}) {
	const nodeFloor = `>=${nodeMajor}.0.0`;
	const peers = theme.peerDependencies ?? {};
	assert.equal(
		theme.engines?.node,
		nodeFloor,
		"theme engines.node must match .node-version floor",
	);
	assert.equal(
		starter.engines?.node,
		nodeFloor,
		"starter engines.node must match .node-version floor",
	);
	assert.equal(starter.scripts?.check, "astro check");
	assert.equal(starter.dependencies?.astro, peers.astro);
	assert.equal(
		starter.dependencies?.["@astrojs/svelte"],
		peers["@astrojs/svelte"],
	);
	assert.equal(starter.dependencies?.svelte, peers.svelte);
	assert.equal(starter.dependencies?.["suntory-theme"], theme.version);
	assert.equal(
		starter.devDependencies?.["@astrojs/check"],
		peers["@astrojs/check"],
	);
	assert.equal(starter.devDependencies?.typescript, peers.typescript);
	assert.ok(
		typeof schemaContent === "string" && schemaContent.includes("$schema"),
		"suntory-config schema must ship in dist/",
	);
	for (const token of [
		nodeFloor,
		theme.version,
		peers.astro,
		peers["@astrojs/svelte"],
		"Compatibility and upgrade matrix",
		"Astro upgrade policy",
		"npm run check",
	]) {
		assert.match(
			consumerInstallDoc,
			new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")),
		);
	}
}

function loadRepoInputs() {
	const schemaPath = join(repoRoot, "dist/schemas/suntory-config.schema.json");
	return {
		theme: readJson("package.json"),
		starter: readJson("starter/package.json"),
		nodeMajor: readText(".node-version").trim(),
		consumerInstallDoc: readText("docs/consumer-install.md"),
		schemaContent: existsSync(schemaPath)
			? readFileSync(schemaPath, "utf8")
			: "",
	};
}

test("#21 release compatibility matrix is internally consistent", () => {
	assertCompatibilityMatrixConsistency(loadRepoInputs());
});

test("#21 negative: deliberately mismatched engines.node fails the consistency gate", () => {
	const base = loadRepoInputs();
	const currentMajor = Number.parseInt(base.nodeMajor, 10);
	assert.throws(
		() =>
			assertCompatibilityMatrixConsistency({
				...base,
				theme: {
					...base.theme,
					engines: { node: `>=${currentMajor - 2}.0.0` },
				},
			}),
		/theme engines\.node must match/,
	);
	assert.throws(
		() =>
			assertCompatibilityMatrixConsistency({
				...base,
				starter: {
					...base.starter,
					engines: { node: `>=${currentMajor + 2}.0.0` },
				},
			}),
		/starter engines\.node must match/,
	);
});

test("release-readiness documents #6 historical source-distribution limitation", () => {
	const doc = readText("docs/release-readiness.md");
	assert.match(doc, /#6|Issue #6/i);
	assert.match(doc, /does \*\*not\*\* rewrite, redact, or license-filter/i);
	assert.match(doc, /source distribution/i);
});
