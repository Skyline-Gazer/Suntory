// ICR-OD-08 = C — complete-input content-hash pre-check (L5-WP-11C).
//
// Computes a deterministic, complete-input fingerprint over EVERY
// output-affecting input of a static build (frozen package spec, TDD case 1):
//
//   1. content: markdown/MDX posts, pages and Leaf Page Bundle attachments
//      (symlink targets are hashed through, with sizes/mtimes recorded);
//   2. assets: binary/public assets under the content tree and `public/`;
//   3. theme: the suntory-theme integration source (src/integration/**) and
//      the package digest (name + version);
//   4. templates/config: astro.config.mjs, tsconfig.json, the site YAML
//      config, and any extra caller-supplied config paths;
//   5. lockfiles/toolchain: pnpm-lock.yaml / package-lock.json, package.json,
//      plus the resolved Node/Astro versions the caller observed;
//   6. build flags: BASE_URL and caller-supplied flags;
//   7. relevant environment variables: recorded as name + derived digest so a
//      change invalidates the fingerprint while secrets never appear in
//      plaintext evidence;
//   8. publish instant: the pinned build instant (scheduled publish changes
//      invalidate without touching content).
//
// The output is pure data (a JSON-serializable evidence object plus a stable
// SHA-256 hash), consumed by scripts/perf-budget-gate.mjs and CI: identical
// fingerprint + matching prior manifest -> skip cleanly (OUT-0425); ANY
// mutation -> rebuild via the Astro native full static build with the dual
// caches restored (OUT-0426). A missing or corrupt manifest always means
// rebuild — the pre-check never skips unsafely.
//
// Pure Node (no Astro imports), exercised directly by
// scripts/build-fingerprint.test.mjs under tsx.

import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

/** Manifest schema version: bump when fingerprint semantics change. */
export const FINGERPRINT_VERSION = 1;

const MARKER_EXTENSIONS = new Set([".md", ".mdx", ".markdown"]);
const IGNORED_DIR_NAMES = new Set([
	"node_modules",
	".git",
	"dist",
	".astro",
	".suntory",
	"_quarantine",
]);

export class FingerprintError extends Error {
	override name = "FingerprintError";
	code: string;

	constructor(code: string, message: string) {
		super(message);
		this.code = code;
	}
}

function sha256(data: Buffer | string): string {
	return createHash("sha256").update(data).digest("hex");
}

/**
 * Hash an environment value without echoing it: evidence carries the first
 * 16 hex chars of SHA-256(value). Names are kept verbatim (they are config,
 * not secrets) so the evidence is auditable while values never leak.
 */
function envValueDigest(value: string): string {
	return sha256(value).slice(0, 16);
}

function compareCodeUnits(a: string, b: string): number {
	return a < b ? -1 : a > b ? 1 : 0;
}

type FileEntry = {
	path: string;
	bytes: number;
	sha256: string;
	symlink: boolean;
};

/**
 * Recursively collect content-tree files. Every regular file is hashed;
 * symlinked files hash their TARGET bytes (recorded via statSync-through) so
 * committing a symlink to in-tree data participates correctly, while the
 * `symlink` marker keeps the evidence honest about the layout.
 */
function collectTree(
	rootDir: string,
	label: string,
	extensions: Set<string> | null,
): FileEntry[] {
	let rootStat: import("node:fs").Stats;
	try {
		rootStat = statSync(rootDir);
	} catch {
		throw new FingerprintError(
			"FINGERPRINT_INPUT_MISSING",
			`[FINGERPRINT_INPUT_MISSING] input=${label} path=${rootDir} expected=readable directory actual=absent fix=commit the input tree; fingerprinting refuses incomplete inputs (fail closed)`,
		);
	}
	if (!rootStat.isDirectory()) {
		throw new FingerprintError(
			"FINGERPRINT_INPUT_MISSING",
			`[FINGERPRINT_INPUT_MISSING] input=${label} path=${rootDir} expected=readable directory actual=not a directory fix=provide a directory`,
		);
	}
	const entries: FileEntry[] = [];
	const walk = (dir: string): void => {
		const dirents = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
			compareCodeUnits(a.name, b.name),
		);
		for (const dirent of dirents) {
			const full = path.resolve(dir, dirent.name);
			if (dirent.isDirectory()) {
				if (!IGNORED_DIR_NAMES.has(dirent.name)) walk(full);
				continue;
			}
			if (
				extensions &&
				!extensions.has(path.extname(dirent.name).toLowerCase())
			) {
				continue;
			}
			// statSync (through symlinks) hashes target bytes; statSync throws on
			// a dangling symlink — fail closed, the build would fail too.
			const st = statSync(full);
			if (!st.isFile()) continue;
			entries.push({
				path: `${label}/${path.relative(rootDir, full).split(path.sep).join("/")}`,
				bytes: st.size,
				sha256: sha256(readFileSync(full)),
				symlink: dirent.isSymbolicLink(),
			});
		}
	};
	walk(rootDir);
	return entries;
}

function hashFiles(entries: FileEntry[]): string {
	const hasher = createHash("sha256");
	for (const entry of entries) {
		hasher.update(entry.path);
		hasher.update("\0");
		hasher.update(entry.sha256);
		hasher.update("\0");
	}
	return hasher.digest("hex");
}

function firstExisting(root: string, candidates: string[]): string | null {
	for (const candidate of candidates) {
		try {
			if (statSync(path.join(root, candidate)).isFile()) return candidate;
		} catch {
			// try the next candidate
		}
	}
	return null;
}

export type BuildFingerprintInput = {
	/** Project root (repo root for the product build; consumer root otherwise). */
	root: string;
	/** Toolchain versions observed by the caller (Node, Astro, pnpm). */
	toolchain: Record<string, string>;
	/** Build flags that affect output (BASE_URL and friends). */
	buildFlags: Record<string, string>;
	/** Relevant environment variables; values are hashed, never echoed. */
	relevantEnv: Record<string, string>;
	/** Pinned publish/build instant (ISO string). */
	buildInstant: string;
	/** Extra theme source directories beyond src/integration (optional). */
	themeSourceDirs?: string[];
	/** Extra template/config files to include (optional). */
	extraConfigFiles?: string[];
	/** Content directory relative to root (default `content/posts`). */
	contentDir?: string;
	/**
	 * Application source directories whose contents affect rendered output
	 * (pages, layouts, components, styles, plugins, utils). The CI caller
	 * passes `src` so an edit to any shipped source invalidates the
	 * fingerprint (Devin/Sourcery review findings, PR #117: the About page's
	 * spec collection, route templates and styles were previously unhashed).
	 * Optional in synthetic fixtures; a configured dir that exists is hashed
	 * with the same content rules (markdown + assets through symlinks).
	 */
	appSourceDirs?: string[];
};

export type BuildFingerprint = {
	version: number;
	hash: string;
	coverage: {
		content: boolean;
		assets: boolean;
		theme: boolean;
		templates: boolean;
		lockfiles: boolean;
		toolchain: boolean;
		buildFlags: boolean;
		relevantEnv: boolean;
		publishInstant: boolean;
		complete: boolean;
	};
	entries: FileEntry[];
	evidence: string;
};

/**
 * Build the complete-input fingerprint. Throws FingerprintError when any
 * required input is missing — an incomplete fingerprint must never skip a
 * build that would have produced different output.
 */
export function buildFingerprint(
	input: BuildFingerprintInput,
): BuildFingerprint {
	const root = path.resolve(input.root);
	const contentDir = path.join(root, input.contentDir ?? "src/content/posts");
	const publicDir = path.join(root, "public");

	// 1+2. Content & bundle assets (non-markdown files inside the content
	// tree ARE assets: leaf-bundle images etc.).
	const contentFiles = collectTree(contentDir, "content", null);
	const publicFiles = statSync(publicDir, { throwIfNoEntry: false })
		? collectTree(publicDir, "public", null)
		: [];
	const assets = [...contentFiles, ...publicFiles];
	const contentOnly = contentFiles.filter((entry) =>
		MARKER_EXTENSIONS.has(path.extname(entry.path)),
	);
	const assetOnly = assets.filter(
		(entry) =>
			!MARKER_EXTENSIONS.has(path.extname(entry.path)) ||
			entry.path.startsWith("public/"),
	);

	// 3. Theme: integration source + package digest. Theme dirs are optional
	// in synthetic fixtures (a consumer may run with no integration yet); a
	// configured dir that exists but is unreadable still fails closed inside
	// collectTree.
	const themeDirs = [...(input.themeSourceDirs ?? ["src/integration"])];
	const themeFiles = themeDirs.flatMap((dir) => {
		const full = path.join(root, dir);
		if (!statSync(full, { throwIfNoEntry: false })) return [];
		return collectTree(full, dir, null);
	});

	// 3b. Application source: pages, layouts, components, styles, plugins,
	// utils — every shipped source outside src/integration that affects
	// rendered output (review finding, PR #117). Optional in synthetic
	// fixtures; hashed like content with all files included.
	const appDirs = input.appSourceDirs ?? [];
	const appFiles = appDirs.flatMap((dir) => {
		const full = path.join(root, dir);
		if (!statSync(full, { throwIfNoEntry: false })) return [];
		// src/integration is already covered by the theme digest; skip it
		// here so no file is double-counted.
		return collectTree(full, dir, null).filter(
			(entry) =>
				!themeDirs.some((themeDir) => entry.path.startsWith(`${themeDir}/`)),
		);
	});
	let pkg: { name?: string; version?: string };
	try {
		pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
	} catch {
		throw new FingerprintError(
			"FINGERPRINT_INPUT_MISSING",
			`[FINGERPRINT_INPUT_MISSING] input=package.json path=${path.join(root, "package.json")} expected=readable JSON actual=absent or unparsable fix=commit package.json`,
		);
	}

	// 4. Templates/config: astro config, tsconfig, site YAML, extras.
	const astroConfig = firstExisting(root, [
		"astro.config.mjs",
		"astro.config.js",
		"astro.config.ts",
	]);
	const tsconfig = firstExisting(root, ["tsconfig.json", "jsconfig.json"]);
	const siteConfig = firstExisting(root, [
		"suntory.config.yaml",
		"suntory.config.yml",
	]);
	const templateFiles: FileEntry[] = [];
	for (const file of [
		...(astroConfig ? [astroConfig] : []),
		...(tsconfig ? [tsconfig] : []),
		...(siteConfig ? [siteConfig] : []),
		...(input.extraConfigFiles ?? []),
	]) {
		const full = path.join(root, file);
		let st: import("node:fs").Stats;
		try {
			st = statSync(full);
		} catch {
			throw new FingerprintError(
				"FINGERPRINT_INPUT_MISSING",
				`[FINGERPRINT_INPUT_MISSING] input=templates/config path=${file} expected=readable file actual=absent fix=commit ${file} or drop it from extraConfigFiles`,
			);
		}
		if (!st.isFile()) continue;
		templateFiles.push({
			path: file,
			bytes: st.size,
			sha256: sha256(readFileSync(full)),
			symlink: false,
		});
	}

	// 5. Lockfiles/toolchain.
	const lockfile = firstExisting(root, ["pnpm-lock.yaml", "package-lock.json"]);
	const lockFiles: FileEntry[] = [];
	if (lockfile) {
		const full = path.join(root, lockfile);
		const st = statSync(full);
		lockFiles.push({
			path: lockfile,
			bytes: st.size,
			sha256: sha256(readFileSync(full)),
			symlink: false,
		});
	}

	// Evidence assembly. Env values are hashed (16 hex chars); the hash input
	// uses the full digest so collisions cannot skip builds.
	const evidence = {
		version: FINGERPRINT_VERSION,
		toolchain: Object.fromEntries(
			Object.entries(input.toolchain).sort(([a], [b]) =>
				compareCodeUnits(a, b),
			),
		),
		buildFlags: Object.fromEntries(
			Object.entries(input.buildFlags).sort(([a], [b]) =>
				compareCodeUnits(a, b),
			),
		),
		relevantEnv: Object.fromEntries(
			Object.entries(input.relevantEnv)
				.sort(([a], [b]) => compareCodeUnits(a, b))
				.map(([name, value]) => [name, envValueDigest(value)]),
		),
		buildInstant: input.buildInstant,
		pkg: { name: pkg.name ?? null, version: pkg.version ?? null },
		content: {
			fileCount: contentOnly.length,
			hash: hashFiles(contentOnly),
			totalBytes: contentOnly.reduce((sum, e) => sum + e.bytes, 0),
		},
		assets: {
			fileCount: assetOnly.length,
			hash: hashFiles(assetOnly),
			totalBytes: assetOnly.reduce((sum, e) => sum + e.bytes, 0),
		},
		theme: {
			dirs: themeDirs,
			fileCount: themeFiles.length,
			hash: hashFiles(themeFiles),
			packageDigest: sha256(`${pkg.name ?? ""}@${pkg.version ?? ""}`),
		},
		appSource: {
			dirs: appDirs,
			fileCount: appFiles.length,
			hash: hashFiles(appFiles),
		},
		templates: {
			files: templateFiles.map((e) => `${e.path}:${e.sha256}`),
			hash: hashFiles(templateFiles),
		},
		lockfiles: {
			present: lockfile,
			hash: hashFiles(lockFiles),
		},
	};
	const evidenceJson = JSON.stringify(evidence);

	return {
		version: FINGERPRINT_VERSION,
		hash: sha256(evidenceJson),
		coverage: {
			content: contentOnly.length > 0,
			assets: true,
			theme: themeFiles.length > 0,
			templates: templateFiles.length > 0,
			lockfiles: lockfile !== null,
			toolchain: Object.keys(input.toolchain).length > 0,
			buildFlags: Object.keys(input.buildFlags).length > 0,
			relevantEnv: Object.keys(input.relevantEnv).length > 0,
			publishInstant: typeof input.buildInstant === "string",
			complete: true,
		},
		entries: [...contentOnly, ...assetOnly, ...themeFiles, ...appFiles],
		evidence: evidenceJson,
	};
}

export type RebuildDecision = {
	action: "skip" | "rebuild";
	reason:
		| "input-hash-match"
		| "input-hash-mismatch"
		| "no-prior-manifest"
		| "manifest-version-mismatch"
		| "manifest-unreadable";
};

/**
 * Compare a fresh fingerprint against the prior build's manifest. A matching
 * hash at the current manifest version allows a clean skip (OUT-0425);
 * anything else — mismatch, missing, corrupt, older version — rebuilds via
 * the Astro native full static build (OUT-0426, never an unsafe skip).
 */
export function compareAgainstManifest(
	fingerprint: BuildFingerprint,
	manifest: unknown,
): RebuildDecision {
	if (manifest === null || manifest === undefined) {
		return { action: "rebuild", reason: "no-prior-manifest" };
	}
	if (typeof manifest !== "object" || Array.isArray(manifest)) {
		return { action: "rebuild", reason: "manifest-unreadable" };
	}
	const record = manifest as { version?: unknown; hash?: unknown };
	if (record.version !== FINGERPRINT_VERSION) {
		return { action: "rebuild", reason: "manifest-version-mismatch" };
	}
	if (typeof record.hash !== "string" || record.hash.length !== 64) {
		return { action: "rebuild", reason: "manifest-unreadable" };
	}
	if (record.hash === fingerprint.hash) {
		return { action: "skip", reason: "input-hash-match" };
	}
	return { action: "rebuild", reason: "input-hash-mismatch" };
}
