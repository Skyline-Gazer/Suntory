import path from "node:path";

const VNDB_ID = /^[A-Za-z0-9_-]{1,64}$/;

function isOutside(root: string, target: string): boolean {
	const relative = path.relative(root, target);
	return (
		relative === "" ||
		relative === ".." ||
		relative.startsWith(`..${path.sep}`) ||
		path.isAbsolute(relative)
	);
}

/**
 * Reject a caller-supplied relative path that can escape its root.
 * Nested subpaths stay legal; ".." segments, absolute paths, Windows
 * separators and drive prefixes are refused.
 */
export function isSafeRelativePath(candidate: string): boolean {
	if (!candidate || candidate.includes("\0") || candidate.includes("\\")) {
		return false;
	}
	if (path.posix.isAbsolute(candidate) || /^[A-Za-z]:/.test(candidate)) {
		return false;
	}
	return candidate.split("/").every((segment) => segment !== "..");
}

/** Resolve a relative path under `root`, or null when it lands outside. */
export function resolveWithinRoot(
	root: string,
	relativePath: string,
): string | null {
	const resolvedRoot = path.resolve(root);
	const target = path.resolve(resolvedRoot, relativePath);
	return isOutside(resolvedRoot, target) ? null : target;
}

/**
 * Remote VNDB ids become cover file names: whitelist first, then
 * containment (string filtering alone is not a filesystem boundary).
 */
export function resolveCoverPath(outputDir: string, id: string): string | null {
	if (!VNDB_ID.test(id)) return null;
	return resolveWithinRoot(outputDir, `${id}.webp`);
}
