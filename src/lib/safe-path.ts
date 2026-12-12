import { lstatSync, realpathSync, type Stats } from "node:fs";
import path from "node:path";

const VNDB_ID = /^[A-Za-z0-9_-]{1,64}$/;

function isWithin(root: string, target: string): boolean {
	const relative = path.relative(root, target);
	return (
		relative === "" ||
		(!relative.startsWith(`..${path.sep}`) &&
			relative !== ".." &&
			!path.isAbsolute(relative))
	);
}

function lstatOrNull(candidate: string): Stats | null {
	try {
		return lstatSync(candidate);
	} catch (error) {
		const code = (error as NodeJS.ErrnoException).code;
		if (code === "ENOENT" || code === "ENOTDIR") return null;
		throw error;
	}
}

/**
 * Resolve an existing prefix through realpath and keep the not-yet-created
 * tail. Returns null when a component cannot be inspected.
 */
function canonicalize(candidate: string): string | null {
	let current = path.resolve(candidate);
	const missing: string[] = [];
	while (true) {
		try {
			const real = realpathSync(current);
			return path.join(real, ...missing.reverse());
		} catch (error) {
			const code = (error as NodeJS.ErrnoException).code;
			if (code !== "ENOENT" && code !== "ENOTDIR") return null;
			const parent = path.dirname(current);
			if (parent === current) return path.join(current, ...missing.reverse());
			missing.push(path.basename(current));
			current = parent;
		}
	}
}

function hasSymlinkComponent(root: string, target: string): boolean {
	let current = root;
	for (const segment of path.relative(root, target).split(path.sep)) {
		if (!segment) continue;
		current = path.join(current, segment);
		const stat = lstatOrNull(current);
		if (!stat) return false;
		if (stat.isSymbolicLink()) return true;
	}
	return false;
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

/**
 * Resolve a relative path under `root`, or null when it lands outside.
 * Containment is checked on realpath-resolved paths; a symlinked root,
 * a symlink below the root, or a non-file destination is rejected.
 *
 * shortcut: the lstat/realpath checks are not atomic against a concurrent
 * process swapping an ancestor for a symlink; callers own the tree and use
 * exclusive creation (`wx`) where the destination must not exist.
 */
export function resolveWithinRoot(
	root: string,
	relativePath: string,
): string | null {
	try {
		const resolvedRoot = path.resolve(root);
		const target = path.resolve(resolvedRoot, relativePath);
		if (target === resolvedRoot || !isWithin(resolvedRoot, target)) return null;

		const rootStat = lstatOrNull(resolvedRoot);
		if (rootStat && (rootStat.isSymbolicLink() || !rootStat.isDirectory())) {
			return null;
		}

		const canonicalRoot = canonicalize(resolvedRoot);
		const canonicalTarget = canonicalize(target);
		if (!canonicalRoot || !canonicalTarget) return null;
		if (!isWithin(canonicalRoot, canonicalTarget)) return null;
		if (canonicalTarget === canonicalRoot) return null;
		if (hasSymlinkComponent(resolvedRoot, target)) return null;

		const targetStat = lstatOrNull(target);
		if (targetStat && !targetStat.isFile()) return null;
		return canonicalTarget;
	} catch {
		return null;
	}
}

/**
 * Validate a trusted workspace root and an output root under it without
 * creating anything. The workspace root itself may be a symlink and is
 * canonicalized, but any symlink between it and the output root, or an output
 * root that canonicalizes outside the workspace, is rejected.
 */
export function resolveWorkspaceRoot(
	workspaceRoot: string,
	outputRoot: string,
): string | null {
	try {
		const resolvedWorkspace = path.resolve(workspaceRoot);
		const canonicalWorkspace = canonicalize(resolvedWorkspace);
		if (!canonicalWorkspace) return null;

		const resolvedOutput = path.resolve(resolvedWorkspace, outputRoot);
		if (!isWithin(resolvedWorkspace, resolvedOutput)) return null;

		const canonicalOutput = canonicalize(resolvedOutput);
		if (!canonicalOutput) return null;
		if (!isWithin(canonicalWorkspace, canonicalOutput)) return null;
		if (hasSymlinkComponent(resolvedWorkspace, resolvedOutput)) return null;

		return canonicalOutput;
	} catch {
		return null;
	}
}

/**
 * Resolve a file under a workspace-anchored output root. Directory creation
 * must use `resolveWorkspaceRoot` first; this helper only contains the file.
 */
export function resolveWorkspacePath(
	workspaceRoot: string,
	outputRoot: string,
	relativePath: string,
): string | null {
	const canonicalOutput = resolveWorkspaceRoot(workspaceRoot, outputRoot);
	if (!canonicalOutput) return null;
	return resolveWithinRoot(canonicalOutput, relativePath);
}

/**
 * Remote VNDB ids become cover file names: whitelist first, then workspace
 * and output-root containment (string filtering alone is not a boundary).
 */
export function resolveCoverPath(
	outputDir: string,
	id: string,
	workspaceRoot: string = process.cwd(),
): string | null {
	if (!VNDB_ID.test(id)) return null;
	return resolveWorkspacePath(workspaceRoot, outputDir, `${id}.webp`);
}
