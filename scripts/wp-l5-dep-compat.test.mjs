// WP-L5-DEP-COMPAT — compatibility check, negative controls, consumer predicates.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	existsSync,
	mkdtempSync,
	readFileSync,
	realpathSync,
	rmSync,
	writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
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
	registryEnv,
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

function p15Sha256(value) {
	return createHash("sha256").update(value).digest("hex");
}

function p15Normalize(value, replacements) {
	if (typeof value === "string") {
		let output = value;
		for (const [from, to] of replacements) output = output.replaceAll(from, to);
		return output;
	}
	if (Array.isArray(value))
		return value.map((item) => p15Normalize(item, replacements));
	if (value && typeof value === "object") {
		return Object.fromEntries(
			Object.keys(value)
				.sort()
				.map((key) => [key, p15Normalize(value[key], replacements)]),
		);
	}
	return value;
}

function p15GraphNodeCount(graph) {
	let count = 0;
	const walk = (node) => {
		if (Array.isArray(node)) {
			for (const item of node) walk(item);
			return;
		}
		if (!node || typeof node !== "object") return;
		for (const field of [
			"dependencies",
			"devDependencies",
			"optionalDependencies",
		]) {
			for (const child of Object.values(node[field] ?? {})) {
				count += 1;
				walk(child);
			}
		}
	};
	walk(graph);
	return count;
}

function captureP15ConsumerEvidence(
	repoRoot,
	siteRoot,
	tarball,
	packageManager,
) {
	const directory = process.env.DEP_COMPAT_P15_DIR;
	if (!directory) return;
	const graphArgs =
		packageManager === "npm"
			? ["ls", "--all", "--json"]
			: ["list", "--depth", "Infinity", "--json"];
	const graphRun = spawnSync(packageManager, graphArgs, {
		cwd: siteRoot,
		encoding: "utf8",
		env: registryEnv(),
		maxBuffer: 64 * 1024 * 1024,
	});
	if (graphRun.error || graphRun.status !== 0) {
		throw new Error(
			`P15 ${packageManager} graph failed: ${graphRun.error?.message ?? graphRun.status}`,
		);
	}
	const relativeTarball = relative(siteRoot, tarball);
	const pairs = [
		[tarball, "<TARBALL>"],
		[realpathSync(tarball), "<TARBALL>"],
		[dirname(tarball), "<PACK>"],
		[realpathSync(dirname(tarball)), "<PACK>"],
		[relativeTarball, "<TARBALL>"],
		[dirname(relativeTarball), "<PACK>"],
		[siteRoot, "<CONSUMER>"],
		[realpathSync(siteRoot), "<CONSUMER>"],
		[repoRoot, "<WORKSPACE>"],
		[realpathSync(repoRoot), "<WORKSPACE>"],
	]
		.filter(([from]) => typeof from === "string" && from.length > 1)
		.sort((left, right) => right[0].length - left[0].length);
	const rawGraph = graphRun.stdout;
	const graph = p15Normalize(JSON.parse(rawGraph), pairs);
	const graphBytes = Buffer.from(JSON.stringify(graph));
	const lockfile =
		packageManager === "npm" ? "package-lock.json" : "pnpm-lock.yaml";
	const rawLock = readFileSync(join(siteRoot, lockfile));
	const lockBytes = Buffer.from(p15Normalize(rawLock.toString("utf8"), pairs));
	const tarballBytes = readFileSync(tarball);
	const graphText = graphBytes.toString("utf8");
	const lockText = lockBytes.toString("utf8");
	for (const [from] of pairs) {
		if (graphText.includes(from) || lockText.includes(from)) {
			throw new Error(
				`P15 ${packageManager} consumer evidence contains a private path`,
			);
		}
	}
	const record = {
		schema: "suntory.dep-compat.p15-consumer.v1",
		manager: packageManager,
		manager_version: execFileSync(packageManager, ["--version"], {
			cwd: siteRoot,
			encoding: "utf8",
			env: registryEnv(),
		}).trim(),
		repo_commit: execFileSync("git", ["rev-parse", "HEAD"], {
			cwd: repoRoot,
			encoding: "utf8",
		}).trim(),
		repo_tree: execFileSync("git", ["rev-parse", "HEAD^{tree}"], {
			cwd: repoRoot,
			encoding: "utf8",
		}).trim(),
		tarball_sha256: p15Sha256(tarballBytes),
		tarball_bytes: tarballBytes.length,
		lockfile,
		lockfile_raw_sha256: p15Sha256(rawLock),
		lockfile_sha256: p15Sha256(lockBytes),
		graph_raw_sha256: p15Sha256(rawGraph),
		graph_sha256: p15Sha256(graphBytes),
		graph_node_count: p15GraphNodeCount(graph),
	};
	writeFileSync(
		join(directory, `consumer-${packageManager}-graph.json`),
		graphBytes,
	);
	writeFileSync(join(directory, `consumer-${packageManager}-lock`), lockBytes);
	writeFileSync(
		join(directory, `consumer-${packageManager}-tarball.tgz`),
		tarballBytes,
	);
	writeFileSync(
		join(directory, `consumer-${packageManager}.json`),
		`${JSON.stringify(record, null, 2)}\n`,
		"utf8",
	);
	const persistedGraph = readFileSync(
		join(directory, `consumer-${packageManager}-graph.json`),
	);
	const persistedLock = readFileSync(
		join(directory, `consumer-${packageManager}-lock`),
	);
	const persistedTarball = readFileSync(
		join(directory, `consumer-${packageManager}-tarball.tgz`),
	);
	if (
		p15Sha256(persistedGraph) !== record.graph_sha256 ||
		p15Sha256(persistedLock) !== record.lockfile_sha256 ||
		p15Sha256(persistedTarball) !== record.tarball_sha256
	) {
		throw new Error(
			`P15 ${packageManager} persisted consumer evidence changed before cleanup`,
		);
	}
}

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
		captureP15ConsumerEvidence(repoRoot, site, tarball, packageManager);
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
