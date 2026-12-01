import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

export type ViteHookHandler = (...args: unknown[]) => unknown;

export type VitePluginLike = {
	name?: string;
	resolveId?: unknown;
	config?: unknown;
	configResolved?: unknown;
};

export type AstroConfigLike = {
	vite?: { plugins?: unknown; resolve?: { alias?: unknown } };
	plugins?: unknown;
	integrations?: unknown;
};

export type ConfigBoundaryReport = {
	offenders: string[];
	unresolved: string[];
	excluded: string[];
	plugins: number;
	integrations: number;
	aliasEntries: number;
	inspectableHooks: number;
};

const FORBIDDEN_ID = /server[-_]?(?:config|env)|secret/i;
const PROBE_IDS = [
	"virtual:server-config",
	"virtual:server_config",
	"virtual:server-env",
	"virtual:suntory-server-config",
	"virtual:secret",
];

function errorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

function hookHandler(hook: unknown): ViteHookHandler | null {
	if (typeof hook === "function") return hook as ViteHookHandler;
	if (hook !== null && typeof hook === "object" && "handler" in hook) {
		const handler = hook.handler;
		if (typeof handler === "function") return handler as ViteHookHandler;
	}
	return null;
}

function isThenable(value: unknown): value is PromiseLike<unknown> {
	return (
		value !== null &&
		typeof value === "object" &&
		"then" in value &&
		typeof value.then === "function"
	);
}

async function flattenOptions(
	value: unknown,
	out: unknown[],
	unresolved: string[],
): Promise<void> {
	if (value === null || value === undefined || value === false) return;
	if (typeof value === "function") {
		unresolved.push(
			`plugin callback not expanded: ${value.name || "<anonymous>"}`,
		);
		return;
	}
	if (isThenable(value)) {
		try {
			await flattenOptions(await value, out, unresolved);
		} catch (error) {
			unresolved.push(`plugin promise rejected: ${errorMessage(error)}`);
		}
		return;
	}
	if (Array.isArray(value)) {
		for (const entry of value) await flattenOptions(entry, out, unresolved);
		return;
	}
	if (typeof value !== "object") {
		unresolved.push(`unsupported plugin option: ${typeof value}`);
		return;
	}
	out.push(value);
}

function inspectAliases(alias: unknown, report: ConfigBoundaryReport): void {
	if (alias === null || alias === undefined) return;
	const entries = Array.isArray(alias)
		? alias
		: typeof alias === "object"
			? Object.entries(alias).map(([find, replacement]) => ({
					find,
					replacement,
				}))
			: null;
	if (!entries) {
		report.unresolved.push("vite alias declaration is not inspectable");
		return;
	}
	for (const entry of entries) {
		if (!entry || typeof entry !== "object") {
			report.unresolved.push("vite alias entry is not inspectable");
			continue;
		}
		const find = "find" in entry ? entry.find : undefined;
		const replacement = "replacement" in entry ? entry.replacement : undefined;
		const findText =
			typeof find === "string"
				? find
				: find instanceof RegExp
					? find.source
					: "";
		const replacementText = typeof replacement === "string" ? replacement : "";
		report.aliasEntries += 1;
		if (FORBIDDEN_ID.test(findText) || FORBIDDEN_ID.test(replacementText)) {
			report.offenders.push(`vite alias ${findText} -> ${replacementText}`);
		}
	}
}

async function inspectPlugin(
	candidate: unknown,
	report: ConfigBoundaryReport,
): Promise<void> {
	if (!candidate || typeof candidate !== "object") {
		report.unresolved.push(`unsupported plugin option: ${typeof candidate}`);
		return;
	}
	const plugin = candidate as VitePluginLike;
	const name = plugin.name ?? "<anonymous>";
	report.plugins += 1;

	const handler = hookHandler(plugin.resolveId);
	if (plugin.resolveId !== undefined && handler === null) {
		report.unresolved.push(`resolveId hook form not supported: ${name}`);
		return;
	}
	if (handler === null) {
		const configHook = plugin.config ?? plugin.configResolved;
		report.excluded.push(
			configHook === undefined
				? `plugin has no resolveId hook: ${name}`
				: `plugin config hook not executed: ${name}`,
		);
		return;
	}

	report.inspectableHooks += 1;
	for (const id of PROBE_IDS) {
		try {
			const resolved = await handler.call(plugin, id, "/client-entry.ts", {
				ssr: false,
			});
			const found =
				typeof resolved === "string" ||
				(resolved !== null && typeof resolved === "object" && "id" in resolved);
			if (found) report.offenders.push(`${name} resolved ${id}`);
		} catch (error) {
			report.unresolved.push(
				`${name}.resolveId(${id}) threw: ${errorMessage(error)}`,
			);
		}
	}
}

/**
 * Probe the Vite plugin objects exported by the loaded Astro config.
 * Claimed scope: direct `resolveId` hooks (function or `{ handler }`) and
 * `vite.resolve.alias` in the resolved config. Everything outside that scope
 * is named in `excluded` or `unresolved`; it is never silently dropped.
 * Integration `astro:config:setup` hooks and built client output are downstream
 * obligations, not proven here.
 */
export async function inspectConfig(
	config: AstroConfigLike,
): Promise<ConfigBoundaryReport> {
	const report: ConfigBoundaryReport = {
		offenders: [],
		unresolved: [],
		excluded: [],
		plugins: 0,
		integrations: Array.isArray(config.integrations)
			? config.integrations.length
			: 0,
		aliasEntries: 0,
		inspectableHooks: 0,
	};
	const candidates: unknown[] = [];
	await flattenOptions(config.vite?.plugins, candidates, report.unresolved);
	await flattenOptions(config.plugins, candidates, report.unresolved);
	for (const candidate of candidates) await inspectPlugin(candidate, report);
	inspectAliases(config.vite?.resolve?.alias, report);
	if (report.integrations > 0) {
		report.excluded.push(
			`integration Vite plugins are not executed (astro:config:setup): ${report.integrations}`,
		);
	}
	return report;
}

type AstroConfigLoader = {
	resolveConfig: (
		inline: { root: string },
		command: string,
	) => Promise<{ astroConfig: AstroConfigLike }>;
};

/** Load the config through Astro's own Vite-backed loader. */
export async function loadProjectConfig(
	root: string,
): Promise<AstroConfigLike> {
	const require = createRequire(path.join(root, "package.json"));
	const astroPackage = require.resolve("astro/package.json");
	const loader = path.join(
		path.dirname(astroPackage),
		"dist/core/config/config.js",
	);
	// The loader lives inside the installed Astro package (pnpm-resolved), so a
	// static specifier cannot be declared without depending on Astro internals.
	const module = (await import(
		pathToFileURL(loader).href
	)) as Partial<AstroConfigLoader>;
	if (typeof module.resolveConfig !== "function") {
		throw new Error("Astro config loader is unavailable");
	}
	const { astroConfig } = await module.resolveConfig({ root }, "sync");
	return astroConfig;
}

export async function inspectProject(
	root: string,
): Promise<ConfigBoundaryReport> {
	return inspectConfig(await loadProjectConfig(root));
}
