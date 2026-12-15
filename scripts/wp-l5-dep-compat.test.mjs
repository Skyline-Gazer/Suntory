// WP-L5-DEP-COMPAT — compatibility check, negative controls, consumer predicates.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import {
	assertAdmittedRangePeerClean,
	assertConsumerEnforcementNotWeakened,
	assertNoProhibitedManifestResolver,
	auditPackedManifestCompatibility,
	auditRepositoryDependencyCompatibility,
	evaluateMdxPeerSet,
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

const consumerE2e =
	process.env.SUNTORY_DEP_COMPAT_E2E === "1" ||
	process.env.CI === "true" ||
	process.env.GITHUB_ACTIONS === "true";

function baselineManifest() {
	const raw = execFileSync("git", ["show", `${DEP_COMPAT_BASE}:package.json`], {
		cwd: repoRoot,
		encoding: "utf8",
	});
	return JSON.parse(raw);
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

test("GREEN: candidate manifest satisfies Family A pins and peer proof", () => {
	auditRepositoryDependencyCompatibility(repoRoot);
});

test("P-13: packed manifest audit rejects unsatisfied mdx@8.2.0 (NC-1)", () => {
	const manifest = readPackageManifest(repoRoot);
	const incompatible = {
		...manifest,
		dependencies: {
			...manifest.dependencies,
			"@astrojs/mdx": "8.2.0",
		},
	};
	assert.throws(
		() => auditPackedManifestCompatibility(incompatible),
		/exact pin|@astrojs\/mdx must be 8\.1\.6/,
	);
	const failures = evaluateMdxPeerSet("8.2.0", {
		astro: "7.4.14",
		"@astrojs/markdown-satteri": "0.4.10",
		"@astrojs/markdown-remark": "7.3.10",
	});
	assert.ok(failures.length >= 2, failures.join("; "));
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

test("P-16: positive environment restores after NC controls", () => {
	auditRepositoryDependencyCompatibility(repoRoot);
});

for (const packageManager of ["npm", "pnpm"]) {
	test(`P-04/P-05/P-10/P-11/P-12: strict ${packageManager} consumer install, builds, MDX render`, {
		skip: !consumerE2e,
		timeout: 1_800_000,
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
