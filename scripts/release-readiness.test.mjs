// Issue #8 — release-readiness evidence shape and governance tarball controls.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
	assertNoForbiddenPublishPaths,
	defaultRepoRoot,
	FORBIDDEN_PUBLISH_PREFIXES,
} from "./check-package-boundary.mjs";
import { buildReleaseReadinessEvidence } from "./release-readiness.mjs";

const repoRoot = defaultRepoRoot();

test("release-readiness JSON is deterministic for a fixed candidate", async () => {
	const a = await buildReleaseReadinessEvidence(repoRoot, { skipPack: true });
	const b = await buildReleaseReadinessEvidence(repoRoot, { skipPack: true });
	assert.deepEqual(a, b);
	assert.equal(a.schema, "suntory-release-readiness/v1");
	assert.equal(typeof a.candidate.commit, "string");
	assert.equal(a.checks.safePathParity, "pass");
	assert.equal(a.checks.starterDistribution, "pass");
	assert.equal(a.checks.assetProvenance, "pass");
	assert.equal(a.limitations.p07, "OPEN_LIMITATION");
	assert.equal(a.limitations.gateL5DepCompat, "OPEN");
});

test("negative: governance paths fail publish inventory audit", () => {
	assert.throws(
		() =>
			assertNoForbiddenPublishPaths([
				"package.json",
				"openspec/changes/foo/proposal.md",
			]),
		/openspec\//,
	);
	assert.ok(FORBIDDEN_PUBLISH_PREFIXES.includes("AGENTS.md"));
});
