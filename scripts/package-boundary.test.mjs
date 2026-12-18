// WP-L5-PKG — boundary tests (contract §5 P-01..P-04, P-06, §15 TDD).
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import {
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	rmSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, join as joinPath } from "node:path";
import { test } from "node:test";
import sharp from "sharp";
import { parseAllDocuments } from "yaml";
import {
	assertDeployAdapterAbsent,
	assertExportsSurface,
	assertNoInstallScripts,
	auditManifest,
	auditTarballInventory,
	defaultRepoRoot,
	readPackageManifest,
} from "./check-package-boundary.mjs";
import {
	assertArtifactsNotAliased,
	assertArtifactsUnmodified,
	assertConsumerMutation,
	assertInstalledMatchesNextArtifact,
	assertInstalledMatchesPriorArtifact,
	assertNestedPackageAbsent,
	assertSinglePackageTarball,
	assertUserPathsOutsidePackage,
	assertUserTreeUnchanged,
	cleanupDir,
	hashUserTree,
	installThemeTarball,
	packAndRecordAtCommit,
	packAndRecordInRepo,
	packTarballAtCommit,
	packTarballInRepo,
	provePackedArtifactDistinctness,
	R9_LOCK_SHA256,
	recordConsumerDependencyEvidence,
	registryEnv,
	runConsumerBuild,
	scaffoldConsumerSite,
	scratchTmp,
	seedUserOwnedMarkers,
	tarballDigest,
	verifyPackingLock,
	withCapacity,
} from "./lib/consumer-contract.mjs";

const repoRoot = defaultRepoRoot();

verifyPackingLock(repoRoot, R9_LOCK_SHA256);
withCapacity("initial package build", () =>
	execFileSync("node", ["scripts/build-theme-package.mjs"], {
		cwd: repoRoot,
		stdio: "pipe",
	}),
);

function npmPackDryRunPaths() {
	const out = execFileSync(
		"npm",
		["pack", "--dry-run", "--json", "--ignore-scripts"],
		{
			cwd: repoRoot,
			encoding: "utf8",
			maxBuffer: 64 * 1024 * 1024,
		},
	);
	const data = JSON.parse(out);
	const entry = Array.isArray(data) ? data[0] : data;
	return (entry.files ?? []).map((f) => f.path);
}

test("P-01/P-02/P-04: published manifest matches suntory-theme contract", () => {
	auditManifest(repoRoot);
});

test("P-01: npm pack inventory excludes starter and dev-only trees", () => {
	const paths = npmPackDryRunPaths();
	auditTarballInventory(paths);
	assert.ok(!paths.some((p) => p.startsWith("starter/")));
	assert.ok(
		!paths.some((p) => p === "docs/README.md" || p.startsWith("docs/")),
	);
});

test("P-02 negative: legacy ./integration export is rejected", () => {
	const base = readPackageManifest(repoRoot).exports;
	const mutated = {
		exports: {
			...base,
			"./integration": "./dist/integration/index.js",
		},
	};
	assert.throws(() => assertExportsSurface(mutated), /legacy export/);
});

test("P-03 RETROSPECTIVE_REGRESSION: postinstall marker is rejected", () => {
	const pkg = readPackageManifest(repoRoot);
	assert.throws(
		() =>
			assertNoInstallScripts({
				...pkg,
				scripts: { ...(pkg.scripts ?? {}), postinstall: "node evil.js" },
			}),
		/postinstall/,
	);
});

test("P-04 negative: deploy adapter in dependencies fails audit", () => {
	const pkg = readPackageManifest(repoRoot);
	const deps = { ...(pkg.dependencies ?? {}) };
	deps["@astrojs/cloudflare"] = "^14.4.10";
	assert.throws(
		() => assertDeployAdapterAbsent({ ...pkg, dependencies: deps }),
		/cloudflare/,
	);
});

test("P-04 negative: vendored adapter path in tarball fails inventory audit", () => {
	assert.throws(
		() =>
			auditTarballInventory([
				"package.json",
				"node_modules/@astrojs/cloudflare/index.js",
			]),
		/forbidden|adapter/i,
	);
});

for (const section of [
	"optionalDependencies",
	"bundledDependencies",
	"bundleDependencies",
]) {
	test(`P-04 negative: deploy adapter in ${section} fails audit`, () => {
		const adapter = "@astrojs/cloudflare";
		const block =
			section === "optionalDependencies"
				? { [adapter]: "^14.4.10" }
				: [adapter];
		assert.throws(
			() => assertDeployAdapterAbsent({ [section]: block }),
			new RegExp(section),
		);
	});
}

test("P-04: astro-icon owns its @iconify/utils dependency", () => {
	const { dependencies } = readPackageManifest(repoRoot);
	assert.ok(dependencies["astro-icon"]);
	assert.ok(dependencies.yaml);
	assert.equal(dependencies["@iconify/utils"], undefined);
});

function assertTakumiPin(specifier, resolved) {
	assert.match(
		specifier,
		/^\d+\.\d+\.\d+$/,
		"takumi-js must be pinned exactly",
	);
	assert.equal(specifier, resolved, "takumi-js must match pnpm-lock.yaml");
}

test("P-06: packed takumi-js matches the repository resolution exactly", (t) => {
	const dir = mkdtempSync(join(tmpdir(), "suntory-pack-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	const filename = execFileSync(
		"npm",
		["pack", "--ignore-scripts", "--silent", "--pack-destination", dir],
		{ cwd: repoRoot, encoding: "utf8" },
	).trim();
	const manifest = execFileSync(
		"tar",
		["-xOf", join(dir, filename), "package/package.json"],
		{ encoding: "utf8" },
	);
	// pnpm 12 stores the package manager and project in separate YAML documents.
	const lock = parseAllDocuments(
		readFileSync(join(repoRoot, "pnpm-lock.yaml"), "utf8"),
	).at(-1);
	assertTakumiPin(
		JSON.parse(manifest).dependencies["takumi-js"],
		lock.getIn(["importers", ".", "dependencies", "takumi-js", "version"]),
	);
});

test("P-06 controls: accept the locked pin and reject ranges or drift", () => {
	assertTakumiPin("2.22.1", "2.22.1");
	assert.throws(() => assertTakumiPin("^2.22.1", "2.22.1"), /pinned exactly/);
	assert.throws(() => assertTakumiPin("2.23.2", "2.22.1"), /match pnpm-lock/);
});

// --- WP-L5-R9 consumer contract (outcomes 2–3, 5; negative controls §5) ---

const R9_BASE_COMMIT =
	process.env.SUNTORY_R9_BASE_COMMIT ??
	"d90c0e97a4c726f32178412b46ec7a6ca41f4295";

const consumerE2e =
	process.env.SUNTORY_R9_CONSUMER_E2E === "1" ||
	process.env.CI === "true" ||
	process.env.GITHUB_ACTIONS === "true";

test("R9-05: packed theme is one package without user-owned trees or nested node_modules", () => {
	const dir = mkdtempSync(join(tmpdir(), "suntory-r9-pack-"));
	try {
		const tarball = packTarballInRepo(repoRoot, dir);
		const paths = execFileSync("tar", ["-tzf", tarball], { encoding: "utf8" })
			.trim()
			.split("\n")
			.map((p) => p.replace(/^package\//, ""));
		auditTarballInventory(paths);
		assertSinglePackageTarball(tarball);
		assertUserPathsOutsidePackage(
			execFileSync("tar", ["-tzf", tarball], { encoding: "utf8" })
				.trim()
				.split("\n"),
		);
	} finally {
		cleanupDir(dir);
	}
});

test("R9 negative: nested secondary package manifest is rejected", () => {
	assert.throws(
		() =>
			assertNestedPackageAbsent([
				"package/package.json",
				"package/nested-site/package.json",
			]),
		/nested package manifest/,
	);
});

test("R9-03 RED: round-2 single pack directory aliases both artifacts", () => {
	const packDir = mkdtempSync(join(scratchTmp(), "suntory-r9-alias-red-"));
	try {
		const priorTarball = packTarballAtCommit(repoRoot, R9_BASE_COMMIT, packDir);
		const nextTarball = packTarballInRepo(repoRoot, packDir);
		assert.equal(
			priorTarball,
			nextTarball,
			"round-2 harness overwrote the first pack with the second",
		);
		assert.throws(
			() =>
				assertArtifactsNotAliased(
					{
						tarballPath: priorTarball,
						sha256: tarballDigest(priorTarball),
					},
					{
						tarballPath: nextTarball,
						sha256: tarballDigest(nextTarball),
					},
				),
			/artifact-path aliasing/i,
		);
	} finally {
		cleanupDir(packDir);
	}
});

test("R9 negative: artifact-path aliasing is detected", () => {
	const priorDir = mkdtempSync(join(scratchTmp(), "suntory-r9-prior-ctrl-"));
	const nextDir = mkdtempSync(join(scratchTmp(), "suntory-r9-next-ctrl-"));
	try {
		const priorTarball = packTarballAtCommit(
			repoRoot,
			R9_BASE_COMMIT,
			priorDir,
		);
		const nextTarball = packTarballInRepo(repoRoot, nextDir);
		writeFileSync(priorTarball, readFileSync(nextTarball));
		const aliasedPrior = {
			tarballPath: priorTarball,
			sha256: tarballDigest(priorTarball),
		};
		const aliasedNext = {
			tarballPath: nextTarball,
			sha256: tarballDigest(nextTarball),
		};
		assert.throws(
			() => assertArtifactsNotAliased(aliasedPrior, aliasedNext),
			/artifact-path aliasing/i,
		);
	} finally {
		cleanupDir(priorDir);
		cleanupDir(nextDir);
	}
});

test("R9 negative: incorrect installed artifact identity is rejected", () => {
	const priorDir = mkdtempSync(join(scratchTmp(), "suntory-r9-wrong-id-p-"));
	const nextDir = mkdtempSync(join(scratchTmp(), "suntory-r9-wrong-id-n-"));
	const site = mkdtempSync(join(scratchTmp(), "suntory-r9-wrong-id-site-"));
	try {
		const priorRecord = packAndRecordAtCommit(
			repoRoot,
			R9_BASE_COMMIT,
			priorDir,
		);
		const nextRecord = packAndRecordInRepo(repoRoot, nextDir);
		scaffoldConsumerSite(site);
		installThemeTarball(site, nextRecord.tarballPath, "npm");
		assert.throws(
			() => assertInstalledMatchesPriorArtifact(site, priorRecord),
			/does not match prior|next-only product file/i,
		);
	} finally {
		cleanupDir(site);
		cleanupDir(priorDir);
		cleanupDir(nextDir);
	}
});

test("R9 negative: user-file overwrite is detected by the user-tree hasher", () => {
	const site = mkdtempSync(join(scratchTmp(), "suntory-r9-hash-"));
	scaffoldConsumerSite(site);
	seedUserOwnedMarkers(site);
	const before = hashUserTree(site);
	writeFileSync(
		joinPath(site, "content", "posts", "user-seed.md"),
		"tampered\n",
	);
	const after = hashUserTree(site);
	assert.throws(
		() => assertUserTreeUnchanged(before, after, "tamper control"),
		/hash mismatch/,
	);
	cleanupDir(site);
});

test("R9 evidence rejects consumer manifest and lockfile data loss", (t) => {
	const site = mkdtempSync(join(scratchTmp(), "suntory-r9-mutation-control-"));
	t.after(() => cleanupDir(site));
	const manifest = join(site, "package.json");
	const lockfile = join(site, "package-lock.json");
	const initial = {
		scripts: { build: "astro build" },
		dependencies: { astro: "7.4.14", "suntory-theme": "6.17.0" },
	};
	writeFileSync(manifest, JSON.stringify(initial));
	writeFileSync(lockfile, "{}");
	const before = hashUserTree(site, { complete: true });
	const expected = {
		...initial,
		dependencies: {
			...initial.dependencies,
			"suntory-theme": "file:theme.tgz",
		},
	};
	writeFileSync(manifest, JSON.stringify(expected));
	assert.doesNotThrow(() =>
		assertConsumerMutation(
			before,
			hashUserTree(site, { complete: true }),
			"npm",
		),
	);
	writeFileSync(manifest, JSON.stringify({ ...expected, scripts: {} }));
	assert.throws(
		() =>
			assertConsumerMutation(
				before,
				hashUserTree(site, { complete: true }),
				"npm",
			),
		/unexpected consumer mutation/,
	);
	writeFileSync(manifest, "{");
	assert.throws(
		() =>
			assertConsumerMutation(
				before,
				hashUserTree(site, { complete: true }),
				"npm",
			),
		/unexpected consumer mutation/,
	);
	writeFileSync(manifest, JSON.stringify(expected));
	rmSync(lockfile);
	assert.throws(
		() =>
			assertConsumerMutation(
				before,
				hashUserTree(site, { complete: true }),
				"npm",
			),
		/unexpected consumer mutation/,
	);
});

test("R9 evidence detects user-owned empty directory removal", (t) => {
	const site = mkdtempSync(join(scratchTmp(), "suntory-r9-empty-dir-control-"));
	t.after(() => cleanupDir(site));
	mkdirSync(join(site, "content"));
	const before = hashUserTree(site);
	const completeBefore = hashUserTree(site, { complete: true });
	rmSync(join(site, "content"), { recursive: true });
	assert.throws(
		() =>
			assertConsumerMutation(
				completeBefore,
				hashUserTree(site, { complete: true }),
				"npm",
			),
		/unexpected consumer mutation/,
	);
	assert.throws(
		() => assertUserTreeUnchanged(before, hashUserTree(site)),
		/hash mismatch/,
	);
});

test("R9 evidence detects changes to symlinked user files", (t) => {
	const scratch = mkdtempSync(join(scratchTmp(), "suntory-r9-link-control-"));
	t.after(() => cleanupDir(scratch));
	const site = join(scratch, "site");
	const target = join(scratch, "user-content");
	mkdirSync(site);
	mkdirSync(target);
	symlinkSync(target, join(site, "content"), "dir");
	const post = join(target, "post.md");
	writeFileSync(post, "original");
	const before = hashUserTree(site);
	writeFileSync(post, "changed");
	assert.throws(
		() => assertUserTreeUnchanged(before, hashUserTree(site)),
		/hash mismatch/,
	);
});

test("R9 evidence build transcripts do not inherit arbitrary environment values", (t) => {
	const site = mkdtempSync(join(scratchTmp(), "suntory-r9-env-control-"));
	t.after(() => cleanupDir(site));
	t.after(() => delete process.env.SUNTORY_TEST_TRANSCRIPT_SECRET);
	process.env.SUNTORY_TEST_TRANSCRIPT_SECRET = "synthetic-test-value";
	writeFileSync(
		join(site, "package.json"),
		JSON.stringify({ scripts: { build: "node probe.cjs" } }),
	);
	writeFileSync(
		join(site, "probe.cjs"),
		[
			'console.log(process.env.SUNTORY_TEST_TRANSCRIPT_SECRET ?? "isolated");',
			'console.error("stderr from probe");',
		].join("\n"),
	);
	const build = runConsumerBuild(site);
	assert.equal(build.status, 0);
	assert.match(build.stdout, /isolated/);
	assert.match(build.stderr, /stderr from probe/);
});

test("R9 negative: install that requires legacy peer overrides fails closed", () => {
	const packDir = mkdtempSync(join(scratchTmp(), "suntory-r9-peer-tgz-"));
	const site = mkdtempSync(join(scratchTmp(), "suntory-r9-peer-"));
	try {
		const tarball = packTarballInRepo(repoRoot, packDir);
		writeFileSync(
			joinPath(site, "package.json"),
			JSON.stringify(
				{
					name: "peer-negative",
					private: true,
					dependencies: {
						astro: "5.7.13",
						"suntory-theme": `file:${tarball}`,
					},
				},
				null,
				2,
			),
		);
		writeFileSync(
			joinPath(site, ".npmrc"),
			"registry=https://registry.npmjs.org/\nlegacy-peer-deps=false\n",
		);
		const res = withCapacity("npm peer-negative install", () =>
			spawnSync("npm", ["install", "--no-fund", "--no-audit"], {
				cwd: site,
				env: registryEnv(),
				encoding: "utf8",
			}),
		);
		assert.notEqual(
			res.status,
			0,
			`expected peer-broken install to fail; stdout=${res.stdout} stderr=${res.stderr}`,
		);
		assert.match(
			`${res.stdout}${res.stderr}`,
			/legacy-peer-deps|ERESOLVE|peer dep/i,
		);
	} finally {
		cleanupDir(site);
		cleanupDir(packDir);
	}
});

for (const packageManager of ["npm", "pnpm"]) {
	test(`R9-02: clean ${packageManager} consumer install builds at / and /blog/`, {
		skip: !consumerE2e,
		timeout: 900_000,
	}, async (t) => {
		const scratch = mkdtempSync(
			join(scratchTmp(), `suntory-r9-${packageManager}-`),
		);
		const packDir = mkdtempSync(join(scratchTmp(), "suntory-r9-tgz-"));
		t.after(() => {
			cleanupDir(scratch);
			cleanupDir(packDir);
		});
		const tarball = packTarballInRepo(repoRoot, packDir);
		const digest = tarballDigest(tarball);
		const site = joinPath(scratch, "site");
		mkdirSync(site, { recursive: true });
		scaffoldConsumerSite(site);
		installThemeTarball(site, tarball, packageManager);
		for (const [base, transition] of [
			["/", "clean-root"],
			["/blog/", "clean-blog"],
		]) {
			recordBuild(t, site, base, packageManager, transition);
			assert.ok(existsSync(joinPath(site, "dist", "index.html")));
			const ogPath = joinPath(site, "dist", "og", "hello.png");
			assert.ok(
				existsSync(ogPath),
				`missing starter hello OG image for ${base}`,
			);
			const metadata = await sharp(ogPath).metadata();
			assert.equal(metadata.format, "png");
			assert.equal(metadata.width, 1200);
			assert.equal(metadata.height, 630);
			await sharp(ogPath).stats();
		}
		recordConsumerDependencyEvidence(site, packageManager, (line) =>
			t.diagnostic(line),
		);
		const lockfile =
			packageManager === "pnpm"
				? joinPath(site, "pnpm-lock.yaml")
				: joinPath(site, "package-lock.json");
		assert.ok(existsSync(lockfile), `missing lockfile for ${packageManager}`);
		t.diagnostic(`${packageManager} tarball sha256=${digest}`);
	});
}

for (const packageManager of ["npm", "pnpm"]) {
	test(`R9-03: ${packageManager} upgrade and rollback preserve user data`, {
		skip: !consumerE2e,
		timeout: 1_800_000,
	}, (t) => {
		const scratch = mkdtempSync(
			join(scratchTmp(), `suntory-r9-upgrade-${packageManager}-`),
		);
		const priorPackDir = mkdtempSync(
			join(scratchTmp(), "suntory-r9-prior-pack-"),
		);
		const nextPackDir = mkdtempSync(
			join(scratchTmp(), "suntory-r9-next-pack-"),
		);
		t.after(() => {
			cleanupDir(scratch);
			cleanupDir(priorPackDir);
			cleanupDir(nextPackDir);
		});
		const priorRecord = packAndRecordAtCommit(
			repoRoot,
			R9_BASE_COMMIT,
			priorPackDir,
		);
		const nextRecord = packAndRecordInRepo(repoRoot, nextPackDir);
		t.diagnostic(
			`prior commit=${priorRecord.commit} tree=${priorRecord.tree} sha256=${priorRecord.sha256} files=${priorRecord.inventory.paths.length}`,
		);
		t.diagnostic(
			`next commit=${nextRecord.commit} tree=${nextRecord.tree} sha256=${nextRecord.sha256} files=${nextRecord.inventory.paths.length}`,
		);
		assertArtifactsNotAliased(priorRecord, nextRecord);
		const distinctness = provePackedArtifactDistinctness(
			priorRecord,
			nextRecord,
			(line) => t.diagnostic(line),
		);
		const distinctnessAlternative =
			distinctness.priorIntegrity.kind === "path-only-prior" ? "a" : "b";
		t.diagnostic(`distinctness alternative=${distinctnessAlternative}`);
		t.diagnostic(
			"distinctness fingerprint-exclusion=non-directory paths under package/ from tar -t listing; per-path SHA-256 of member bytes via tar -xOf <tgz> package/<path> (archive envelope and tar metadata not hashed)",
		);
		t.diagnostic(
			`distinctness priorIntegrity=${JSON.stringify(distinctness.priorIntegrity)}`,
		);
		const site = joinPath(scratch, "site");
		mkdirSync(site, { recursive: true });
		scaffoldConsumerSite(site);
		seedUserOwnedMarkers(site);
		const userBaseline = hashUserTree(site);
		for (const [transition, artifact, assertIdentity] of [
			["prior", priorRecord, assertInstalledMatchesPriorArtifact],
			["upgrade", nextRecord, assertInstalledMatchesNextArtifact],
			["rollback", priorRecord, assertInstalledMatchesPriorArtifact],
		]) {
			const before = hashUserTree(site, { complete: true });
			try {
				installThemeTarball(site, artifact.tarballPath, packageManager);
			} finally {
				const after = hashUserTree(site, { complete: true });
				const userAfterInstall = hashUserTree(site);
				t.diagnostic(
					`user-tree-evidence ${JSON.stringify({ packageManager, transition, phase: "install", baseline: userBaseline, current: userAfterInstall })}`,
				);
				try {
					assertConsumerMutation(before, after, packageManager, (record) =>
						t.diagnostic(
							`consumer-mutation-evidence ${JSON.stringify({ packageManager, transition, ...record })}`,
						),
					);
				} finally {
					assertUserTreeUnchanged(
						userBaseline,
						userAfterInstall,
						`after ${transition} install`,
					);
				}
			}
			assertIdentity(site, artifact);
			recordBuild(t, site, "/", packageManager, transition);
			const userAfterBuild = hashUserTree(site);
			t.diagnostic(
				`user-tree-evidence ${JSON.stringify({ packageManager, transition, phase: "build", baseline: userBaseline, current: userAfterBuild })}`,
			);
			assertUserTreeUnchanged(
				userBaseline,
				userAfterBuild,
				`after ${transition} build`,
			);
		}
		assertArtifactsUnmodified([priorRecord, nextRecord]);
		t.diagnostic(
			`${packageManager} upgrade/rollback complete; artifacts unchanged`,
		);
	});
}

function recordBuild(t, site, baseUrl, packageManager, transition) {
	const record = runConsumerBuild(site, baseUrl, packageManager);
	t.diagnostic(
		`consumer-build-evidence ${JSON.stringify({ transition, ...record })}`,
	);
	assert.ok(!record.blocked, "BLOCKED_CAPACITY");
	assert.equal(record.error, undefined, record.error);
	assert.equal(record.status, 0, record.stderr);
	assert.ok(
		record.outputInventory.length > 0,
		"build did not produce a fresh dist inventory",
	);
}
