// WP-L5-DEP-COMPAT — compatibility check, negative controls, P-15 release wiring, consumer predicates.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
	existsSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { parse as parseYaml } from "yaml";
import {
	assertAdmittedRangePeerClean,
	assertConsumerEnforcementNotWeakened,
	assertNoProhibitedManifestResolver,
	auditPackedManifestCompatibility,
	auditRepositoryDependencyCompatibility,
	evaluateMdxPeerSet,
	readImporterResolvedVersions,
} from "./check-dep-peer-compat.mjs";
import {
	defaultRepoRoot,
	readPackageManifest,
} from "./check-package-boundary.mjs";
import {
	cleanupDir,
	packTarballInRepo,
	scaffoldConsumerSite,
	scratchTmp,
} from "./lib/consumer-contract.mjs";
import {
	assertMdxFixtureRendered,
	installThemeTarballStrict,
	runConsumerBuildWithRetry,
	seedMdxFixture,
} from "./lib/dep-compat-consumer.mjs";

const repoRoot = defaultRepoRoot();
const DEP_COMPAT_BASE =
	process.env.SUNTORY_DEP_COMPAT_BASE_COMMIT ??
	"7f0c05b142bed4d1f81ee13397d99885981bfbe3";

const consumerE2e = process.env.SUNTORY_DEP_COMPAT_E2E === "1";

const selectedPackageManagers = (
	process.env.SUNTORY_DEP_COMPAT_PACKAGE_MANAGERS ?? "npm,pnpm"
)
	.split(",")
	.map((pm) => pm.trim())
	.filter(Boolean);
assert.ok(
	selectedPackageManagers.length > 0 &&
		selectedPackageManagers.every((pm) => pm === "npm" || pm === "pnpm"),
	`SUNTORY_DEP_COMPAT_PACKAGE_MANAGERS must list npm and/or pnpm; got ${JSON.stringify(process.env.SUNTORY_DEP_COMPAT_PACKAGE_MANAGERS)}`,
);

function baselineManifest() {
	const raw = execFileSync("git", ["show", `${DEP_COMPAT_BASE}:package.json`], {
		cwd: repoRoot,
		encoding: "utf8",
	});
	return JSON.parse(raw);
}

/** Verify release.yml natively wires DEP-COMPAT & R9 consumer qualification without bypass. */
function assertReleaseWorkflowP15Integrity(releaseYamlText) {
	const doc = parseYaml(releaseYamlText);
	assert.ok(
		doc?.on?.workflow_dispatch !== undefined,
		"release.yml must be workflow_dispatch",
	);
	assert.equal(doc?.on?.push, undefined, "release.yml must not run on push");
	assert.equal(
		doc?.on?.pull_request,
		undefined,
		"release.yml must not run on pull_request",
	);

	const depJob = doc?.jobs?.["dep-compat"];
	assert.ok(depJob, "release.yml missing dep-compat job");
	assert.notEqual(
		depJob["continue-on-error"],
		true,
		"dep-compat job must not set continue-on-error",
	);
	const depMatrix = depJob.strategy?.matrix?.package_manager ?? [];
	assert.ok(
		depMatrix.includes("npm") && depMatrix.includes("pnpm"),
		"dep-compat matrix must include both npm and pnpm",
	);
	const depStep = (depJob.steps ?? []).find(
		(step) =>
			typeof step.run === "string" &&
			step.run.includes("pnpm test:wp-l5-dep-compat"),
	);
	assert.ok(depStep, "dep-compat job must invoke pnpm test:wp-l5-dep-compat");
	assert.notEqual(
		depStep["continue-on-error"],
		true,
		"dep-compat step must not set continue-on-error",
	);
	assert.equal(
		depStep.if,
		undefined,
		"dep-compat step must not be conditionally skipped",
	);
	assert.equal(
		String(depStep.env?.SUNTORY_DEP_COMPAT_E2E),
		"1",
		"dep-compat step must set SUNTORY_DEP_COMPAT_E2E=1",
	);
	assert.match(
		String(depStep.env?.SUNTORY_DEP_COMPAT_PACKAGE_MANAGERS ?? ""),
		/matrix\.package_manager/,
		"dep-compat step must forward matrix.package_manager",
	);
	assert.match(
		String(depStep.env?.TMPDIR ?? ""),
		/runner\.temp/,
		"dep-compat step must bind TMPDIR to runner.temp",
	);

	const r9Job = doc?.jobs?.["r9-consumer"];
	assert.ok(r9Job, "release.yml missing r9-consumer job");
	assert.notEqual(
		r9Job["continue-on-error"],
		true,
		"r9-consumer job must not set continue-on-error",
	);
	const r9Matrix = r9Job.strategy?.matrix?.package_manager ?? [];
	assert.ok(
		r9Matrix.includes("npm") && r9Matrix.includes("pnpm"),
		"r9-consumer matrix must include both npm and pnpm",
	);
	const r9Step = (r9Job.steps ?? []).find(
		(step) =>
			typeof step.run === "string" &&
			step.run.includes("pnpm test:package-boundary"),
	);
	assert.ok(r9Step, "r9-consumer job must invoke pnpm test:package-boundary");
	assert.notEqual(
		r9Step["continue-on-error"],
		true,
		"r9-consumer step must not set continue-on-error",
	);
	assert.equal(
		r9Step.if,
		undefined,
		"r9-consumer step must not be conditionally skipped",
	);
	assert.equal(
		String(r9Step.env?.SUNTORY_R9_CONSUMER_E2E),
		"1",
		"r9-consumer step must set SUNTORY_R9_CONSUMER_E2E=1",
	);
	assert.match(
		String(r9Step.env?.SUNTORY_R9_PACKAGE_MANAGERS ?? ""),
		/matrix\.package_manager/,
		"r9-consumer step must forward matrix.package_manager",
	);
	assert.match(
		String(r9Step.env?.TMPDIR ?? ""),
		/runner\.temp/,
		"r9-consumer step must bind TMPDIR to runner.temp",
	);

	const boundariesJob = doc?.jobs?.["release-boundaries"];
	assert.ok(boundariesJob, "release.yml missing release-boundaries job");
	assert.notEqual(
		boundariesJob["continue-on-error"],
		true,
		"release-boundaries job must not set continue-on-error",
	);

	const gate = doc?.jobs?.["release-qualification-gate"];
	assert.ok(gate, "release.yml missing release-qualification-gate job");
	assert.notEqual(
		gate["continue-on-error"],
		true,
		"gate job must not set continue-on-error",
	);
	assert.equal(
		gate.if,
		"always()",
		"release-qualification-gate must set if: always() to fail closed on cancelled/skipped upstream jobs",
	);
	const needs = Array.isArray(gate.needs) ? gate.needs : [gate.needs];
	for (const required of ["release-boundaries", "r9-consumer", "dep-compat"]) {
		assert.ok(
			needs.includes(required),
			`release-qualification-gate must depend on ${required}`,
		);
	}
	const gateStep = (gate.steps ?? []).find(
		(step) =>
			typeof step.run === "string" &&
			step.run.includes('!= "success"') &&
			step.run.includes("exit 1"),
	);
	assert.ok(
		gateStep,
		"release-qualification-gate must explicitly verify all upstream results equal success and exit 1 otherwise",
	);
	assert.notEqual(
		gateStep["continue-on-error"],
		true,
		"gate step must not set continue-on-error",
	);
	assert.equal(
		gateStep.if,
		undefined,
		"gate step must not be conditionally skipped",
	);
	for (const expr of [
		"needs.release-boundaries.result",
		"needs.r9-consumer.result",
		"needs.dep-compat.result",
	]) {
		const envValues = Object.values(gateStep.env ?? {}).map(String);
		assert.ok(
			envValues.some((val) => val.includes(expr)),
			`release-qualification-gate must inspect ${expr}`,
		);
	}
}

test("RED: baseline caret @astrojs/mdx admits an incompatible peer set", () => {
	const manifest = baselineManifest();
	assert.equal(manifest.dependencies["@astrojs/mdx"], "^8.1.6");
	const failures = evaluateMdxPeerSet("8.2.0", {
		astro: manifest.peerDependencies.astro,
		"@astrojs/markdown-satteri": "0.4.10",
		"@astrojs/markdown-remark": "7.3.10",
	});
	assert.ok(
		failures.length >= 2,
		`expected astro and satteri peer failures; got ${failures.join("; ")}`,
	);
});

test("GREEN: candidate manifest satisfies dynamic exact-pin and peer proof", () => {
	auditRepositoryDependencyCompatibility(repoRoot);
});

test("normal compatible dependency upgrade passes without modifying tests or CI", () => {
	const manifest = readPackageManifest(repoRoot);
	const upgradedManifest = {
		...manifest,
		dependencies: {
			...manifest.dependencies,
			"@astrojs/mdx": "8.2.1",
			"@astrojs/markdown-satteri": "0.5.1",
			"@astrojs/markdown-remark": "^7.4.0",
		},
		peerDependencies: {
			...manifest.peerDependencies,
			astro: "7.5.2",
		},
	};
	const upgradedLock = {
		astro: "7.5.2",
		"@astrojs/mdx": "8.2.1",
		"@astrojs/markdown-satteri": "0.5.1",
		"@astrojs/markdown-remark": "7.4.1",
	};
	const upgradedMdxPeers = {
		astro: "^7.5.0",
		"@astrojs/markdown-satteri": "^0.5.0",
		"@astrojs/markdown-remark": "^7.3.0",
	};
	assert.doesNotThrow(() =>
		auditPackedManifestCompatibility(
			upgradedManifest,
			upgradedLock,
			upgradedMdxPeers,
		),
	);
});

test("P-13: packed manifest audit rejects unsatisfied peer set (NC-1)", () => {
	const manifest = readPackageManifest(repoRoot);
	const lockResolved = readImporterResolvedVersions(repoRoot);
	// Fixed incompatible fixture (independent of live repo versions so upgrades never break NC-1)
	const incompatibleFixture = {
		...manifest,
		dependencies: {
			...manifest.dependencies,
			"@astrojs/mdx": "8.2.0",
			"@astrojs/markdown-satteri": "0.4.10",
		},
		peerDependencies: {
			...manifest.peerDependencies,
			astro: "7.4.14",
		},
	};
	assert.throws(
		() => auditPackedManifestCompatibility(incompatibleFixture, null),
		/requires astro|requires @astrojs\/markdown-satteri/,
	);
	const driftedManifest = {
		...manifest,
		dependencies: {
			...manifest.dependencies,
			"@astrojs/mdx": "99.0.0",
		},
	};
	assert.throws(
		() => auditPackedManifestCompatibility(driftedManifest, lockResolved),
		/does not match pnpm-lock\.yaml/,
	);
});

test("P-14 fail-closed: manifest overrides are rejected (NC-2)", () => {
	const manifest = readPackageManifest(repoRoot);
	assert.throws(
		() =>
			assertNoProhibitedManifestResolver({
				...manifest,
				overrides: { astro: "7.5.1" },
			}),
		/prohibited resolver configuration/,
	);
});

test("P-14 fail-closed: weakened consumer enforcement is rejected (NC-3)", () => {
	assert.throws(
		() =>
			assertConsumerEnforcementNotWeakened({
				npmrcText: "legacy-peer-deps=true\n",
			}),
		/weakened peer enforcement/,
	);
	assert.throws(
		() =>
			assertConsumerEnforcementNotWeakened({
				pnpmWorkspaceText:
					"peerDependencyRules:\n  ignoreMissing:\n    - astro\n",
			}),
		/weakened peer enforcement/,
	);
});

test("P-14 fail-closed: missing manifest evidence is rejected", () => {
	assert.throws(
		() => auditPackedManifestCompatibility(null),
		/missing or unparseable/,
	);
	assert.throws(
		() => assertAdmittedRangePeerClean({ dependencies: {} }),
		/missing @astrojs\/mdx/,
	);
});

test("P-14 fail-closed: unsupported range invariant is rejected", () => {
	const manifest = readPackageManifest(repoRoot);
	assert.throws(
		() =>
			assertAdmittedRangePeerClean({
				...manifest,
				dependencies: {
					...manifest.dependencies,
					"@astrojs/mdx": ">=8.1.6 <9.0.0",
				},
			}),
		/cannot establish §3.1 invariant/,
	);
});

test("P-15: release.yml natively enforces DEP-COMPAT and R9 without bypass", () => {
	const releaseYaml = readFileSync(
		join(repoRoot, ".github/workflows/release.yml"),
		"utf8",
	);
	assertReleaseWorkflowP15Integrity(releaseYaml);
	assert.throws(
		() =>
			assertReleaseWorkflowP15Integrity(
				releaseYaml.replace(
					/SUNTORY_DEP_COMPAT_E2E:\s*"?1"?/,
					'SUNTORY_DEP_COMPAT_E2E: "0"',
				),
			),
		/SUNTORY_DEP_COMPAT_E2E/,
	);
	assert.throws(
		() =>
			assertReleaseWorkflowP15Integrity(
				releaseYaml.replace("pnpm test:wp-l5-dep-compat", "echo skipped"),
			),
		/pnpm test:wp-l5-dep-compat/,
	);
	assert.throws(
		() =>
			assertReleaseWorkflowP15Integrity(
				releaseYaml.replace(
					"needs: [release-boundaries, r9-consumer, dep-compat]",
					"needs: [release-boundaries]",
				),
			),
		/must depend on/,
	);
	assert.throws(
		() =>
			assertReleaseWorkflowP15Integrity(
				releaseYaml.replace("    if: always()\n", ""),
			),
		/must set if: always\(\)/,
	);
});

test("P-16: positive environment restores after NC controls", () => {
	auditRepositoryDependencyCompatibility(repoRoot);
});

for (const packageManager of selectedPackageManagers) {
	test(`P-04/P-05/P-10/P-11/P-12: strict ${packageManager} consumer install, builds, MDX render`, {
		skip: !consumerE2e,
		timeout: 300_000,
	}, (t) => {
		const packDir = mkdtempSync(join(scratchTmp(), "dep-compat-pack-"));
		const site = mkdtempSync(
			join(scratchTmp(), `dep-compat-${packageManager}-`),
		);
		t.after(() => {
			cleanupDir(packDir);
			cleanupDir(site);
		});
		const tarball = packTarballInRepo(repoRoot, packDir);
		scaffoldConsumerSite(site);
		seedMdxFixture(site);
		installThemeTarballStrict(site, tarball, packageManager);
		runConsumerBuildWithRetry(site, "/", packageManager);
		assertMdxFixtureRendered(join(site, "dist"));
		runConsumerBuildWithRetry(site, "/blog/", packageManager);
		assert.ok(
			existsSync(join(site, "dist", "index.html")),
			"subpath build output missing",
		);
	});
}

test("MDX assertion helper detects missing rendered regions", () => {
	const dir = mkdtempSync(join(scratchTmp(), "dep-compat-mdx-neg-"));
	try {
		writeFileSync(
			join(dir, "index.html"),
			"<html><body>empty</body></html>",
			"utf8",
		);
		assert.throws(
			() => assertMdxFixtureRendered(dir),
			/missing MDX fixture output/,
		);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
