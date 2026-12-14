// WP-L5-DEP-COMPAT — packed-manifest dependency peer compatibility (contract Outcome 5).

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseAllDocuments } from "yaml";
import { readPackageManifest } from "./check-package-boundary.mjs";

/** Registry observation frozen at 2026-12-14 (contract §1); used for admitted-range checks only. */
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

export const FAMILY_A_PINS = {
	"@astrojs/mdx": "8.1.6",
	"@astrojs/markdown-satteri": "0.4.10",
	astro: "7.4.14",
};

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

/** Minimal checker for exact pins and caret ranges used in this WP. */
export function satisfiesVersion(range, version) {
	if (!range || !version) {
		throw new Error("missing compatibility evidence for range or version");
	}
	const r = String(range).trim();
	const v = String(version).trim();
	if (r === v) return true;
	if (r.startsWith("^")) {
		const base = parseVersion(r.slice(1));
		const actual = parseVersion(v);
		if (actual[0] !== base[0]) return false;
		if (actual[0] > base[0]) return true;
		if (actual[0] < base[0]) return false;
		if (actual[1] > base[1]) return true;
		if (actual[1] < base[1]) return false;
		return actual[2] >= base[2];
	}
	throw new Error(`unsupported range invariant for automatic proof: ${range}`);
}

function lockfileVersionString(versionField) {
	if (!versionField) return null;
	return String(versionField).split("(")[0];
}

export function readImporterResolvedVersions(repoRoot) {
	const raw = readFileSync(join(repoRoot, "pnpm-lock.yaml"), "utf8");
	const lock = parseAllDocuments(raw).at(-1);
	if (!lock) {
		throw new Error(
			"unparseable pnpm-lock.yaml — missing compatibility evidence",
		);
	}
	const out = {};
	for (const section of ["dependencies", "devDependencies"]) {
		const block = lock.getIn(["importers", ".", section]);
		if (!block || typeof block !== "object") continue;
		for (const [name, entry] of Object.entries(block)) {
			const ver = lockfileVersionString(entry?.version);
			if (ver) out[name] = ver;
		}
	}
	return out;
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
	const astro = peers.astro;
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

export function assertFamilyAManifestPins(manifest) {
	assertExactPin(manifest.dependencies?.["@astrojs/mdx"], "@astrojs/mdx");
	assertExactPin(
		manifest.dependencies?.["@astrojs/markdown-satteri"],
		"@astrojs/markdown-satteri",
	);
	if (
		manifest.dependencies?.["@astrojs/mdx"] !== FAMILY_A_PINS["@astrojs/mdx"]
	) {
		throw new Error(
			`@astrojs/mdx must be ${FAMILY_A_PINS["@astrojs/mdx"]} under Family A`,
		);
	}
	if (
		manifest.dependencies?.["@astrojs/markdown-satteri"] !==
		FAMILY_A_PINS["@astrojs/markdown-satteri"]
	) {
		throw new Error(
			`@astrojs/markdown-satteri must be a runtime dependency at ${FAMILY_A_PINS["@astrojs/markdown-satteri"]}`,
		);
	}
	if (manifest.devDependencies?.["@astrojs/markdown-satteri"]) {
		throw new Error(
			"@astrojs/markdown-satteri must not remain in devDependencies",
		);
	}
	if (manifest.peerDependencies?.astro !== FAMILY_A_PINS.astro) {
		throw new Error(`shipped astro peer must remain ${FAMILY_A_PINS.astro}`);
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
	const raw = readFileSync(join(repoRoot, "pnpm-lock.yaml"), "utf8");
	const docs = parseAllDocuments(raw);
	const lock = docs.at(-1);
	if (!lock) {
		throw new Error(
			"unparseable pnpm-lock.yaml — missing compatibility evidence",
		);
	}
	const overrides = lock.get("overrides");
	if (overrides && typeof overrides === "object") {
		for (const name of Object.keys(overrides)) {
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

export function evaluateMdxPeerSet(mdxVersion, resolved) {
	const entry = MDX_ADMITTED_BY_CARET_8_1_6.find(
		(e) => e.version === mdxVersion,
	);
	if (!entry) {
		throw new Error(`no peer evidence for @astrojs/mdx@${mdxVersion}`);
	}
	const failures = [];
	for (const [peerName, range] of Object.entries(entry.peerDependencies)) {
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

export function assertAdmittedRangePeerClean(manifest, lockResolved = null) {
	const mdxDecl = manifest.dependencies?.["@astrojs/mdx"];
	if (!mdxDecl) {
		throw new Error("missing @astrojs/mdx dependency");
	}
	if (/^\d+\.\d+\.\d+$/.test(mdxDecl)) {
		const resolved = resolveThemeVersions(manifest, lockResolved);
		const failures = evaluateMdxPeerSet(mdxDecl, resolved);
		if (failures.length > 0) {
			throw new Error(failures.join("; "));
		}
		return;
	}
	if (mdxDecl === "^8.1.6") {
		const resolved = resolveThemeVersions(manifest, lockResolved);
		for (const { version } of MDX_ADMITTED_BY_CARET_8_1_6) {
			const failures = evaluateMdxPeerSet(version, resolved);
			if (failures.length > 0) {
				throw new Error(
					`admitted @astrojs/mdx range permits ${version}: ${failures.join("; ")}`,
				);
			}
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
) {
	if (!manifest || typeof manifest !== "object") {
		throw new Error("missing or unparseable packed manifest");
	}
	assertNoProhibitedManifestResolver(manifest);
	assertFamilyAManifestPins(manifest);
	assertAdmittedRangePeerClean(manifest, lockResolved);
}

export function auditRepositoryDependencyCompatibility(repoRoot) {
	const manifest = readPackageManifest(repoRoot);
	const lockResolved = readImporterResolvedVersions(repoRoot);
	auditPackedManifestCompatibility(manifest, lockResolved);
	assertLockfileOverridesPeerSafe(repoRoot);
	return manifest;
}
