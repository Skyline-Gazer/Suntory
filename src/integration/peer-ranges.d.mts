/** @typedef {"runtime" | "tooling"} PeerTier */

/**
 * A dependency that must resolve from the user's project root.
 *
 * @typedef {object} PeerRequirement
 * @property {string} name
 * @property {PeerTier} tier
 * @property {string} reason
 */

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
