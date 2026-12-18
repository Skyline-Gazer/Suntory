// WP-L5-DEP-COMPAT — packed-manifest dependency peer compatibility (contract Outcome 5).

import { existsSync, readFileSync } from "node:fs";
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

const PROHIBITED_NPMRC_SETTINGS = new Map([
	["legacy-peer-deps", "true"],
	["strict-peer-deps", "false"],
	["strict-peer-dependencies", "false"],
	["force", "true"],
]);

const PARTICIPATING_OVERRIDE_PACKAGES = new Set([
	"astro",
	"@astrojs/mdx",
	"@astrojs/markdown-satteri",
]);

const REQUIRED_IMPORTER_EVIDENCE = [
	"@astrojs/mdx",
	"@astrojs/markdown-satteri",
	"@astrojs/markdown-remark",
];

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
		if (actual[0] > 0) {
			return (
				actual[1] > base[1] || (actual[1] === base[1] && actual[2] >= base[2])
			);
		}
		if (actual[1] !== base[1]) return false;
		if (base[1] > 0) return actual[2] >= base[2];
		return actual[2] === base[2];
	}
	throw new Error(`unsupported range invariant for automatic proof: ${range}`);
}

function lockfileVersionString(versionField) {
	if (!versionField) return null;
	return String(versionField).split("(")[0];
}

function readPnpmLockfile(repoRoot) {
	const raw = readFileSync(join(repoRoot, "pnpm-lock.yaml"), "utf8");
	const documents = parseAllDocuments(raw);
	const malformed =
		documents.length === 0 ||
		documents.some((document) => document.errors.length > 0);
	const lock = malformed ? null : documents.at(-1).toJS();
	if (!lock || typeof lock !== "object" || Array.isArray(lock)) {
		throw new Error(
			"unparseable pnpm-lock.yaml — missing compatibility evidence",
		);
	}
	return lock;
}

export function readImporterResolvedVersions(repoRoot) {
	const lock = readPnpmLockfile(repoRoot);
	const importer = lock.importers?.["."];
	if (!importer || typeof importer !== "object" || Array.isArray(importer)) {
		throw new Error(
			"pnpm-lock.yaml has no importer . — missing compatibility evidence",
		);
	}
	const out = {};
	for (const section of [
		"dependencies",
		"devDependencies",
		"optionalDependencies",
	]) {
		const block = importer[section];
		if (!block || typeof block !== "object" || Array.isArray(block)) {
			continue;
		}
		for (const [name, entry] of Object.entries(block)) {
			const ver = lockfileVersionString(entry?.version);
			if (ver) out[name] = ver;
		}
	}
	if (Object.keys(out).length === 0) {
		throw new Error(
			"pnpm-lock.yaml has no resolved importer versions — missing compatibility evidence",
		);
	}
	return out;
}

function assertRelevantImporterVersions(manifest, lockResolved) {
	const declared = {
		...(manifest.dependencies ?? {}),
		...(manifest.optionalDependencies ?? {}),
		...(manifest.devDependencies ?? {}),
	};
	const required = REQUIRED_IMPORTER_EVIDENCE.filter((name) =>
		Object.hasOwn(declared, name),
	);
	const missing = required.filter((name) => !lockResolved[name]);
	if (missing.length > 0) {
		throw new Error(
			`pnpm-lock.yaml is missing resolved importer versions for ${missing.join(", ")} — missing compatibility evidence`,
		);
	}
}

function concreteVersion(name, declared, lockResolved) {
	if (lockResolved?.[name]) return lockResolved[name];
	if (declared && /^\d+\.\d+\.\d+$/.test(declared)) return declared;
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

function overridePackageName(selector) {
	const target = String(selector).trim().split(">").at(-1).trim();
	if (!target.startsWith("@")) {
		const versionSeparator = target.indexOf("@");
		return versionSeparator === -1 ? target : target.slice(0, versionSeparator);
	}
	const slash = target.indexOf("/");
	if (slash === -1) return target;
	const versionSeparator = target.indexOf("@", slash + 1);
	return versionSeparator === -1 ? target : target.slice(0, versionSeparator);
}

export function assertLockfileOverridesPeerSafe(repoRoot) {
	const lock = readPnpmLockfile(repoRoot);
	const overrides = lock.overrides;
	if (overrides && typeof overrides === "object") {
		for (const name of Object.keys(overrides)) {
			if (PARTICIPATING_OVERRIDE_PACKAGES.has(overridePackageName(name))) {
				throw new Error(
					`lockfile override participates in astro/mdx/satteri resolution: ${name}`,
				);
			}
		}
	}
}

function readOptionalRepoFile(repoRoot, filename) {
	const path = join(repoRoot, filename);
	return existsSync(path) ? readFileSync(path, "utf8") : "";
}

function stripNpmrcComment(value) {
	let output = "";
	let quote = null;
	let escaped = false;
	for (const char of value) {
		if (escaped) {
			output += char;
			escaped = false;
			continue;
		}
		if (char === "\\") {
			escaped = true;
			continue;
		}
		if (quote) {
			output += char;
			if (char === quote) quote = null;
			continue;
		}
		if (char === '"' || char === "'") {
			quote = char;
			output += char;
			continue;
		}
		if (char === "#" || char === ";") break;
		output += char;
	}
	if (escaped) output += "\\";
	return output.trim();
}

function normalizeNpmrcToken(value) {
	let token = stripNpmrcComment(value);
	if (token.length >= 2) {
		const quote = token[0];
		if ((quote === '"' || quote === "'") && token.at(-1) === quote) {
			token = token.slice(1, -1).trim();
		}
	}
	return token;
}

function parseNpmrcSettings(text) {
	const settings = new Map();
	for (const line of text.split(/\r?\n/)) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith("#") || trimmed.startsWith(";")) {
			continue;
		}
		const separator = line.indexOf("=");
		const rawKey = separator === -1 ? line : line.slice(0, separator);
		const rawValue = separator === -1 ? "true" : line.slice(separator + 1);
		const key = normalizeNpmrcToken(rawKey).toLowerCase();
		if (!key) continue;
		settings.set(key, normalizeNpmrcToken(rawValue).toLowerCase());
	}
	return settings;
}

function parsePnpmWorkspace(text) {
	if (!text.trim()) return {};
	let documents = [];
	try {
		documents = parseAllDocuments(text);
	} catch {
		documents = [];
	}
	const malformed =
		documents.length === 0 ||
		documents.some((document) => document.errors.length > 0);
	const value = malformed ? null : documents.at(-1).toJS();
	if (malformed) {
		throw new Error(
			"unparseable pnpm-workspace.yaml — missing consumer enforcement evidence",
		);
	}
	if (value === null) return {};
	if (!value || typeof value !== "object" || Array.isArray(value)) {
		throw new Error(
			"unparseable pnpm-workspace.yaml — missing consumer enforcement evidence",
		);
	}
	return value;
}

export function assertConsumerEnforcementNotWeakened({
	npmrcText = "",
	pnpmWorkspaceText = "",
}) {
	const npmrcSettings = parseNpmrcSettings(npmrcText);
	for (const [name, prohibitedValue] of PROHIBITED_NPMRC_SETTINGS) {
		if (npmrcSettings.get(name) === prohibitedValue) {
			throw new Error(
				`weakened peer enforcement in consumer .npmrc: ${name}=${prohibitedValue}`,
			);
		}
	}
	const workspace = parsePnpmWorkspace(pnpmWorkspaceText);
	if (Object.hasOwn(workspace, "peerDependencyRules")) {
		throw new Error(
			"weakened peer enforcement in consumer pnpm-workspace.yaml: peerDependencyRules",
		);
	}
	const overrides = workspace.overrides;
	if (overrides && typeof overrides === "object" && !Array.isArray(overrides)) {
		for (const selector of Object.keys(overrides)) {
			if (PARTICIPATING_OVERRIDE_PACKAGES.has(overridePackageName(selector))) {
				throw new Error(
					`weakened peer enforcement in consumer pnpm-workspace.yaml: override participates in astro/mdx/satteri resolution: ${selector}`,
				);
			}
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
		const resolvedMdx = resolved["@astrojs/mdx"];
		if (!resolvedMdx) {
			throw new Error("missing resolved @astrojs/mdx — compatibility evidence");
		}
		const failures = evaluateMdxPeerSet(resolvedMdx, resolved);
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
	assertAdmittedRangePeerClean(manifest, lockResolved);
	assertFamilyAManifestPins(manifest);
}

export function auditRepositoryDependencyCompatibility(repoRoot) {
	const manifest = readPackageManifest(repoRoot);
	assertConsumerEnforcementNotWeakened({
		npmrcText: readOptionalRepoFile(repoRoot, ".npmrc"),
		pnpmWorkspaceText: readOptionalRepoFile(repoRoot, "pnpm-workspace.yaml"),
	});
	const lockResolved = readImporterResolvedVersions(repoRoot);
	assertRelevantImporterVersions(manifest, lockResolved);
	auditPackedManifestCompatibility(manifest, lockResolved);
	assertLockfileOverridesPeerSafe(repoRoot);
	return manifest;
}
