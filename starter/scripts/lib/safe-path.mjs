// Canonical safe-path implementation for theme, scripts, and starter distributions.
// Issue #8 Option A — sync to starter via scripts/sync-safe-path.mjs.
import { lstatSync, realpathSync } from "node:fs";
import path from "node:path";

const VNDB_ID = /^[A-Za-z0-9_-]{1,64}$/;

function isWithin(root, target) {
	const relative = path.relative(root, target);
	return (
		relative === "" ||
		(!relative.startsWith(`..${path.sep}`) &&
			relative !== ".." &&
			!path.isAbsolute(relative))
	);
}

function lstatOrNull(candidate) {
	try {
		return lstatSync(candidate);
	} catch (error) {
		const code = error?.code;
		if (code === "ENOENT" || code === "ENOTDIR") return null;
		throw error;
	}
}

function canonicalize(candidate) {
	let current = path.resolve(candidate);
	const missing = [];
	while (true) {
		try {
			const real = realpathSync(current);
			return path.join(real, ...missing.reverse());
		} catch (error) {
			const code = error?.code;
			if (code !== "ENOENT" && code !== "ENOTDIR") return null;
			const parent = path.dirname(current);
			if (parent === current) return path.join(current, ...missing.reverse());
			missing.push(path.basename(current));
			current = parent;
		}
	}
}

function hasSymlinkComponent(root, target) {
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

export function isSafeRelativePath(candidate) {
	if (!candidate || candidate.includes("\0") || candidate.includes("\\")) {
		return false;
	}
	if (path.posix.isAbsolute(candidate) || /^[A-Za-z]:/.test(candidate)) {
		return false;
	}
	return candidate.split("/").every((segment) => segment !== "..");
}

export function resolveWithinRoot(root, relativePath) {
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

export function resolveWorkspaceRoot(workspaceRoot, outputRoot) {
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

export function resolveWorkspacePath(workspaceRoot, outputRoot, relativePath) {
	const canonicalOutput = resolveWorkspaceRoot(workspaceRoot, outputRoot);
	if (!canonicalOutput) return null;
	return resolveWithinRoot(canonicalOutput, relativePath);
}

export function resolveCoverPath(outputDir, id, workspaceRoot = process.cwd()) {
	if (!VNDB_ID.test(id)) return null;
	return resolveWorkspacePath(workspaceRoot, outputDir, `${id}.webp`);
}
