// WP-L5-PKG — package manifest and tarball boundary audit (contract §3, §5).
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const APPROVED_EXPORTS = new Set([
	".",
	"./collections",
	"./config",
	"./public",
	"./MainGridLayout.astro",
	"./Footer.astro",
	"./styles/*",
	"./bin/cli.mjs",
	"./package.json",
]);

const FORBIDDEN_TARBALL_PREFIXES = [
	"starter/",
	"content/",
	"docs/",
	"scripts/",
	"tests/",
	"case-studies/",
	"research/",
	".github/",
	".agents/",
	"openspec/",
	"rules/",
	"receipts/",
	".env",
	"public/",
	"public/gallery/",
	"node_modules/",
];

/** Governance and internal paths that must never ship in the npm tarball (Issue #8 Option A). */
export const FORBIDDEN_PUBLISH_PREFIXES = [
	...FORBIDDEN_TARBALL_PREFIXES,
	"AGENTS.md",
	"CLAUDE.md",
	"CONTRIBUTING.md",
	"pnpm-lock.yaml",
];

export function assertNoForbiddenPublishPaths(filePaths) {
	const violations = [];
	for (const filePath of filePaths) {
		const normalized = filePath.replace(/\\/g, "/");
		for (const prefix of FORBIDDEN_PUBLISH_PREFIXES) {
			if (prefix.endsWith(".md") || prefix.endsWith(".yaml")) {
				if (normalized === prefix)
					violations.push(`forbidden publish path: ${normalized}`);
				continue;
			}
			if (
				normalized.startsWith(prefix) ||
				(prefix !== "public/" && normalized.includes(`/${prefix}`))
			) {
				violations.push(`forbidden publish path: ${normalized}`);
			}
		}
	}
	if (violations.length > 0) {
		throw new Error(violations.join("\n"));
	}
}

const DEPLOY_ADAPTER = "@astrojs/cloudflare";

const INSTALL_SCRIPT_KEYS = ["preinstall", "install", "postinstall", "prepare"];

export function readPackageManifest(repoRoot) {
	const raw = readFileSync(join(repoRoot, "package.json"), "utf8");
	return JSON.parse(raw);
}

export function assertPackageName(pkg) {
	if (pkg.name !== "suntory-theme") {
		throw new Error(
			`package name must be suntory-theme, got ${JSON.stringify(pkg.name)}`,
		);
	}
}

export function assertExportsSurface(pkg) {
	const keys = new Set(Object.keys(pkg.exports ?? {}));
	const legacy = ["./integration", "./config/public"];
	for (const key of legacy) {
		if (keys.has(key)) {
			throw new Error(`legacy export alias ${key} must not be retained`);
		}
	}
	for (const key of APPROVED_EXPORTS) {
		if (!keys.has(key)) {
			throw new Error(`missing approved export ${key}`);
		}
	}
	for (const key of keys) {
		if (!APPROVED_EXPORTS.has(key)) {
			throw new Error(`export ${key} is not in the approved surface`);
		}
	}
}

export function assertFilesWhitelistPresent(pkg) {
	if (!Array.isArray(pkg.files) || pkg.files.length === 0) {
		throw new Error("package.json must declare a non-empty files whitelist");
	}
	if (pkg.files.some((entry) => entry.startsWith("starter"))) {
		throw new Error("files whitelist must not include starter/");
	}
	if (!pkg.files.some((entry) => entry.startsWith("dist/"))) {
		throw new Error("files whitelist must include built dist artifacts");
	}
}

export function assertNoInstallScripts(pkg) {
	for (const key of INSTALL_SCRIPT_KEYS) {
		if (pkg.scripts?.[key] !== undefined) {
			throw new Error(`install-phase script ${key} must not be published`);
		}
	}
}

export function assertDeployAdapterAbsent(pkg) {
	const sections = [
		"dependencies",
		"optionalDependencies",
		"peerDependencies",
		"peerDependenciesMeta",
		"bundledDependencies",
		"bundleDependencies",
	];
	for (const section of sections) {
		const block = pkg[section];
		if (!block) continue;
		const names = Array.isArray(block) ? block : Object.keys(block);
		for (const name of names) {
			if (
				name === DEPLOY_ADAPTER ||
				String(block[name]).includes(`npm:${DEPLOY_ADAPTER}@`)
			) {
				throw new Error(`${section} must not declare deploy adapter ${name}`);
			}
		}
	}
}

export function assertPeerClassification(pkg) {
	const peers = pkg.peerDependencies ?? {};
	for (const required of ["astro", "@astrojs/svelte", "svelte"]) {
		if (!peers[required]) {
			throw new Error(`missing peerDependency ${required}`);
		}
	}
	const meta = pkg.peerDependenciesMeta ?? {};
	for (const optional of ["sharp", "@astrojs/check", "typescript"]) {
		if (meta[optional]?.optional !== true) {
			throw new Error(`peerDependenciesMeta.${optional}.optional must be true`);
		}
	}
	if (pkg.dependencies?.[DEPLOY_ADAPTER]) {
		throw new Error("@astrojs/cloudflare must not remain in dependencies");
	}
}

export function auditTarballInventory(filePaths) {
	const violations = [];
	const required = new Set([
		"package.json",
		"README.md",
		"LICENSE",
		"NOTICE",
		"index.mjs",
		"index.d.ts",
		"dist/collections/index.js",
		"dist/collections/index.d.ts",
		"dist/config/index.js",
		"dist/public/index.js",
		"dist/integration/index.js",
		"bin/cli.mjs",
	]);
	assertNoForbiddenPublishPaths(filePaths);
	for (const filePath of filePaths) {
		const normalized = filePath.replace(/\\/g, "/");
		required.delete(normalized);
		if (
			normalized.includes("@astrojs/cloudflare") ||
			normalized.includes("node_modules/@astrojs/cloudflare")
		) {
			violations.push(`deploy adapter present in tarball: ${normalized}`);
		}
		for (const prefix of FORBIDDEN_TARBALL_PREFIXES) {
			if (
				normalized.startsWith(prefix) ||
				(prefix !== "public/" && normalized.includes(`/${prefix}`))
			) {
				violations.push(`forbidden path in tarball: ${normalized}`);
			}
		}
		if (/^src\/.*\/README\.md$/.test(normalized)) {
			violations.push(`development documentation in tarball: ${normalized}`);
		}
		if (/\.(spec|test)\.[^/]+$/.test(normalized)) {
			violations.push(`test source in tarball: ${normalized}`);
		}
	}
	for (const path of required)
		violations.push(`missing required tarball path: ${path}`);
	if (violations.length > 0) {
		throw new Error(violations.join("\n"));
	}
}

export function auditManifest(repoRoot) {
	const pkg = readPackageManifest(repoRoot);
	assertPackageName(pkg);
	assertExportsSurface(pkg);
	assertFilesWhitelistPresent(pkg);
	assertNoInstallScripts(pkg);
	assertDeployAdapterAbsent(pkg);
	assertPeerClassification(pkg);
	return pkg;
}

export function defaultRepoRoot() {
	return resolve(import.meta.dirname, "..");
}

if (import.meta.url === `file://${process.argv[1]}`) {
	try {
		auditManifest(defaultRepoRoot());
		console.log("CHECK_OK:package_boundary");
	} catch (error) {
		console.error(error instanceof Error ? error.message : error);
		process.exit(1);
	}
}
