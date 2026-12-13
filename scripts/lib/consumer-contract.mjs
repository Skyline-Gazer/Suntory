// WP-L5-R9 — consumer install, upgrade/rollback, and user-tree evidence helpers.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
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
import { tmpdir } from "node:os";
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
	return process.env.TMPDIR || process.env.TEMP || process.env.TMP || tmpdir();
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

export function cleanupDir(dir) {
	if (dir && existsSync(dir)) {
		rmSync(dir, { recursive: true, force: true });
	}
}
