// WP-L5-R9 — consumer install, upgrade/rollback, and user-tree evidence helpers.

import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
	accessSync,
	constants,
	cpSync,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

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

function walkFiles(root, relDir, out) {
	const abs = join(root, relDir);
	if (!existsSync(abs)) return;
	const st = statSync(abs);
	if (st.isFile()) {
		out.push(relDir.replace(/\\/g, "/"));
		return;
	}
	if (!st.isDirectory()) return;
	for (const name of readdirSync(abs).sort()) {
		walkFiles(root, join(relDir, name), out);
	}
}

export function collectUserOwnedPaths(siteRoot) {
	const paths = [];
	for (const entry of USER_OWNED_RELATIVE) {
		walkFiles(siteRoot, entry, paths);
	}
	for (const envName of [".env", ".env.local", ".env.production"]) {
		if (existsSync(join(siteRoot, envName))) {
			paths.push(envName);
		}
	}
	return [...new Set(paths)].sort();
}

/** Stable sha256 manifest over user-owned bytes (paths + per-file hashes + aggregate). */
export function hashUserTree(siteRoot) {
	const paths = collectUserOwnedPaths(siteRoot);
	const files = [];
	const hasher = createHash("sha256");
	for (const rel of paths) {
		const buf = readFileSync(join(siteRoot, rel));
		const fileHash = createHash("sha256").update(buf).digest("hex");
		files.push({ path: rel, sha256: fileHash });
		hasher.update(rel);
		hasher.update("\0");
		hasher.update(fileHash);
		hasher.update("\0");
	}
	return {
		root: siteRoot,
		files,
		aggregate: hasher.digest("hex"),
	};
}

export function assertUserTreeUnchanged(before, after, label = "user tree") {
	if (before.aggregate !== after.aggregate) {
		const diff = [];
		const beforeMap = new Map(before.files.map((f) => [f.path, f.sha256]));
		const afterMap = new Map(after.files.map((f) => [f.path, f.sha256]));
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

export function packTarballAtCommit(repoRoot, commit, destDir) {
	const worktree = mkdtempSync(join(scratchTmp(), "suntory-pack-wt-"));
	gitExec(repoRoot, ["worktree", "add", "--detach", worktree, commit]);
	try {
		runWithRegistry("pnpm", ["install", "--frozen-lockfile"], worktree);
		return packTarballInRepo(worktree, destDir);
	} finally {
		gitExec(repoRoot, ["worktree", "remove", "--force", worktree]);
	}
}

export function packTarballInRepo(repoRoot, destDir) {
	execFileSync("node", ["scripts/build-theme-package.mjs"], {
		cwd: repoRoot,
		stdio: "pipe",
	});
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
		`registry=${OFFICIAL_REGISTRY}\n`,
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

export function runConsumerBuild(
	siteRoot,
	baseUrl = "/",
	packageManager = "npm",
) {
	const cmd = packageManager === "pnpm" ? "pnpm" : "npm";
	runWithRegistry(cmd, ["run", "build"], siteRoot, {
		BASE_URL: baseUrl,
	});
}

export function runWithRegistry(cmd, args, cwd, envExtra = {}) {
	execFileSync(cmd, args, {
		cwd,
		env: registryEnv(envExtra),
		stdio: ["ignore", "pipe", "pipe"],
		maxBuffer: 64 * 1024 * 1024,
	});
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

export function provePackedArtifactDistinctness(priorRecord, nextRecord) {
	const priorPaths = new Set(priorRecord.inventory.paths);
	const nextPaths = new Set(nextRecord.inventory.paths);
	const onlyNext = [...nextPaths].filter((p) => !priorPaths.has(p));
	const onlyPrior = [...priorPaths].filter((p) => !nextPaths.has(p));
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
