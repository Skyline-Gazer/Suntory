// Type declarations for safe-path.canonical.mjs (Issue #8 / TS7016).

export function isSafeRelativePath(candidate: string): boolean;

export function resolveWithinRoot(
	root: string,
	relativePath: string,
): string | null;

export function resolveWorkspaceRoot(
	workspaceRoot: string,
	outputRoot: string,
): string | null;

export function resolveWorkspacePath(
	workspaceRoot: string,
	outputRoot: string,
	relativePath: string,
): string | null;

export function resolveCoverPath(
	outputDir: string,
	id: string,
	workspaceRoot?: string,
): string | null;
