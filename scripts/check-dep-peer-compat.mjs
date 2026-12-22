// WP-L5-DEP-COMPAT — packed-manifest dependency peer compatibility (contract Outcome 5).

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseAllDocuments } from "yaml";
import { readPackageManifest } from "./check-package-boundary.mjs";

/**
 * Historical registry fixture frozen at 2026-12-14 (contract §1);
 * retained strictly for historical baseline regression and negative-control unit tests.
 */
export const MDX_ADMITTED_BY_CARET_8_1_6 = [
	{
		version: "8.1.6",
		peerDependencies: {
			astro: "^7.2.10",
			"@astrojs/markdown-satteri": "^0.4.0",
			"@astrojs/markdown-remark": "^7.3.0",
		},
	},
	{
		version: "8.2.0",
		peerDependencies: {
			astro: "^7.5.0",
			"@astrojs/markdown-satteri": "^0.5.0",
			"@astrojs/markdown-remark": "^7.3.0",
		},
	},
];

const PROHIBITED_MANIFEST_KEYS = [
	"overrides",
	"resolutions",
	"pnpm",
	"peerDependencyRules",
];

const PROHIBITED_NPMRC = [
	/legacy-peer-deps\s*=\s*true/i,
	/strict-peer-deps\s*=\s*false/i,
	/strict-peer-dependencies\s*=\s*false/i,
];

const PROHIBITED_PNPM_WORKSPACE = [/peerDependencyRules\s*:/i];

function parseVersion(version) {
	const core = String(version).trim().split("-")[0];
	const parts = core.split(".").map((p) => Number.parseInt(p, 10));
	if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
		throw new Error(`unparseable semver version: ${version}`);
	}
	return parts;
}

function compareVersions(a, b) {
	for (let i = 0; i < 3; i += 1) {
		if (a[i] !== b[i]) return a[i] - b[i];
	}
	return 0;
}

function satisfiesComparator(comparator, actual) {
	const token = comparator.trim();
	if (/^\d+\.\d+\.\d+$/.test(token)) {
		return compareVersions(actual, parseVersion(token)) === 0;
	}
	if (token.startsWith("^")) {
		const base = parseVersion(token.slice(1));
		if (compareVersions(actual, base) < 0) return false;
		if (base[0] > 0) return actual[0] === base[0];
		if (base[1] > 0) return actual[0] === 0 && actual[1] === base[1];
		return actual[0] === 0 && actual[1] === 0 && actual[2] === base[2];
	}
	if (token.startsWith("~")) {
		const base = parseVersion(token.slice(1));
		return (
			actual[0] === base[0] && actual[1] === base[1] && actual[2] >= base[2]
		);
	}
	if (token.startsWith(">=")) {
		return compareVersions(actual, parseVersion(token.slice(2))) >= 0;
	}
	if (token.startsWith("<=")) {
		return compareVersions(actual, parseVersion(token.slice(2))) <= 0;
	}
	if (token.startsWith(">")) {
		return compareVersions(actual, parseVersion(token.slice(1))) > 0;
	}
	if (token.startsWith("<")) {
		return compareVersions(actual, parseVersion(token.slice(1))) < 0;
	}
	throw new Error(
		`unsupported range invariant for automatic proof: ${comparator}`,
	);
}

/** Semver range matcher for exact, caret, tilde, comparator intersections, and || unions. */
export function satisfiesVersion(range, version) {
	if (!range || !version) {
		throw new Error("missing compatibility evidence for range or version");
	}
	const actual = parseVersion(version);
	const branches = String(range)
		.trim()
		.split("||")
		.map((part) => part.trim())
		.filter(Boolean);
	if (branches.length === 0) {
		throw new Error(
			`unsupported range invariant for automatic proof: ${range}`,
		);
	}
	return branches.some((branch) =>
		branch
			.split(/\s+/)
			.filter(Boolean)
			.every((comparator) => satisfiesComparator(comparator, actual)),
	);
}

function lockfileVersionString(versionField) {
	if (!versionField) return null;
	return String(versionField).split("(")[0];
}

function parseLockDocument(repoRoot) {
	const raw = readFileSync(join(repoRoot, "pnpm-lock.yaml"), "utf8");
	const lock = parseAllDocuments(raw).at(-1);
	if (!lock) {
		throw new Error(
			"unparseable pnpm-lock.yaml — missing compatibility evidence",
		);
	}
	return lock;
}

export function readImporterResolvedVersions(repoRoot) {
	const lock = parseLockDocument(repoRoot);
	const out = {};
	for (const section of ["dependencies", "devDependencies"]) {
		const block = lock.getIn(["importers", ".", section]);
		if (!block || typeof block !== "object") continue;
		const plain = typeof block.toJSON === "function" ? block.toJSON() : block;
		for (const [name, entry] of Object.entries(plain)) {
			const ver = lockfileVersionString(entry?.version);
			if (ver) out[name] = ver;
		}
	}
	return out;
}

/** Read a package's declared peerDependencies dynamically from pnpm-lock.yaml or node_modules. */
export function readLockedPeerDependencies(repoRoot, packageName, version) {
	if (!version) return null;
	const lock = parseLockDocument(repoRoot);
	const pkgNode = lock.getIn(["packages", `${packageName}@${version}`]);
	const pkgObj =
		pkgNode && typeof pkgNode.toJSON === "function"
			? pkgNode.toJSON()
			: pkgNode;
	if (pkgObj?.peerDependencies && typeof pkgObj.peerDependencies === "object") {
		return pkgObj.peerDependencies;
	}
	const installedManifestPath = join(
		repoRoot,
		"node_modules",
		...packageName.split("/"),
		"package.json",
	);
	if (existsSync(installedManifestPath)) {
		const installed = JSON.parse(readFileSync(installedManifestPath, "utf8"));
		if (installed.version === version && installed.peerDependencies) {
			return installed.peerDependencies;
		}
	}
	return null;
}

function concreteVersion(name, declared, lockResolved) {
	if (declared && /^\d+\.\d+\.\d+$/.test(declared)) return declared;
	if (lockResolved?.[name]) return lockResolved[name];
	if (declared?.startsWith("^")) return declared.slice(1);
	return declared;
}

export function resolveThemeVersions(manifest, lockResolved = null) {
	const peers = manifest.peerDependencies ?? {};
	const deps = manifest.dependencies ?? {};
	const astro = concreteVersion("astro", peers.astro, lockResolved);
	if (!astro) {
		throw new Error(
			"missing peerDependency astro — unparseable compatibility evidence",
		);
	}
	return {
		astro,
		"@astrojs/mdx": concreteVersion(
			"@astrojs/mdx",
			deps["@astrojs/mdx"],
			lockResolved,
		),
		"@astrojs/markdown-satteri": concreteVersion(
			"@astrojs/markdown-satteri",
			deps["@astrojs/markdown-satteri"],
			lockResolved,
		),
		"@astrojs/markdown-remark": concreteVersion(
			"@astrojs/markdown-remark",
			deps["@astrojs/markdown-remark"],
			lockResolved,
		),
	};
}

export function assertExactPin(specifier, label) {
	if (!specifier || !/^\d+\.\d+\.\d+$/.test(specifier)) {
		throw new Error(
			`${label} must be an exact pin (§3.1 i); got ${JSON.stringify(specifier)}`,
		);
	}
}

export function assertFamilyAManifestPins(manifest, lockResolved = null) {
	const mdx = manifest.dependencies?.["@astrojs/mdx"];
	const satteri = manifest.dependencies?.["@astrojs/markdown-satteri"];
	const astroPeer = manifest.peerDependencies?.astro;

	assertExactPin(mdx, "@astrojs/mdx");
	assertExactPin(satteri, "@astrojs/markdown-satteri");
	assertExactPin(astroPeer, "peerDependencies.astro");

	if (manifest.devDependencies?.["@astrojs/markdown-satteri"]) {
		throw new Error(
			"@astrojs/markdown-satteri must not remain in devDependencies",
		);
	}
	if (lockResolved) {
		if (lockResolved["@astrojs/mdx"] && lockResolved["@astrojs/mdx"] !== mdx) {
			throw new Error(
				`@astrojs/mdx pin (${mdx}) does not match pnpm-lock.yaml (${lockResolved["@astrojs/mdx"]})`,
			);
		}
		if (
			lockResolved["@astrojs/markdown-satteri"] &&
			lockResolved["@astrojs/markdown-satteri"] !== satteri
		) {
			throw new Error(
				`@astrojs/markdown-satteri pin (${satteri}) does not match pnpm-lock.yaml (${lockResolved["@astrojs/markdown-satteri"]})`,
			);
		}
		if (lockResolved.astro && lockResolved.astro !== astroPeer) {
			throw new Error(
				`peerDependencies.astro (${astroPeer}) does not match pnpm-lock.yaml (${lockResolved.astro})`,
			);
		}
	}
}

export function assertNoProhibitedManifestResolver(manifest) {
	for (const key of PROHIBITED_MANIFEST_KEYS) {
		if (manifest[key] !== undefined) {
			throw new Error(`prohibited resolver configuration: package.json ${key}`);
		}
	}
	if (manifest.pnpm?.overrides || manifest.pnpm?.peerDependencyRules) {
		throw new Error("prohibited resolver configuration: package.json pnpm.*");
	}
}

export function assertLockfileOverridesPeerSafe(repoRoot) {
	const lock = parseLockDocument(repoRoot);
	const overrides = lock.get("overrides");
	const plain =
		overrides && typeof overrides.toJSON === "function"
			? overrides.toJSON()
			: overrides;
	if (plain && typeof plain === "object") {
		for (const name of Object.keys(plain)) {
			if (
				name === "astro" ||
				name === "@astrojs/mdx" ||
				name === "@astrojs/markdown-satteri"
			) {
				throw new Error(
					`lockfile override participates in astro/mdx/satteri resolution: ${name}`,
				);
			}
		}
	}
}

export function assertConsumerEnforcementNotWeakened({
	npmrcText = "",
	pnpmWorkspaceText = "",
}) {
	for (const pattern of PROHIBITED_NPMRC) {
		if (pattern.test(npmrcText)) {
			throw new Error(
				`weakened peer enforcement in consumer .npmrc: ${pattern}`,
			);
		}
	}
	for (const pattern of PROHIBITED_PNPM_WORKSPACE) {
		if (pattern.test(pnpmWorkspaceText)) {
			throw new Error(
				`weakened peer enforcement in consumer pnpm-workspace.yaml: ${pattern}`,
			);
		}
	}
}

export function evaluateMdxPeerSet(
	mdxVersion,
	resolved,
	peerDependencies = null,
) {
	const peers =
		peerDependencies ??
		MDX_ADMITTED_BY_CARET_8_1_6.find((e) => e.version === mdxVersion)
			?.peerDependencies;
	if (!peers) {
		throw new Error(`no peer evidence for @astrojs/mdx@${mdxVersion}`);
	}
	const failures = [];
	for (const [peerName, range] of Object.entries(peers)) {
		const actual = resolved[peerName];
		if (!actual) {
			failures.push(`missing resolved ${peerName} for mdx@${mdxVersion}`);
			continue;
		}
		if (!satisfiesVersion(range, actual)) {
			failures.push(
				`@astrojs/mdx@${mdxVersion} requires ${peerName} ${range}; manifest supplies ${actual}`,
			);
		}
	}
	return failures;
}

export function assertAdmittedRangePeerClean(
	manifest,
	lockResolved = null,
	mdxPeerDependencies = null,
) {
	const mdxDecl = manifest.dependencies?.["@astrojs/mdx"];
	if (!mdxDecl) {
		throw new Error("missing @astrojs/mdx dependency");
	}
	if (/^\d+\.\d+\.\d+$/.test(mdxDecl)) {
		const resolved = resolveThemeVersions(manifest, lockResolved);
		const failures = evaluateMdxPeerSet(mdxDecl, resolved, mdxPeerDependencies);
		if (failures.length > 0) {
			throw new Error(failures.join("; "));
		}
		return;
	}
	throw new Error(
		`cannot establish §3.1 invariant for @astrojs/mdx declaration ${JSON.stringify(mdxDecl)}`,
	);
}

export function auditPackedManifestCompatibility(
	manifest,
	lockResolved = null,
	mdxPeerDependencies = null,
) {
	if (!manifest || typeof manifest !== "object") {
		throw new Error("missing or unparseable packed manifest");
	}
	assertNoProhibitedManifestResolver(manifest);
	assertFamilyAManifestPins(manifest, lockResolved);
	assertAdmittedRangePeerClean(manifest, lockResolved, mdxPeerDependencies);
}

export function auditRepositoryDependencyCompatibility(repoRoot) {
	const manifest = readPackageManifest(repoRoot);
	const lockResolved = readImporterResolvedVersions(repoRoot);
	const mdxVersion = manifest.dependencies?.["@astrojs/mdx"];
	const mdxPeers = readLockedPeerDependencies(
		repoRoot,
		"@astrojs/mdx",
		mdxVersion,
	);
	auditPackedManifestCompatibility(manifest, lockResolved, mdxPeers);
	assertLockfileOverridesPeerSafe(repoRoot);
	return manifest;
}
