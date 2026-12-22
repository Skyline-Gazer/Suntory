// Issue #8 Option A — machine-checkable starter distribution inventory.
import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultRepoRoot } from "./check-package-boundary.mjs";
import {
	assertStarterForbiddenAbsent,
	auditStarterDistribution,
	STARTER_DISTRIBUTION_INVENTORY,
} from "./check-starter-distribution.mjs";

const repoRoot = defaultRepoRoot();

test("starter tree matches the closed allowlist inventory", () => {
	assert.deepEqual(
		auditStarterDistribution(repoRoot).inventory,
		[...STARTER_DISTRIBUTION_INVENTORY].sort(),
	);
});

test("negative: governance paths are rejected from starter inventory audit", () => {
	assert.throws(
		() =>
			assertStarterForbiddenAbsent([
				"README.md",
				"AGENTS.md",
				".github/workflows/build.yml",
			]),
		/AGENTS\.md/,
	);
});

test("starter package has no install-phase scripts and remains private", () => {
	const { manifest } = auditStarterDistribution(repoRoot);
	assert.equal(manifest.private, true);
	for (const key of ["preinstall", "install", "postinstall", "prepare"]) {
		assert.equal(manifest.scripts?.[key], undefined, key);
	}
	assert.ok(manifest.dependencies?.["suntory-theme"]);
	assert.ok(manifest.engines?.node);
});
