// Multilingual/CJK Pagefind index hook for the suntory-theme candidate (W1).
//
// Scope: this module only builds the search index after `astro build`. It does
// not change routes, page markup or any other surface contract. Publication
// eligibility is expressed by the `data-pagefind-ignore` attribute that the
// theme puts on private/draft/noindex/unlisted pages; Pagefind excludes those
// elements from the generated index.
//
// Dependency boundary: Pagefind is resolved from the *consumer project root*
// (the Astro project that installs this theme), never from this module's own
// location. A consumer that has not declared Pagefind therefore fails closed
// instead of silently resolving an unrelated copy higher up the tree.
//
// W1 verifies the hook against synthetic static output. Declaring Pagefind in
// the theme package and wiring the hook into `index.js` belongs to W2.

import { existsSync } from "node:fs";
import { readFile, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const DEFAULT_OUTPUT_SUBDIR = "_pagefind";
export const DEFAULT_EXCLUDE_SELECTORS = ["[data-pagefind-ignore]"];
export const DEFAULT_PAGEFIND_PACKAGE = "pagefind";

const KNOWN_OPTIONS = new Set([
	"dir",
	"root",
	"outputDir",
	"outputSubdir",
	"excludeSelectors",
	"rootSelector",
	"forceLanguage",
	"allowEmpty",
	"logger",
	"packageName",
]);

export class PagefindHookError extends Error {
	constructor(code, message, { cause, details } = {}) {
		super(message, cause === undefined ? undefined : { cause });
		this.name = "PagefindHookError";
		this.code = code;
		this.details = details ?? {};
	}
}

function toFilesystemPath(value, label) {
	if (value instanceof URL) return fileURLToPath(value);
	if (typeof value === "string" && value.length > 0) {
		return value.startsWith("file:") ? fileURLToPath(value) : path.resolve(value);
	}
	throw new PagefindHookError("PAGEFIND_OPTIONS", `${label} must be a non-empty path or file URL`);
}

function normalizeOptions(rawOptions) {
	if (rawOptions === null || typeof rawOptions !== "object" || Array.isArray(rawOptions)) {
		throw new PagefindHookError("PAGEFIND_OPTIONS", "options must be an object");
	}
	for (const key of Object.keys(rawOptions)) {
		if (!KNOWN_OPTIONS.has(key)) {
			throw new PagefindHookError("PAGEFIND_OPTIONS", `unknown option: ${key}`);
		}
	}

	const outputSubdir = rawOptions.outputSubdir ?? DEFAULT_OUTPUT_SUBDIR;
	if (typeof outputSubdir !== "string" || outputSubdir.length === 0 || path.isAbsolute(outputSubdir)) {
		throw new PagefindHookError("PAGEFIND_OPTIONS", "outputSubdir must be a non-empty relative path");
	}
	if (outputSubdir.split(/[\\/]/).includes("..")) {
		throw new PagefindHookError("PAGEFIND_OPTIONS", "outputSubdir must not escape the build directory");
	}

	const excludeSelectors = rawOptions.excludeSelectors ?? DEFAULT_EXCLUDE_SELECTORS;
	if (!Array.isArray(excludeSelectors) || !excludeSelectors.every((item) => typeof item === "string" && item.length > 0)) {
		throw new PagefindHookError("PAGEFIND_OPTIONS", "excludeSelectors must be an array of non-empty strings");
	}

	const packageName = rawOptions.packageName ?? DEFAULT_PAGEFIND_PACKAGE;
	if (typeof packageName !== "string" || packageName.length === 0) {
		throw new PagefindHookError("PAGEFIND_OPTIONS", "packageName must be a non-empty string");
	}

	return {
		dir: rawOptions.dir,
		root: rawOptions.root ?? process.cwd(),
		outputDir: rawOptions.outputDir,
		outputSubdir,
		excludeSelectors: [...excludeSelectors],
		rootSelector: rawOptions.rootSelector,
		forceLanguage: rawOptions.forceLanguage,
		allowEmpty: rawOptions.allowEmpty === true,
		logger: rawOptions.logger,
		packageName,
	};
}

function findPackageDirectory(root, packageName) {
	let current = path.resolve(root);
	for (;;) {
		const candidate = path.join(current, "node_modules", packageName);
		if (existsSync(path.join(candidate, "package.json"))) return candidate;
		const parent = path.dirname(current);
		if (parent === current) return null;
		current = parent;
	}
}

function selectEntrypoint(manifest) {
	const exported = manifest.exports?.["."];
	if (typeof exported === "string") return exported;
	if (exported && typeof exported === "object") {
		for (const condition of ["import", "module", "default"]) {
			if (typeof exported[condition] === "string") return exported[condition];
		}
	}
	if (typeof manifest.module === "string") return manifest.module;
	if (typeof manifest.main === "string") return manifest.main;
	return "index.js";
}

async function resolvePagefindEntry(root, packageName) {
	const packageDir = findPackageDirectory(root, packageName);
	if (!packageDir) {
		throw new PagefindHookError(
			"PAGEFIND_MISSING",
			`Pagefind is not installed for the consumer project at ${root}; declare "${packageName}" in that project's dependencies`,
		);
	}
	const manifest = JSON.parse(await readFile(path.join(packageDir, "package.json"), "utf8"));
	const entrypoint = path.resolve(packageDir, selectEntrypoint(manifest));
	if (!existsSync(entrypoint)) {
		throw new PagefindHookError("PAGEFIND_MISSING", `Pagefind entrypoint is missing: ${entrypoint}`);
	}
	return pathToFileURL(entrypoint).href;
}

/**
 * Build a Pagefind index for a static build directory.
 *
 * @param {object} rawOptions
 * @param {string|URL} rawOptions.dir static build output directory
 * @param {string|URL} [rawOptions.root] consumer project root used to resolve Pagefind
 * @param {string|URL} [rawOptions.outputDir] explicit bundle directory
 * @param {string} [rawOptions.outputSubdir="_pagefind"] bundle directory relative to `dir`
 * @param {string[]} [rawOptions.excludeSelectors] selectors Pagefind must ignore
 * @param {boolean} [rawOptions.allowEmpty=false] permit a zero-page index
 * @returns {Promise<{outputDir: string, pageCount: number}>}
 */
export async function runPagefind(rawOptions = {}) {
	const options = normalizeOptions(rawOptions);
	const siteDir = toFilesystemPath(options.dir, "dir");
	const root = toFilesystemPath(options.root, "root");
	const outputDir = options.outputDir
		? toFilesystemPath(options.outputDir, "outputDir")
		: path.join(siteDir, options.outputSubdir);
	const entryUrl = await resolvePagefindEntry(root, options.packageName);

	let pagefind;
	try {
		pagefind = await import(entryUrl);
	} catch (cause) {
		throw new PagefindHookError("PAGEFIND_UNAVAILABLE", `Pagefind could not be loaded: ${cause?.message ?? cause}`, { cause });
	}

	try {
		const created = await pagefind.createIndex({
			excludeSelectors: options.excludeSelectors,
			...(options.rootSelector ? { rootSelector: options.rootSelector } : {}),
			...(options.forceLanguage ? { forceLanguage: options.forceLanguage } : {}),
		});
		if (created?.errors?.length) {
			throw new PagefindHookError("PAGEFIND_INDEX_FAILED", `Pagefind could not create an index: ${created.errors.join("; ")}`);
		}
		const index = created?.index;
		if (!index) throw new PagefindHookError("PAGEFIND_INDEX_FAILED", "Pagefind returned no index");

		const indexed = await index.addDirectory({ path: siteDir });
		if (indexed?.errors?.length) {
			throw new PagefindHookError("PAGEFIND_INDEX_FAILED", `Pagefind could not index ${siteDir}: ${indexed.errors.join("; ")}`);
		}
		const pageCount = Number(indexed?.page_count) || 0;
		if (pageCount === 0 && !options.allowEmpty) {
			throw new PagefindHookError("PAGEFIND_EMPTY", `Pagefind found no HTML pages under ${siteDir}; refusing to write an empty search index`);
		}

		await rm(outputDir, { recursive: true, force: true });
		const written = await index.writeFiles({ outputPath: outputDir });
		if (written?.errors?.length) {
			throw new PagefindHookError("PAGEFIND_INDEX_FAILED", `Pagefind could not write ${outputDir}: ${written.errors.join("; ")}`);
		}

		const entryFile = path.join(outputDir, "pagefind-entry.json");
		if (!existsSync(entryFile)) {
			throw new PagefindHookError("PAGEFIND_OUTPUT_MISSING", `Pagefind did not write ${entryFile}`);
		}

		options.logger?.info?.(`Pagefind: indexed ${pageCount} pages into ${path.relative(siteDir, outputDir) || "."}`);
		return { outputDir, pageCount, entryFile };
	} catch (error) {
		if (error instanceof PagefindHookError) throw error;
		throw new PagefindHookError("PAGEFIND_INDEX_FAILED", `Pagefind indexing failed: ${error?.message ?? error}`, { cause: error });
	} finally {
		try {
			await pagefind.close();
		} catch {
			// Closing the shared Pagefind service is best effort; a failure here
			// must not mask the indexing result.
		}
	}
}

/**
 * Astro integration that builds the Pagefind index after the static build.
 * W2 wires this into the theme integration; it is standalone so the hook can be
 * exercised directly by the W1 self-test.
 */
export default function suntoryPagefind(rawOptions = {}) {
	if (rawOptions === null || typeof rawOptions !== "object" || Array.isArray(rawOptions)) {
		throw new PagefindHookError("PAGEFIND_OPTIONS", "options must be an object");
	}
	let projectRoot = rawOptions.root;
	return {
		name: "suntory-theme:pagefind",
		hooks: {
			"astro:config:done": ({ config }) => {
				if (projectRoot === undefined) projectRoot = toFilesystemPath(config.root, "config.root");
			},
			"astro:build:done": async ({ dir, logger }) => {
				await runPagefind({
					...rawOptions,
					dir,
					root: projectRoot ?? rawOptions.root,
					logger: rawOptions.logger ?? logger,
				});
			},
		},
	};
}
