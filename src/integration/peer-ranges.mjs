import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The theme's project-root dependency requirements, shared by
 * `verify-peers.ts` (integration-side reporting) and `cli.mjs` (`init`'s
 * `package.json` repair). This is a `.mjs` for the same reason as
 * `version-range.mjs`: `cli.mjs` runs directly in Node before any project
 * dependencies exist, and one implementation keeps the two checks from
 * drifting apart.
 */

/** @typedef {"runtime" | "tooling"} PeerTier */

/**
 * @typedef {object} PeerRequirement
 * @property {string} name
 * @property {PeerTier} tier
 * @property {string} reason
 */

/**
 * The dependencies that must resolve from the user's project root.
 *
 * The iconify sets used to be project-root requirements, but the theme now
 * ships with its own offline icon data, so only these remain. `@astrojs/check`
 * and `typescript` are tooling: only `astro check` needs them — `build` and
 * `dev` do not.
 *
 * @type {readonly PeerRequirement[]}
 */
export const PEER_REQUIREMENTS = [
	{
		name: "astro",
		tier: "runtime",
		reason: "the project's `astro.config.mjs` imports it",
	},
	{
		name: "svelte",
		tier: "runtime",
		reason:
			"`@astrojs/svelte` (which `astro.config.mjs` imports) declares `svelte` a peer dependency, so it must resolve from the project root",
	},
	{
		name: "@astrojs/svelte",
		tier: "runtime",
		reason:
			"`astro.config.mjs` imports it to register the integration, so it must resolve from the project root",
	},
	{
		name: "sharp",
		tier: "runtime",
		reason:
			"Astro's image service imports it from the project root, and its native bindings must be version-matched",
	},
	{
		name: "@astrojs/check",
		tier: "tooling",
		reason: "only `astro check` needs it — `build` and `dev` do not",
	},
	{
		name: "typescript",
		tier: "tooling",
		reason: "only `astro check` needs it — `build` and `dev` do not",
	},
];

export function readPackageJson(file) {
	try {
		const parsed = JSON.parse(readFileSync(file, "utf8"));
		return typeof parsed === "object" && parsed !== null ? parsed : null;
	} catch {
		return null;
	}
}

/**
 * The ranges the theme needs, read from the package being run.
 *
 * `peerDependencies` is the published shape; `dependencies` and
 * `devDependencies` are the source-repo shape, where everything is declared
 * flat. Both are consulted so the same code works in either mode, and an
 * unparseable manifest simply yields no requirement rather than a crash.
 */
export function requiredRanges(packageRoot) {
	const pkg = readPackageJson(join(packageRoot, "package.json"));
	const sources = [
		pkg?.peerDependencies,
		pkg?.dependencies,
		pkg?.devDependencies,
	];
	const ranges = new Map();
	for (const source of sources) {
		if (typeof source !== "object" || source === null) continue;
		for (const [name, range] of Object.entries(source)) {
			if (typeof range === "string" && !ranges.has(name))
				ranges.set(name, range);
		}
	}
	return ranges;
}
