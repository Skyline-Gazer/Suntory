import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

export type VitePluginLike = {
	name?: string;
	resolveId?: (id: string, importer?: string, options?: unknown) => unknown;
};

export type AstroConfigLike = {
	vite?: { plugins?: unknown; resolve?: { alias?: unknown } };
	plugins?: unknown;
	integrations?: unknown;
};

export type ConfigBoundaryReport = {
	offenders: string[];
	unresolved: string[];
	plugins: number;
	integrations: number;
};

const FORBIDDEN_ID = /server[-_]?(?:config|env)|secret/i;
const PROBE_IDS = [
	"virtual:server-config",
	"virtual:server_config",
	"virtual:server-env",
	"virtual:suntory-server-config",
	"virtual:secret",
];

function flatten(value: unknown, out: unknown[]): void {
	if (Array.isArray(value)) {
		for (const entry of value) flatten(entry, out);
		return;
	}
	if (value) out.push(value);
}

function inspectAliases(alias: unknown, report: ConfigBoundaryReport): void {
	if (!alias) return;
	const entries = Array.isArray(alias)
		? alias
		: Object.entries(alias as Record<string, unknown>).map(
				([find, replacement]) => ({ find, replacement }),
			);
	for (const entry of entries) {
		if (!entry || typeof entry !== "object") {
			report.unresolved.push("vite alias entry is not inspectable");
			continue;
		}
		const { find, replacement } = entry as {
			find?: unknown;
			replacement?: unknown;
		};
		const findText =
			typeof find === "string"
				? find
				: find instanceof RegExp
					? find.source
					: "";
		const replacementText = typeof replacement === "string" ? replacement : "";
		if (FORBIDDEN_ID.test(findText) || FORBIDDEN_ID.test(replacementText)) {
			report.offenders.push(`vite alias ${findText} -> ${replacementText}`);
		}
	}
}

async function probePlugin(
	plugin: VitePluginLike,
	report: ConfigBoundaryReport,
): Promise<void> {
	const name = plugin.name ?? "<anonymous>";
	if (typeof plugin.resolveId !== "function") return;
	for (const id of PROBE_IDS) {
		try {
			const resolved = await plugin.resolveId.call(
				plugin,
				id,
				"/client-entry.ts",
				{ ssr: false },
			);
			const found =
				typeof resolved === "string" ||
				(resolved !== null && typeof resolved === "object" && "id" in resolved);
			if (found) report.offenders.push(`${name} resolved ${id}`);
		} catch (error) {
			report.unresolved.push(
				`${name}.resolveId(${id}) threw: ${(error as Error).message}`,
			);
		}
	}
}

/**
 * Probe the actual Vite plugin objects exported by the loaded Astro config.
 * Function-form plugins and integration-registered plugins cannot be expanded
 * here; they are reported as unresolved, and built-output verification remains
 * a separate candidate-artifact obligation.
 */
export async function inspectConfig(
	config: AstroConfigLike,
): Promise<ConfigBoundaryReport> {
	const report: ConfigBoundaryReport = {
		offenders: [],
		unresolved: [],
		plugins: 0,
		integrations: Array.isArray(config.integrations)
			? config.integrations.length
			: 0,
	};
	const candidates: unknown[] = [];
	flatten(config.vite?.plugins, candidates);
	flatten(config.plugins, candidates);
	for (const candidate of candidates) {
		if (typeof candidate === "function") {
			report.unresolved.push("plugin callback not expanded");
			continue;
		}
		if (!candidate || typeof candidate !== "object") continue;
		const plugin = candidate as VitePluginLike;
		report.plugins += 1;
		await probePlugin(plugin, report);
	}
	inspectAliases(config.vite?.resolve?.alias, report);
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
