/**
 * `runtime` — the build or dev server cannot work without it. A missing one is
 * an error, because it fails later as a cryptic resolution error.
 * `tooling` — only `astro check` and editor tooling need it. `astro build` and
 * `astro dev` succeed without it, so a missing one is a warning.
 */
export type PeerTier = "runtime" | "tooling";

/** A dependency that must resolve from the user's project root. */
export interface PeerRequirement {
	name: string;
	tier: PeerTier;
	/** Why this one cannot ship inside the theme. Shown with the error. */
	reason: string;
}

/** The dependencies that must resolve from the user's project root. */
export const PEER_REQUIREMENTS: readonly PeerRequirement[];

/** Read a package.json, or null when it cannot be parsed. */
export function readPackageJson(file: string): Record<string, unknown> | null;

/**
 * The ranges the theme needs, read from the package being run. `peerDependencies`
 * first (published shape), then `dependencies`/`devDependencies` (source-repo
 * shape), so the same code works in either mode.
 */
export function requiredRanges(
	packageRoot: string,
): Map<string, string>;
