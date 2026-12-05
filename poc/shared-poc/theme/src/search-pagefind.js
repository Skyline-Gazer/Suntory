// Multilingual/CJK Pagefind index hook for the suntory-theme candidate (W1).
//
// Scope: this module only builds the search index after `astro build`. It does
// not change routes, page markup or any other surface contract. Publication
// eligibility is expressed by the `data-pagefind-ignore` attribute that the
// theme puts on private/draft/noindex/unlisted pages; Pagefind excludes those
// elements from the generated index. The marker is always kept in the selector
// list, even when a caller supplies additional `excludeSelectors`.
//
// Dependency boundary: Pagefind is resolved only when the consumer project (or
// this theme package) actually declares it. The resolution then follows normal
// Node/workspace lookup from that declaring root, so a declared pnpm symlink or
// workspace install keeps working, while an unrelated ancestor copy is never
// imported on behalf of a project that did not ask for it.
//
// Output boundary: the bundle must be a strict descendant of the build
// directory. The build directory itself, its ancestors, traversal/absolute
// paths, symlink aliases and directories holding unrelated content are rejected
// before any write. Publication is staged and validated first; only a complete,
// non-empty bundle replaces the previous one, and a failed build leaves the
// previous bundle untouched. Concurrent publishers are rejected through an
// exclusive lock file. This is directory-entry replacement via `rename` on one
// filesystem, not a transactional multi-file guarantee.
//
// W1 verifies the hook against synthetic static output. Declaring Pagefind in
// the theme package and wiring the hook into `index.js` belongs to W2.

import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { lstat, mkdir, open, readFile, readdir, realpath, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const DEFAULT_OUTPUT_SUBDIR = "_pagefind";
export const DEFAULT_EXCLUDE_SELECTORS = ["[data-pagefind-ignore]"];
export const DEFAULT_PAGEFIND_PACKAGE = "pagefind";

const LOCK_FILENAME = ".pagefind-hook.lock";
const STAGE_PREFIX = ".pagefind-stage-";
const PREVIOUS_PREFIX = ".pagefind-old-";
const PUBLISHED_MANIFEST_FILENAME = ".pagefind-published-manifest.json";
const DECLARATION_FIELDS = ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"];
const PAGEFIND_SERVICE_TIMEOUT_MS = Number(process.env.SUNTORY_PAGEFIND_SERVICE_TIMEOUT_MS) || 120_000;

function selftestAbortWriteEnabled() {
	return process.env.SUNTORY_PAGEFIND_W1_TEST_ABORT_WRITE === "1";
}

function selftestStageIoErrorEnabled() {
	return process.env.SUNTORY_PAGEFIND_W1_TEST_STAGE_IO_ERROR === "1";
}

function selftestManifestPrepFailEnabled() {
	return process.env.SUNTORY_PAGEFIND_W1_TEST_MANIFEST_PREP_FAIL === "1";
}

const MODULE_PACKAGE_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const KNOWN_OPTIONS = new Set([
	"dir",
	"root",
	"outputDir",
	"outputSubdir",
	"excludeSelectors",
	"rootSelector",
	"forceLanguage",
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

	const requestedSelectors = rawOptions.excludeSelectors ?? [];
	if (!Array.isArray(requestedSelectors) || !requestedSelectors.every((item) => typeof item === "string" && item.length > 0)) {
		throw new PagefindHookError("PAGEFIND_OPTIONS", "excludeSelectors must be an array of non-empty strings");
	}
	// The privacy marker is mandatory; callers may only add selectors.
	const excludeSelectors = [...new Set([...DEFAULT_EXCLUDE_SELECTORS, ...requestedSelectors])];

	const packageName = rawOptions.packageName ?? DEFAULT_PAGEFIND_PACKAGE;
	if (typeof packageName !== "string" || packageName.length === 0) {
		throw new PagefindHookError("PAGEFIND_OPTIONS", "packageName must be a non-empty string");
	}

	return {
		dir: rawOptions.dir,
		root: rawOptions.root ?? process.cwd(),
		outputDir: rawOptions.outputDir,
		outputSubdir,
		excludeSelectors,
		rootSelector: rawOptions.rootSelector,
		forceLanguage: rawOptions.forceLanguage,
		logger: rawOptions.logger,
		packageName,
	};
}

// --- dependency ownership ---------------------------------------------------

async function readManifest(directory) {
	try {
		return JSON.parse(await readFile(path.join(directory, "package.json"), "utf8"));
	} catch {
		return null;
	}
}

function declaresDependency(manifest, packageName) {
	if (!manifest || typeof manifest !== "object") return false;
	return DECLARATION_FIELDS.some(
		(field) =>
			manifest[field] !== null &&
			typeof manifest[field] === "object" &&
			Object.prototype.hasOwnProperty.call(manifest[field], packageName),
	);
}

function directPackageDirectory(ownerRoot, packageName) {
	const candidate = path.join(path.resolve(ownerRoot), "node_modules", packageName);
	return existsSync(path.join(candidate, "package.json")) ? candidate : null;
}

function workspacePackagePatterns(manifest) {
	const workspaces = manifest?.workspaces;
	if (Array.isArray(workspaces)) return workspaces;
	if (workspaces && typeof workspaces === "object" && Array.isArray(workspaces.packages)) {
		return workspaces.packages;
	}
	return [];
}

function expandNpmWorkspacePattern(pattern) {
	const brace = pattern.match(/^\{([^}]+)\}(.+)$/);
	if (!brace) return [pattern];
	return brace[1].split(",").map((part) => `${part.trim()}${brace[2]}`);
}

function expandWorkspacePatterns(patterns) {
	return patterns.flatMap((pattern) => expandNpmWorkspacePattern(pattern));
}

async function readPnpmWorkspacePatterns(workspaceRoot) {
	const file = path.join(workspaceRoot, "pnpm-workspace.yaml");
	if (!existsSync(file)) return null;
	const text = await readFile(file, "utf8");
	const patterns = [];
	const inline = text.match(/^\s*packages:\s*\[([^\]]+)\]/m);
	if (inline) {
		for (const match of inline[1].matchAll(/['"]([^'"]+)['"]/g)) patterns.push(match[1]);
	}
	for (const line of text.split("\n")) {
		const match = line.match(/^\s*-\s*(?:['"]([^'"]+)['"]|(\S+))\s*$/);
		if (match) patterns.push(match[1] ?? match[2]);
	}
	return patterns.length > 0 ? [...new Set(patterns)] : null;
}

function matchesWorkspacePattern(relativePosix, pattern) {
	const regex = new RegExp(
		`^${pattern
			.split("/")
			.map((segment) => {
				if (segment === "**") return ".*";
				if (segment.includes("*")) return segment.replace(/\*/g, "[^/]+");
				return segment.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
			})
			.join("\\/")}$`,
	);
	return regex.test(relativePosix);
}

function isWorkspacePackage(packageDir, workspaceRoot, patterns) {
	const relative = path.relative(workspaceRoot, packageDir);
	if (relative.startsWith("..") || path.isAbsolute(relative)) return false;
	const posix = relative.split(path.sep).join("/");
	return expandWorkspacePatterns(patterns).some(
		(pattern) => matchesWorkspacePattern(posix, pattern) || posix === pattern.replace(/\/$/, ""),
	);
}

async function findWorkspaceHoistedPackage(ownerRoot, packageName) {
	const owner = path.resolve(ownerRoot);
	const direct = directPackageDirectory(owner, packageName);
	if (direct) return direct;

	let current = owner;
	for (;;) {
		const pnpmPatterns = await readPnpmWorkspacePatterns(current);
		if (pnpmPatterns && isWorkspacePackage(owner, current, pnpmPatterns)) {
			const hoisted = directPackageDirectory(current, packageName);
			if (hoisted) return hoisted;
		}

		const manifest = await readManifest(current);
		const npmPatterns = workspacePackagePatterns(manifest);
		if (npmPatterns.length > 0 && (current === owner || isWorkspacePackage(owner, current, npmPatterns))) {
			const hoisted = directPackageDirectory(current, packageName);
			if (hoisted) return hoisted;
		}

		const parent = path.dirname(current);
		if (parent === current) break;
		current = parent;
	}

	return null;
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
	const owners = [path.resolve(root)];
	if (MODULE_PACKAGE_ROOT !== owners[0]) owners.push(MODULE_PACKAGE_ROOT);

	for (const owner of owners) {
		const ownerManifest = await readManifest(owner);
		if (!declaresDependency(ownerManifest, packageName)) continue;

		const packageDir = await findWorkspaceHoistedPackage(owner, packageName);
		if (!packageDir) {
			throw new PagefindHookError(
				"PAGEFIND_MISSING",
				`"${packageName}" is declared by ${path.join(owner, "package.json")} but is not installed; run that project's install command`,
			);
		}
		const manifest = await readManifest(packageDir);
		if (!manifest || manifest.name !== packageName) {
			throw new PagefindHookError(
				"PAGEFIND_MISSING",
				`resolved ${packageDir} is not the declared "${packageName}" package`,
			);
		}
		const entrypoint = path.resolve(packageDir, selectEntrypoint(manifest));
		if (!existsSync(entrypoint)) {
			throw new PagefindHookError("PAGEFIND_MISSING", `Pagefind entrypoint is missing: ${entrypoint}`);
		}
		return pathToFileURL(entrypoint).href;
	}

	throw new PagefindHookError(
		"PAGEFIND_MISSING",
		`"${packageName}" is not declared by the consumer project at ${root} or by the theme package at ${MODULE_PACKAGE_ROOT}; add it to the consumer's dependencies instead of relying on an unrelated ancestor copy`,
	);
}

// --- output containment -----------------------------------------------------

function rejectUnsafe(message) {
	throw new PagefindHookError("PAGEFIND_OUTPUT_UNSAFE", message);
}

async function assertNoSymlinkComponents(siteReal, relative) {
	let current = siteReal;
	for (const part of relative.split(path.sep).filter(Boolean)) {
		current = path.join(current, part);
		try {
			const stats = await lstat(current);
			if (stats.isSymbolicLink()) {
				rejectUnsafe(`output destination ${current} is a symbolic link; refusing to follow it`);
			}
		} catch (error) {
			if (error?.code === "ENOENT") return; // the rest does not exist yet
			throw error;
		}
	}
}

async function realpathOrNearest(target) {
	let current = path.resolve(target);
	const tail = [];
	while (!existsSync(current)) {
		const parent = path.dirname(current);
		if (parent === current) break;
		tail.unshift(path.basename(current));
		current = parent;
	}
	const real = await realpath(current);
	return tail.length > 0 ? path.join(real, ...tail) : real;
}

async function resolveOutputLocation(siteDir, options) {
	let siteReal;
	try {
		siteReal = await realpath(siteDir);
	} catch (cause) {
		throw new PagefindHookError("PAGEFIND_OUTPUT_UNSAFE", `build directory ${siteDir} does not exist`, { cause });
	}

	const requested =
		options.outputDir !== undefined
			? toFilesystemPath(options.outputDir, "outputDir")
			: path.join(siteDir, options.outputSubdir);
	const relative = path.relative(siteDir, requested);
	if (relative === "" || relative.startsWith("..") || path.isAbsolute(relative)) {
		rejectUnsafe(`output destination ${requested} must be a strict descendant of the build directory ${siteDir}`);
	}

	await assertNoSymlinkComponents(siteReal, relative);
	const expectedReal = path.join(siteReal, relative);
	const outputReal = await realpathOrNearest(requested);
	if (outputReal !== expectedReal) {
		rejectUnsafe(`output destination ${requested} resolves through an alias to ${outputReal}; refusing to publish outside ${siteReal}`);
	}

	if (existsSync(outputReal)) {
		const stats = await lstat(outputReal);
		if (!stats.isDirectory()) {
			rejectUnsafe(`output destination ${outputReal} exists and is not a directory`);
		}
		const entries = await readdir(outputReal);
		if (entries.length > 0 && !existsSync(path.join(outputReal, "pagefind-entry.json"))) {
			rejectUnsafe(`output destination ${outputReal} contains unrelated content; refusing to replace it`);
		}
	}

	return { siteReal, outputReal };
}

// --- publication ------------------------------------------------------------

async function acquireLock(siteReal) {
	const lockPath = path.join(siteReal, LOCK_FILENAME);
	let handle;
	try {
		handle = await open(lockPath, "wx");
	} catch (error) {
		if (error?.code === "EEXIST") {
			throw new PagefindHookError(
				"PAGEFIND_CONCURRENT",
				`another Pagefind build is publishing into ${siteReal}; refusing to race on the same output`,
			);
		}
		throw new PagefindHookError("PAGEFIND_PUBLISH_FAILED", `could not create ${lockPath}: ${error?.message ?? error}`, {
			cause: error,
		});
	}
	try {
		await handle.writeFile(`${process.pid}\n`, "utf8");
		await handle.close();
		return lockPath;
	} catch (error) {
		try {
			await handle.close();
		} catch {
			// already closed
		}
		try {
			await rm(lockPath, { force: true });
		} catch {
			// best effort
		}
		throw new PagefindHookError("PAGEFIND_PUBLISH_FAILED", `could not initialise ${lockPath}: ${error?.message ?? error}`, {
			cause: error,
		});
	}
}

async function countIndexedPages(entryFile) {
	const entry = JSON.parse(await readFile(entryFile, "utf8"));
	let total = 0;
	for (const language of Object.values(entry?.languages ?? {})) {
		const count = Number(language?.page_count);
		if (Number.isFinite(count)) total += count;
	}
	return total;
}

async function walkRelativeFiles(dir, base = dir, acc = []) {
	for (const entry of await readdir(dir, { withFileTypes: true })) {
		const absolute = path.join(dir, entry.name);
		if (entry.isDirectory()) await walkRelativeFiles(absolute, base, acc);
		else acc.push(path.relative(base, absolute).split(path.sep).join("/"));
	}
	return acc.sort();
}

async function loadPublishedManifestPaths(outputReal) {
	const manifestPath = path.join(outputReal, PUBLISHED_MANIFEST_FILENAME);
	if (!existsSync(manifestPath)) return null;
	try {
		const parsed = JSON.parse(await readFile(manifestPath, "utf8"));
		if (parsed?.version !== 1 || !Array.isArray(parsed.paths)) return undefined;
		return new Set(parsed.paths.map(String));
	} catch {
		return undefined;
	}
}

async function assertSafeToReplaceOutput(outputReal) {
	if (!existsSync(outputReal)) return;
	const existing = await walkRelativeFiles(outputReal);
	if (existing.length === 0) return;

	const manifestPaths = await loadPublishedManifestPaths(outputReal);
	if (manifestPaths === undefined) {
		rejectUnsafe(
			`output directory ${outputReal} has an invalid ${PUBLISHED_MANIFEST_FILENAME}; refusing to replace unverified content`,
		);
	}
	if (manifestPaths === null) {
		rejectUnsafe(
			`output directory ${outputReal} has no verified ${PUBLISHED_MANIFEST_FILENAME} from a prior hook publication; refusing to replace unverified content`,
		);
	}

	for (const relative of existing) {
		if (relative === PUBLISHED_MANIFEST_FILENAME) continue;
		if (!manifestPaths.has(relative)) {
			rejectUnsafe(
				`output directory ${outputReal} contains ${relative} outside the verified published bundle manifest; refusing to replace unrelated content`,
			);
		}
	}
}

async function recordPublishedManifest(outputReal) {
	if (selftestManifestPrepFailEnabled()) {
		throw new PagefindHookError("PAGEFIND_INDEX_FAILED", "injected ownership manifest preparation failure (W1 self-test)");
	}
	const paths = (await walkRelativeFiles(outputReal)).filter((relative) => relative !== PUBLISHED_MANIFEST_FILENAME);
	await writeFile(
		path.join(outputReal, PUBLISHED_MANIFEST_FILENAME),
		`${JSON.stringify({ version: 1, paths }, null, 2)}\n`,
		"utf8",
	);
}

function withPagefindTimeout(promise, label, timeoutMs = PAGEFIND_SERVICE_TIMEOUT_MS) {
	return new Promise((resolve, reject) => {
		const timer = setTimeout(() => {
			reject(new PagefindHookError("PAGEFIND_INDEX_FAILED", `${label} timed out after ${timeoutMs}ms`));
		}, timeoutMs);
		promise.then(
			(value) => {
				clearTimeout(timer);
				resolve(value);
			},
			(error) => {
				clearTimeout(timer);
				reject(error);
			},
		);
	});
}

async function writeStagedBundleFromIndex(index, stageDir, pagefindService) {
	const abortWrite = selftestAbortWriteEnabled();
	if (abortWrite && pagefindService) {
		await pagefindService.close();
	}
	const filesResult = await withPagefindTimeout(
		index.getFiles(),
		"Pagefind getFiles",
		abortWrite ? 5_000 : PAGEFIND_SERVICE_TIMEOUT_MS,
	);
	if (filesResult?.errors?.length) {
		throw new PagefindHookError("PAGEFIND_INDEX_FAILED", `Pagefind could not read staged files: ${filesResult.errors.join("; ")}`);
	}
	const files = filesResult?.files;
	if (!Array.isArray(files) || files.length === 0) {
		throw new PagefindHookError("PAGEFIND_INDEX_FAILED", "Pagefind returned no staged files");
	}

	for (const file of files) {
		if (typeof file?.path !== "string" || file.path.length === 0) {
			throw new PagefindHookError("PAGEFIND_INDEX_FAILED", "Pagefind returned a staged file without a path");
		}
		if (selftestStageIoErrorEnabled()) {
			throw new PagefindHookError("PAGEFIND_INDEX_FAILED", "injected stage write failure (W1 self-test)");
		}
		const target = path.join(stageDir, ...file.path.split("/"));
		await mkdir(path.dirname(target), { recursive: true });
		await writeFile(target, file.content);
	}

	return await walkRelativeFiles(stageDir);
}

async function publishBundle(stageDir, outputReal, siteReal, logger) {
	try {
		await mkdir(path.dirname(outputReal), { recursive: true });
	} catch (cause) {
		throw new PagefindHookError("PAGEFIND_PUBLISH_FAILED", `could not create the output parent for ${outputReal}`, { cause });
	}

	const previous = existsSync(outputReal) ? path.join(siteReal, `${PREVIOUS_PREFIX}${randomUUID()}`) : null;
	if (previous) await rename(outputReal, previous);
	try {
		await rename(stageDir, outputReal);
	} catch (cause) {
		if (previous) {
			try {
				await rename(previous, outputReal);
			} catch (restoreError) {
				throw new PagefindHookError(
					"PAGEFIND_PUBLISH_FAILED",
					`could not publish ${outputReal}; the previous bundle is retained at ${previous} (restore failed: ${restoreError?.message ?? restoreError})`,
					{ cause },
				);
			}
		}
		throw new PagefindHookError("PAGEFIND_PUBLISH_FAILED", `could not publish ${outputReal}; the previous bundle was restored`, {
			cause,
		});
	}

	if (previous) {
		try {
			await rm(previous, { recursive: true, force: true });
		} catch (error) {
			logger?.warn?.(`Pagefind: published a new index but could not remove the previous bundle ${previous}: ${error?.message ?? error}`);
		}
	}
}

/**
 * Build a Pagefind index for a static build directory.
 *
 * @param {object} rawOptions
 * @param {string|URL} rawOptions.dir static build output directory
 * @param {string|URL} [rawOptions.root] consumer project root used to resolve Pagefind
 * @param {string|URL} [rawOptions.outputDir] explicit bundle directory (must stay inside `dir`)
 * @param {string} [rawOptions.outputSubdir="_pagefind"] bundle directory relative to `dir`
 * @param {string[]} [rawOptions.excludeSelectors] extra selectors Pagefind must ignore
 * @returns {Promise<{outputDir: string, pageCount: number, entryFile: string}>}
 */
export async function runPagefind(rawOptions = {}) {
	const options = normalizeOptions(rawOptions);
	const siteDir = toFilesystemPath(options.dir, "dir");
	const root = toFilesystemPath(options.root, "root");
	const { siteReal, outputReal } = await resolveOutputLocation(siteDir, options);
	const lockPath = await acquireLock(siteReal);

	let stageDir = null;
	let pagefind = null;
	try {
		const entryUrl = await resolvePagefindEntry(root, options.packageName);
		try {
			pagefind = await import(entryUrl);
		} catch (cause) {
			throw new PagefindHookError("PAGEFIND_UNAVAILABLE", `Pagefind could not be loaded: ${cause?.message ?? cause}`, {
				cause,
			});
		}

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

		// Stage inside the build directory so publication can use one atomic
		// directory-entry rename on the same filesystem.
		stageDir = path.join(siteReal, `${STAGE_PREFIX}${randomUUID()}`);
		await mkdir(stageDir, { recursive: true });
		const stagedRelativePaths = await writeStagedBundleFromIndex(index, stageDir, pagefind);

		const stagedEntry = path.join(stageDir, "pagefind-entry.json");
		if (!existsSync(stagedEntry)) {
			throw new PagefindHookError("PAGEFIND_OUTPUT_MISSING", `Pagefind did not write ${stagedEntry}`);
		}
		const pageCount = await countIndexedPages(stagedEntry);
		if (pageCount === 0) {
			throw new PagefindHookError(
				"PAGEFIND_EMPTY",
				`Pagefind indexed no eligible pages under ${siteDir} (${Number(indexed?.page_count) || 0} HTML files scanned); refusing to publish an empty search index`,
			);
		}

		await assertSafeToReplaceOutput(outputReal);
		await publishBundle(stageDir, outputReal, siteReal, options.logger);
		stageDir = null; // the staged tree is now the published bundle
		await recordPublishedManifest(outputReal);

		const entryFile = path.join(outputReal, "pagefind-entry.json");
		options.logger?.info?.(
			`Pagefind: indexed ${pageCount} eligible pages into ${path.relative(siteReal, outputReal) || "."}`,
		);
		return { outputDir: outputReal, pageCount, entryFile };
	} catch (error) {
		if (error instanceof PagefindHookError) throw error;
		throw new PagefindHookError("PAGEFIND_INDEX_FAILED", `Pagefind indexing failed: ${error?.message ?? error}`, { cause: error });
	} finally {
		if (stageDir) {
			try {
				await rm(stageDir, { recursive: true, force: true });
			} catch {
				// only our own staging directory
			}
		}
		if (pagefind) {
			try {
				await pagefind.close();
			} catch {
				// Closing the shared Pagefind service is best effort; a failure here
				// must not mask the indexing result.
			}
		}
		try {
			await rm(lockPath, { force: true });
		} catch {
			// only the lock this call created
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
				return await runPagefind({
					...rawOptions,
					dir,
					root: projectRoot ?? rawOptions.root,
					logger: rawOptions.logger ?? logger,
				});
			},
		},
	};
}
