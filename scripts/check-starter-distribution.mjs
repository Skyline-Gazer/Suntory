// Issue #8 Option A — starter distribution allowlist and package eligibility.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { assertNoInstallScripts } from "./check-package-boundary.mjs";

/** Closed inventory of files in the curated starter distribution (relative to starter/). */
export const STARTER_DISTRIBUTION_INVENTORY = [
	".npmrc",
	"README.md",
	"astro.config.mjs",
	"content/pages/about.md",
	"content/pages/friends.md",
	"content/pages/guestbook.md",
	"content/posts/hello.md",
	"content/projects/.gitkeep",
	"package.json",
	"scripts/lib/new-post-run.mjs",
	"scripts/lib/safe-path.mjs",
	"scripts/new-post.mjs",
	"src/content.config.ts",
	"src/icons/.gitkeep",
	"suntory.config.yaml",
	"tsconfig.json",
];

export const STARTER_FORBIDDEN_NAMES = new Set([
	"AGENTS.md",
	"CLAUDE.md",
	"CONTRIBUTING.md",
]);

export const STARTER_FORBIDDEN_PREFIXES = [
	".agents/",
	".github/",
	"docs/",
	"openspec/",
	"receipts/",
	"rules/",
	"tests/",
];

export function listStarterFiles(starterRoot) {
	const files = [];
	function walk(dir) {
		for (const entry of readdirSync(dir, { withFileTypes: true })) {
			const full = join(dir, entry.name);
			if (entry.isDirectory()) {
				walk(full);
				continue;
			}
			if (entry.isFile()) {
				files.push(relative(starterRoot, full).replace(/\\/g, "/"));
			}
		}
	}
	walk(starterRoot);
	return files.sort();
}

export function assertStarterForbiddenAbsent(paths) {
	for (const path of paths) {
		const base = path.includes("/")
			? path.slice(path.lastIndexOf("/") + 1)
			: path;
		if (STARTER_FORBIDDEN_NAMES.has(base)) {
			throw new Error(`forbidden starter path: ${path}`);
		}
		for (const prefix of STARTER_FORBIDDEN_PREFIXES) {
			if (path === prefix.slice(0, -1) || path.startsWith(prefix)) {
				throw new Error(`forbidden starter prefix ${prefix} in ${path}`);
			}
		}
	}
}

export function inventoryDigest(paths) {
	return createHash("sha256")
		.update(JSON.stringify([...paths].sort()))
		.digest("hex");
}

export function auditStarterDistribution(repoRoot) {
	const starterRoot = join(repoRoot, "starter");
	if (!existsSync(starterRoot)) {
		throw new Error("missing starter/ distribution root");
	}
	const inventory = listStarterFiles(starterRoot);
	assertStarterForbiddenAbsent(inventory);
	const expected = [...STARTER_DISTRIBUTION_INVENTORY].sort();
	if (JSON.stringify(inventory) !== JSON.stringify(expected)) {
		const missing = expected.filter((p) => !inventory.includes(p));
		const extra = inventory.filter((p) => !expected.includes(p));
		throw new Error(
			`starter inventory mismatch: missing=${missing.join(", ") || "none"} extra=${extra.join(", ") || "none"}`,
		);
	}
	const manifest = JSON.parse(
		readFileSync(join(starterRoot, "package.json"), "utf8"),
	);
	assertNoInstallScripts(manifest);
	if (manifest.private !== true) {
		throw new Error("starter package.json must remain private");
	}
	if (manifest.scripts?.check !== "astro check") {
		throw new Error(
			"starter package.json must expose scripts.check = astro check",
		);
	}
	for (const dep of ["@astrojs/check", "typescript"]) {
		if (!manifest.devDependencies?.[dep]) {
			throw new Error(`starter package.json must declare devDependency ${dep}`);
		}
	}
	for (const required of [
		".npmrc",
		"README.md",
		"package.json",
		"astro.config.mjs",
		"suntory.config.yaml",
		"scripts/lib/safe-path.mjs",
	]) {
		if (!inventory.includes(required)) {
			throw new Error(`starter missing required consumer file: ${required}`);
		}
	}
	return { inventory, manifest, digest: inventoryDigest(inventory) };
}

export function defaultStarterRoot(repoRoot) {
	return join(resolve(repoRoot), "starter");
}

if (import.meta.url === `file://${process.argv[1]}`) {
	try {
		const repoRoot = resolve(import.meta.dirname, "..");
		const result = auditStarterDistribution(repoRoot);
		console.log(
			`CHECK_OK:starter_distribution files=${result.inventory.length} digest=${result.digest}`,
		);
	} catch (error) {
		console.error(error instanceof Error ? error.message : error);
		process.exit(1);
	}
}
