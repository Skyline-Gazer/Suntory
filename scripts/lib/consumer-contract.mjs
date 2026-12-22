// WP-L5-R9 — consumer install, upgrade/rollback, and user-tree evidence helpers.

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	accessSync,
	constants,
	cpSync,
	existsSync,
	lstatSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	readlinkSync,
	realpathSync,
	rmSync,
	statfsSync,
	statSync,
	symlinkSync,
	writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";

const MODULE_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const STARTER_ROOT = join(MODULE_ROOT, "starter");

/** Paths documented in docs/upgrade.md and the R9 contract user-owned set. */
export const USER_OWNED_RELATIVE = [
	"content",
	"suntory.config.yaml",
	"data",
	"public",
	"astro.config.mjs",
	"src",
];

export const OFFICIAL_REGISTRY = "https://registry.npmjs.org/";

export function defaultRepoRoot() {
	return MODULE_ROOT;
}

const USER_ENV_FILES = [".env", ".env.local", ".env.production"];
const MUTATION_FILES = [
	"package.json",
	"package-lock.json",
	"pnpm-lock.yaml",
	"npm-shrinkwrap.json",
];

function walkFiles(
	root,
	relative,
	out,
	{ excluded = [], userOwned = false, includeDirectories = userOwned } = {},
	ancestors = new Set(),
) {
	const absolute = join(root, relative);
	const linkStat = lstatSync(absolute, { throwIfNoEntry: false });
	const stat =
		userOwned && linkStat?.isSymbolicLink()
			? (statSync(absolute, { throwIfNoEntry: false }) ?? linkStat)
			: linkStat;
	if (!stat) return;
	const path = relative.replace(/\\/g, "/");
	if (stat.isFile() || stat.isSymbolicLink()) {
		out.push(path);
		return;
	}
	if (!stat.isDirectory()) return;
	const realDirectory = userOwned ? realpathSync(absolute) : undefined;
	if (userOwned) {
		assert.ok(
			!ancestors.has(realDirectory),
			`cycle in user-owned directory: ${path}`,
		);
		ancestors.add(realDirectory);
	}
	if (relative && includeDirectories) out.push(path);
	for (const name of readdirSync(absolute).sort()) {
		const child = join(relative, name);
		if (!excluded.includes(child))
			walkFiles(
				root,
				child,
				out,
				{ excluded, userOwned, includeDirectories },
				ancestors,
			);
	}
	if (userOwned) ancestors.delete(realDirectory);
}

export function collectUserOwnedPaths(siteRoot) {
	const paths = [];
	for (const entry of [...USER_OWNED_RELATIVE, ...USER_ENV_FILES]) {
		walkFiles(siteRoot, entry, paths, { userOwned: true });
	}
	return [...new Set(paths)].sort();
}

function sha256(bytes) {
	return createHash("sha256").update(bytes).digest("hex");
}

function fingerprint(root, path, { userOwned = false } = {}) {
	const absolute = join(root, path);
	const linkStat = lstatSync(absolute);
	const link = linkStat.isSymbolicLink()
		? readlinkSync(absolute, { encoding: "buffer" })
		: undefined;
	const stat =
		userOwned && link
			? (statSync(absolute, { throwIfNoEntry: false }) ?? linkStat)
			: linkStat;
	const type = stat.isDirectory()
		? "directory"
		: stat.isSymbolicLink()
			? "symlink"
			: "file";
	const bytes =
		type === "directory"
			? Buffer.alloc(0)
			: type === "symlink"
				? link
				: readFileSync(absolute);
	return {
		path,
		type,
		sha256: sha256(bytes),
		mtimeMs: stat.mtimeMs,
		bytes,
		...(userOwned && link && { linkSha256: sha256(link) }),
	};
}

/** Stable SHA-256 manifest, optionally covering the entire consumer mutation scope. */
export function hashUserTree(siteRoot, { complete = false } = {}) {
	const paths = complete ? [] : collectUserOwnedPaths(siteRoot);
	if (complete)
		walkFiles(siteRoot, "", paths, {
			excluded: ["node_modules", "dist"],
			includeDirectories: true,
		});
	const files = [];
	const manifests = Object.fromEntries(
		MUTATION_FILES.map((path) => [path, null]),
	);
	const hasher = createHash("sha256");
	for (const path of paths.sort()) {
		const {
			bytes,
			mtimeMs: _mtime,
			...file
		} = fingerprint(siteRoot, path, { userOwned: !complete });
		files.push(file);
		if (complete && MUTATION_FILES.includes(path)) {
			manifests[path] = { ...file, base64: bytes.toString("base64") };
		}
		hasher.update(JSON.stringify(file));
		hasher.update("\n");
	}
	return {
		root: siteRoot,
		files,
		aggregate: hasher.digest("hex"),
		...(complete && { manifests }),
	};
}

function manifestOnlyUpdatesTheme(before, after) {
	if (!before || !after) return false;
	let previous;
	let updated;
	try {
		previous = JSON.parse(Buffer.from(before.base64, "base64"));
		updated = JSON.parse(Buffer.from(after.base64, "base64"));
	} catch (error) {
		if (error instanceof SyntaxError) return false;
		throw error;
	}
	const theme = updated?.dependencies?.["suntory-theme"];
	if (!previous || typeof theme !== "string" || !theme.startsWith("file:"))
		return false;
	delete previous.dependencies?.["suntory-theme"];
	delete updated.dependencies["suntory-theme"];
	return isDeepStrictEqual(previous, updated);
}

export function assertConsumerMutation(
	before,
	after,
	packageManager,
	emit = () => {},
) {
	const expected =
		packageManager === "npm"
			? ["package.json", "package-lock.json", "npm-shrinkwrap.json"]
			: ["package.json", "pnpm-lock.yaml"];
	const beforeFiles = new Map(before.files.map((file) => [file.path, file]));
	const afterFiles = new Map(after.files.map((file) => [file.path, file]));
	const mutations = [];
	for (const path of [
		...new Set([...beforeFiles.keys(), ...afterFiles.keys()]),
	].sort()) {
		const oldFile = beforeFiles.get(path);
		const newFile = afterFiles.get(path);
		if (oldFile?.sha256 === newFile?.sha256 && oldFile?.type === newFile?.type)
			continue;
		const userOwned =
			USER_ENV_FILES.includes(path) ||
			USER_OWNED_RELATIVE.some(
				(root) => path === root || path.startsWith(`${root}/`),
			);
		const classification = userOwned
			? "user-owned file"
			: expected.includes(path) &&
					(!oldFile || oldFile.type === "file") &&
					newFile?.type === "file" &&
					(path !== "package.json" ||
						manifestOnlyUpdatesTheme(
							before.manifests[path],
							after.manifests[path],
						))
				? "expected package-manager manifest or lockfile change"
				: "unexpected path or file type";
		mutations.push({
			path,
			change: oldFile ? (newFile ? "changed" : "removed") : "added",
			before: oldFile ?? null,
			after: newFile ?? null,
			classification,
		});
	}
	emit({ before, after, mutations });
	assert.deepEqual(
		mutations.filter(
			(row) =>
				row.classification !==
				"expected package-manager manifest or lockfile change",
		),
		[],
		"unexpected consumer mutation",
	);
}

export function assertUserTreeUnchanged(before, after, label = "user tree") {
	if (before.aggregate !== after.aggregate) {
		const diff = [];
		const beforeMap = new Map(
			before.files.map((file) => [file.path, JSON.stringify(file)]),
		);
		const afterMap = new Map(
			after.files.map((file) => [file.path, JSON.stringify(file)]),
		);
		for (const key of new Set([...beforeMap.keys(), ...afterMap.keys()])) {
			if (beforeMap.get(key) !== afterMap.get(key)) {
				diff.push(
					`${key}: ${beforeMap.get(key) ?? "—"} -> ${afterMap.get(key) ?? "—"}`,
				);
			}
		}
		throw new Error(
			`${label} hash mismatch (${before.aggregate} vs ${after.aggregate}):\n${diff.join("\n")}`,
		);
	}
}

export function gitExec(repoRoot, args) {
	return execFileSync("git", ["-C", repoRoot, ...args], {
		encoding: "utf8",
	}).trim();
}

export const R9_LOCK_SHA256 =
	"9e4cc5c6ad92a09f8e2a97099fa47724e38ec0dd79fc7e44e0d2a8c64f3d7d06";
export const R9_HISTORICAL_LOCK_SHA256 =
	"764a5a8f871c58a66078cdc87b004b4edb5980f9f52cf46cd0f2138161e24617";

const R9_PACK_BASE_COMMIT = "d90c0e97a4c726f32178412b46ec7a6ca41f4295";

export function verifyPackingLock(root, expectedSha256) {
	const actual = tarballDigest(join(root, "pnpm-lock.yaml"));
	console.log(
		`pack lockfile root=${root} actual=${actual} expected=${expectedSha256}`,
	);
	assert.equal(
		actual,
		expectedSha256,
		"lockfile differs from authorized shared toolchain lock",
	);
}

function expectedPackingLockSha256(repoRoot, commit) {
	const resolved = gitExec(repoRoot, ["rev-parse", commit]);
	const packBase = gitExec(repoRoot, ["rev-parse", R9_PACK_BASE_COMMIT]);
	const head = gitExec(repoRoot, ["rev-parse", "HEAD"]);
	if (resolved === packBase) {
		return R9_HISTORICAL_LOCK_SHA256;
	}
	if (resolved === head) {
		return R9_LOCK_SHA256;
	}
	throw new Error(
		`unrecognized pack commit for lock verification: ${commit} (${resolved})`,
	);
}

export function packTarballAtCommit(repoRoot, commit, destDir) {
	const source = mkdtempSync(join(scratchTmp(), "suntory-pack-source-"));
	try {
		const archive = join(source, "source.tar");
		execFileSync("git", [
			"-C",
			repoRoot,
			"archive",
			"--output",
			archive,
			commit,
		]);
		execFileSync("tar", ["-xf", archive, "-C", source]);
		rmSync(archive);
		verifyPackingLock(source, expectedPackingLockSha256(repoRoot, commit));
		symlinkSync(
			realpathSync(join(repoRoot, "node_modules")),
			join(source, "node_modules"),
			"dir",
		);
		return packTarballInRepo(source, destDir, {
			commit: gitExec(repoRoot, ["rev-parse", commit]),
			tree: gitExec(repoRoot, ["rev-parse", `${commit}^{tree}`]),
		});
	} finally {
		cleanupDir(source);
	}
}

export function packTarballInRepo(
	repoRoot,
	destDir,
	identity = {
		commit: gitExec(repoRoot, ["rev-parse", "HEAD"]),
		tree: gitExec(repoRoot, ["rev-parse", "HEAD^{tree}"]),
	},
) {
	const dependencies = realpathSync(join(repoRoot, "node_modules"));
	const astroVersion = JSON.parse(
		readFileSync(join(dependencies, "astro", "package.json"), "utf8"),
	).version;
	const npmVersion = managerVersion("npm", repoRoot);
	console.log(
		`pack provenance ${JSON.stringify({ ...identity, dependencies, astroVersion, npmVersion, nodeVersion: process.version, build: "node scripts/build-theme-package.mjs" })}`,
	);
	withCapacity("package build", () =>
		execFileSync("node", ["scripts/build-theme-package.mjs"], {
			cwd: repoRoot,
			stdio: "pipe",
		}),
	);
	const filename = execFileSync(
		"npm",
		["pack", "--ignore-scripts", "--pack-destination", destDir],
		{ cwd: repoRoot, encoding: "utf8", env: registryEnv() },
	).trim();
	return join(destDir, filename);
}

export function scratchTmp() {
	const candidate = process.env.TMPDIR || process.env.TEMP || process.env.TMP;
	if (!candidate) {
		throw new Error("TMPDIR, TEMP, or TMP must be set to a writable directory");
	}
	let st;
	try {
		st = statSync(candidate);
	} catch {
		throw new Error(`temporary directory path is not accessible: ${candidate}`);
	}
	if (!st.isDirectory()) {
		throw new Error(
			`temporary directory path is not a directory: ${candidate}`,
		);
	}
	try {
		accessSync(candidate, constants.W_OK);
	} catch {
		throw new Error(`temporary directory is not writable: ${candidate}`);
	}
	return candidate;
}

export function registryEnv(extra = {}) {
	return {
		...process.env,
		...extra,
		npm_config_registry: OFFICIAL_REGISTRY,
	};
}

export function writeConsumerNpmrc(siteRoot) {
	writeFileSync(
		join(siteRoot, ".npmrc"),
		[
			`registry=${OFFICIAL_REGISTRY}`,
			// pnpm isolated symlinks into the store break Astro route entry resolution;
			// hoisted layout matches npm and keeps theme page ids under node_modules/.
			"node-linker=hoisted",
			"",
		].join("\n"),
		"utf8",
	);
}

export function scaffoldConsumerSite(siteRoot) {
	for (const entry of readdirSync(STARTER_ROOT)) {
		cpSync(join(STARTER_ROOT, entry), join(siteRoot, entry), {
			recursive: true,
		});
	}
	writeConsumerNpmrc(siteRoot);
}

export function seedUserOwnedMarkers(
	siteRoot,
	marker = "wp-l5-r9-user-seed\n",
) {
	for (const dir of [
		"content/posts",
		"data",
		"public/user-assets",
		"src/icons",
	]) {
		mkdirSync(join(siteRoot, dir), { recursive: true });
	}
	writeFileSync(
		join(siteRoot, "content", "posts", "user-seed.md"),
		`---\ntitle: User seed\npublished: 2026-01-01\nid: user-seed-marker\n---\n${marker}`,
	);
	writeFileSync(
		join(siteRoot, "data", "user.json"),
		JSON.stringify({ marker }),
	);
	writeFileSync(join(siteRoot, "public", "user-assets", "keep.txt"), marker);
	writeFileSync(join(siteRoot, ".env.local"), `SUNTORY_USER_MARKER=${marker}`);
	const configPath = join(siteRoot, "suntory.config.yaml");
	if (existsSync(configPath)) {
		writeFileSync(
			configPath,
			`${readFileSync(configPath, "utf8")}\n# user marker\n`,
			"utf8",
		);
	}
}

export function installThemeTarball(siteRoot, tarballPath, packageManager) {
	const pkgPath = join(siteRoot, "package.json");
	const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
	delete pkg.dependencies?.["suntory-theme"];
	writeFileSync(pkgPath, `${JSON.stringify(pkg, null, "\t")}\n`);
	const spec = resolve(tarballPath);
	if (packageManager === "npm") {
		runWithRegistry(
			"npm",
			["install", "--no-fund", "--no-audit", spec],
			siteRoot,
		);
		return;
	}
	if (packageManager === "pnpm") {
		runWithRegistry("pnpm", ["add", spec], siteRoot);
		return;
	}
	throw new Error(`unsupported package manager: ${packageManager}`);
}

function managerVersion(manager, cwd) {
	return execFileSync(manager, ["--version"], {
		cwd,
		encoding: "utf8",
		env: registryEnv(),
	}).trim();
}

let capacityBlocked = false;

function measureCapacity(label) {
	const reading = execFileSync("df", ["-h", "/"], {
		encoding: "utf8",
	}).trimEnd();
	const { bavail, bsize } = statfsSync("/", { bigint: true });
	const freeBytes = bavail * bsize;
	console.log(
		`capacity ${new Date().toISOString()} ${label} freeBytes=${freeBytes}\n${reading}`,
	);
	if (freeBytes < 1536n * 1024n * 1024n) {
		capacityBlocked = true;
		console.log("BLOCKED_CAPACITY");
	}
	return capacityBlocked;
}

export function withCapacity(label, operation) {
	if (capacityBlocked || measureCapacity(`before ${label}`))
		throw new Error("BLOCKED_CAPACITY");
	let result;
	let blocked;
	try {
		result = operation();
	} finally {
		blocked = measureCapacity(`after ${label}`);
	}
	if (blocked) throw new Error("BLOCKED_CAPACITY", { cause: result });
	return result;
}

export function runConsumerBuild(
	siteRoot,
	baseUrl = "/",
	packageManager = "npm",
) {
	const args = ["run", "build"];
	const dist = join(siteRoot, "dist");
	const version = managerVersion(packageManager, siteRoot);
	const staleOutputMethod = "remove dist before build and verify absence";
	rmSync(dist, { recursive: true, force: true });
	assert.equal(lstatSync(dist, { throwIfNoEntry: false }), undefined);
	const env = Object.fromEntries(
		["PATH", "HOME", "TMPDIR", "TEMP", "TMP", "LANG", "LC_ALL", "CI"].map(
			(key) => [key, process.env[key]],
		),
	);
	env.BASE_URL = baseUrl;
	env.npm_config_registry = OFFICIAL_REGISTRY;
	const startedAt = new Date().toISOString();
	const { result, blocked } = (() => {
		try {
			return {
				result: withCapacity(`${packageManager} consumer build`, () =>
					spawnSync(packageManager, args, {
						cwd: siteRoot,
						env,
						encoding: "utf8",
						maxBuffer: 64 * 1024 * 1024,
					}),
				),
				blocked: false,
			};
		} catch (error) {
			if (error.message !== "BLOCKED_CAPACITY" || !error.cause) throw error;
			return { result: error.cause, blocked: true };
		}
	})();
	const endedAt = new Date().toISOString();
	const paths = [];
	walkFiles(dist, "", paths);
	const outputInventory = paths.sort().map((path) => {
		const { sha256, type, mtimeMs } = fingerprint(dist, path);
		return { path, type, sha256, mtimeMs };
	});
	return {
		command: [packageManager, ...args],
		cwd: siteRoot,
		baseUrl,
		packageManager,
		version,
		nodeVersion: process.version,
		pid: result.pid,
		startedAt,
		endedAt,
		status: result.status,
		signal: result.signal,
		error: result.error?.message,
		stdout: result.stdout,
		stderr: result.stderr,
		blocked,
		staleOutputMethod,
		outputInventory,
		outputInventorySha256: sha256(JSON.stringify(outputInventory)),
	};
}

export function runWithRegistry(cmd, args, cwd) {
	withCapacity(`${cmd} ${args.join(" ")}`, () =>
		execFileSync(cmd, args, {
			cwd,
			env: registryEnv(),
			stdio: ["ignore", "pipe", "pipe"],
			maxBuffer: 64 * 1024 * 1024,
		}),
	);
}

export function tarballDigest(tarballPath) {
	return createHash("sha256").update(readFileSync(tarballPath)).digest("hex");
}

/** Product paths shipped inside `package/` (not directories). */
export function listTarballProductPaths(tarballPath) {
	return listTarballTopLevel(tarballPath)
		.filter((line) => line.startsWith("package/") && !line.endsWith("/"))
		.map((line) => line.slice("package/".length))
		.sort();
}

export function hashTarballProductMember(tarballPath, relPath) {
	const buf = execFileSync("tar", ["-xOf", tarballPath, `package/${relPath}`]);
	return createHash("sha256").update(buf).digest("hex");
}

export function tarballHasProductPath(tarballPath, relPath) {
	try {
		hashTarballProductMember(tarballPath, relPath);
		return true;
	} catch {
		return false;
	}
}

export function recordPackedArtifact(repoRoot, tarballPath, commit) {
	const rev = commit ?? gitExec(repoRoot, ["rev-parse", "HEAD"]);
	const tree = gitExec(repoRoot, ["rev-parse", `${rev}^{tree}`]);
	const paths = listTarballProductPaths(tarballPath);
	const files = paths.map((path) => ({
		path,
		sha256: hashTarballProductMember(tarballPath, path),
	}));
	return {
		tarballPath,
		commit: rev,
		tree,
		sha256: tarballDigest(tarballPath),
		inventory: { paths, files },
	};
}

export function packAndRecordAtCommit(repoRoot, commit, destDir) {
	const tarballPath = packTarballAtCommit(repoRoot, commit, destDir);
	return recordPackedArtifact(repoRoot, tarballPath, commit);
}

export function packAndRecordInRepo(repoRoot, destDir) {
	const commit = gitExec(repoRoot, ["rev-parse", "HEAD"]);
	const tarballPath = packTarballInRepo(repoRoot, destDir);
	return recordPackedArtifact(repoRoot, tarballPath, commit);
}

/** Paths introduced after the R9 base commit (R7 locale llms surfaces). */
export const R9_NEXT_ONLY_PRODUCT_PATHS = [
	"src/utils/llms-exports.ts",
	"src/pages/[locale]/llms-full.txt.ts",
	"src/pages/[locale]/llms.txt.ts",
];

export const R9_PRIOR_INTEGRITY_PRODUCT_PATH = "dist/integration/index.js";

export function provePackedArtifactDistinctness(
	priorRecord,
	nextRecord,
	emit = () => {},
) {
	const priorPaths = new Set(priorRecord.inventory.paths);
	const nextPaths = new Set(nextRecord.inventory.paths);
	const onlyNext = [...nextPaths].filter((p) => !priorPaths.has(p));
	const onlyPrior = [...priorPaths].filter((p) => !nextPaths.has(p));
	emit(`distinctness onlyPrior=${JSON.stringify(onlyPrior)}`);
	emit(`distinctness onlyNext=${JSON.stringify(onlyNext)}`);
	if (onlyNext.length === 0) {
		throw new Error(
			"distinctness failure: no product path exists only in the next artifact",
		);
	}
	if (priorRecord.sha256 === nextRecord.sha256) {
		throw new Error(
			"distinctness failure: prior and next tarball digests are identical",
		);
	}
	let priorIntegrity = null;
	if (onlyPrior.length > 0) {
		priorIntegrity = { kind: "path-only-prior", path: onlyPrior[0] };
	} else {
		const row = priorRecord.inventory.files.find(
			(f) => f.path === R9_PRIOR_INTEGRITY_PRODUCT_PATH,
		);
		const nextRow = nextRecord.inventory.files.find(
			(f) => f.path === R9_PRIOR_INTEGRITY_PRODUCT_PATH,
		);
		if (!row || !nextRow || row.sha256 === nextRow.sha256) {
			throw new Error(
				`distinctness failure: could not find a prior-only path or divergent ${R9_PRIOR_INTEGRITY_PRODUCT_PATH}`,
			);
		}
		priorIntegrity = {
			kind: "prior-content-marker",
			path: row.path,
			priorSha256: row.sha256,
			nextSha256: nextRow.sha256,
		};
	}
	return { onlyNext, onlyPrior, priorIntegrity };
}

export function assertArtifactsNotAliased(priorRecord, nextRecord) {
	if (priorRecord.tarballPath === nextRecord.tarballPath) {
		throw new Error(
			"artifact-path aliasing: both artifacts resolve to one file",
		);
	}
	if (priorRecord.sha256 === nextRecord.sha256) {
		throw new Error(
			"artifact-path aliasing: tarball sha256 digests are identical",
		);
	}
}

export function assertArtifactsUnmodified(snapshots) {
	for (const snap of snapshots) {
		const now = tarballDigest(snap.tarballPath);
		if (now !== snap.sha256) {
			throw new Error(
				`packed artifact was modified on disk (was ${snap.sha256}, now ${now})`,
			);
		}
	}
}

export function resolveInstalledThemeRoot(siteRoot) {
	const direct = join(siteRoot, "node_modules", "suntory-theme");
	if (existsSync(join(direct, "package.json"))) {
		return direct;
	}
	throw new Error(
		`installed theme package not found under ${siteRoot}/node_modules/suntory-theme`,
	);
}

export function installedThemeMemberHash(siteRoot, relPath) {
	const abs = join(resolveInstalledThemeRoot(siteRoot), relPath);
	if (!existsSync(abs)) {
		return null;
	}
	return createHash("sha256").update(readFileSync(abs)).digest("hex");
}

export function assertInstalledThemeIdentity(
	siteRoot,
	priorRecord,
	nextRecord,
) {
	const themeRoot = resolveInstalledThemeRoot(siteRoot);
	const pkg = JSON.parse(readFileSync(join(themeRoot, "package.json"), "utf8"));
	if (pkg.name !== "suntory-theme") {
		throw new Error(`unexpected installed package name: ${pkg.name}`);
	}
	for (const rel of R9_NEXT_ONLY_PRODUCT_PATHS) {
		const installed = join(themeRoot, rel);
		const inNext = tarballHasProductPath(nextRecord.tarballPath, rel);
		const inPrior = tarballHasProductPath(priorRecord.tarballPath, rel);
		if (inNext && !inPrior) {
			if (!existsSync(installed)) {
				throw new Error(
					`expected next artifact file missing from installed tree: ${rel}`,
				);
			}
			const expected = hashTarballProductMember(nextRecord.tarballPath, rel);
			const actual = installedThemeMemberHash(siteRoot, rel);
			if (expected !== actual) {
				throw new Error(
					`installed ${rel} does not match next artifact (${expected} vs ${actual})`,
				);
			}
			continue;
		}
		if (!existsSync(installed)) {
			continue;
		}
		const priorRow = priorRecord.inventory.files.find((f) => f.path === rel);
		if (priorRow) {
			const actual = installedThemeMemberHash(siteRoot, rel);
			if (priorRow.sha256 !== actual) {
				throw new Error(
					`installed ${rel} does not match prior artifact content`,
				);
			}
		}
	}
	const priorMarker = priorRecord.inventory.files.find(
		(f) => f.path === R9_PRIOR_INTEGRITY_PRODUCT_PATH,
	);
	const nextMarker = nextRecord.inventory.files.find(
		(f) => f.path === R9_PRIOR_INTEGRITY_PRODUCT_PATH,
	);
	if (priorMarker && nextMarker) {
		const actual = installedThemeMemberHash(
			siteRoot,
			R9_PRIOR_INTEGRITY_PRODUCT_PATH,
		);
		const matchesPrior = actual === priorMarker.sha256;
		const matchesNext = actual === nextMarker.sha256;
		if (!matchesPrior && !matchesNext) {
			throw new Error(
				`installed ${R9_PRIOR_INTEGRITY_PRODUCT_PATH} matches neither artifact fingerprint`,
			);
		}
	}
}

export function assertInstalledMatchesPriorArtifact(siteRoot, priorRecord) {
	for (const rel of R9_NEXT_ONLY_PRODUCT_PATHS) {
		if (existsSync(join(resolveInstalledThemeRoot(siteRoot), rel))) {
			throw new Error(
				`prior install must not include next-only product file: ${rel}`,
			);
		}
	}
	const actual = installedThemeMemberHash(
		siteRoot,
		R9_PRIOR_INTEGRITY_PRODUCT_PATH,
	);
	const expected = priorRecord.inventory.files.find(
		(f) => f.path === R9_PRIOR_INTEGRITY_PRODUCT_PATH,
	)?.sha256;
	if (!expected || actual !== expected) {
		throw new Error(
			`installed theme does not match prior artifact (${R9_PRIOR_INTEGRITY_PRODUCT_PATH})`,
		);
	}
}

export function assertInstalledMatchesNextArtifact(siteRoot, nextRecord) {
	for (const rel of R9_NEXT_ONLY_PRODUCT_PATHS) {
		if (!tarballHasProductPath(nextRecord.tarballPath, rel)) {
			continue;
		}
		const expected = hashTarballProductMember(nextRecord.tarballPath, rel);
		const actual = installedThemeMemberHash(siteRoot, rel);
		if (expected !== actual) {
			throw new Error(`installed theme missing next-only file ${rel}`);
		}
	}
	const actual = installedThemeMemberHash(
		siteRoot,
		R9_PRIOR_INTEGRITY_PRODUCT_PATH,
	);
	const expected = nextRecord.inventory.files.find(
		(f) => f.path === R9_PRIOR_INTEGRITY_PRODUCT_PATH,
	)?.sha256;
	if (!expected || actual !== expected) {
		throw new Error(
			`installed theme does not match next artifact (${R9_PRIOR_INTEGRITY_PRODUCT_PATH})`,
		);
	}
}

export function listTarballTopLevel(tarballPath) {
	const lines = execFileSync("tar", ["-tzf", tarballPath], {
		encoding: "utf8",
	})
		.trim()
		.split("\n");
	return lines;
}

export function assertSinglePackageTarball(tarballPath) {
	const lines = listTarballTopLevel(tarballPath);
	assertNestedPackageAbsent(lines);
	const nestedNodeModules = lines.filter(
		(line) => line.startsWith("package/node_modules/") && !line.endsWith("/"),
	);
	if (nestedNodeModules.length > 0) {
		throw new Error(
			`tarball must not ship node_modules entries: ${nestedNodeModules.slice(0, 5).join(", ")}`,
		);
	}
	const packageJsonCount = lines.filter(
		(line) => line === "package/package.json",
	).length;
	if (packageJsonCount !== 1) {
		throw new Error(
			`expected exactly one package.json in tarball, found ${packageJsonCount}`,
		);
	}
}

export function assertNestedPackageAbsent(filePaths) {
	const extras = filePaths.filter(
		(line) =>
			line.startsWith("package/") &&
			/\/package\.json$/.test(line) &&
			line !== "package/package.json",
	);
	if (extras.length > 0) {
		throw new Error(
			`nested package manifest(s) in tarball: ${extras.join(", ")}`,
		);
	}
}

/** Consumer-only paths that must never appear inside the published theme tarball. */
export const USER_OWNED_TARBALL_FORBIDDEN = [
	"content",
	"suntory.config.yaml",
	"data",
	"astro.config.mjs",
	"starter",
];

export function assertUserPathsOutsidePackage(tarballPaths) {
	for (const owned of USER_OWNED_TARBALL_FORBIDDEN) {
		const prefix = `package/${owned}`;
		const hit = tarballPaths.some(
			(p) => p === prefix || p.startsWith(`${prefix}/`),
		);
		if (hit) {
			throw new Error(`user-owned path must not ship in tarball: ${owned}`);
		}
	}
}

const DEPENDENCY_GRAPH_CHUNK_BYTES = 16_384;

function chunkUtf8Buffer(buffer, maxBytes) {
	const chunks = [];
	let offset = 0;
	while (offset < buffer.length) {
		let end = Math.min(offset + maxBytes, buffer.length);
		while (end > offset && (buffer[end] & 0xc0) === 0x80) {
			end -= 1;
		}
		chunks.push(buffer.subarray(offset, end));
		offset = end;
	}
	return chunks.length > 0 ? chunks : [Buffer.alloc(0)];
}

function countNpmLsPackages(parsed) {
	if (!parsed || typeof parsed !== "object") {
		return 0;
	}
	const walk = (node) => {
		if (!node || typeof node !== "object") {
			return 0;
		}
		let count = typeof node.version === "string" ? 1 : 0;
		if (node.dependencies && typeof node.dependencies === "object") {
			for (const dep of Object.values(node.dependencies)) {
				count += walk(dep);
			}
		}
		return count;
	};
	return walk(parsed);
}

function countPnpmListPackages(parsed) {
	const walk = (node) => {
		if (!node || typeof node !== "object") {
			return 0;
		}
		let count = typeof node.version === "string" ? 1 : 0;
		if (node.dependencies && typeof node.dependencies === "object") {
			for (const dep of Object.values(node.dependencies)) {
				count += walk(dep);
			}
		}
		return count;
	};
	if (Array.isArray(parsed)) {
		return parsed.reduce((sum, entry) => sum + walk(entry), 0);
	}
	return walk(parsed);
}

/** Emit package-manager version and full resolved dependency graph into test diagnostics. */
export function recordConsumerDependencyEvidence(
	siteRoot,
	packageManager,
	emit,
) {
	const pmVersion = execFileSync(packageManager, ["--version"], {
		cwd: siteRoot,
		encoding: "utf8",
		env: registryEnv(),
	}).trim();
	emit(`${packageManager} version=${pmVersion}`);

	const listArgs =
		packageManager === "npm"
			? ["ls", "--all", "--json"]
			: ["list", "--depth", "Infinity", "--json"];
	const result = spawnSync(packageManager, listArgs, {
		cwd: siteRoot,
		encoding: "utf8",
		env: registryEnv(),
		maxBuffer: 128 * 1024 * 1024,
	});
	const stdout = result.stdout ?? "";
	const stderr = (result.stderr ?? "").trim();
	const payload = Buffer.from(stdout, "utf8");
	const digest = createHash("sha256").update(payload).digest("hex");
	let packageCount = 0;
	let problems = null;
	try {
		const parsed = JSON.parse(stdout || "null");
		packageCount =
			packageManager === "npm"
				? countNpmLsPackages(parsed)
				: countPnpmListPackages(parsed);
		if (parsed?.problems?.length) {
			problems = parsed.problems;
		}
	} catch {
		packageCount = -1;
	}
	emit(
		`${packageManager} dependency-graph-exit=${result.status ?? "null"} stderr=${stderr ? JSON.stringify(stderr) : '""'}`,
	);
	if (problems) {
		emit(
			`${packageManager} dependency-graph-problems=${JSON.stringify(problems)}`,
		);
	}
	const chunks = chunkUtf8Buffer(payload, DEPENDENCY_GRAPH_CHUNK_BYTES);
	const total = chunks.length;
	for (let i = 0; i < total; i++) {
		emit(
			`${packageManager} dependency-graph-json-chunk=${i + 1}/${total} ${chunks[i].toString("utf8")}`,
		);
	}
	emit(
		`${packageManager} dependency-graph package-count=${packageCount} byte-length=${payload.length} sha256=${digest}`,
	);
}

export function cleanupDir(dir) {
	if (dir && existsSync(dir)) {
		rmSync(dir, { recursive: true, force: true });
	}
}
