// Astro posts glob loader contract: `**/*.{md,mdx}` (case-sensitive).
// Shared by attachment containment, sitemap scan, and wiki-link resolution.

import { type Dirent, lstatSync, readdirSync, realpathSync } from "node:fs";
import path from "node:path";
import { slug } from "github-slugger";

/** Loaded post filenames: exact case-sensitive `.md` / `.mdx` only. */
export function isLoadedPostFileName(name: string): boolean {
	return name.endsWith(".md") || name.endsWith(".mdx");
}

/** Bundle indexes the collection loader actually ingests. */
export function isLoadedBundleIndexFileName(name: string): boolean {
	return name === "index.md" || name === "index.mdx";
}

/**
 * Markdown-looking bundle indexes the loader does not ingest (`Index.MD`,
 * `index.markdown`, …). Directories containing these are attachment boundaries.
 */
export function isUnloadedBundleIndexFileName(name: string): boolean {
	if (isLoadedBundleIndexFileName(name)) return false;
	return /^index\.(md|mdx|markdown)$/i.test(name);
}

export function isBundleIndexBoundaryFileName(name: string): boolean {
	return (
		isLoadedBundleIndexFileName(name) || isUnloadedBundleIndexFileName(name)
	);
}

const LEGACY_PROTECTED_KEYS = [
	"private",
	"password",
	"passwordHint",
	"encrypted",
] as const;

export function hasLegacyProtectedFrontmatter(
	data: Record<string, unknown> | null | undefined,
): boolean {
	if (!data || typeof data !== "object") return false;
	return LEGACY_PROTECTED_KEYS.some((key) => Object.hasOwn(data, key));
}

/**
 * Post route id as Astro's glob loader assigns entry id: declared `slug`
 * wins; otherwise slugify each path segment, drop trailing `/index`.
 */
export function postRouteIdFromFile(opts: {
	postsDir: string;
	filePath: string;
	declaredSlug?: unknown;
}): string {
	const trimmed =
		typeof opts.declaredSlug === "string" ? opts.declaredSlug.trim() : "";
	if (trimmed) return trimmed;
	const relative = path
		.relative(opts.postsDir, opts.filePath)
		.replace(/\.mdx?$/, "")
		.split(path.sep)
		.map((segment) => slug(segment))
		.join("/")
		.replace(/\/index$/, "");
	return relative.replaceAll("\\", "/");
}

/** Realpaths of directories whose index file is an unloaded bundle boundary. */
export function collectUnloadedBundleBoundaryDirs(
	contentRoot: string,
): Set<string> {
	const boundaries = new Set<string>();
	const rootResolved = path.resolve(contentRoot);
	if (!lstatSync(rootResolved, { throwIfNoEntry: false })?.isDirectory()) {
		return boundaries;
	}
	const walk = (dir: string): void => {
		let dirents: Dirent[];
		try {
			dirents = readdirSync(dir, { withFileTypes: true });
		} catch {
			return;
		}
		for (const entry of dirents) {
			const child = path.join(dir, entry.name);
			if (entry.isDirectory()) {
				walk(child);
				continue;
			}
			if (!entry.isFile() || !isUnloadedBundleIndexFileName(entry.name)) {
				continue;
			}
			try {
				boundaries.add(realpathSync(path.dirname(child)));
			} catch {
				// unreadable paths fail closed later in the content layer
			}
		}
	};
	walk(rootResolved);
	return boundaries;
}
